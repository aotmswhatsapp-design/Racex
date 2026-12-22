import type { Enquiry, EnquiryStatus } from "@prisma/client";
import { audit, type AuditMeta } from "../../lib/audit";
import { ApiError } from "../../lib/errors";
import { prisma } from "../../lib/prisma";
import type { CreateEnquiryInput, UpdateEnquiryInput } from "./enquiries.schema";

/** Everything the dashboard is allowed to know about an enquiry. */
export type EnquiryDto = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  vehicle: string | null;
  service: string;
  requirement: string | null;
  source: string | null;
  status: EnquiryStatus;
  notes: string | null;
  contactedAt: string | null;
  createdAt: string;
  updatedAt: string;
  handledBy: string | null;
};

type EnquiryRow = Enquiry & { handledBy?: { name: string } | null };

export function toEnquiryDto(row: EnquiryRow): EnquiryDto {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    vehicle: row.vehicle,
    service: row.service,
    requirement: row.requirement,
    source: row.source,
    status: row.status,
    notes: row.notes,
    contactedAt: row.contactedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    handledBy: row.handledBy?.name ?? null,
  };
}

/**
 * Written by the public form. The row is the record of the lead: the WhatsApp
 * hand-off happens on the client, so a customer who closes the tab still shows
 * up in the dashboard.
 */
export async function createEnquiry(
  input: CreateEnquiryInput,
  meta: AuditMeta,
): Promise<EnquiryDto> {
  const enquiry = await prisma.enquiry.create({
    data: {
      name: input.name,
      phone: input.phone,
      email: input.email ?? null,
      vehicle: input.vehicle ?? null,
      service: input.service,
      requirement: input.requirement ?? null,
      source: input.source ?? null,
    },
  });

  await audit("enquiry.created", meta, {
    detail: { enquiryId: enquiry.id, service: enquiry.service, source: enquiry.source },
  });

  return toEnquiryDto(enquiry);
}

export async function listEnquiries(filter: {
  status?: EnquiryStatus | undefined;
  take: number;
}): Promise<EnquiryDto[]> {
  const rows = await prisma.enquiry.findMany({
    where: filter.status ? { status: filter.status } : {},
    orderBy: { createdAt: "desc" },
    take: filter.take,
    include: { handledBy: { select: { name: true } } },
  });

  return rows.map(toEnquiryDto);
}

/**
 * Moving off NEW stamps `contactedAt` and the handler once, so the dashboard can
 * report first-response time later without another column.
 */
export async function updateEnquiry(
  id: string,
  input: UpdateEnquiryInput,
  staffId: string,
  meta: AuditMeta,
): Promise<EnquiryDto> {
  const existing = await prisma.enquiry.findUnique({ where: { id } });

  if (!existing) throw ApiError.notFound("That enquiry no longer exists.");

  const updated = await prisma.enquiry.update({
    where: { id },
    data: {
      status: input.status,
      notes: input.notes ?? existing.notes,
      handledById: staffId,
      contactedAt:
        existing.contactedAt ?? (input.status === "NEW" ? null : new Date()),
    },
    include: { handledBy: { select: { name: true } } },
  });

  await audit("enquiry.status_changed", meta, {
    userId: staffId,
    detail: { enquiryId: id, from: existing.status, to: updated.status },
  });

  return toEnquiryDto(updated);
}
