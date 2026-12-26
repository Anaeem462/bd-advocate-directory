import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdvocate } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { getRequestMeta, handleApiError, jsonError, requireSameOrigin } from "@/lib/api-helpers";

const schema = z.object({
  archived: z.boolean(),
});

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

    const body = schema.parse(await request.json());
    const updated = await prisma.case.update({
      where: { id: existing.id },
      data: { archivedAt: body.archived ? new Date() : null },
    });

    const meta = getRequestMeta(request);
    await writeAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: body.archived ? "CASE_ARCHIVE" : "CASE_RESTORE",
      entityType: "Case",
      entityId: updated.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return NextResponse.json({ ok: true, case: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
