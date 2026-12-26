import { NextResponse } from "next/server";
import { parse } from "csv-parse/sync";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { courtWriteSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import { writeAuditLog } from "@/lib/audit";
import { getRequestMeta, handleApiError, jsonError, requireSameOrigin } from "@/lib/api-helpers";

/**
 * CSV Import for Courts (Admin only).
 * Columns supported:
 * divisionEn,divisionBn,districtEn,districtBn,nameEn,nameBn,courtType,address,latitude,longitude,phone,email,source
 * Supports `?mode=preview` (dry-run validation) and `?mode=commit`.
 */
export async function POST(request: Request) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;

  try {
    const admin = await requireAdmin();
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode") === "commit" ? "commit" : "preview";

    const formData = await request.formData();
    const file = formData.get("file");
    const defaultSource = String(formData.get("defaultSource") ?? "").trim();

    if (!(file instanceof File)) {
      return jsonError("CSV file is required", 400);
    }
    if (file.size > 5 * 1024 * 1024) {
      return jsonError("CSV file exceeds 5 MB limit", 400);
    }

    const csvText = await file.text();
    const records = parse(csvText, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      bom: true,
    }) as Array<Record<string, string>>;

    const errors: Array<{ row: number; error: string }> = [];
    const validRows: Array<Record<string, string>> = [];

    for (let i = 0; i < records.length; i++) {
      const r = records[i]!;
      const rowNum = i + 2;
      if (!r.divisionEn || !r.districtEn || !r.nameEn || !r.nameBn || !r.courtType) {
        errors.push({
          row: rowNum,
          error: "Missing required column (divisionEn, districtEn, nameEn, nameBn, courtType)",
        });
        continue;
      }
      const source = r.source || defaultSource;
      if (!source) {
        errors.push({ row: rowNum, error: "Missing source attribution" });
        continue;
      }
      const check = courtWriteSchema.safeParse({
        districtId: "00000000-0000-0000-0000-000000000000", // placeholder for preview
        nameBn: r.nameBn,
        nameEn: r.nameEn,
        courtType: r.courtType,
        address: r.address || null,
        latitude: r.latitude ? Number(r.latitude) : null,
        longitude: r.longitude ? Number(r.longitude) : null,
        phone: r.phone || null,
        email: r.email || null,
        officialLinks: [],
        source,
        isActive: true,
      });
      if (!check.success) {
        errors.push({
          row: rowNum,
          error: check.error.issues.map((x) => `${x.path.join(".")}: ${x.message}`).join("; "),
        });
        continue;
      }
      validRows.push({ ...r, source });
    }

    if (mode === "preview") {
      return NextResponse.json({
        mode: "preview",
        totalRows: records.length,
        validCount: validRows.length,
        errorCount: errors.length,
        errors,
        sample: validRows.slice(0, 10),
      });
    }

    let imported = 0;
    await prisma.$transaction(async (tx) => {
      for (const r of validRows) {
        const divSlug = slugify(r.divisionEn!);
        const div = await tx.division.upsert({
          where: { slug: divSlug },
          update: {},
          create: {
            slug: divSlug,
            nameEn: r.divisionEn!,
            nameBn: r.divisionBn || r.divisionEn!,
          },
        });

        const distSlug = slugify(`${r.divisionEn}-${r.districtEn}`);
        const dist = await tx.district.upsert({
          where: { slug: distSlug },
          update: {},
          create: {
            divisionId: div.id,
            slug: distSlug,
            nameEn: r.districtEn!,
            nameBn: r.districtBn || r.districtEn!,
          },
        });

        const courtSlug = slugify(`${r.districtEn}-${r.nameEn}`);
        await tx.court.upsert({
          where: { slug: courtSlug },
          update: {
            nameBn: r.nameBn!,
            nameEn: r.nameEn!,
            courtType: r.courtType as never,
            address: r.address || null,
            latitude: r.latitude ? Number(r.latitude) : null,
            longitude: r.longitude ? Number(r.longitude) : null,
            phone: r.phone || null,
            email: r.email || null,
            source: r.source!,
            lastUpdatedAt: new Date(),
            isActive: true,
          },
          create: {
            districtId: dist.id,
            slug: courtSlug,
            nameBn: r.nameBn!,
            nameEn: r.nameEn!,
            courtType: r.courtType as never,
            address: r.address || null,
            latitude: r.latitude ? Number(r.latitude) : null,
            longitude: r.longitude ? Number(r.longitude) : null,
            phone: r.phone || null,
            email: r.email || null,
            officialLinks: [],
            source: r.source!,
            lastUpdatedAt: new Date(),
            isActive: true,
          },
        });
        imported++;
      }
    });

    const meta = getRequestMeta(request);
    await writeAuditLog({
      actorId: admin.userId,
      actorRole: admin.role,
      action: "COURT_CSV_IMPORT",
      entityType: "Court",
      diff: { fileName: file.name, imported, errorCount: errors.length },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return NextResponse.json({
      mode: "commit",
      imported,
      errorCount: errors.length,
      errors,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
