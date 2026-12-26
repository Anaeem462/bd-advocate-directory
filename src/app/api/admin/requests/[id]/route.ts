import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { getRequestMeta, handleApiError, requireSameOrigin } from "@/lib/api-helpers";

const schema = z.object({
  status: z.enum(["OPEN", "IN_REVIEW", "RESOLVED", "REJECTED"]),
  adminNote: z.string().trim().max(2000).optional().nullable(),
});

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;

  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = schema.parse(await request.json());

    const updated = await prisma.correctionRequest.update({
      where: { id },
      data: {
        status: body.status,
        adminNote: body.adminNote ?? null,
        resolvedById: body.status === "RESOLVED" || body.status === "REJECTED" ? admin.userId : null,
        resolvedAt: body.status === "RESOLVED" || body.status === "REJECTED" ? new Date() : null,
      },
    });

    const meta = getRequestMeta(request);
    await writeAuditLog({
      actorId: admin.userId,
      actorRole: admin.role,
      action: "CORRECTION_REQUEST_UPDATE",
      entityType: "CorrectionRequest",
      entityId: id,
      diff: body,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return NextResponse.json({ ok: true, request: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
