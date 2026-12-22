import { Prisma } from "@prisma/client";
import { ApiError } from "../../lib/errors";
import { prisma } from "../../lib/prisma";
import { toEnquiryDto, type EnquiryDto } from "../enquiries/enquiries.service";
import { toOrderDto, type OrderDto } from "../orders/orders.service";

/**
 * The customer directory is read-only and built from activity, not accounts:
 * the shop knows people through the bookings and enquiries they leave, and most
 * of them never create a password. Rows are keyed by *national* phone digits so
 * `+91 93814 14268`, `919381414268` and `9381414268` collapse onto one person,
 * and a walk-in row (id `guest-<digits>`) is absorbed by the account row as
 * soon as one exists for that number. An account with no usable phone still
 * gets its own row keyed by user id.
 */
export type CustomerDto = {
  id: string;
  name: string;
  /** Empty for walk-in rows that never left an email. */
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  /** False for walk-in rows: no account was ever created for this number. */
  hasAccount: boolean;
  isActive: boolean;
  emailVerifiedAt: string | null;
  /** For walk-ins this is the first time they contacted the shop. */
  createdAt: string;
  lastLoginAt: string | null;
  /** Non-cancelled bookings matched to this customer. */
  orderCount: number;
  /** Paise across those bookings. */
  lifetimeValue: number;
  lastOrderAt: string | null;
  enquiryCount: number;
};

export type CustomerListResult = {
  customers: CustomerDto[];
  total: number;
  page: number;
  perPage: number;
};

export type CustomerStats = {
  orders: number;
  cancelled: number;
  completed: number;
  /** Paise, excluding cancelled. */
  lifetimeValue: number;
  enquiries: number;
  firstOrderAt: string | null;
  lastOrderAt: string | null;
};

export type CustomerDetail = {
  customer: Omit<CustomerDto, "orderCount" | "lifetimeValue" | "lastOrderAt" | "enquiryCount">;
  stats: CustomerStats;
  orders: OrderDto[];
  enquiries: EnquiryDto[];
};

const CUSTOMER_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  avatarUrl: true,
  isActive: true,
  emailVerifiedAt: true,
  createdAt: true,
  lastLoginAt: true,
} satisfies Prisma.UserSelect;

/** Walk-in rows carry this prefix in their id: `guest-9381414268`. */
export const GUEST_PREFIX = "guest-";

/**
 * Last ten digits, so every way a number gets typed (`+91 93814 14268`,
 * `919381414268`, `09381414268`) lands on the same key. Numbers shorter than
 * that are kept as typed; empty input has no key at all.
 */
export function normalizePhone(raw: string | null | undefined): string | null {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (!digits) return null;
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function toIso(value: Date | null): string | null {
  return value?.toISOString() ?? null;
}

type Bucket = {
  id: string;
  hasAccount: boolean;
  name: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  isActive: boolean;
  emailVerifiedAt: string | null;
  lastLoginAt: string | null;
  createdAt: Date;
  /** When the name/email/phone below were last observed on activity. */
  seenAt: Date;
  /** Newest booking, enquiry or account event; list order follows it. */
  activityAt: Date;
  orderCount: number;
  lifetimeValue: number;
  lastOrderAt: Date | null;
  enquiryCount: number;
};

/**
 * The directory merges three sources, so it is assembled in memory: Prisma
 * cannot normalise a phone before comparing it. The shop deals in hundreds of
 * rows, which one pass each over bookings and enquiries handles comfortably.
 */
export async function listCustomers(filter: {
  q?: string | undefined;
  page: number;
  perPage: number;
}): Promise<CustomerListResult> {
  const [users, orders, enquiries] = await Promise.all([
    prisma.user.findMany({ where: { role: "CUSTOMER" }, select: CUSTOMER_SELECT }),
    prisma.order.findMany({
      select: {
        userId: true,
        name: true,
        phone: true,
        email: true,
        total: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.enquiry.findMany({ select: { name: true, phone: true, email: true, createdAt: true } }),
  ]);

  const buckets = new Map<string, Bucket>();

  for (const user of users) {
    const digits = normalizePhone(user.phone);
    // two accounts can share a phone; the second keeps a user-id key instead of
    // overwriting the first
    let key = digits ? `tel:${digits}` : `user:${user.id}`;
    if (buckets.has(key)) key = `user:${user.id}`;

    buckets.set(key, {
      id: user.id,
      hasAccount: true,
      name: user.name,
      email: user.email,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      isActive: user.isActive,
      emailVerifiedAt: toIso(user.emailVerifiedAt),
      lastLoginAt: toIso(user.lastLoginAt),
      createdAt: user.createdAt,
      seenAt: user.createdAt,
      activityAt: user.createdAt,
      orderCount: 0,
      lifetimeValue: 0,
      lastOrderAt: null,
      enquiryCount: 0,
    });
  }

  for (const order of orders) {
    const digits = normalizePhone(order.phone);
    if (!digits) continue;

    const key = `tel:${digits}`;
    let bucket = buckets.get(key);

    if (!bucket) {
      bucket = {
        id: `${GUEST_PREFIX}${digits}`,
        hasAccount: false,
        name: order.name,
        email: order.email ?? "",
        phone: order.phone,
        avatarUrl: null,
        isActive: true,
        emailVerifiedAt: null,
        lastLoginAt: null,
        createdAt: order.createdAt,
        seenAt: order.createdAt,
        activityAt: order.createdAt,
        orderCount: 0,
        lifetimeValue: 0,
        lastOrderAt: null,
        enquiryCount: 0,
      };
      buckets.set(key, bucket);
    }

    // the newest booking carries the freshest name and phone format
    if (order.createdAt > bucket.seenAt) {
      bucket.seenAt = order.createdAt;
      bucket.name = order.name;
      bucket.phone = order.phone;
      if (order.email) bucket.email = order.email;
    }
    if (order.createdAt > bucket.activityAt) bucket.activityAt = order.createdAt;
    // a walk-in is "known since" their first contact; an account keeps its join date
    if (!bucket.hasAccount && order.createdAt < bucket.createdAt) bucket.createdAt = order.createdAt;

    if (order.status !== "CANCELLED") {
      bucket.orderCount += 1;
      bucket.lifetimeValue += order.total;
      if (!bucket.lastOrderAt || order.createdAt > bucket.lastOrderAt) {
        bucket.lastOrderAt = order.createdAt;
      }
    }
  }

  for (const enquiry of enquiries) {
    const digits = normalizePhone(enquiry.phone);
    if (!digits) continue;

    const key = `tel:${digits}`;
    let bucket = buckets.get(key);

    if (!bucket) {
      bucket = {
        id: `${GUEST_PREFIX}${digits}`,
        hasAccount: false,
        name: enquiry.name,
        email: enquiry.email ?? "",
        phone: enquiry.phone,
        avatarUrl: null,
        isActive: true,
        emailVerifiedAt: null,
        lastLoginAt: null,
        createdAt: enquiry.createdAt,
        seenAt: enquiry.createdAt,
        activityAt: enquiry.createdAt,
        orderCount: 0,
        lifetimeValue: 0,
        lastOrderAt: null,
        enquiryCount: 0,
      };
      buckets.set(key, bucket);
    }

    if (enquiry.createdAt > bucket.seenAt) {
      bucket.seenAt = enquiry.createdAt;
      bucket.name = enquiry.name;
      bucket.phone = enquiry.phone;
      if (enquiry.email) bucket.email = enquiry.email;
    }
    if (enquiry.createdAt > bucket.activityAt) bucket.activityAt = enquiry.createdAt;
    if (!bucket.hasAccount && enquiry.createdAt < bucket.createdAt) {
      bucket.createdAt = enquiry.createdAt;
    }

    bucket.enquiryCount += 1;
  }

  const needle = filter.q?.trim().toLowerCase() ?? "";
  // a pasted `+91 93814 14268` has to match the stored national digits
  const digitsNeedle = normalizePhone(needle) ?? "";

  const rows = [...buckets.values()].filter((row) => {
    if (!needle) return true;
    if (row.name.toLowerCase().includes(needle)) return true;
    if (row.email.toLowerCase().includes(needle)) return true;
    if (row.phone?.toLowerCase().includes(needle)) return true;

    const digits = normalizePhone(row.phone);
    return Boolean(digits && digitsNeedle.length >= 3 && digits.includes(digitsNeedle));
  });

  rows.sort(
    (a, b) => b.activityAt.getTime() - a.activityAt.getTime() || a.name.localeCompare(b.name),
  );

  const start = (filter.page - 1) * filter.perPage;
  const customers = rows.slice(start, start + filter.perPage).map(
    (row): CustomerDto => ({
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      avatarUrl: row.avatarUrl,
      hasAccount: row.hasAccount,
      isActive: row.isActive,
      emailVerifiedAt: row.emailVerifiedAt,
      createdAt: row.createdAt.toISOString(),
      lastLoginAt: row.lastLoginAt,
      orderCount: row.orderCount,
      lifetimeValue: row.lifetimeValue,
      lastOrderAt: toIso(row.lastOrderAt),
      enquiryCount: row.enquiryCount,
    }),
  );

  return { customers, total: rows.length, page: filter.page, perPage: filter.perPage };
}

/**
 * `id` is either an account uuid or a walk-in key (`guest-<digits>`). Bookings
 * and enquiries are matched by account id *or* normalised phone, so a booking
 * placed before the account existed still belongs to the profile.
 */
export async function getCustomer(id: string): Promise<CustomerDetail> {
  const guestDigits = id.startsWith(GUEST_PREFIX) ? id.slice(GUEST_PREFIX.length) : null;
  const user = guestDigits
    ? null
    : await prisma.user.findFirst({ where: { id, role: "CUSTOMER" }, select: CUSTOMER_SELECT });

  if (!guestDigits && !user) throw ApiError.notFound("That customer no longer exists.");

  const phone = guestDigits ?? normalizePhone(user?.phone);
  const userId = user?.id ?? null;

  // ids first: rows were typed with and without `+91`, and SQL cannot match on
  // normalised digits, so the comparison happens here
  const [orderKeys, enquiryKeys] = await Promise.all([
    prisma.order.findMany({ select: { id: true, userId: true, phone: true } }),
    phone ? prisma.enquiry.findMany({ select: { id: true, phone: true } }) : Promise.resolve([]),
  ]);

  const orderIds = orderKeys
    .filter(
      (row) =>
        (userId !== null && row.userId === userId) ||
        (phone !== null && normalizePhone(row.phone) === phone),
    )
    .map((row) => row.id);

  const enquiryIds = phone
    ? enquiryKeys.filter((row) => normalizePhone(row.phone) === phone).map((row) => row.id)
    : [];

  const [orderRows, enquiryRows] = await Promise.all([
    orderIds.length
      ? prisma.order.findMany({
          where: { id: { in: orderIds } },
          orderBy: { createdAt: "desc" },
          include: { items: true, handledBy: { select: { name: true } } },
        })
      : Promise.resolve([]),
    enquiryIds.length
      ? prisma.enquiry.findMany({
          where: { id: { in: enquiryIds } },
          orderBy: { createdAt: "desc" },
          take: 25,
          include: { handledBy: { select: { name: true } } },
        })
      : Promise.resolve([]),
  ]);

  const active = orderRows.filter((order) => order.status !== "CANCELLED");
  const completed = orderRows.filter((order) => order.status === "COMPLETED");
  const cancelled = orderRows.filter((order) => order.status === "CANCELLED");

  const first = orderRows[orderRows.length - 1]?.createdAt ?? null;
  const last = orderRows[0]?.createdAt ?? null;

  const latestOrder = orderRows[0] ?? null;
  const latestEnquiry = enquiryRows[0] ?? null;
  const firstSeen =
    [orderRows[orderRows.length - 1]?.createdAt, enquiryRows[enquiryRows.length - 1]?.createdAt]
      .filter((value): value is Date => value instanceof Date)
      .sort((a, b) => a.getTime() - b.getTime())[0] ?? new Date();

  const customer: CustomerDetail["customer"] = user
    ? {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        hasAccount: true,
        isActive: user.isActive,
        emailVerifiedAt: toIso(user.emailVerifiedAt),
        createdAt: user.createdAt.toISOString(),
        lastLoginAt: toIso(user.lastLoginAt),
      }
    : {
        id,
        name: latestOrder?.name ?? latestEnquiry?.name ?? "Walk-in customer",
        email: latestOrder?.email ?? latestEnquiry?.email ?? "",
        phone: latestOrder?.phone ?? latestEnquiry?.phone ?? null,
        avatarUrl: null,
        hasAccount: false,
        isActive: true,
        emailVerifiedAt: null,
        createdAt: firstSeen.toISOString(),
        lastLoginAt: null,
      };

  return {
    customer,
    stats: {
      orders: active.length,
      cancelled: cancelled.length,
      completed: completed.length,
      lifetimeValue: active.reduce((sum, order) => sum + order.total, 0),
      enquiries: enquiryRows.length,
      firstOrderAt: toIso(first),
      lastOrderAt: toIso(last),
    },
    orders: orderRows.map(toOrderDto),
    enquiries: enquiryRows.map(toEnquiryDto),
  };
}
