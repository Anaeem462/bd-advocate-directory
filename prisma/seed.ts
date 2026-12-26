/**
 * CLEARLY MARKED FICTIONAL SAMPLE DATA SEED
 * --------------------------------------------------------------------------
 * Every advocate, court entry, case, party name, phone number, and enrolment
 * number below is 100% FICTIONAL and intended strictly for development,
 * QA, and demonstration. Real court records must be entered by an admin
 * manually or via CSV import with verified provenance.
 */
import { prisma } from "../src/lib/db";
import { getDhakaOffsetDateISO, isoToUtcDate, normalizeCaseNumber } from "../src/lib/utils";
import { BANGLADESH_DIVISIONS } from "./data/bangladesh-geo";

async function main() {
  console.log("Seeding database with CLEARLY MARKED FICTIONAL sample data...");

  // 1. Site Settings (outcome stats public display OFF by default)
  await prisma.siteSetting.upsert({
    where: { key: "showOutcomeStatsPublicly" },
    update: {},
    create: { key: "showOutcomeStatsPublicly", valueJson: false },
  });

  // 2. Draft Legal Content (marked for legal review)
  await prisma.siteContent.upsert({
    where: { slug: "terms-of-use" },
    update: {},
    create: {
      slug: "terms-of-use",
      isDraft: true,
      titleBn: "ব্যবহারের শর্তাবলি (খসড়া — আইনি পর্যালোচনার জন্য)",
      titleEn: "Terms of Use (Draft — For Legal Review)",
      bodyBn:
        "এই নথিটি একটি প্রাথমিক খসড়া। প্রকাশের পূর্বে একজন যোগ্য আইনজীবীর মাধ্যমে পর্যালোচনা ও চূড়ান্ত করা আবশ্যক।\n\n১. নিরপেক্ষ প্ল্যাটফর্ম: এই ওয়েবসাইটটি কেবল সাধারণ তথ্য ও আইনজীবীদের ব্যক্তিগত কেস ডায়েরি ব্যবস্থাপনার জন্য তৈরি। এখানে কোনো অর্থপ্রদত্ত র‍্যাংকিং, প্রচারণা বা আইনি পরামর্শ প্রদান করা হয় না।\n২. ব্যবহারকারীর দায়িত্ব: আইনজীবীগণ নিজ নিজ প্রোফাইল ও মামলার তথ্যের সঠিকতা ও গোপনীয়তার জন্য দায়ী। শিশু, যৌন অপরাধ, পারিবারিক বিষয় বা রুদ্ধদ্বার শুনানির মামলা কখনোই পাবলিক করা যাবে না।\n৩. সংক্ষিপ্ত নাম ব্যবহার: পাবলিক কজ লিস্টে কেবল পক্ষদ্বয়ের সংক্ষিপ্ত নাম ব্যবহার করতে হবে।\n৪. সংশোধন ও অপসারণ: কোনো তথ্যে আপত্তি থাকলে সংশোধন অনুরোধ ফর্মের মাধ্যমে আবেদন করা যাবে।",
      bodyEn:
        "This document is a preliminary draft and MUST be reviewed and finalized by qualified legal counsel before production launch.\n\n1. Neutral Platform: This website provides neutral informational listings and private case-diary tools for advocates. It does not offer paid placements, endorsements, or legal advice.\n2. User Responsibility: Advocates are responsible for the accuracy and confidentiality of their records. Cases involving children, sexual offences, family matters, or closed hearings may never be published.\n3. Short Party Names: Only short party names should appear in published cause list entries.\n4. Corrections & Removals: Anyone may submit a correction or removal request through the public requests form.",
    },
  });

  await prisma.siteContent.upsert({
    where: { slug: "privacy-policy" },
    update: {},
    create: {
      slug: "privacy-policy",
      isDraft: true,
      titleBn: "গোপনীয়তা নীতি (খসড়া — আইনি পর্যালোচনার জন্য)",
      titleEn: "Privacy Policy (Draft — For Legal Review)",
      bodyBn:
        "এই নথিটি একটি প্রাথমিক খসড়া। প্রকাশের পূর্বে বাংলাদেশি আইন ও ডেটা সুরক্ষা বিধান অনুযায়ী পর্যালোচনা করা আবশ্যক।\n\n১. কখনোই প্রকাশ না করা তথ্য: বার কাউন্সিল এনরোলমেন্ট নম্বর, যাচাইকরণ নথি, মামলার ব্যক্তিগত নোট, ফলাফল সংক্রান্ত ব্যক্তিগত নোট এবং সংবেদনশীল মামলাসমূহ কখনোই সর্বজনীনভাবে দেখানো হয় না।\n২. ঐচ্ছিক দৃশ্যমানতা: বাসার ঠিকানা ও ইমেইল কেবল সংশ্লিষ্ট আইনজীবীর সম্মতিতে (opt-in) প্রকাশিত হয়।\n৩. সেশন ও লগইন নিরাপত্তা: মোবাইল OTP হ্যাশ করে সংরক্ষণ করা হয় এবং সেশন কুকি HttpOnly হিসেবে সুরক্ষিত থাকে।\n৪. অডিট লগ ও ব্যাকআপ: প্রশাসনিক পরিবর্তনসমূহ অডিট লগে লিপিবদ্ধ হয় এবং নিয়মিত এনক্রিপ্টেড ব্যাকআপ নেওয়ার সুপারিশ করা হয়।",
      bodyEn:
        "This document is a preliminary draft and MUST be reviewed against applicable Bangladesh laws before production launch.\n\n1. Never-Public Data: Bar Council enrolment numbers, verification documents, private case notes, outcome notes, and sensitive cases are never exposed publicly.\n2. Opt-In Visibility: Home addresses and emails are hidden by default and displayed only when explicitly enabled by the advocate.\n3. Session & Auth Security: OTP codes are stored hashed with expiration and attempt limits. Sessions use HttpOnly cookies.\n4. Audit Logs & Backups: Administrative changes are recorded in an audit log. Regular encrypted database backups are recommended.",
    },
  });

  // 3. Official administrative geography: all 8 Divisions & 64 Districts of Bangladesh
  const districtBySlug = new Map<string, { id: string }>();
  for (const divData of BANGLADESH_DIVISIONS) {
    const div = await prisma.division.upsert({
      where: { slug: divData.slug },
      update: { nameBn: divData.nameBn, nameEn: divData.nameEn, sortOrder: divData.sortOrder },
      create: {
        slug: divData.slug,
        nameBn: divData.nameBn,
        nameEn: divData.nameEn,
        sortOrder: divData.sortOrder,
      },
    });
    for (let i = 0; i < divData.districts.length; i++) {
      const distData = divData.districts[i]!;
      const dist = await prisma.district.upsert({
        where: { slug: distData.slug },
        update: {
          divisionId: div.id,
          nameBn: distData.nameBn,
          nameEn: distData.nameEn,
          sortOrder: i + 1,
        },
        create: {
          divisionId: div.id,
          slug: distData.slug,
          nameBn: distData.nameBn,
          nameEn: distData.nameEn,
          sortOrder: i + 1,
        },
      });
      districtBySlug.set(dist.slug, dist);
    }
  }
  const dhakaDist = districtBySlug.get("dhaka-district")!;
  const ctgDist = districtBySlug.get("chattogram-district")!;
  const rajDist = districtBySlug.get("rajshahi-district")!;

  // 4. Clearly marked FICTIONAL sample courts (no invented real contact details)
  const court1 = await prisma.court.upsert({
    where: { slug: "fictional-dhaka-civil-court" },
    update: {},
    create: {
      districtId: dhakaDist.id,
      slug: "fictional-dhaka-civil-court",
      nameBn: "[কাল্পনিক] ঢাকা নমুনা জেলা জজ আদালত",
      nameEn: "[FICTIONAL] Dhaka Sample District Judge Court",
      courtType: "DISTRICT_JUDGE",
      address: "[FICTIONAL] Sample Court Road, Dhaka (Replace via Admin CSV import)",
      latitude: 23.7104,
      longitude: 90.4074,
      phone: null,
      email: null,
      officialLinks: [],
      source: "FICTIONAL SAMPLE SEED — replace with verified official data entered by Admin",
    },
  });

  const court2 = await prisma.court.upsert({
    where: { slug: "fictional-dhaka-high-court" },
    update: {},
    create: {
      districtId: dhakaDist.id,
      slug: "fictional-dhaka-high-court",
      nameBn: "[কাল্পনিক] নমুনা হাইকোর্ট বিভাগ বেঞ্চ",
      nameEn: "[FICTIONAL] Sample High Court Division Bench",
      courtType: "SUPREME_HIGH_COURT",
      address: "[FICTIONAL] Sample Annex Building, Dhaka (Replace via Admin)",
      latitude: 23.7295,
      longitude: 90.4038,
      phone: null,
      email: null,
      officialLinks: [],
      source: "FICTIONAL SAMPLE SEED — replace with verified official data entered by Admin",
    },
  });

  const court3 = await prisma.court.upsert({
    where: { slug: "fictional-chattogram-cjm" },
    update: {},
    create: {
      districtId: ctgDist.id,
      slug: "fictional-chattogram-cjm",
      nameBn: "[কাল্পনিক] চট্টগ্রাম নমুনা চিফ জুডিশিয়াল ম্যাজিস্ট্রেট আদালত",
      nameEn: "[FICTIONAL] Chattogram Sample CJM Court",
      courtType: "CHIEF_JUDICIAL_MAGISTRATE",
      address: "[FICTIONAL] Sample Hill Road, Chattogram (Replace via Admin)",
      latitude: 22.3384,
      longitude: 91.8317,
      phone: null,
      email: null,
      officialLinks: [],
      source: "FICTIONAL SAMPLE SEED — replace with verified official data entered by Admin",
    },
  });

  await prisma.court.upsert({
    where: { slug: "fictional-rajshahi-sessions" },
    update: {},
    create: {
      districtId: rajDist.id,
      slug: "fictional-rajshahi-sessions",
      nameBn: "[কাল্পনিক] রাজশাহী নমুনা দায়রা জজ আদালত",
      nameEn: "[FICTIONAL] Rajshahi Sample Sessions Judge Court",
      courtType: "SESSIONS",
      address: "[FICTIONAL] Sample Court Compound, Rajshahi (Replace via Admin)",
      latitude: 24.3745,
      longitude: 88.6042,
      phone: null,
      email: null,
      officialLinks: [],
      source: "FICTIONAL SAMPLE SEED — replace with verified official data entered by Admin",
    },
  });

  // 5. Case Types
  const caseTypesData = [
    { code: "TS", nameBn: "স্বত্ব মোকদ্দমা (Title Suit)", nameEn: "Title Suit", sortOrder: 1 },
    { code: "MS", nameBn: "অর্থ মোকদ্দমা (Money Suit)", nameEn: "Money Suit", sortOrder: 2 },
    { code: "CR", nameBn: "ফৌজদারি পিটিশন (CR Case)", nameEn: "Criminal Petition (CR)", sortOrder: 3 },
    { code: "GR", nameBn: "জিআর মামলা (GR Case)", nameEn: "GR Case", sortOrder: 4 },
    { code: "WRIT", nameBn: "রিট পিটিশন (Writ Petition)", nameEn: "Writ Petition", sortOrder: 5 },
    { code: "CA", nameBn: "দেওয়ানি আপিল (Civil Appeal)", nameEn: "Civil Appeal", sortOrder: 6 },
    { code: "CRM", nameBn: "ফৌজদারি বিবিধ (Criminal Misc)", nameEn: "Criminal Miscellaneous", sortOrder: 7 },
    { code: "FS", nameBn: "পারিবারিক মোকদ্দমা (Family Suit)", nameEn: "Family Suit", sortOrder: 8 },
  ];
  const caseTypes = new Map<string, string>();
  for (const ct of caseTypesData) {
    const row = await prisma.caseType.upsert({
      where: { code: ct.code },
      update: {},
      create: ct,
    });
    caseTypes.set(ct.code, row.id);
  }

  // 6. Expertise Areas
  const expertiseData = [
    { slug: "civil", nameBn: "দেওয়ানি আইন", nameEn: "Civil Law", sortOrder: 1 },
    { slug: "criminal", nameBn: "ফৌজদারি আইন", nameEn: "Criminal Law", sortOrder: 2 },
    { slug: "constitutional", nameBn: "সাংবিধানিক ও রিট", nameEn: "Constitutional & Writ", sortOrder: 3 },
    { slug: "land-property", nameBn: "জমি ও সম্পত্তি আইন", nameEn: "Land & Property", sortOrder: 4 },
    { slug: "corporate-tax", nameBn: "কোম্পানি ও কর আইন", nameEn: "Corporate & Tax", sortOrder: 5 },
    { slug: "labour", nameBn: "শ্রম আইন", nameEn: "Labour Law", sortOrder: 6 },
  ];
  const expertises = new Map<string, string>();
  for (const ex of expertiseData) {
    const row = await prisma.expertiseArea.upsert({
      where: { slug: ex.slug },
      update: {},
      create: ex,
    });
    expertises.set(ex.slug, row.id);
  }

  // 7. Admin User
  const adminMobile = process.env.ADMIN_MOBILE || "+8801700000000";
  const admin = await prisma.user.upsert({
    where: { mobile: adminMobile },
    update: { role: "ADMIN" },
    create: { mobile: adminMobile, role: "ADMIN", status: "ACTIVE", preferredLocale: "bn" },
  });

  // 8. Fictional Advocates
  const adv1User = await prisma.user.upsert({
    where: { mobile: "+8801700000001" },
    update: {},
    create: { mobile: "+8801700000001", role: "ADVOCATE", status: "ACTIVE", preferredLocale: "bn" },
  });
  const adv1 = await prisma.advocateProfile.upsert({
    where: { userId: adv1User.id },
    update: {},
    create: {
      userId: adv1User.id,
      slug: "fictional-adv-karim-ahmed",
      verificationStatus: "VERIFIED",
      verifiedAt: new Date(),
      verifiedById: admin.id,
      fullNameBn: "[কাল্পনিক] অ্যাডভোকেট করিম আহমেদ",
      fullNameEn: "[FICTIONAL] Advocate Karim Ahmed",
      email: "karim.fictional@example.test",
      isEmailPublic: true,
      isMobilePublic: true,
      homeAddress: "[FICTIONAL SECRET] House 99, Private Lane, Dhaka",
      isHomeAddressPublic: false,
      chamberAddress: "[FICTIONAL] Room 101, Sample Bar Building, Dhaka",
      chamberLat: 23.7115,
      chamberLng: 90.4085,
      barCouncilEnrolmentNo: "FICTIONAL-ENROL-0001",
      barAssociationName: "[FICTIONAL] Sample Dhaka Bar Association",
      yearsOfPractice: 12,
      languages: ["Bangla", "English"],
      bioBn: "এটি একটি কাল্পনিক নমুনা প্রোফাইল। দেওয়ানি ও ভূমি সংক্রান্ত মামলায় অনুশীলনকারী হিসেবে প্রদর্শিত।",
      bioEn: "This is a fictional sample profile representing a civil and land law practitioner.",
      smsRemindersEnabled: false,
    },
  });

  const adv2User = await prisma.user.upsert({
    where: { mobile: "+8801700000002" },
    update: {},
    create: { mobile: "+8801700000002", role: "ADVOCATE", status: "ACTIVE", preferredLocale: "bn" },
  });
  const adv2 = await prisma.advocateProfile.upsert({
    where: { userId: adv2User.id },
    update: {},
    create: {
      userId: adv2User.id,
      slug: "fictional-adv-nusrat-jahan",
      verificationStatus: "VERIFIED",
      verifiedAt: new Date(),
      verifiedById: admin.id,
      fullNameBn: "[কাল্পনিক] অ্যাডভোকেট নুসরাত জাহান",
      fullNameEn: "[FICTIONAL] Advocate Nusrat Jahan",
      email: "nusrat.fictional@example.test",
      isEmailPublic: false,
      isMobilePublic: true,
      homeAddress: "[FICTIONAL PUBLIC OPT-IN] Road 4, Sample Housing, Chattogram",
      isHomeAddressPublic: true,
      chamberAddress: "[FICTIONAL] Chamber 204, Sample Annex, Chattogram",
      chamberLat: 22.3392,
      chamberLng: 91.8325,
      barCouncilEnrolmentNo: "FICTIONAL-ENROL-0002",
      barAssociationName: "[FICTIONAL] Sample Chattogram Bar Association",
      yearsOfPractice: 8,
      languages: ["Bangla", "English"],
      bioBn: "এটি একটি কাল্পনিক নমুনা প্রোফাইল। ফৌজদারি ও রিট মামলায় অনুশীলনকারী হিসেবে প্রদর্শিত।",
      bioEn: "This is a fictional sample profile representing a criminal and writ practitioner.",
      smsRemindersEnabled: false,
    },
  });

  const adv3User = await prisma.user.upsert({
    where: { mobile: "+8801700000003" },
    update: {},
    create: { mobile: "+8801700000003", role: "ADVOCATE", status: "ACTIVE", preferredLocale: "bn" },
  });
  await prisma.advocateProfile.upsert({
    where: { userId: adv3User.id },
    update: {},
    create: {
      userId: adv3User.id,
      slug: "fictional-adv-pending-user",
      verificationStatus: "PENDING",
      fullNameBn: "[কাল্পনিক] অপেক্ষমাণ নমুনা আইনজীবী",
      fullNameEn: "[FICTIONAL] Pending Sample Advocate",
      barCouncilEnrolmentNo: "FICTIONAL-PENDING-0003",
      barAssociationName: "[FICTIONAL] Sample Bar",
      yearsOfPractice: 2,
      languages: ["Bangla"],
    },
  });

  // Link Courts & Expertise (idempotent)
  for (const [advId, cId] of [
    [adv1.id, court1.id],
    [adv1.id, court2.id],
    [adv2.id, court2.id],
    [adv2.id, court3.id],
  ] as const) {
    await prisma.advocateCourt.upsert({
      where: { advocateId_courtId: { advocateId: advId, courtId: cId } },
      update: {},
      create: { advocateId: advId, courtId: cId },
    });
  }
  for (const [advId, exSlug] of [
    [adv1.id, "civil"],
    [adv1.id, "land-property"],
    [adv2.id, "criminal"],
    [adv2.id, "constitutional"],
  ] as const) {
    const exId = expertises.get(exSlug)!;
    await prisma.advocateExpertise.upsert({
      where: { advocateId_expertiseAreaId: { advocateId: advId, expertiseAreaId: exId } },
      update: {},
      create: { advocateId: advId, expertiseAreaId: exId },
    });
  }

  // 9. Sample Cases (idempotent check by count)
  const existingCases = await prisma.case.count();
  if (existingCases === 0) {
    const today = isoToUtcDate(getDhakaOffsetDateISO(0));
    const tomorrow = isoToUtcDate(getDhakaOffsetDateISO(1));
    const lastMonth = isoToUtcDate(getDhakaOffsetDateISO(-30));
    const twoMonthsAgo = isoToUtcDate(getDhakaOffsetDateISO(-60));
    const pastOverdue = isoToUtcDate(getDhakaOffsetDateISO(-10));

    // Public case with hearing history (Advocate 1)
    const c1 = await prisma.case.create({
      data: {
        advocateId: adv1.id,
        courtId: court1.id,
        caseTypeId: caseTypes.get("TS")!,
        caseNumber: "101",
        caseNumberNorm: normalizeCaseNumber("101"),
        caseYear: 2025,
        sideRepresented: "PLAINTIFF",
        partyOneShortName: "[নমুনা] রহিম",
        partyTwoShortName: "[নমুনা] করিম",
        previousDate: lastMonth,
        previousStage: "জবাব দাখিল",
        nextDate: today,
        nextStage: "ইস্যু গঠন ও শুনানি",
        privateNotes: "SECRET_NOTE_ADV1_DO_NOT_EXPOSE: মক্কেলের মূল দলিল চেম্বারে সংরক্ষিত।",
        isPublic: true,
        status: "OPEN",
      },
    });
    await prisma.caseHearing.createMany({
      data: [
        { caseId: c1.id, hearingDate: twoMonthsAgo, stage: "সমন জারি", note: "সমন ফি জমা", createdById: adv1User.id },
        { caseId: c1.id, hearingDate: lastMonth, stage: "জবাব দাখিল", note: "বিবাদী সময় চেয়েছে", createdById: adv1User.id },
      ],
    });

    // Second case on same date (triggers date clash warning) + Private
    await prisma.case.create({
      data: {
        advocateId: adv1.id,
        courtId: court2.id,
        caseTypeId: caseTypes.get("WRIT")!,
        caseNumber: "245",
        caseNumberNorm: normalizeCaseNumber("245"),
        caseYear: 2026,
        sideRepresented: "PETITIONER",
        partyOneShortName: "[FICTIONAL] ABC Corp",
        partyTwoShortName: "[FICTIONAL] Authority",
        previousDate: lastMonth,
        previousStage: "Rule Issued",
        nextDate: today,
        nextStage: "Hearing on Stay",
        privateNotes: "SECRET_PRIVATE_CASE_NOTE: Must never appear in public search.",
        isPublic: false,
        status: "OPEN",
      },
    });

    // Tomorrow case (triggers reminder runner)
    await prisma.case.create({
      data: {
        advocateId: adv1.id,
        courtId: court1.id,
        caseTypeId: caseTypes.get("MS")!,
        caseNumber: "55",
        caseNumberNorm: normalizeCaseNumber("55"),
        caseYear: 2025,
        sideRepresented: "DEFENDANT",
        partyOneShortName: "[নমুনা] ব্যাংক",
        partyTwoShortName: "[নমুনা] সেলিম",
        previousDate: lastMonth,
        previousStage: "নথি উপস্থাপন",
        nextDate: tomorrow,
        nextStage: "সাক্ষ্য গ্রহণ",
        privateNotes: "Internal prep notes only.",
        isPublic: true,
        status: "OPEN",
      },
    });

    // Overdue case with past date & no future nextDate
    await prisma.case.create({
      data: {
        advocateId: adv1.id,
        courtId: court1.id,
        caseTypeId: caseTypes.get("CA")!,
        caseNumber: "19",
        caseNumberNorm: normalizeCaseNumber("19"),
        caseYear: 2024,
        sideRepresented: "APPELLANT",
        partyOneShortName: "[নমুনা] জামাল",
        partyTwoShortName: "[নমুনা] হাসান",
        previousDate: twoMonthsAgo,
        previousStage: "শুনানি",
        nextDate: pastOverdue,
        nextStage: "পরবর্তী তারিখ নির্ধারণ হয়নি",
        privateNotes: "Check certified copy order.",
        isPublic: false,
        status: "OPEN",
      },
    });

    // Sensitive Family Matter (always private — guarded by DB CHECK constraint)
    await prisma.case.create({
      data: {
        advocateId: adv1.id,
        courtId: court1.id,
        caseTypeId: caseTypes.get("FS")!,
        caseNumber: "88",
        caseNumberNorm: normalizeCaseNumber("88"),
        caseYear: 2026,
        sideRepresented: "PETITIONER",
        partyOneShortName: "[নমুনা] ক",
        partyTwoShortName: "[নমুনা] খ",
        nextDate: tomorrow,
        nextStage: "মধ্যস্থতা",
        privateNotes: "Sensitive family matter.",
        isPublic: false,
        isFamilyMatter: true,
        status: "OPEN",
      },
    });

    // Closed cases for statistics testing (Advocate 1)
    await prisma.case.createMany({
      data: [
        {
          advocateId: adv1.id,
          courtId: court1.id,
          caseTypeId: caseTypes.get("TS")!,
          caseNumber: "12",
          caseNumberNorm: "12",
          caseYear: 2023,
          sideRepresented: "PLAINTIFF",
          partyOneShortName: "[নমুনা] পক্ষ ১",
          partyTwoShortName: "[নমুনা] পক্ষ ২",
          status: "CLOSED",
          outcome: "DECIDED_FOR_CLIENT",
          closedAt: lastMonth,
          outcomeNote: "Private outcome note",
          isPublic: false,
        },
        {
          advocateId: adv1.id,
          courtId: court1.id,
          caseTypeId: caseTypes.get("MS")!,
          caseNumber: "34",
          caseNumberNorm: "34",
          caseYear: 2023,
          sideRepresented: "DEFENDANT",
          partyOneShortName: "[নমুনা] পক্ষ ৩",
          partyTwoShortName: "[নমুনা] পক্ষ ৪",
          status: "CLOSED",
          outcome: "COMPROMISED",
          closedAt: lastMonth,
          isPublic: false,
        },
      ],
    });

    // Advocate 2 cases (for cross-advocate isolation tests)
    await prisma.case.create({
      data: {
        advocateId: adv2.id,
        courtId: court3.id,
        caseTypeId: caseTypes.get("GR")!,
        caseNumber: "404",
        caseNumberNorm: "404",
        caseYear: 2026,
        sideRepresented: "DEFENCE",
        partyOneShortName: "[নমুনা] রাষ্ট্র",
        partyTwoShortName: "[নমুনা] আসামি নমুনা",
        previousDate: lastMonth,
        previousStage: "চার্জ গঠন",
        nextDate: today,
        nextStage: "সাক্ষী শুনানি",
        privateNotes: "ADV2_PRIVATE_SECRET_NOTE",
        isPublic: true,
        status: "OPEN",
      },
    });

    await prisma.case.create({
      data: {
        advocateId: adv2.id,
        courtId: court3.id,
        caseTypeId: caseTypes.get("CR")!,
        caseNumber: "77",
        caseNumberNorm: "77",
        caseYear: 2026,
        sideRepresented: "DEFENCE",
        partyOneShortName: "[নমুনা] অভিযোগকারী",
        partyTwoShortName: "[নমুনা] অভিযুক্ত",
        nextDate: tomorrow,
        nextStage: "রুদ্ধদ্বার শুনানি",
        privateNotes: "SENSITIVE_CHILD_CASE_ADV2",
        isPublic: false,
        involvesChild: true,
        isClosedHearing: true,
        status: "OPEN",
      },
    });
  }

  console.log("Seed complete!");
  console.log("Fictional test accounts (login via mobile OTP, code printed in server console):");
  console.log(`  Admin:              ${adminMobile}`);
  console.log("  Verified Advocate1: +8801700000001");
  console.log("  Verified Advocate2: +8801700000002");
  console.log("  Pending Advocate3:  +8801700000003");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
