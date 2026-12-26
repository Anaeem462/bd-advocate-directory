import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getPrivateSignedUrl } from "@/lib/storage";
import { writeAuditLog } from "@/lib/audit";
import { getRequestMeta, handleApiError, jsonError } from "@/lib/api-helpers";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;

    const doc = await prisma.verificationDocument.findUnique({
      where: { id },
      select: { id: true, advocateId: true, storageKey: true, docType: true, mimeType: true },
    });
    if (!doc) return jsonError("Document not found", 404);

    const url = await getPrivateSignedUrl(doc.storageKey, 120);

    const meta = getRequestMeta(request);
    await writeAuditLog({
      actorId: admin.userId,
      actorRole: admin.role,
      action: "ADMIN_VIEW_VERIFICATION_DOC",
      entityType: "VerificationDocument",
      entityId: doc.id,
      diff: { advocateId: doc.advocateId, docType: doc.docType },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return NextResponse.json({ url, expiresInSeconds: 120 });
  } catch (err) {
    return handleApiError(err);
  }
}
