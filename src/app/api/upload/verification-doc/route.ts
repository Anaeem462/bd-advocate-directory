import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdvocate } from "@/lib/auth";
import { validateAndStoreVerificationDoc } from "@/lib/storage";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { writeAuditLog } from "@/lib/audit";
import { getRequestMeta, handleApiError, jsonError, requireSameOrigin } from "@/lib/api-helpers";

const docTypeSchema = z.enum(["BAR_COUNCIL_CERT", "NID_COPY", "OTHER"]);

export async function POST(request: Request) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;

  try {
    const session = await requireAdvocate();
    const ip = getClientIp(request);
    if (!checkRateLimit(`upload_doc:${session.userId}:${ip}`, 10, 300).allowed) {
      return jsonError("Too many uploads. Please wait.", 429);
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const rawDocType = String(formData.get("docType") ?? "BAR_COUNCIL_CERT");
    const docType = docTypeSchema.parse(rawDocType);

    if (!(file instanceof File)) {
      return jsonError("No document file provided", 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await validateAndStoreVerificationDoc(buffer, session.advocateProfile.id);

    const doc = await prisma.verificationDocument.create({
      data: {
        advocateId: session.advocateProfile.id,
        docType,
        storageKey: stored.storageKey,
        originalName: file.name.slice(0, 200),
        mimeType: stored.mimeType,
        sizeBytes: stored.sizeBytes,
      },
      select: {
        id: true,
        docType: true,
        mimeType: true,
        sizeBytes: true,
        uploadedAt: true,
      },
    });

    const meta = getRequestMeta(request);
    await writeAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "VERIFICATION_DOC_UPLOAD",
      entityType: "VerificationDocument",
      entityId: doc.id,
      diff: { docType, mimeType: stored.mimeType, sizeBytes: stored.sizeBytes },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return NextResponse.json({ ok: true, document: doc }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && /Only PDF|exceeds maximum/.test(err.message)) {
      return jsonError(err.message, 400);
    }
    return handleApiError(err);
  }
}
