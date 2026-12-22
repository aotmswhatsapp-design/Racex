import { Prisma } from "@prisma/client";
import { audit, type AuditMeta } from "../../lib/audit";
import { prisma } from "../../lib/prisma";
import type { SettingsUpdateInput } from "./settings.schema";

export type TaxConfig = {
  enabled: boolean;
  /** Whole percent, e.g. 18. */
  ratePercent: number;
};

export type StoreProfile = {
  name: string;
  phone: string;
  email: string;
  gstin: string;
};

export type InventoryConfig = {
  /** Products at or below this counted stock are flagged as low. */
  lowStockThreshold: number;
};

export type SettingsDto = {
  tax: TaxConfig;
  store: StoreProfile;
  inventory: InventoryConfig;
};

/**
 * Values live in the `Setting` table as individual JSON keys, so a new option is
 * a new key rather than a migration. These defaults apply when a key is absent,
 * which is why a fresh database still prices GST at 18%.
 */
const DEFAULTS: SettingsDto = {
  tax: { enabled: true, ratePercent: 18 },
  store: {
    name: "Hunterz Car Accessories",
    phone: "+91 99598 95500",
    email: "hunterzvijaywada@gmail.com",
    gstin: "",
  },
  inventory: { lowStockThreshold: 5 },
};

const KEYS = [
  "tax.enabled",
  "tax.ratePercent",
  "store.name",
  "store.phone",
  "store.email",
  "store.gstin",
  "inventory.lowStockThreshold",
] as const;

function asString(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export async function getSettings(): Promise<SettingsDto> {
  const rows = await prisma.setting.findMany({ where: { key: { in: [...KEYS] } } });
  const map = new Map(rows.map((row) => [row.key, row.value]));

  return {
    tax: {
      enabled: asBoolean(map.get("tax.enabled"), DEFAULTS.tax.enabled),
      ratePercent: asNumber(map.get("tax.ratePercent"), DEFAULTS.tax.ratePercent),
    },
    store: {
      name: asString(map.get("store.name"), DEFAULTS.store.name),
      phone: asString(map.get("store.phone"), DEFAULTS.store.phone),
      email: asString(map.get("store.email"), DEFAULTS.store.email),
      gstin: asString(map.get("store.gstin"), DEFAULTS.store.gstin),
    },
    inventory: {
      lowStockThreshold: Math.max(
        1,
        Math.round(
          asNumber(
            map.get("inventory.lowStockThreshold"),
            DEFAULTS.inventory.lowStockThreshold,
          ),
        ),
      ),
    },
  };
}

/**
 * The rate actually applied to a booking: zero when GST is switched off, so the
 * order row records 0 and the cart shows no tax line.
 */
export async function getTaxRatePercent(): Promise<number> {
  const { tax } = await getSettings();

  return tax.enabled ? tax.ratePercent : 0;
}

/** What the cart needs before anyone books: the rate it should display. */
export async function getStorefrontSettings(): Promise<{ tax: TaxConfig }> {
  const { tax } = await getSettings();

  return { tax: { enabled: tax.enabled && tax.ratePercent > 0, ratePercent: tax.ratePercent } };
}

export async function updateSettings(
  input: SettingsUpdateInput,
  staffId: string,
  meta: AuditMeta,
): Promise<SettingsDto> {
  const writes: { key: string; value: Prisma.InputJsonValue }[] = [];

  if (input.tax?.enabled !== undefined) writes.push({ key: "tax.enabled", value: input.tax.enabled });
  if (input.tax?.ratePercent !== undefined) {
    writes.push({ key: "tax.ratePercent", value: input.tax.ratePercent });
  }
  if (input.store?.name !== undefined) writes.push({ key: "store.name", value: input.store.name });
  if (input.store?.phone !== undefined) writes.push({ key: "store.phone", value: input.store.phone });
  if (input.store?.email !== undefined) writes.push({ key: "store.email", value: input.store.email });
  if (input.store?.gstin !== undefined) writes.push({ key: "store.gstin", value: input.store.gstin });
  if (input.inventory?.lowStockThreshold !== undefined) {
    writes.push({
      key: "inventory.lowStockThreshold",
      value: input.inventory.lowStockThreshold,
    });
  }

  if (writes.length > 0) {
    await prisma.$transaction(
      writes.map((write) =>
        prisma.setting.upsert({
          where: { key: write.key },
          update: { value: write.value },
          create: { key: write.key, value: write.value },
        }),
      ),
    );

    await audit("settings.updated", meta, {
      userId: staffId,
      detail: { keys: writes.map((write) => write.key) },
    });
  }

  return getSettings();
}
