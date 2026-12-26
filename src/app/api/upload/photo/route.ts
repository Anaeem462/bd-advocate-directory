import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdvocate } from "@/lib/auth";
import { processAndStoreProfilePhoto, deleteObject } from "@/lib/storage";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { writeAuditLog } from "@/lib/audit";
import { getRequestMeta, handleApiError, jsonError, requireSameOrigin } from "@/lib/api-helpers";

export async function POST(request: Request) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;

  try {
    const session = await requireAdvocate();
    const ip = getClientIp(request);
    if (!checkRateLimit(`upload_photo:${session.userId}:${ip}`, 10, 300).allowed) {
      return jsonError("Too many uploads. Please wait.", 429);
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return jsonError("No file provided", 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await processAndStoreProfilePhoto(buffer, session.advocateProfile.id);

    const prevKey = session.advocateProfile.photoKey;
    await prisma.advocateProfile.update({
      where: { id: session.advocateProfile.id },
      data: { photoKey: stored.storageKey },
    });
    if (prevKey) {
      await deleteObject("public", prevKey);
    }

    const meta = getRequestMeta(request);
    await writeAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "PHOTO_UPLOAD",
      entityType: "AdvocateProfile",
      entityId: session.advocateProfile.id,
      diff: { sizeBytes: stored.sizeBytes, mimeType: stored.mimeType },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return NextResponse.json({
      ok: true,
      storageKey: stored.storageKey,
    });
  } catch (err) {
    if (err instanceof Error && /Only JPEG|exceeds maximum/.test(err.message)) {
      return jsonError(err.message, 400);
    }
    return handleApiError(err);
  }
}
