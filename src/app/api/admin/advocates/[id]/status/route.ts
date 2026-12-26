import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { getRequestMeta, handleApiError, jsonError, requireSameOrigin } from "@/lib/api-helpers";

const schema = z.object({
  verificationStatus: z.enum(["PENDING", "VERIFIED", "REJECTED", "SUSPENDED"]),
  statusNote: z.string().trim().max(1000).optional().nullable(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;

  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = schema.parse(await request.json());

    const existing = await prisma.advocateProfile.findUnique({
      where: { id },
      select: { id: true, userId: true, verificationStatus: true },
    });
    if (!existing) return jsonError("Advocate profile not found", 404);

    const updated = await prisma.$transaction(async (tx) => {
      const p = await tx.advocateProfile.update({
        where: { id },
        data: {
          verificationStatus: body.verificationStatus,
          statusNote: body.statusNote ?? null,
          ...(body.verificationStatus === "VERIFIED"
            ? { verifiedAt: new Date(), verifiedById: admin.userId }
            : {}),
        },
      });

      await tx.user.update({
        where: { id: existing.userId },
        data: {
          status: body.verificationStatus === "SUSPENDED" ? "SUSPENDED" : "ACTIVE",
        },
      });

      if (body.verificationStatus === "SUSPENDED") {
        await tx.session.deleteMany({ where: { userId: existing.userId } });
      }

      await tx.notification.create({
        data: {
          userId: existing.userId,
          type: "VERIFICATION_UPDATE",
          titleBn:
            body.verificationStatus === "VERIFIED"
              ? "প্রোফাইল যাচাইকৃত হয়েছে"
              : body.verificationStatus === "SUSPENDED"
              ? "অ্যাকাউন্ট স্থগিত করা হয়েছে"
              : "প্রোফাইল স্ট্যাটাস হালনাগাদ হয়েছে",
          titleEn: `Profile status updated: ${body.verificationStatus}`,
          bodyBn:
            body.statusNote ||
            (body.verificationStatus === "VERIFIED"
              ? "অ্যাডমিন আপনার বার কাউন্সিল তথ্য যাচাই করেছেন। এখন আপনার প্রোফাইল ডিরেক্টরিতে দেখা যাবে।"
              : `বর্তমান অবস্থা: ${body.verificationStatus}`),
          bodyEn:
            body.statusNote ||
            (body.verificationStatus === "VERIFIED"
              ? "Your enrolment details have been verified. Your profile is now live in the directory."
              : `Your profile status is now ${body.verificationStatus}.`),
          linkUrl: "/dashboard/profile",
        },
      });

      return p;
    });

    const meta = getRequestMeta(request);
    await writeAuditLog({
      actorId: admin.userId,
      actorRole: admin.role,
      action: `ADVOCATE_STATUS_${body.verificationStatus}`,
      entityType: "AdvocateProfile",
      entityId: id,
      diff: { from: existing.verificationStatus, to: body.verificationStatus, statusNote: body.statusNote },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return NextResponse.json({ ok: true, profile: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
