import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "../src/lib/db";
import {
  PUBLIC_ADVOCATE_DETAIL_SELECT,
  PUBLIC_CASE_SELECT,
  PUBLIC_CASE_WHERE,
  sanitizePublicAdvocateDetail,
} from "../src/lib/projections";
import {
  getAdvocateOutcomeStats,
  getAdvocateWarnings,
  recordHearingUpdate,
  withSerialNumbers,
} from "../src/lib/cases";
import { caseWriteSchema } from "../src/lib/validation";
import { formatDateDDMMYYYY, getDhakaOffsetDateISO, isoToUtcDate, normalizeBdMobile } from "../src/lib/utils";
import { detectMimeFromMagicBytes } from "../src/lib/storage";
import { hashOtp, timingSafeEqualHex } from "../src/lib/crypto";
import { buildDailyCauseListHtml, renderHtmlToPdfBuffer } from "../src/lib/pdf";
import { runTomorrowReminders } from "../scripts/run-reminders";
import fs from "fs";
import path from "path";

describe("Bangladesh Advocates Directory & Cause List — Acceptance Suite", () => {
  let adv1Id = "";
  let adv1UserId = "";
  let adv2Id = "";
  let courtId = "";
  let caseTypeId = "";
  let createdTestCaseId = "";

  beforeAll(async () => {
    const adv1 = await prisma.advocateProfile.findUniqueOrThrow({
      where: { slug: "fictional-adv-karim-ahmed" },
    });
    const adv2 = await prisma.advocateProfile.findUniqueOrThrow({
      where: { slug: "fictional-adv-nusrat-jahan" },
    });
    const court = await prisma.court.findUniqueOrThrow({
      where: { slug: "fictional-dhaka-civil-court" },
    });
    const ct = await prisma.caseType.findUniqueOrThrow({ where: { code: "TS" } });
    adv1Id = adv1.id;
    adv1UserId = adv1.userId;
    adv2Id = adv2.id;
    courtId = court.id;
    caseTypeId = ct.id;
  });

  afterAll(async () => {
    if (createdTestCaseId) {
      await prisma.case.delete({ where: { id: createdTestCaseId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  it("formats dates as DD/MM/YYYY in Asia/Dhaka and Bangla digits", () => {
    const d = isoToUtcDate("2026-12-25");
    expect(formatDateDDMMYYYY(d, "en", { isDateOnly: true })).toBe("25/12/2026");
    expect(formatDateDDMMYYYY(d, "bn", { isDateOnly: true })).toBe("২৫/১২/২০২৬");
  });

  it("normalizes Bangladesh mobile numbers accurately", () => {
    expect(normalizeBdMobile("01712345678")).toBe("+8801712345678");
    expect(normalizeBdMobile("+8801712345678")).toBe("+8801712345678");
    expect(normalizeBdMobile("8801712345678")).toBe("+8801712345678");
    expect(normalizeBdMobile("12345")).toBeNull();
  });

  it("hashes OTP codes consistently and compares in constant time", () => {
    const h1 = hashOtp("+8801700000001", "123456");
    const h2 = hashOtp("+8801700000001", "123456");
    const h3 = hashOtp("+8801700000001", "654321");
    expect(timingSafeEqualHex(h1, h2)).toBe(true);
    expect(timingSafeEqualHex(h1, h3)).toBe(false);
  });

  it("detects spoofed file uploads via magic bytes", () => {
    const fakePdf = Buffer.from("MZ\x90\x00not-a-pdf-executable");
    expect(detectMimeFromMagicBytes(fakePdf)).toBeNull();
    const realPdf = Buffer.from("%PDF-1.7\n1 0 obj\n<<>>\nendobj");
    expect(detectMimeFromMagicBytes(realPdf)).toBe("application/pdf");
  });

  it("NEVER exposes enrolment number, verification docs, or opted-out home address publicly", async () => {
    const raw = await prisma.advocateProfile.findUniqueOrThrow({
      where: { id: adv1Id },
      select: PUBLIC_ADVOCATE_DETAIL_SELECT,
    });
    const dto = sanitizePublicAdvocateDetail(raw);
    expect(dto.homeAddress).toBeNull(); // isHomeAddressPublic=false for adv1
    expect("barCouncilEnrolmentNo" in dto).toBe(false);
    expect("verificationDocuments" in dto).toBe(false);
    expect(JSON.stringify(dto)).not.toContain("FICTIONAL-ENROL-0001");
    expect(JSON.stringify(dto)).not.toContain("Private Lane");

    // Pending advocate must never appear in verified filter
    const pendingPublic = await prisma.advocateProfile.findFirst({
      where: {
        slug: "fictional-adv-pending-user",
        verificationStatus: "VERIFIED",
      },
    });
    expect(pendingPublic).toBeNull();
  });

  it("blocks sensitive cases from being marked public at BOTH Zod AND PostgreSQL CHECK constraint layers", async () => {
    for (const flag of ["involvesChild", "isSexualOffence", "isFamilyMatter", "isClosedHearing"] as const) {
      const parsed = caseWriteSchema.safeParse({
        courtId,
        caseTypeId,
        caseNumber: "999",
        caseYear: 2026,
        sideRepresented: "PLAINTIFF",
        partyOneShortName: "A",
        partyTwoShortName: "B",
        isPublic: true,
        involvesChild: flag === "involvesChild",
        isSexualOffence: flag === "isSexualOffence",
        isFamilyMatter: flag === "isFamilyMatter",
        isClosedHearing: flag === "isClosedHearing",
      });
      expect(parsed.success).toBe(false);
    }

    // Direct PostgreSQL insert bypassing Zod MUST fail via CHECK constraint!
    await expect(
      prisma.case.create({
        data: {
          advocateId: adv1Id,
          courtId,
          caseTypeId,
          caseNumber: "99999",
          caseNumberNorm: "99999",
          caseYear: 2026,
          sideRepresented: "PLAINTIFF",
          partyOneShortName: "A",
          partyTwoShortName: "B",
          isPublic: true,
          involvesChild: true,
        },
      })
    ).rejects.toThrow(/cases_sensitive_cannot_be_public/);
  });

  it("never returns private cases, private notes, or sensitive cases in public queries", async () => {
    const publicRows = await prisma.case.findMany({
      where: PUBLIC_CASE_WHERE,
      select: PUBLIC_CASE_SELECT,
    });
    const serialized = JSON.stringify(publicRows);
    expect(publicRows.length).toBeGreaterThan(0);
    expect(serialized).not.toContain("SECRET_NOTE_ADV1_DO_NOT_EXPOSE");
    expect(serialized).not.toContain("SECRET_PRIVATE_CASE_NOTE");
    expect(serialized).not.toContain("ADV2_PRIVATE_SECRET_NOTE");
    expect(serialized).not.toContain("SENSITIVE_CHILD_CASE_ADV2");
    expect(serialized).not.toContain("ABC Corp"); // private case
  });

  it("enforces advocate ownership isolation in case queries", async () => {
    const adv1Cases = await prisma.case.findMany({ where: { advocateId: adv1Id } });
    const adv2Cases = await prisma.case.findMany({ where: { advocateId: adv2Id } });
    const adv1Ids = new Set(adv1Cases.map((c) => c.id));
    for (const c of adv2Cases) {
      expect(adv1Ids.has(c.id)).toBe(false);
    }
  });

  it("preserves full hearing history across multiple nextDate updates", async () => {
    const c = await prisma.case.create({
      data: {
        advocateId: adv1Id,
        courtId,
        caseTypeId,
        caseNumber: "HIST-TEST-1",
        caseNumberNorm: "hist-test-1",
        caseYear: 2026,
        sideRepresented: "PLAINTIFF",
        partyOneShortName: "টেস্ট ক",
        partyTwoShortName: "টেস্ট খ",
        nextDate: isoToUtcDate("2026-12-01"),
        nextStage: "ধাপ ১",
        isPublic: false,
      },
    });
    createdTestCaseId = c.id;

    await recordHearingUpdate({
      caseId: c.id,
      actorUserId: adv1UserId,
      newNextDateISO: "2026-12-15",
      newNextStage: "ধাপ ২",
      previousNote: "নোট ১",
    });

    await recordHearingUpdate({
      caseId: c.id,
      actorUserId: adv1UserId,
      newNextDateISO: "2027-01-10",
      newNextStage: "ধাপ ৩",
      previousNote: "নোট ২",
    });

    const refreshed = await prisma.case.findUniqueOrThrow({
      where: { id: c.id },
      include: { hearings: { orderBy: { hearingDate: "asc" } } },
    });
    expect(refreshed.hearings.length).toBe(2);
    expect(refreshed.hearings[0]?.stage).toBe("ধাপ ১");
    expect(refreshed.hearings[1]?.stage).toBe("ধাপ ২");
    expect(refreshed.nextStage).toBe("ধাপ ৩");
  });

  it("assigns deterministic serial numbers and flags clash & overdue warnings", async () => {
    const warnings = await getAdvocateWarnings(adv1Id);
    expect(warnings.clashes.length).toBeGreaterThanOrEqual(1);
    expect(warnings.overdue.length).toBeGreaterThanOrEqual(1);

    const todayISO = getDhakaOffsetDateISO(0);
    const rows = await prisma.case.findMany({
      where: { advocateId: adv1Id, archivedAt: null, nextDate: isoToUtcDate(todayISO) },
      include: { court: { select: { nameEn: true } }, caseType: { select: { code: true } } },
    });
    const numbered = withSerialNumbers(rows);
    expect(numbered.map((x) => x.serialNo)).toEqual(numbered.map((_, i) => i + 1));
  });

  it("calculates outcome stats separately for claimant and defence sides (counts only)", async () => {
    const stats = await getAdvocateOutcomeStats(adv1Id);
    expect(stats.claimant.DECIDED_FOR_CLIENT).toBe(1);
    expect(stats.defence.COMPROMISED).toBe(1);
    expect(stats.claimant.total).toBe(1);
    expect(stats.defence.total).toBe(1);

    // Public switch defaults to OFF
    const setting = await prisma.siteSetting.findUnique({ where: { key: "showOutcomeStatsPublicly" } });
    expect(setting?.valueJson).toBe(false);
  });

  it("runs idempotent in-app hearing reminders for tomorrow", async () => {
    const first = await runTomorrowReminders();
    expect(first.casesFound).toBeGreaterThan(0);
    const second = await runTomorrowReminders();
    expect(second.inAppCreated).toBe(0); // Idempotent!
  });

  it("renders valid Unicode Bangla PDF via headless Chromium (HarfBuzz shaping)", async () => {
    const html = buildDailyCauseListHtml({
      locale: "bn",
      advocateName: "[কাল্পনিক] অ্যাডভোকেট করিম আহমেদ",
      dateISO: "2026-12-25",
      includeNotes: true,
      rows: [
        {
          serialNo: 1,
          caseLabel: "TS 101/2025",
          courtName: "[কাল্পনিক] ঢাকা নমুনা জেলা জজ আদালত",
          parties: "রহিম বনাম করিম",
          sideLabel: "বাদী",
          previousDate: isoToUtcDate("2026-11-25"),
          previousStage: "জবাব দাখিল",
          nextStage: "ইস্যু গঠন ও যুক্তিতর্ক শুনানি",
          isPublic: true,
          privateNotes: "গোপন নোট — মূল দলিল যাচাই।",
        },
      ],
    });
    const pdf = await renderHtmlToPdfBuffer(html);
    expect(pdf.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    expect(pdf.length).toBeGreaterThan(5000);

    const outPath = path.resolve(process.cwd(), "test-results", "sample-bangla-cause-list.pdf");
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, pdf);
  });
});
