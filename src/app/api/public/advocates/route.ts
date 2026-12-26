import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { PUBLIC_ADVOCATE_CARD_SELECT } from "@/lib/projections";
import { getPublicFileUrl } from "@/lib/storage";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { handleApiError, jsonError } from "@/lib/api-helpers";

export async function GET(request: Request) {
  const ip = getClientIp(request);
  if (!checkRateLimit(`pub_adv:${ip}`, 60, 60).allowed) {
    return jsonError("Rate limit exceeded", 429);
  }

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || "";
    const divisionId = searchParams.get("divisionId") || "";
    const districtId = searchParams.get("districtId") || "";
    const courtId = searchParams.get("courtId") || "";
    const expertiseId = searchParams.get("expertiseId") || "";
    const language = searchParams.get("language")?.trim() || "";
    const sort = searchParams.get("sort") === "recent" ? "recent" : "name";
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") ?? 20)));

    const where: Prisma.AdvocateProfileWhereInput = {
      verificationStatus: "VERIFIED",
      user: { status: "ACTIVE" },
      ...(q
        ? {
            OR: [
              { fullNameBn: { contains: q, mode: "insensitive" } },
              { fullNameEn: { contains: q, mode: "insensitive" } },
              { barAssociationName: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(courtId ? { courts: { some: { courtId } } } : {}),
      ...(districtId
        ? { courts: { some: { court: { districtId } } } }
        : divisionId
        ? { courts: { some: { court: { district: { divisionId } } } } }
        : {}),
      ...(expertiseId ? { expertiseAreas: { some: { expertiseAreaId: expertiseId } } } : {}),
      ...(language ? { languages: { has: language } } : {}),
    };

    // Neutral sorting ONLY: alphabetical by name or recently verified. NEVER by outcomes.
    const orderBy: Prisma.AdvocateProfileOrderByWithRelationInput[] =
      sort === "recent"
        ? [{ verifiedAt: "desc" }, { fullNameEn: "asc" }]
        : [{ fullNameEn: "asc" }];

    const [total, rows] = await Promise.all([
      prisma.advocateProfile.count({ where }),
      prisma.advocateProfile.findMany({
        where,
        select: PUBLIC_ADVOCATE_CARD_SELECT,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return NextResponse.json({
      total,
      page,
      pageSize,
      items: rows.map((r) => ({
        ...r,
        photoUrl: getPublicFileUrl(r.photoKey),
        photoKey: undefined,
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
