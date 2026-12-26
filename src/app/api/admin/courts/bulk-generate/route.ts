import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { courtBulkGenerateSchema } from "@/lib/validation";
import {
  BANGLADESH_COURT_TEMPLATES,
  buildGeneratedCourtName,
} from "@/lib/court-templates";
import { slugify } from "@/lib/utils";
import { writeAuditLog } from "@/lib/audit";
import { getRequestMeta, handleApiError, jsonError, requireSameOrigin } from "@/lib/api-helpers";

/**
 * Admin-only bulk court builder for a selected District.
 * Uses standard Bangladesh court designation templates, NEVER inventing counts:
 * the Admin explicitly selects which designations exist and how many benches/units
 * are established in that district, plus provides the verified source attribution.
 */
export async function POST(request: Request) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;

  try {
    const admin = await requireAdmin();
    const body = courtBulkGenerateSchema.parse(await request.json());

    const district = await prisma.district.findUnique({
      where: { id: body.districtId },
      include: { division: true },
    });
    if (!district) return jsonError("District not found", 404);

    if (body.parentCourtId) {
      const parent = await prisma.court.findFirst({
        where: { id: body.parentCourtId, districtId: district.id },
        select: { id: true },
      });
      if (!parent) {
        return jsonError("Parent court must belong to the same district.", 400);
      }
    }

    const templateMap = new Map(BANGLADESH_COURT_TEMPLATES.map((t) => [t.key, t]));
    let createdCount = 0;
    let skippedCount = 0;

    await prisma.$transaction(async (tx) => {
      for (const item of body.items) {
        const template = templateMap.get(item.templateKey);
        if (!template) continue;

        const maxCount = template.supportsMultiple ? item.count : 1;
        for (let i = 0; i < maxCount; i++) {
          const unitNumber =
            template.supportsMultiple && (maxCount > 1 || item.startFrom > 1)
              ? item.startFrom + i
              : template.supportsMultiple
              ? item.startFrom
              : null;

          const { nameBn, nameEn } = buildGeneratedCourtName({
            template,
            districtNameBn: district.nameBn,
            districtNameEn: district.nameEn,
            unitNumber,
            totalCount: maxCount,
          });

          const slugParts = [
            district.slug.replace(/-district$/, ""),
            template.key.toLowerCase().replace(/_/g, "-"),
            ...(unitNumber != null ? [String(unitNumber)] : []),
          ];
          const slug = slugify(slugParts.join("-"));

          const existing = await tx.court.findUnique({
            where: { slug },
            select: { id: true },
          });
          if (existing) {
            skippedCount++;
            continue;
          }

          await tx.court.create({
            data: {
              districtId: district.id,
              parentCourtId: body.parentCourtId,
              slug,
              nameBn,
              nameEn,
              courtType: template.courtType,
              designation: template.key,
              unitNumber,
              address: body.address ?? null,
              officialLinks: [],
              source: body.source,
              lastUpdatedAt: new Date(),
              isActive: true,
            },
          });
          createdCount++;
        }
      }
    });

    const meta = getRequestMeta(request);
    await writeAuditLog({
      actorId: admin.userId,
      actorRole: admin.role,
      action: "COURT_BULK_CREATE",
      entityType: "Court",
      entityId: district.id,
      diff: {
        district: district.nameEn,
        division: district.division.nameEn,
        createdCount,
        skippedCount,
        source: body.source,
        templateKeys: body.items.map((x) => `${x.templateKey}:${x.count}@${x.startFrom}`),
      },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return NextResponse.json({
      ok: true,
      createdCount,
      skippedCount,
      district: district.nameEn,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
