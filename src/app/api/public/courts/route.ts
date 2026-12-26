import { NextResponse } from "next/server";
import type { CourtType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { handleApiError, jsonError } from "@/lib/api-helpers";

export async function GET(request: Request) {
  const ip = getClientIp(request);
  if (!checkRateLimit(`pub_courts:${ip}`, 60, 60).allowed) {
    return jsonError("Rate limit exceeded", 429);
  }

  try {
    const { searchParams } = new URL(request.url);
    const divisionId = searchParams.get("divisionId") || "";
    const districtId = searchParams.get("districtId") || "";
    const courtType = searchParams.get("courtType") || "";
    const q = searchParams.get("q")?.trim() || "";

    const where: Prisma.CourtWhereInput = {
      isActive: true,
      ...(districtId
        ? { districtId }
        : divisionId
        ? { district: { divisionId } }
        : {}),
      ...(courtType ? { courtType: courtType as CourtType } : {}),
      ...(q
        ? {
            OR: [
              { nameBn: { contains: q, mode: "insensitive" } },
              { nameEn: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const items = await prisma.court.findMany({
      where,
      include: {
        district: {
          include: {
            division: true,
          },
        },
        _count: {
          select: {
            advocates: {
              where: {
                advocate: { verificationStatus: "VERIFIED", user: { status: "ACTIVE" } },
              },
            },
          },
        },
      },
      orderBy: [{ district: { division: { sortOrder: "asc" } } }, { nameEn: "asc" }],
    });

    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err);
  }
}
