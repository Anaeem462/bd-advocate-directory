import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdvocate } from "@/lib/auth";
import { caseWriteSchema } from "@/lib/validation";
import { recordHearingUpdate } from "@/lib/cases";
import { isoToUtcDate, normalizeCaseNumber, utcDateToISO } from "@/lib/utils";
import { writeAuditLog } from "@/lib/audit";
import { getRequestMeta, handleApiError, jsonError, requireSameOrigin } from "@/lib/api-helpers";

async function loadOwnedCase(caseId: string, advocateId: string, isAdmin: boolean) {
  const existing = await prisma.case.findUnique({
    where: { id: caseId },
    include: {
      court: { select: { id: true, nameBn: true, nameEn: true } },
      caseType: { select: { id: true, code: true, nameBn: true, nameEn: true } },
      hearings: { orderBy: [{ hearingDate: "desc" }, { createdAt: "desc" }] },
    },
  });
  if (!existing) return { error: jsonError("Case not found", 404) };
  if (!isAdmin && existing.advocateId !== advocateId) {
    // Return 404/403 so one advocate can never inspect another advocate's case
    return { error: jsonError("Forbidden", 403) };
  }
  return { existing };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAdvocate();
    const { id } = await context.params;
    const res = await loadOwnedCase(id, session.advocateProfile.id, session.role === "ADMIN");
    if (res.error) return res.error;
    return NextResponse.json({ case: res.existing });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;

  try {
    const session = await requireAdvocate();
    const { id } = await context.params;
    const res = await loadOwnedCase(id, session.advocateProfile.id, session.role === "ADMIN");
    if (res.error) return res.error;
    const existing = res.existing!;

    const body = caseWriteSchema.parse(await request.json());
    const caseNumberNorm = normalizeCaseNumber(body.caseNumber);

    const prevNextISO = existing.nextDate ? utcDateToISO(existing.nextDate) : null;
    const nextDateChanged = Boolean(body.nextDate && body.nextDate !== prevNextISO && prevNextISO);

    if (nextDateChanged && body.nextDate) {
      await recordHearingUpdate({
        caseId: existing.id,
        actorUserId: session.userId,
        newNextDateISO: body.nextDate,
        newNextStage: body.nextStage,
        previousNote: null,
      });
    }

    const updated = await prisma.case.update({
      where: { id: existing.id },
      data: {
        courtId: body.courtId,
        caseTypeId: body.caseTypeId,
        caseNumber: body.caseNumber,
        caseNumberNorm,
        caseYear: body.caseYear,
        sideRepresented: body.sideRepresented,
        partyOneShortName: body.partyOneShortName,
        partyTwoShortName: body.partyTwoShortName,
        ...(!nextDateChanged
          ? {
              previousDate: body.previousDate ? isoToUtcDate(body.previousDate) : existing.previousDate,
              previousStage: body.previousStage ?? existing.previousStage,
              nextDate: body.nextDate ? isoToUtcDate(body.nextDate) : null,
              nextStage: body.nextStage,
            }
          : {}),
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
        hearings: { orderBy: [{ hearingDate: "desc" }, { createdAt: "desc" }] },
      },
    });

    const meta = getRequestMeta(request);
    await writeAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "CASE_UPDATE",
      entityType: "Case",
      entityId: updated.id,
      diff: {
        isPublic: updated.isPublic,
        nextDateChanged,
        sensitive:
          updated.involvesChild ||
          updated.isSexualOffence ||
          updated.isFamilyMatter ||
          updated.isClosedHearing,
      },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return NextResponse.json({ ok: true, case: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
