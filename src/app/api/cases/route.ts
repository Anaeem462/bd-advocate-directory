import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdvocate } from "@/lib/auth";
import { caseWriteSchema } from "@/lib/validation";
import { findDuplicateCaseMatch, withSerialNumbers } from "@/lib/cases";
import { isoToUtcDate, normalizeCaseNumber } from "@/lib/utils";
import { writeAuditLog } from "@/lib/audit";
import { getRequestMeta, handleApiError, requireSameOrigin } from "@/lib/api-helpers";

export async function GET(request: Request) {
  try {
    const session = await requireAdvocate();
    const { searchParams } = new URL(request.url);

    const date = searchParams.get("date")?.trim() || "";
    const from = searchParams.get("from")?.trim() || "";
    const to = searchParams.get("to")?.trim() || "";
    const party = searchParams.get("party")?.trim() || "";
    const caseTypeId = searchParams.get("caseTypeId") || "";
    const caseNumber = searchParams.get("caseNumber")?.trim() || "";
    const caseYear = Number(searchParams.get("caseYear") || 0);
    const courtId = searchParams.get("courtId") || "";
    const status = searchParams.get("status") || "";
    const archived = searchParams.get("archived") === "true";

    // Strict owner scoping: an advocate can ONLY ever query their own cases.
    const filters: Prisma.CaseWhereInput[] = [
      { advocateId: session.advocateProfile.id },
      archived ? { archivedAt: { not: null } } : { archivedAt: null },
    ];

    if (status === "OPEN" || status === "CLOSED") {
      filters.push({ status });
    }
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      filters.push({ nextDate: isoToUtcDate(date) });
    } else if (
      (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) ||
      (to && /^\d{4}-\d{2}-\d{2}$/.test(to))
    ) {
      filters.push({
        nextDate: {
          ...(from && /^\d{4}-\d{2}-\d{2}$/.test(from) ? { gte: isoToUtcDate(from) } : {}),
          ...(to && /^\d{4}-\d{2}-\d{2}$/.test(to) ? { lte: isoToUtcDate(to) } : {}),
        },
      });
    }
    if (party) {
      filters.push({
        OR: [
          { partyOneShortName: { contains: party, mode: "insensitive" } },
          { partyTwoShortName: { contains: party, mode: "insensitive" } },
        ],
      });
    }
    if (caseTypeId) filters.push({ caseTypeId });
    if (courtId) filters.push({ courtId });
    if (caseYear >= 1947 && caseYear <= 2100) filters.push({ caseYear });
    if (caseNumber) {
      filters.push({
        caseNumberNorm: { contains: normalizeCaseNumber(caseNumber), mode: "insensitive" },
      });
    }

    const rows = await prisma.case.findMany({
      where: { AND: filters },
      include: {
        court: { select: { id: true, nameBn: true, nameEn: true, courtType: true } },
        caseType: { select: { id: true, code: true, nameBn: true, nameEn: true } },
        _count: { select: { hearings: true } },
      },
      orderBy: [{ nextDate: "asc" }, { createdAt: "desc" }],
    });

    const items = date ? withSerialNumbers(rows) : rows;
    return NextResponse.json({ items, total: items.length });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;

  try {
    const session = await requireAdvocate();
    const body = caseWriteSchema.parse(await request.json());
    const caseNumberNorm = normalizeCaseNumber(body.caseNumber);

    const dup = await findDuplicateCaseMatch(prisma, {
      advocateId: session.advocateProfile.id,
      courtId: body.courtId,
      caseTypeId: body.caseTypeId,
      caseNumberNorm,
      caseYear: body.caseYear,
    });

    const created = await prisma.$transaction(async (tx) => {
      const c = await tx.case.create({
        data: {
          advocateId: session.advocateProfile.id,
          courtId: body.courtId,
          caseTypeId: body.caseTypeId,
          caseNumber: body.caseNumber,
          caseNumberNorm,
          caseYear: body.caseYear,
          sideRepresented: body.sideRepresented,
          partyOneShortName: body.partyOneShortName,
          partyTwoShortName: body.partyTwoShortName,
          previousDate: body.previousDate ? isoToUtcDate(body.previousDate) : null,
          previousStage: body.previousStage,
          nextDate: body.nextDate ? isoToUtcDate(body.nextDate) : null,
          nextStage: body.nextStage,
          privateNotes: body.privateNotes,
          isPublic: body.isPublic,
          involvesChild: body.involvesChild,
          isSexualOffence: body.isSexualOffence,
          isFamilyMatter: body.isFamilyMatter,
          isClosedHearing: body.isClosedHearing,
        },
        include: {
          court: { select: { id: true, nameBn: true, nameEn: true } },
          caseType: { select: { id: true, code: true, nameBn: true, nameEn: true } },
        },
      });

      if (body.previousDate) {
        await tx.caseHearing.create({
          data: {
            caseId: c.id,
            hearingDate: isoToUtcDate(body.previousDate),
            stage: body.previousStage,
            createdById: session.userId,
          },
        });
      }

      return c;
    });

    const meta = getRequestMeta(request);
    await writeAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "CASE_CREATE",
      entityType: "Case",
      entityId: created.id,
      diff: { caseNumber: created.caseNumber, caseYear: created.caseYear, isPublic: created.isPublic },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return NextResponse.json(
      { ok: true, case: created, warningDuplicate: dup ? dup : null },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
