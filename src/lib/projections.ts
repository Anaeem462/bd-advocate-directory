/**
 * [বাংলা নোট] সতর্কতা — কঠোর পাবলিক ডেটা Allowlist! এনরোলমেন্ট নম্বর, যাচাইকরণ নথি, প্রাইভেট নোট বা সংবেদনশীল মামলা যেন কখনোই পাবলিক API/HTML-এ ফাঁস না হয় তা নিশ্চিত করে।
 */

import type { Prisma } from "@prisma/client";
import { getPublicFileUrl } from "./storage";

/**
 * STRICT PUBLIC PROJECTION ALLOWLISTS.
 * NEVER add `barCouncilEnrolmentNo`, `verificationDocuments`, `privateNotes`,
 * `outcomeNote`, or `statusNote` to any selector in this file.
 */

export const PUBLIC_ADVOCATE_CARD_SELECT = {
  id: true,
  slug: true,
  fullNameBn: true,
  fullNameEn: true,
  photoKey: true,
  barAssociationName: true,
  yearsOfPractice: true,
  languages: true,
  chamberAddress: true,
  verifiedAt: true,
  isMobilePublic: true,
  user: {
    select: {
      mobile: true,
    },
  },
  courts: {
    select: {
      court: {
        select: {
          id: true,
          slug: true,
          nameBn: true,
          nameEn: true,
          courtType: true,
          district: {
            select: {
              id: true,
              nameBn: true,
              nameEn: true,
              division: {
                select: {
                  id: true,
                  nameBn: true,
                  nameEn: true,
                },
              },
            },
          },
        },
      },
    },
  },
  expertiseAreas: {
    select: {
      expertiseArea: {
        select: {
          id: true,
          slug: true,
          nameBn: true,
          nameEn: true,
        },
      },
    },
  },
} satisfies Prisma.AdvocateProfileSelect;

export type PublicAdvocateCardRow = Prisma.AdvocateProfileGetPayload<{
  select: typeof PUBLIC_ADVOCATE_CARD_SELECT;
}>;

export function sanitizePublicAdvocateCard(row: PublicAdvocateCardRow) {
  return {
    id: row.id,
    slug: row.slug,
    fullNameBn: row.fullNameBn,
    fullNameEn: row.fullNameEn,
    photoUrl: getPublicFileUrl(row.photoKey),
    barAssociationName: row.barAssociationName,
    yearsOfPractice: row.yearsOfPractice,
    languages: row.languages,
    chamberAddress: row.chamberAddress,
    verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
    // Privacy-gated opt-in mobile number ONLY:
    mobile: row.isMobilePublic ? row.user.mobile : null,
    courts: row.courts.map((c) => ({
      id: c.court.id,
      slug: c.court.slug,
      nameBn: c.court.nameBn,
      nameEn: c.court.nameEn,
      courtType: c.court.courtType,
      districtId: c.court.district.id,
      divisionId: c.court.district.division.id,
    })),
    expertiseAreas: row.expertiseAreas.map((e) => e.expertiseArea),
  };
}

export const PUBLIC_ADVOCATE_DETAIL_SELECT = {
  ...PUBLIC_ADVOCATE_CARD_SELECT,
  bioBn: true,
  bioEn: true,
  chamberLat: true,
  chamberLng: true,
  email: true,
  isEmailPublic: true,
  isMobilePublic: true,
  homeAddress: true,
  isHomeAddressPublic: true,
  user: {
    select: {
      mobile: true,
    },
  },
} satisfies Prisma.AdvocateProfileSelect;

export type PublicAdvocateDetailRow = Prisma.AdvocateProfileGetPayload<{
  select: typeof PUBLIC_ADVOCATE_DETAIL_SELECT;
}>;

/**
 * Strips privacy-gated contact/homeAddress fields unless the advocate explicitly opted in.
 */
export function sanitizePublicAdvocateDetail(row: PublicAdvocateDetailRow) {
  return {
    id: row.id,
    slug: row.slug,
    fullNameBn: row.fullNameBn,
    fullNameEn: row.fullNameEn,
    photoUrl: getPublicFileUrl(row.photoKey),
    barAssociationName: row.barAssociationName,
    yearsOfPractice: row.yearsOfPractice,
    languages: row.languages,
    bioBn: row.bioBn,
    bioEn: row.bioEn,
    chamberAddress: row.chamberAddress,
    chamberLat: row.chamberLat,
    chamberLng: row.chamberLng,
    // Privacy-gated opt-in fields only:
    homeAddress: row.isHomeAddressPublic ? row.homeAddress : null,
    email: row.isEmailPublic ? row.email : null,
    mobile: row.isMobilePublic ? row.user.mobile : null,
    verifiedAt: row.verifiedAt,
    courts: row.courts.map((c) => c.court),
    expertiseAreas: row.expertiseAreas.map((e) => e.expertiseArea),
  };
}

/**
 * Strict Prisma where-clause guaranteeing private, archived, sensitive, or
 * unverified-advocate cases NEVER appear in any public listing or search.
 */
export const PUBLIC_CASE_WHERE: Prisma.CaseWhereInput = {
  isPublic: true,
  archivedAt: null,
  involvesChild: false,
  isSexualOffence: false,
  isFamilyMatter: false,
  isClosedHearing: false,
  advocate: {
    verificationStatus: "VERIFIED",
    user: {
      status: "ACTIVE",
    },
  },
};

export const PUBLIC_CASE_SELECT = {
  id: true,
  caseNumber: true,
  caseYear: true,
  sideRepresented: true,
  partyOneShortName: true,
  partyTwoShortName: true,
  previousDate: true,
  previousStage: true,
  nextDate: true,
  nextStage: true,
  status: true,
  court: {
    select: {
      id: true,
      slug: true,
      nameBn: true,
      nameEn: true,
      courtType: true,
      district: {
        select: {
          nameBn: true,
          nameEn: true,
        },
      },
    },
  },
  caseType: {
    select: {
      id: true,
      code: true,
      nameBn: true,
      nameEn: true,
    },
  },
  advocate: {
    select: {
      slug: true,
      fullNameBn: true,
      fullNameEn: true,
    },
  },
} satisfies Prisma.CaseSelect;
