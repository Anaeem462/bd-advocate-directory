import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { csvEscape } from "@/lib/utils";
import { writeAuditLog } from "@/lib/audit";
import { getRequestMeta, handleApiError, jsonError } from "@/lib/api-helpers";

export async function GET(
  request: Request,
  context: { params: Promise<{ entity: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { entity } = await context.params;
    const format = new URL(request.url).searchParams.get("format") === "json" ? "json" : "csv";

    let data: Array<Record<string, unknown>> = [];
    if (entity === "courts") {
      const rows = await prisma.court.findMany({
        include: { district: { include: { division: true } } },
        orderBy: { nameEn: "asc" },
      });
      data = rows.map((c) => ({
        id: c.id,
        divisionEn: c.district.division.nameEn,
        districtEn: c.district.nameEn,
        nameBn: c.nameBn,
        nameEn: c.nameEn,
        courtType: c.courtType,
        address: c.address ?? "",
        phone: c.phone ?? "",
        email: c.email ?? "",
        source: c.source,
        lastUpdatedAt: c.lastUpdatedAt.toISOString(),
      }));
    } else if (entity === "advocates") {
      const rows = await prisma.advocateProfile.findMany({
        include: { user: { select: { mobile: true, status: true } } },
        orderBy: { createdAt: "desc" },
      });
      data = rows.map((a) => ({
        id: a.id,
        slug: a.slug,
        fullNameBn: a.fullNameBn,
        fullNameEn: a.fullNameEn,
        mobile: a.user.mobile,
        verificationStatus: a.verificationStatus,
        barAssociationName: a.barAssociationName ?? "",
        yearsOfPractice: a.yearsOfPractice,
        verifiedAt: a.verifiedAt?.toISOString() ?? "",
      }));
    } else if (entity === "audit-logs") {
      const rows = await prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 1000,
      });
      data = rows.map((l) => ({
        id: l.id,
        createdAt: l.createdAt.toISOString(),
        actorId: l.actorId ?? "",
        actorRole: l.actorRole,
        action: l.action,
        entityType: l.entityType,
        entityId: l.entityId ?? "",
        diffJson: l.diffJson ? JSON.stringify(l.diffJson) : "",
      }));
    } else {
      return jsonError("Unknown export entity", 400);
    }

    const meta = getRequestMeta(request);
    await writeAuditLog({
      actorId: admin.userId,
      actorRole: admin.role,
      action: `ADMIN_EXPORT_${entity.toUpperCase()}`,
      entityType: entity,
      diff: { format, count: data.length },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    if (format === "json") {
      return new NextResponse(JSON.stringify(data, null, 2), {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="${entity}-export.json"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const headers = data.length > 0 ? Object.keys(data[0]!) : [];
    const csvLines = [
      headers.map(csvEscape).join(","),
      ...data.map((row) => headers.map((h) => csvEscape(row[h])).join(",")),
    ];
    return new NextResponse("\uFEFF" + csvLines.join("\r\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${entity}-export.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
