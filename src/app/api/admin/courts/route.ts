import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { courtWriteSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import { writeAuditLog } from "@/lib/audit";
import { getRequestMeta, handleApiError, requireSameOrigin } from "@/lib/api-helpers";

export async function POST(request: Request) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;

  try {
    const admin = await requireAdmin();
    const body = courtWriteSchema.parse(await request.json());
    const base = slugify(body.nameEn) || "court";
    const slug = `${base}-${crypto.randomBytes(2).toString("hex")}`;

    const court = await prisma.court.create({
      data: {
        districtId: body.districtId,
        parentCourtId: body.parentCourtId,
        slug,
        nameBn: body.nameBn,
        nameEn: body.nameEn,
        courtType: body.courtType,
        designation: body.designation,
        unitNumber: body.unitNumber,
        address: body.address,
        latitude: body.latitude ?? null,
        longitude: body.longitude ?? null,
        phone: body.phone,
        email: body.email,
        officialLinks: body.officialLinks,
        source: body.source,
        lastUpdatedAt: new Date(),
        isActive: body.isActive,
      },
    });

    const meta = getRequestMeta(request);
    await writeAuditLog({
      actorId: admin.userId,
      actorRole: admin.role,
      action: "COURT_CREATE",
      entityType: "Court",
      entityId: court.id,
      diff: {
        nameEn: court.nameEn,
        courtType: court.courtType,
        unitNumber: court.unitNumber,
        source: court.source,
      },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return NextResponse.json({ ok: true, court }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(request: Request) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;

  try {
    const admin = await requireAdmin();
    const raw = await request.json();
    const id = z.string().uuid().parse(raw?.id);
    const body = courtWriteSchema.parse(raw);

    const court = await prisma.court.update({
      where: { id },
      data: {
        districtId: body.districtId,
        parentCourtId: body.parentCourtId === id ? null : body.parentCourtId,
        nameBn: body.nameBn,
        nameEn: body.nameEn,
        courtType: body.courtType,
        designation: body.designation,
        unitNumber: body.unitNumber,
        address: body.address,
        latitude: body.latitude ?? null,
        longitude: body.longitude ?? null,
        phone: body.phone,
        email: body.email,
        officialLinks: body.officialLinks,
        source: body.source,
        lastUpdatedAt: new Date(),
        isActive: body.isActive,
      },
    });

    const meta = getRequestMeta(request);
    await writeAuditLog({
      actorId: admin.userId,
      actorRole: admin.role,
      action: "COURT_UPDATE",
      entityType: "Court",
      entityId: court.id,
      diff: {
        nameEn: court.nameEn,
        courtType: court.courtType,
        unitNumber: court.unitNumber,
        isActive: court.isActive,
        source: court.source,
      },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return NextResponse.json({ ok: true, court });
  } catch (err) {
    return handleApiError(err);
  }
}

const toggleSchema = z.object({
  id: z.string().uuid(),
  isActive: z.boolean(),
});

export async function PATCH(request: Request) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;

  try {
    const admin = await requireAdmin();
    const body = toggleSchema.parse(await request.json());

    const court = await prisma.court.update({
      where: { id: body.id },
      data: { isActive: body.isActive, lastUpdatedAt: new Date() },
    });

    const meta = getRequestMeta(request);
    await writeAuditLog({
      actorId: admin.userId,
      actorRole: admin.role,
      action: body.isActive ? "COURT_ACTIVATE" : "COURT_DEACTIVATE",
      entityType: "Court",
      entityId: court.id,
      diff: { isActive: court.isActive },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return NextResponse.json({ ok: true, court });
  } catch (err) {
    return handleApiError(err);
  }
}
