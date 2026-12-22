import { Prisma, type Order, type OrderItem, type OrderStatus } from "@prisma/client";
import { randomInt } from "node:crypto";
import { audit, type AuditMeta } from "../../lib/audit";
import { ApiError } from "../../lib/errors";
import { prisma } from "../../lib/prisma";
import { priceCoupon, redeemCoupon, releaseCoupon } from "../coupons/coupons.service";
import { getTaxRatePercent } from "../settings/settings.service";
import type {
  ManualOrderInput,
  OrderSort,
  PlaceOrderInput,
  UpdateOrderInput,
} from "./orders.schema";

export type OrderItemDto = {
  id: string;
  productId: string | null;
  name: string;
  image: string | null;
  price: number;
  fittingCharge: number;
  quantity: number;
};

export type OrderDto = {
  id: string;
  code: string;
  name: string;
  phone: string;
  email: string | null;
  vehicle: string | null;
  notes: string | null;
  /** Staff-only; stripped from every customer-facing response. */
  internalNotes: string | null;
  subtotal: number;
  fitting: number;
  couponCode: string | null;
  discount: number;
  /** Whole percent applied to this booking when it was placed. */
  taxRate: number;
  tax: number;
  total: number;
  status: OrderStatus;
  /** Units of this booking are currently held out of stock. */
  stockReduced: boolean;
  handledBy: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItemDto[];
};

export type PublicOrderDto = Omit<OrderDto, "internalNotes">;

type OrderRow = Order & { items: OrderItem[]; handledBy?: { name: string } | null };

export function toOrderDto(row: OrderRow): OrderDto {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    phone: row.phone,
    email: row.email,
    vehicle: row.vehicle,
    notes: row.notes,
    internalNotes: row.internalNotes,
    subtotal: row.subtotal,
    fitting: row.fitting,
    couponCode: row.couponCode,
    discount: row.discount,
    taxRate: row.taxRate,
    tax: row.tax,
    total: row.total,
    status: row.status,
    stockReduced: row.stockReduced,
    handledBy: row.handledBy?.name ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    items: row.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      name: item.name,
      image: item.image,
      price: item.price,
      fittingCharge: item.fittingCharge,
      quantity: item.quantity,
    })),
  };
}

/** The booking as the customer sees it: internal notes never leave the admin. */
export function toPublicOrderDto(row: OrderRow): PublicOrderDto {
  const { internalNotes: _internalNotes, ...dto } = toOrderDto(row);
  return dto;
}

/** No I/L/O/0/1: the code is read out over the phone and typed by hand. */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function newCode(): string {
  let suffix = "";
  for (let index = 0; index < 5; index += 1) {
    suffix += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }

  return `HZ-${suffix}`;
}

/**
 * Writes the booking. The cart only supplies ids and quantities; every rupee on
 * the order comes from the product rows at this moment, so a tampered request
 * cannot change the total and a later price edit cannot change history.
 *
 * `customerId` is the signed-in shopper: checkout requires an account, and the
 * booking is filed under it so it appears under "My orders".
 */
export async function placeOrder(
  input: PlaceOrderInput,
  meta: AuditMeta,
  customerId: string,
): Promise<OrderDto> {
  const quantities = new Map<string, number>();

  for (const item of input.items) {
    quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
  }

  const products = await prisma.product.findMany({
    where: { id: { in: [...quantities.keys()] }, status: "PUBLISHED" },
  });

  if (products.length !== quantities.size) {
    throw ApiError.conflict(
      "PRODUCT_UNAVAILABLE",
      "One of the items in your cart is no longer available. Please review the cart and try again.",
    );
  }

  const byId = new Map(products.map((product) => [product.id, product]));

  const items = [...quantities.entries()].map(([productId, quantity]) => {
    const product = byId.get(productId);
    if (!product) throw ApiError.conflict("PRODUCT_UNAVAILABLE", "That product is no longer available.");

    // A made-to-order product (trackStock = false) is never short.
    if (product.trackStock && quantity > product.stock) {
      throw ApiError.conflict(
        "OUT_OF_STOCK",
        product.stock === 0
          ? `${product.name} is out of stock right now. Please call the shop.`
          : `Only ${product.stock} × ${product.name} left. Please reduce the quantity or call the shop.`,
        [{ field: "items", message: `${product.name}: ${product.stock} in stock.` }],
      );
    }

    return {
      productId: product.id,
      name: product.name,
      image: product.images[0] ?? null,
      price: product.price,
      fittingCharge: product.fittingCharge,
      quantity,
    };
  });

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const fitting = items.reduce((sum, item) => sum + item.fittingCharge * item.quantity, 0);
  const base = subtotal + fitting;

  // The coupon is re-priced here from its own row: the cart only ever sent a
  // code, so a tampered request cannot invent a discount.
  const applied = input.couponCode ? await priceCoupon(input.couponCode, base) : null;
  const discount = applied?.discount ?? 0;

  const taxRate = await getTaxRatePercent();
  const taxable = base - discount;
  const tax = Math.round((taxable * taxRate) / 100);

  for (let attempt = 0; attempt < 6; attempt += 1) {
    try {
      const order = await prisma.$transaction(
        async (tx) => {
          if (applied) await redeemCoupon(tx, applied.id);

          return tx.order.create({
            data: {
              code: newCode(),
              userId: customerId,
              name: input.name,
              phone: input.phone,
              email: input.email ?? null,
              vehicle: input.vehicle ?? null,
              notes: input.notes ?? null,
              subtotal,
              fitting,
              couponCode: applied?.code ?? null,
              discount,
              taxRate,
              tax,
              total: taxable + tax,
              items: { create: items },
            },
            include: { items: true },
          });
        },
        // The API talks to a pooled Postgres over the internet; the default 5s
        // interactive-transaction budget is not enough for two round trips.
        { maxWait: 15_000, timeout: 30_000 },
      );

      await audit("order.placed", meta, {
        detail: {
          orderId: order.id,
          code: order.code,
          total: order.total,
          discount,
          tax,
          items: items.length,
        },
      });

      return toOrderDto(order);
    } catch (error) {
      // Two shoppers can draw the same short code; only that collision retries.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") continue;
      throw error;
    }
  }

  throw new Error("could not allocate a unique order code");
}

/**
 * The signed-in shopper's own bookings, newest first. Items are included
 * because the account screen prints exactly what was ordered.
 */
export async function listOrdersForCustomer(
  customerId: string,
  take: number,
): Promise<PublicOrderDto[]> {
  const rows = await prisma.order.findMany({
    where: { userId: customerId },
    orderBy: { createdAt: "desc" },
    take,
    include: { items: true },
  });

  return rows.map(toPublicOrderDto);
}

export async function getOrderByCode(code: string): Promise<PublicOrderDto> {
  const order = await prisma.order.findUnique({ where: { code }, include: { items: true } });

  if (!order) throw ApiError.notFound("We could not find that booking. Check the reference and try again.");

  return toPublicOrderDto(order);
}

/** Midnight and 23:59:59 of a store-time day, expressed as UTC instants. */
function istDayStart(day: string): Date {
  return new Date(`${day}T00:00:00.000+05:30`);
}

function istDayEnd(day: string): Date {
  return new Date(`${day}T23:59:59.999+05:30`);
}

const ORDER_BY: Record<
  OrderSort,
  Prisma.OrderOrderByWithRelationInput | Prisma.OrderOrderByWithRelationInput[]
> =
  {
    newest: { createdAt: "desc" },
    oldest: { createdAt: "asc" },
    value_desc: { total: "desc" },
  };

export type OrderListResult = {
  orders: OrderDto[];
  total: number;
  page: number;
  perPage: number;
};

/** Admin booking queue: search by reference, name or phone, plus a day range. */
export async function listOrders(filter: {
  status?: OrderStatus | undefined;
  q?: string | undefined;
  from?: string | undefined;
  to?: string | undefined;
  sort?: OrderSort | undefined;
  page: number;
  perPage: number;
}): Promise<OrderListResult> {
  const where: Prisma.OrderWhereInput = {
    ...(filter.status ? { status: filter.status } : {}),
    ...(filter.q
      ? {
          OR: [
            { code: { contains: filter.q.toUpperCase(), mode: "insensitive" } },
            { name: { contains: filter.q, mode: "insensitive" } },
            { phone: { contains: filter.q } },
          ],
        }
      : {}),
    ...(filter.from || filter.to
      ? {
          createdAt: {
            ...(filter.from ? { gte: istDayStart(filter.from) } : {}),
            ...(filter.to ? { lte: istDayEnd(filter.to) } : {}),
          },
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: ORDER_BY[filter.sort ?? "newest"],
      skip: (filter.page - 1) * filter.perPage,
      take: filter.perPage,
      include: { items: true, handledBy: { select: { name: true } } },
    }),
    prisma.order.count({ where }),
  ]);

  return {
    orders: rows.map(toOrderDto),
    total,
    page: filter.page,
    perPage: filter.perPage,
  };
}

export async function getOrderById(id: string): Promise<OrderDto> {
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true, handledBy: { select: { name: true } } },
  });

  if (!order) throw ApiError.notFound("That booking no longer exists.");

  return toOrderDto(order);
}

/** Statuses that physically hold the booked units out of stock. */
const STOCK_HOLDING: OrderStatus[] = ["CONFIRMED", "READY", "COMPLETED"];

/**
 * Takes the booked units out of stock.
 *
 * Made-to-order lines (`trackStock = false`) are skipped: paint protection and
 * ceramic coating are booked, not counted. Every line that was counted is
 * flagged, which is what lets a later cancel put back exactly what was removed.
 */
async function holdStock(tx: Prisma.TransactionClient, orderId: string): Promise<void> {
  // The product is joined in rather than fetched per line: every extra round
  // trip counts against the interactive-transaction budget.
  const items = await tx.orderItem.findMany({
    where: { orderId, productId: { not: null } },
    select: {
      id: true,
      productId: true,
      quantity: true,
      product: { select: { name: true, stock: true, trackStock: true } },
    },
  });

  for (const item of items) {
    if (!item.productId || !item.product) continue;
    if (!item.product.trackStock) continue;

    if (item.product.stock < item.quantity) {
      throw ApiError.conflict(
        "INSUFFICIENT_STOCK",
        item.product.stock === 0
          ? `${item.product.name} is out of stock. Restock it, then confirm the booking again.`
          : `Only ${item.product.stock} × ${item.product.name} left, but this booking needs ${item.quantity}. Restock the product, then confirm again.`,
      );
    }

    await tx.product.update({
      where: { id: item.productId },
      data: { stock: { decrement: item.quantity } },
    });

    await tx.orderItem.update({ where: { id: item.id }, data: { stockCounted: true } });
  }
}

/** The mirror of `holdStock`: only lines that were actually counted go back. */
async function releaseStock(tx: Prisma.TransactionClient, orderId: string): Promise<void> {
  const items = await tx.orderItem.findMany({
    where: { orderId, stockCounted: true, productId: { not: null } },
    select: { id: true, productId: true, quantity: true },
  });

  for (const item of items) {
    if (!item.productId) continue;

    await tx.product.update({
      where: { id: item.productId },
      data: { stock: { increment: item.quantity } },
    });

    await tx.orderItem.update({ where: { id: item.id }, data: { stockCounted: false } });
  }
}

/**
 * Moves a booking along and/or edits the staff-only notes. A notes-only save
 * must not stamp `handledBy` or touch stock — it is not a stage change.
 */
export async function updateOrderDetails(
  id: string,
  input: UpdateOrderInput,
  staffId: string,
  meta: AuditMeta,
): Promise<OrderDto> {
  const existing = await prisma.order.findUnique({ where: { id } });

  if (!existing) throw ApiError.notFound("That booking no longer exists.");

  const status = input.status ?? existing.status;
  const statusChanging = status !== existing.status;
  const notes = input.internalNotes !== undefined ? input.internalNotes : undefined;

  if (!statusChanging) {
    const order = await prisma.order.update({
      where: { id },
      data: { ...(notes !== undefined ? { internalNotes: notes } : {}) },
      include: { items: true, handledBy: { select: { name: true } } },
    });

    await audit("order.notes_updated", meta, {
      userId: staffId,
      detail: { orderId: id, code: order.code, hasNotes: Boolean(notes) },
    });

    return toOrderDto(order);
  }

  const nowHoldsStock = STOCK_HOLDING.includes(status);
  const stockChanges = nowHoldsStock !== existing.stockReduced;
  const cancelling = status === "CANCELLED" && existing.status !== "CANCELLED";
  const reopening =
    status !== "CANCELLED" && existing.status === "CANCELLED" && Boolean(existing.couponCode);

  const order = await prisma.$transaction(
    async (tx) => {
      if (stockChanges) {
        if (nowHoldsStock) await holdStock(tx, id);
        else await releaseStock(tx, id);
      }

      // Cancelling frees the coupon use below; re-opening the booking takes it back.
      if (reopening && existing.couponCode) {
        await tx.coupon.updateMany({
          where: { code: existing.couponCode },
          data: { usedCount: { increment: 1 } },
        });
      }

      return tx.order.update({
        where: { id },
        data: {
          status,
          handledById: staffId,
          stockReduced: nowHoldsStock,
          ...(notes !== undefined ? { internalNotes: notes } : {}),
        },
        include: { items: true, handledBy: { select: { name: true } } },
      });
    },
    // Confirming a multi-line booking walks each line; against this pooled
    // Postgres the default 5s budget closes the transaction mid-loop.
    { maxWait: 15_000, timeout: 30_000 },
  );

  if (cancelling && existing.couponCode) await releaseCoupon(existing.couponCode);

  await audit("order.status_changed", meta, {
    userId: staffId,
    detail: {
      orderId: id,
      code: order.code,
      from: existing.status,
      to: status,
      stockReduced: order.stockReduced,
    },
  });

  return toOrderDto(order);
}

/**
 * A booking written by staff for a walk-in customer. It goes through the same
 * pricing rules as the storefront (product rows + GST setting), so an order
 * taken at the counter can never disagree with one placed online.
 *
 * When the phone matches a registered customer the booking is filed under that
 * account, which is what makes it appear in their admin profile.
 */
export async function createManualOrder(
  input: ManualOrderInput,
  staffId: string,
  meta: AuditMeta,
): Promise<OrderDto> {
  const quantities = new Map<string, number>();

  for (const item of input.items) {
    quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
  }

  const products = await prisma.product.findMany({
    where: { id: { in: [...quantities.keys()] } },
  });

  if (products.length !== quantities.size) {
    throw ApiError.conflict("PRODUCT_UNAVAILABLE", "One of the selected products no longer exists.");
  }

  const byId = new Map(products.map((product) => [product.id, product]));

  const items = [...quantities.entries()].map(([productId, quantity]) => {
    const product = byId.get(productId);

    if (!product) throw ApiError.conflict("PRODUCT_UNAVAILABLE", "That product no longer exists.");

    if (product.trackStock && quantity > product.stock) {
      throw ApiError.conflict(
        "INSUFFICIENT_STOCK",
        `${product.name} has only ${product.stock} in stock. Restock it or reduce the quantity.`,
        [{ field: "items", message: `${product.name}: ${product.stock} in stock.` }],
      );
    }

    return {
      productId: product.id,
      name: product.name,
      image: product.images[0] ?? null,
      price: product.price,
      fittingCharge: product.fittingCharge,
      quantity,
    };
  });

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const fitting = items.reduce((sum, item) => sum + item.fittingCharge * item.quantity, 0);
  const base = subtotal + fitting;
  const taxRate = await getTaxRatePercent();
  const tax = Math.round((base * taxRate) / 100);
  const holdNow = STOCK_HOLDING.includes(input.status);

  const customer = await prisma.user.findFirst({
    where: { phone: input.phone, role: "CUSTOMER" },
    select: { id: true },
  });

  for (let attempt = 0; attempt < 6; attempt += 1) {
    try {
      const order = await prisma.$transaction(
        async (tx) => {
          const created = await tx.order.create({
            data: {
              code: newCode(),
              userId: customer?.id ?? null,
              name: input.name,
              phone: input.phone,
              email: input.email ?? null,
              vehicle: input.vehicle ?? null,
              notes: input.notes ?? null,
              internalNotes: input.internalNotes ?? null,
              subtotal,
              fitting,
              taxRate,
              tax,
              total: base + tax,
              status: input.status,
              stockReduced: holdNow,
              handledById: staffId,
              items: { create: items },
            },
            include: { items: true },
          });

          if (holdNow) await holdStock(tx, created.id);

          return tx.order.findUniqueOrThrow({
            where: { id: created.id },
            include: { items: true, handledBy: { select: { name: true } } },
          });
        },
        { maxWait: 15_000, timeout: 30_000 },
      );

      await audit("order.manual_created", meta, {
        userId: staffId,
        detail: {
          orderId: order.id,
          code: order.code,
          total: order.total,
          items: items.length,
          status: order.status,
        },
      });

      return toOrderDto(order);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") continue;
      throw error;
    }
  }

  throw new Error("could not allocate a unique order code");
}
