import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { adminOnly } from "../../middleware/auth";
import { validate, validatedQuery } from "../../middleware/validate";
import { getSettings } from "../settings/settings.service";

/**
 * Counts for the dashboard chrome and the overview cards. One round trip, so
 * the sidebar badge and the stat tiles can never disagree.
 *
 * `range` narrows the period tiles (bookings, revenue, enquiries) while the
 * all-time totals, the sidebar badges and the inventory alerts stay global.
 */
export const adminSummaryRouter = Router();

const summaryQuerySchema = z.object({
  range: z.enum(["today", "week", "month", "all"]).default("all"),
});

type Range = z.infer<typeof summaryQuerySchema>["range"];

const RANGE_LABELS: Record<Range, string> = {
  today: "Today",
  week: "Last 7 days",
  month: "This month",
  all: "All time",
};

/** Store time is Asia/Kolkata; the range starts at local midnight. */
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function rangeStart(range: Range): Date | null {
  if (range === "all") return null;

  const now = new Date(Date.now() + IST_OFFSET_MS);
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const day = now.getUTCDate();

  // "month" starts on the 1st; "week" reaches back six full days.
  const startDay = range === "month" ? 1 : day - (range === "week" ? 6 : 0);
  const startOfDay = Date.UTC(year, month, startDay);

  return new Date(startOfDay - IST_OFFSET_MS);
}

adminSummaryRouter.get(
  "/summary",
  adminOnly,
  validate(summaryQuerySchema, "query"),
  async (req, res) => {
    const { range } = validatedQuery<{ range: Range }>(req);
    const from = rangeStart(range);
    const { inventory } = await getSettings();

    const [
      productGroups,
      enquiryGroups,
      orderGroups,
      bookedValue,
      lowStockCount,
      outOfStockCount,
      inventoryItems,
      periodOrders,
      periodEnquiries,
    ] = await Promise.all([
      prisma.product.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.enquiry.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
      // Cancelled bookings are not money; everything else is pipeline.
      prisma.order.aggregate({
        where: { status: { not: "CANCELLED" } },
        _sum: { total: true },
      }),
      prisma.product.count({
        where: {
          trackStock: true,
          stock: { gt: 0, lte: inventory.lowStockThreshold },
        },
      }),
      prisma.product.count({ where: { trackStock: true, stock: 0 } }),
      prisma.product.findMany({
        where: { trackStock: true, stock: { lte: inventory.lowStockThreshold } },
        orderBy: { stock: "asc" },
        take: 8,
        select: { id: true, name: true, category: true, stock: true },
      }),
      prisma.order.groupBy({
        by: ["status"],
        ...(from ? { where: { createdAt: { gte: from } } } : {}),
        _count: { _all: true },
        _sum: { total: true },
      }),
      prisma.enquiry.groupBy({
        by: ["status"],
        ...(from ? { where: { createdAt: { gte: from } } } : {}),
        _count: { _all: true },
      }),
    ]);

    const products = (status: string) =>
      productGroups.find((group) => group.status === status)?._count._all ?? 0;

    const enquiries = (status: string) =>
      enquiryGroups.find((group) => group.status === status)?._count._all ?? 0;

    const orders = (status: string) =>
      orderGroups.find((group) => group.status === status)?._count._all ?? 0;

    const published = products("PUBLISHED");
    const draft = products("DRAFT");
    const archived = products("ARCHIVED");

    const newEnquiries = enquiries("NEW");
    const newOrders = orders("NEW");

    const periodOrderRows = periodOrders.filter((group) => group.status !== "CANCELLED");
    const periodEnquiryTotal = periodEnquiries.reduce(
      (sum, group) => sum + group._count._all,
      0,
    );

    res.json({
      products: {
        published,
        draft,
        archived,
        total: published + draft + archived,
      },
      enquiries: {
        new: newEnquiries,
        total: enquiryGroups.reduce((sum, group) => sum + group._count._all, 0),
        byStatus: {
          NEW: newEnquiries,
          CONTACTED: enquiries("CONTACTED"),
          QUOTED: enquiries("QUOTED"),
          WON: enquiries("WON"),
          LOST: enquiries("LOST"),
        },
      },
      orders: {
        new: newOrders,
        /** Anything a customer is still waiting on: new, confirmed or ready. */
        open: newOrders + orders("CONFIRMED") + orders("READY"),
        total: orderGroups.reduce((sum, group) => sum + group._count._all, 0),
        /// Whole rupees are the frontend's job; this is paise.
        value: bookedValue._sum.total ?? 0,
        byStatus: {
          NEW: newOrders,
          CONFIRMED: orders("CONFIRMED"),
          READY: orders("READY"),
          COMPLETED: orders("COMPLETED"),
          CANCELLED: orders("CANCELLED"),
        },
      },
      inventory: {
        threshold: inventory.lowStockThreshold,
        low: lowStockCount,
        out: outOfStockCount,
        items: inventoryItems,
      },
      period: {
        key: range,
        label: RANGE_LABELS[range],
        from: from?.toISOString() ?? null,
        orders: {
          total: periodOrderRows.reduce((sum, group) => sum + group._count._all, 0),
          new: periodOrders.find((group) => group.status === "NEW")?._count._all ?? 0,
          cancelled: periodOrders.find((group) => group.status === "CANCELLED")?._count._all ?? 0,
          value: periodOrderRows.reduce((sum, group) => sum + (group._sum.total ?? 0), 0),
        },
        enquiries: {
          total: periodEnquiryTotal,
          new: periodEnquiries.find((group) => group.status === "NEW")?._count._all ?? 0,
        },
      },
      generatedAt: new Date().toISOString(),
    });
  },
);
