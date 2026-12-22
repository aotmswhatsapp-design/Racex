import type { Category } from "@prisma/client";
import { audit, type AuditMeta } from "../../lib/audit";
import { ApiError } from "../../lib/errors";
import { prisma } from "../../lib/prisma";
import type { CategoryInput, CategoryUpdateInput } from "./categories.schema";

export type CategoryDto = {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  /** How many products currently carry this category name. */
  productCount: number;
};

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "category"
  );
}

function toDto(row: Category, productCount: number): CategoryDto {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    sortOrder: row.sortOrder,
    productCount,
  };
}

/** Product counts live on the product rows, which reference categories by name. */
async function countsByName(): Promise<Map<string, number>> {
  const rows = await prisma.product.groupBy({
    by: ["category"],
    _count: { _all: true },
  });

  return new Map(
    rows
      .filter((row) => Boolean(row.category))
      .map((row) => [row.category as string, row._count._all]),
  );
}

export async function listCategories(): Promise<CategoryDto[]> {
  const [rows, counts] = await Promise.all([
    prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    countsByName(),
  ]);

  return rows.map((row) => toDto(row, counts.get(row.name) ?? 0));
}

async function uniqueSlug(name: string): Promise<string> {
  const base = slugify(name);
  const taken = await prisma.category.findMany({
    where: { slug: { startsWith: base } },
    select: { slug: true },
  });

  if (!taken.some((row) => row.slug === base)) return base;

  const used = new Set(taken.map((row) => row.slug));

  for (let suffix = 2; suffix < 200; suffix += 1) {
    const candidate = `${base}-${suffix}`;
    if (!used.has(candidate)) return candidate;
  }

  return `${base}-${Date.now().toString(36)}`;
}

/**
 * Registers a category name that a product is about to use.
 *
 * The admin form offers the managed list, but the API stays forgiving: typing a
 * new category on a product should create it rather than fail the save. A lost
 * race with another request is not an error — the name exists either way.
 */
export async function ensureCategory(name: string): Promise<void> {
  const trimmed = name.trim();
  if (!trimmed) return;

  const existing = await prisma.category.findUnique({ where: { name: trimmed } });
  if (existing) return;

  try {
    await prisma.category.create({
      data: { name: trimmed, slug: await uniqueSlug(trimmed) },
    });
  } catch (error) {
    if ((error as { code?: string }).code !== "P2002") throw error;
  }
}

export async function createCategory(input: CategoryInput): Promise<CategoryDto> {
  const clash = await prisma.category.findFirst({
    where: { name: { equals: input.name, mode: "insensitive" } },
  });

  if (clash) throw ApiError.conflict("CATEGORY_EXISTS", `“${clash.name}” is already a category.`);

  const category = await prisma.category.create({
    data: { name: input.name, slug: await uniqueSlug(input.name), sortOrder: input.sortOrder },
  });

  return toDto(category, 0);
}

/**
 * The slug never changes on rename: `/shop?category=<slug>` links and anything
 * bookmarked must keep working. Products carrying the old name are re-pointed in
 * the same transaction so no product is left in a category that no longer exists.
 */
export async function updateCategory(
  id: string,
  input: CategoryUpdateInput,
  staffId: string,
  meta: AuditMeta,
): Promise<CategoryDto> {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound("That category no longer exists.");

  if (input.name && input.name.toLowerCase() !== existing.name.toLowerCase()) {
    const clash = await prisma.category.findFirst({
      where: { name: { equals: input.name, mode: "insensitive" }, NOT: { id } },
    });

    if (clash) throw ApiError.conflict("CATEGORY_EXISTS", `“${clash.name}” is already a category.`);
  }

  const category = await prisma.$transaction(async (tx) => {
    const updated = await tx.category.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      },
    });

    if (input.name !== undefined && input.name !== existing.name) {
      await tx.product.updateMany({
        where: { category: existing.name },
        data: { category: input.name },
      });
    }

    return updated;
  });

  const counts = await countsByName();

  await audit("category.updated", meta, {
    userId: staffId,
    detail: { categoryId: id, from: existing.name, to: category.name },
  });

  return toDto(category, counts.get(category.name) ?? 0);
}

/**
 * Refuses while products still point at the name. Deleting a category is a
 * vocabulary change; silently un-categorising a shelf of products is not.
 */
export async function deleteCategory(id: string, staffId: string, meta: AuditMeta): Promise<void> {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound("That category no longer exists.");

  const inUse = await prisma.product.count({ where: { category: existing.name } });

  if (inUse > 0) {
    throw ApiError.conflict(
      "CATEGORY_IN_USE",
      `${inUse} product${inUse === 1 ? "" : "s"} still use “${existing.name}”. Move them to another category first.`,
    );
  }

  await prisma.category.delete({ where: { id } });

  await audit("category.deleted", meta, {
    userId: staffId,
    detail: { categoryId: id, name: existing.name },
  });
}
