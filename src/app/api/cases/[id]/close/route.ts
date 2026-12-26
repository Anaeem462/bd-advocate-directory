import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdvocate } from "@/lib/auth";
import { caseCloseSchema } from "@/lib/validation";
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

    const body = caseCloseSchema.parse(await request.json());
    const updated = await prisma.case.update({
      where: { id: existing.id },
      data: {
        status: "CLOSED",
        outcome: body.outcome,
        outcomeNote: body.outcomeNote,
        closedAt: new Date(),
      },
    });

    const meta = getRequestMeta(request);
    await writeAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "CASE_CLOSE",
      entityType: "Case",
      entityId: updated.id,
      diff: { outcome: body.outcome },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return NextResponse.json({ ok: true, case: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
