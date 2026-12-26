import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { PUBLIC_CASE_SELECT, PUBLIC_CASE_WHERE } from "@/lib/projections";
import { isoToUtcDate, normalizeCaseNumber } from "@/lib/utils";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { handleApiError, jsonError } from "@/lib/api-helpers";

export async function GET(request: Request) {
  const ip = getClientIp(request);
  if (!checkRateLimit(`pub_cl:${ip}`, 60, 60).allowed) {
    return jsonError("Rate limit exceeded", 429);
  }

  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date")?.trim() || "";
    const from = searchParams.get("from")?.trim() || "";
    const to = searchParams.get("to")?.trim() || "";
    const party = searchParams.get("party")?.trim() || "";
    const caseTypeId = searchParams.get("caseTypeId") || "";
    const caseNumber = searchParams.get("caseNumber")?.trim() || "";
    const caseYear = Number(searchParams.get("caseYear") || 0);
    const courtId = searchParams.get("courtId") || "";
    const advocateSlug = searchParams.get("advocate")?.trim() || "";
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") ?? 25)));

    const filters: Prisma.CaseWhereInput[] = [PUBLIC_CASE_WHERE];

    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      filters.push({ nextDate: isoToUtcDate(date) });
    } else if ((from && /^\d{4}-\d{2}-\d{2}$/.test(from)) || (to && /^\d{4}-\d{2}-\d{2}$/.test(to))) {
      filters.push({
        nextDate: {
          ...(from && /^\d{4}-\d{2}-\d{2}$/.test(from) ? { gte: isoToUtcDate(from) } : {}),
          ...(to && /^\d{4}-\d{2}-\d{2}$/.test(to) ? { lte: isoToUtcDate(to) } : {}),
        },
      });
    }

    if (party) {
      filters.push({
        OR: [
          { partyOneShortName: { contains: party, mode: "insensitive" } },
          { partyTwoShortName: { contains: party, mode: "insensitive" } },
        ],
      });
    }

    if (caseTypeId) filters.push({ caseTypeId });
    if (courtId) filters.push({ courtId });
    if (Number.isInteger(caseYear) && caseYear >= 1 && caseYear <= 2100) {
      filters.push({ caseYear });
    }
    if (caseNumber) {
      filters.push({
        caseNumberNorm: { contains: normalizeCaseNumber(caseNumber), mode: "insensitive" },
      });
    }
    if (advocateSlug) {
      filters.push({ advocate: { slug: advocateSlug } });
    }

    const where: Prisma.CaseWhereInput = { AND: filters };

    const [total, items] = await Promise.all([
      prisma.case.count({ where }),
      prisma.case.findMany({
        where,
        select: PUBLIC_CASE_SELECT,
        orderBy: [{ nextDate: "asc" }, { court: { nameEn: "asc" } }, { caseYear: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return NextResponse.json({ total, page, pageSize, items });
  } catch (err) {
    return handleApiError(err);
  }
}
