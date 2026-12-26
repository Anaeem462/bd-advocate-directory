import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { getRequestMeta, handleApiError, requireSameOrigin } from "@/lib/api-helpers";

const schema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("toggleOutcomeStats"),
    enabled: z.boolean(),
  }),
  z.object({
    kind: z.literal("content"),
    slug: z.string().trim().min(2).max(100),
    titleBn: z.string().trim().min(2).max(200),
    titleEn: z.string().trim().min(2).max(200),
    bodyBn: z.string().trim().min(5),
    bodyEn: z.string().trim().min(5),
    isDraft: z.boolean(),
  }),
]);

export async function PUT(request: Request) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;

  try {
    const admin = await requireAdmin();
    const body = schema.parse(await request.json());
    const meta = getRequestMeta(request);

    if (body.kind === "toggleOutcomeStats") {
      await prisma.siteSetting.upsert({
        where: { key: "showOutcomeStatsPublicly" },
        update: { valueJson: body.enabled, updatedById: admin.userId },
        create: { key: "showOutcomeStatsPublicly", valueJson: body.enabled, updatedById: admin.userId },
      });
      await writeAuditLog({
        actorId: admin.userId,
        actorRole: admin.role,
        action: "SETTING_OUTCOME_STATS_TOGGLE",
        entityType: "SiteSetting",
        entityId: "showOutcomeStatsPublicly",
        diff: { enabled: body.enabled },
        ip: meta.ip,
        userAgent: meta.userAgent,
      });
      return NextResponse.json({ ok: true, enabled: body.enabled });
    }

    const content = await prisma.siteContent.upsert({
      where: { slug: body.slug },
      update: {
        titleBn: body.titleBn,
        titleEn: body.titleEn,
        bodyBn: body.bodyBn,
        bodyEn: body.bodyEn,
        isDraft: body.isDraft,
        updatedById: admin.userId,
      },
      create: {
        slug: body.slug,
        titleBn: body.titleBn,
        titleEn: body.titleEn,
        bodyBn: body.bodyBn,
        bodyEn: body.bodyEn,
        isDraft: body.isDraft,
        updatedById: admin.userId,
      },
    });
    await writeAuditLog({
      actorId: admin.userId,
      actorRole: admin.role,
      action: "SITE_CONTENT_UPDATE",
      entityType: "SiteContent",
      entityId: content.id,
      diff: { slug: body.slug, isDraft: body.isDraft },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return NextResponse.json({ ok: true, content });
  } catch (err) {
    return handleApiError(err);
  }
}
