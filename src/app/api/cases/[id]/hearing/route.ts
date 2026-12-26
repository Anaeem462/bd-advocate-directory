import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdvocate } from "@/lib/auth";
import { hearingUpdateSchema } from "@/lib/validation";
import { recordHearingUpdate } from "@/lib/cases";
import { writeAuditLog } from "@/lib/audit";
import { getRequestMeta, handleApiError, jsonError, requireSameOrigin } from "@/lib/api-helpers";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;

  try {
    const session = await requireAdvocate();
    const { id } = await context.params;
    const existing = await prisma.case.findUnique({
      where: { id },
      select: { id: true, advocateId: true },
    });
    if (!existing) return jsonError("Case not found", 404);
    if (session.role !== "ADMIN" && existing.advocateId !== session.advocateProfile.id) {
      return jsonError("Forbidden", 403);
    }

    const body = hearingUpdateSchema.parse(await request.json());
    const updated = await recordHearingUpdate({
      caseId: existing.id,
      actorUserId: session.userId,
      newNextDateISO: body.nextDate,
      newNextStage: body.nextStage,
      previousNote: body.previousNote,
    });

    const meta = getRequestMeta(request);
    await writeAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "CASE_HEARING_UPDATE",
      entityType: "Case",
      entityId: updated.id,
      diff: { newNextDate: body.nextDate, newNextStage: body.nextStage },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return NextResponse.json({ ok: true, case: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
