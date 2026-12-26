/**
 * [বাংলা নোট] মামলা সংক্রান্ত মূল লজিক: স্বয়ংক্রিয় ক্রমিক নম্বর, ডুপ্লিকেট/তারিখ সংঘর্ষ/মেয়াদোত্তীর্ণ সতর্কতা, অ্যাটমিক শুনানির ইতিহাস সংরক্ষণ এবং বাদী বনাম আসামি পক্ষের আলাদা ফলাফল হিসাব।
 */

import type { CaseOutcome, CaseSide, Prisma } from "@prisma/client";
import { prisma } from "./db";
import { getDhakaTodayISO, isoToUtcDate, utcDateToISO } from "./utils";

export const CLAIMANT_SIDES = new Set<CaseSide>([
  "PLAINTIFF",
  "PETITIONER",
  "PROSECUTION",
  "APPELLANT",
]);

export const DEFENCE_SIDES = new Set<CaseSide>([
  "DEFENDANT",
  "RESPONDENT",
  "DEFENCE",
]);

export interface OutcomeBucket {
  DECIDED_FOR_CLIENT: number;
  DECIDED_AGAINST: number;
  COMPROMISED: number;
  WITHDRAWN: number;
  TRANSFERRED: number;
  PENDING_APPEAL: number;
  total: number;
}

function emptyBucket(): OutcomeBucket {
  return {
    DECIDED_FOR_CLIENT: 0,
    DECIDED_AGAINST: 0,
    COMPROMISED: 0,
    WITHDRAWN: 0,
    TRANSFERRED: 0,
    PENDING_APPEAL: 0,
    total: 0,
  };
}

/**
 * Calculates self-reported closed case outcome TOTAL COUNTS separately
 * for Claimant side vs Defence side. NEVER computes percentages, win rates,
 * scores, or rankings.
 */
export async function getAdvocateOutcomeStats(advocateId: string): Promise<{
  claimant: OutcomeBucket;
  defence: OutcomeBucket;
}> {
  const grouped = await prisma.case.groupBy({
    by: ["sideRepresented", "outcome"],
    where: {
      advocateId,
      status: "CLOSED",
      archivedAt: null,
      outcome: { not: null },
    },
    _count: { _all: true },
  });

  const claimant = emptyBucket();
  const defence = emptyBucket();

  for (const row of grouped) {
    if (!row.outcome) continue;
    const target = CLAIMANT_SIDES.has(row.sideRepresented) ? claimant : defence;
    const outcome = row.outcome as CaseOutcome;
    target[outcome] += row._count._all;
    target.total += row._count._all;
  }

  return { claimant, defence };
}

export async function isOutcomeStatsPublicEnabled(): Promise<boolean> {
  const setting = await prisma.siteSetting.findUnique({
    where: { key: "showOutcomeStatsPublicly" },
    select: { valueJson: true },
  });
  return setting?.valueJson === true;
}

/**
 * Assigns deterministic sequential serial numbers (1..N) for a list of cases on a date.
 */
export function withSerialNumbers<
  T extends {
    caseYear: number;
    caseNumber: string;
    createdAt?: Date;
    court?: { nameEn?: string };
    caseType?: { code?: string };
  },
>(rows: T[]): Array<T & { serialNo: number }> {
  const sorted = [...rows].sort((a, b) => {
    const cCmp = (a.court?.nameEn ?? "").localeCompare(b.court?.nameEn ?? "");
    if (cCmp !== 0) return cCmp;
    const tCmp = (a.caseType?.code ?? "").localeCompare(b.caseType?.code ?? "");
    if (tCmp !== 0) return tCmp;
    if (a.caseYear !== b.caseYear) return a.caseYear - b.caseYear;
    const nCmp = a.caseNumber.localeCompare(b.caseNumber, undefined, { numeric: true });
    if (nCmp !== 0) return nCmp;
    return (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0);
  });

  return sorted.map((item, idx) => ({ ...item, serialNo: idx + 1 }));
}

export interface CaseWarnings {
  duplicates: Array<{
    key: string;
    caseIds: string[];
    label: string;
    courtNameBn: string;
    courtNameEn: string;
  }>;
  clashes: Array<{
    date: string;
    count: number;
    caseIds: string[];
  }>;
  overdue: Array<{
    id: string;
    caseNumber: string;
    caseYear: number;
    courtNameBn: string;
    courtNameEn: string;
    lastDate: string | null;
  }>;
}

/**
 * Detects duplicate cases, same-date clashes, and open cases whose date passed
 * with no upcoming nextDate (computed in Asia/Dhaka).
 */
export async function getAdvocateWarnings(advocateId: string): Promise<CaseWarnings> {
  const todayISO = getDhakaTodayISO();
  const cases = await prisma.case.findMany({
    where: {
      advocateId,
      archivedAt: null,
      status: "OPEN",
    },
    select: {
      id: true,
      courtId: true,
      caseTypeId: true,
      caseNumber: true,
      caseNumberNorm: true,
      caseYear: true,
      previousDate: true,
      nextDate: true,
      court: { select: { nameBn: true, nameEn: true } },
      caseType: { select: { code: true } },
    },
  });

  const dupMap = new Map<string, typeof cases>();
  const clashMap = new Map<string, string[]>();
  const overdue: CaseWarnings["overdue"] = [];

  for (const c of cases) {
    const dupKey = `${c.courtId}|${c.caseTypeId}|${c.caseNumberNorm}|${c.caseYear}`;
    const list = dupMap.get(dupKey) ?? [];
    list.push(c);
    dupMap.set(dupKey, list);

    const nextISO = c.nextDate ? utcDateToISO(c.nextDate) : null;
    if (nextISO) {
      const dateIds = clashMap.get(nextISO) ?? [];
      dateIds.push(c.id);
      clashMap.set(nextISO, dateIds);
    }

    if (!nextISO || nextISO < todayISO) {
      overdue.push({
        id: c.id,
        caseNumber: c.caseNumber,
        caseYear: c.caseYear,
        courtNameBn: c.court.nameBn,
        courtNameEn: c.court.nameEn,
        lastDate: nextISO ?? (c.previousDate ? utcDateToISO(c.previousDate) : null),
      });
    }
  }

  const duplicates: CaseWarnings["duplicates"] = [];
  for (const [key, list] of dupMap.entries()) {
    if (list.length > 1) {
      const first = list[0]!;
      duplicates.push({
        key,
        caseIds: list.map((x) => x.id),
        label: `${first.caseType.code} ${first.caseNumber}/${first.caseYear}`,
        courtNameBn: first.court.nameBn,
        courtNameEn: first.court.nameEn,
      });
    }
  }

  const clashes: CaseWarnings["clashes"] = [];
  for (const [date, ids] of clashMap.entries()) {
    if (ids.length > 1 && date >= todayISO) {
      clashes.push({ date, count: ids.length, caseIds: ids });
    }
  }
  clashes.sort((a, b) => a.date.localeCompare(b.date));

  return { duplicates, clashes, overdue };
}

/**
 * Atomic hearing update: moves existing nextDate/nextStage into immutable CaseHearing
 * history and sets previousDate/previousStage before updating to the new nextDate.
 */
export async function recordHearingUpdate(params: {
  caseId: string;
  actorUserId: string;
  newNextDateISO: string;
  newNextStage: string | null;
  previousNote: string | null;
}) {
  const newDate = isoToUtcDate(params.newNextDateISO);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.case.findUniqueOrThrow({
      where: { id: params.caseId },
      select: {
        id: true,
        nextDate: true,
        nextStage: true,
        previousDate: true,
        previousStage: true,
      },
    });

    if (existing.nextDate) {
      // Check if this exact hearing date+stage snapshot already exists to avoid dup noise
      const alreadyLogged = await tx.caseHearing.findFirst({
        where: {
          caseId: existing.id,
          hearingDate: existing.nextDate,
          stage: existing.nextStage,
        },
        select: { id: true },
      });

      if (!alreadyLogged) {
        await tx.caseHearing.create({
          data: {
            caseId: existing.id,
            hearingDate: existing.nextDate,
            stage: existing.nextStage,
            note: params.previousNote,
            createdById: params.actorUserId,
          },
        });
      }
    }

    const updated = await tx.case.update({
      where: { id: existing.id },
      data: {
        previousDate: existing.nextDate ?? existing.previousDate,
        previousStage: existing.nextDate ? existing.nextStage : existing.previousStage,
        nextDate: newDate,
        nextStage: params.newNextStage,
      },
      include: {
        court: { select: { id: true, nameBn: true, nameEn: true } },
        caseType: { select: { id: true, code: true, nameBn: true, nameEn: true } },
        hearings: { orderBy: [{ hearingDate: "desc" }, { createdAt: "desc" }] },
      },
    });

    return updated;
  });
}

export async function findDuplicateCaseMatch(
  txOrDb: Prisma.TransactionClient | typeof prisma,
  params: {
    advocateId: string;
    courtId: string;
    caseTypeId: string;
    caseNumberNorm: string;
    caseYear: number;
    excludeCaseId?: string;
  }
) {
  return txOrDb.case.findFirst({
    where: {
      advocateId: params.advocateId,
      courtId: params.courtId,
      caseTypeId: params.caseTypeId,
      caseNumberNorm: params.caseNumberNorm,
      caseYear: params.caseYear,
      archivedAt: null,
      ...(params.excludeCaseId ? { id: { not: params.excludeCaseId } } : {}),
    },
    select: { id: true, caseNumber: true, caseYear: true },
  });
}
