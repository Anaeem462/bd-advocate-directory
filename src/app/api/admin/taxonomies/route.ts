import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { writeAuditLog } from "@/lib/audit";
import { getRequestMeta, handleApiError, requireSameOrigin } from "@/lib/api-helpers";

const schema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("caseType"),
    code: z.string().trim().min(1).max(40).transform((s) => s.toUpperCase()),
    nameBn: z.string().trim().min(1).max(160),
    nameEn: z.string().trim().min(1).max(160),
  }),
  z.object({
    kind: z.literal("expertise"),
    nameBn: z.string().trim().min(1).max(160),
    nameEn: z.string().trim().min(1).max(160),
  }),
]);

export async function POST(request: Request) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;

  try {
    const admin = await requireAdmin();
    const body = schema.parse(await request.json());
    const meta = getRequestMeta(request);

    if (body.kind === "caseType") {
      const row = await prisma.caseType.upsert({
        where: { code: body.code },
        update: { nameBn: body.nameBn, nameEn: body.nameEn, isActive: true },
        create: { code: body.code, nameBn: body.nameBn, nameEn: body.nameEn },
      });
      await writeAuditLog({
        actorId: admin.userId,
        actorRole: admin.role,
        action: "TAXONOMY_CASE_TYPE_UPSERT",
        entityType: "CaseType",
        entityId: row.id,
        diff: body,
        ip: meta.ip,
        userAgent: meta.userAgent,
      });
      return NextResponse.json({ ok: true, item: row });
    }

    const slug = slugify(body.nameEn);
    const row = await prisma.expertiseArea.upsert({
      where: { slug },
      update: { nameBn: body.nameBn, nameEn: body.nameEn, isActive: true },
      create: { slug, nameBn: body.nameBn, nameEn: body.nameEn },
    });
    await writeAuditLog({
      actorId: admin.userId,
      actorRole: admin.role,
      action: "TAXONOMY_EXPERTISE_UPSERT",
      entityType: "ExpertiseArea",
      entityId: row.id,
      diff: body,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return NextResponse.json({ ok: true, item: row });
  } catch (err) {
    return handleApiError(err);
  }
}
