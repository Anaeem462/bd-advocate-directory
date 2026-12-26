import { NextResponse } from "next/server";
import crypto from "crypto";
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
        slug,
        nameBn: body.nameBn,
        nameEn: body.nameEn,
        courtType: body.courtType,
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
      diff: { nameEn: court.nameEn, source: court.source },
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
    const id = String(raw?.id ?? "");
    const body = courtWriteSchema.parse(raw);

    const court = await prisma.court.update({
      where: { id },
      data: {
        districtId: body.districtId,
        nameBn: body.nameBn,
        nameEn: body.nameEn,
        courtType: body.courtType,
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
      diff: { nameEn: court.nameEn, source: court.source },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return NextResponse.json({ ok: true, court });
  } catch (err) {
    return handleApiError(err);
  }
}
