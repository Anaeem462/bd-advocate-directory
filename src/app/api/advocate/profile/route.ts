import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/db";
import { requireAuth, requireAdvocate } from "@/lib/auth";
import { advocateProfileUpdateSchema, advocateRegistrationSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import { writeAuditLog } from "@/lib/audit";
import { getRequestMeta, handleApiError, jsonError, requireSameOrigin } from "@/lib/api-helpers";

export async function GET() {
  try {
    const session = await requireAdvocate();
    const profile = await prisma.advocateProfile.findUniqueOrThrow({
      where: { id: session.advocateProfile.id },
      include: {
        user: { select: { mobile: true, role: true, status: true } },
        courts: { select: { courtId: true } },
        expertiseAreas: { select: { expertiseAreaId: true } },
        verificationDocuments: {
          select: {
            id: true,
            docType: true,
            originalName: true,
            mimeType: true,
            sizeBytes: true,
            uploadedAt: true,
            reviewNote: true,
          },
          orderBy: { uploadedAt: "desc" },
        },
      },
    });
    return NextResponse.json({ profile });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;
  try {
    const session = await requireAuth();
    if (session.advocateProfile) {
      return jsonError("Advocate profile already exists", 409);
    }

    const body = advocateRegistrationSchema.parse(await request.json());
    const baseSlug = slugify(body.fullNameEn) || "advocate";
    const slug = `${baseSlug}-${crypto.randomBytes(3).toString("hex")}`;

    const profile = await prisma.$transaction(async (tx) => {
      const created = await tx.advocateProfile.create({
        data: {
          userId: session.userId,
          slug,
          verificationStatus: "PENDING", // Always PENDING until Admin verifies
          fullNameBn: body.fullNameBn,
          fullNameEn: body.fullNameEn,
          email: body.email,
          isEmailPublic: body.isEmailPublic,
          isMobilePublic: body.isMobilePublic,
          homeAddress: body.homeAddress,
          isHomeAddressPublic: body.isHomeAddressPublic,
          chamberAddress: body.chamberAddress,
          chamberLat: body.chamberLat ?? null,
          chamberLng: body.chamberLng ?? null,
          barCouncilEnrolmentNo: body.barCouncilEnrolmentNo,
          barAssociationName: body.barAssociationName,
          yearsOfPractice: body.yearsOfPractice,
          languages: body.languages,
          bioBn: body.bioBn,
          bioEn: body.bioEn,
          smsRemindersEnabled: body.smsRemindersEnabled,
        },
      });

      if (body.courtIds.length > 0) {
        await tx.advocateCourt.createMany({
          data: body.courtIds.map((courtId) => ({ advocateId: created.id, courtId })),
          skipDuplicates: true,
        });
      }
      if (body.expertiseAreaIds.length > 0) {
        await tx.advocateExpertise.createMany({
          data: body.expertiseAreaIds.map((expertiseAreaId) => ({
            advocateId: created.id,
            expertiseAreaId,
          })),
          skipDuplicates: true,
        });
      }

      return created;
    });

    const meta = getRequestMeta(request);
    await writeAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "ADVOCATE_PROFILE_CREATE",
      entityType: "AdvocateProfile",
      entityId: profile.id,
      diff: { fullNameEn: profile.fullNameEn, verificationStatus: "PENDING" },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return NextResponse.json({ ok: true, profile }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(request: Request) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;
  try {
    const session = await requireAdvocate();
    const body = advocateProfileUpdateSchema.parse(await request.json());

    // Note: intentionally excludes verificationStatus, verifiedAt, and barCouncilEnrolmentNo
    // so advocates cannot self-verify or silently alter verified enrolment credentials.
    const updated = await prisma.$transaction(async (tx) => {
      const p = await tx.advocateProfile.update({
        where: { id: session.advocateProfile.id },
        data: {
          fullNameBn: body.fullNameBn,
          fullNameEn: body.fullNameEn,
          email: body.email,
          isEmailPublic: body.isEmailPublic,
          isMobilePublic: body.isMobilePublic,
          homeAddress: body.homeAddress,
          isHomeAddressPublic: body.isHomeAddressPublic,
          chamberAddress: body.chamberAddress,
          chamberLat: body.chamberLat ?? null,
          chamberLng: body.chamberLng ?? null,
          barAssociationName: body.barAssociationName,
          yearsOfPractice: body.yearsOfPractice,
          languages: body.languages,
          bioBn: body.bioBn,
          bioEn: body.bioEn,
          smsRemindersEnabled: body.smsRemindersEnabled,
        },
      });

      await tx.advocateCourt.deleteMany({ where: { advocateId: p.id } });
      if (body.courtIds.length > 0) {
        await tx.advocateCourt.createMany({
          data: body.courtIds.map((courtId) => ({ advocateId: p.id, courtId })),
          skipDuplicates: true,
        });
      }

      await tx.advocateExpertise.deleteMany({ where: { advocateId: p.id } });
      if (body.expertiseAreaIds.length > 0) {
        await tx.advocateExpertise.createMany({
          data: body.expertiseAreaIds.map((expertiseAreaId) => ({
            advocateId: p.id,
            expertiseAreaId,
          })),
          skipDuplicates: true,
        });
      }

      return p;
    });

    const meta = getRequestMeta(request);
    await writeAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "ADVOCATE_PROFILE_UPDATE",
      entityType: "AdvocateProfile",
      entityId: updated.id,
      diff: { isHomeAddressPublic: updated.isHomeAddressPublic, smsRemindersEnabled: updated.smsRemindersEnabled },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return NextResponse.json({ ok: true, profile: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
