/**
 * [বাংলা নোট] সকল ফর্ম ও API ইনপুটের Zod ভ্যালিডেশন। সংবেদনশীল মামলা (শিশু, যৌন অপরাধ, পারিবারিক, রুদ্ধদ্বার) পাবলিক করা এখানেই ব্লক করা হয়।
 */

import { z } from "zod";
import { normalizeBdMobile } from "./utils";
import { ALL_COURT_TYPE_VALUES } from "./court-templates";

export const bdMobileSchema = z
  .string()
  .trim()
  .min(10, "Invalid mobile number")
  .max(20, "Invalid mobile number")
  .transform((val, ctx) => {
    const norm = normalizeBdMobile(val);
    if (!norm) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX)",
      });
      return z.NEVER;
    }
    return norm;
  });

export const otpRequestSchema = z.object({
  mobile: bdMobileSchema,
  purpose: z.enum(["LOGIN", "REGISTER"]).default("LOGIN"),
});

export const otpVerifySchema = z.object({
  mobile: bdMobileSchema,
  code: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits"),
  purpose: z.enum(["LOGIN", "REGISTER"]).default("LOGIN"),
});

export const isoDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD");

export const optionalIsoDateSchema = z
  .union([isoDateSchema, z.literal(""), z.null(), z.undefined()])
  .transform((v) => (v && v.length > 0 ? v : null));

export const advocateProfileUpdateSchema = z.object({
  fullNameBn: z.string().trim().min(2).max(160),
  fullNameEn: z.string().trim().min(2).max(160),
  email: z
    .union([z.string().trim().email().max(254), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  isEmailPublic: z.boolean().default(false),
  isMobilePublic: z.boolean().default(true),
  homeAddress: z
    .union([z.string().trim().max(500), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  isHomeAddressPublic: z.boolean().default(false),
  chamberAddress: z
    .union([z.string().trim().max(500), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  chamberLat: z.union([z.number().min(-90).max(90), z.null()]).optional(),
  chamberLng: z.union([z.number().min(-180).max(180), z.null()]).optional(),
  barAssociationName: z
    .union([z.string().trim().max(200), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  yearsOfPractice: z.coerce.number().int().min(0).max(80).default(0),
  languages: z.array(z.string().trim().min(1).max(40)).min(1).max(10).default(["Bangla"]),
  bioBn: z
    .union([z.string().trim().max(2000), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  bioEn: z
    .union([z.string().trim().max(2000), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  courtIds: z.array(z.string().uuid()).max(50).default([]),
  expertiseAreaIds: z.array(z.string().uuid()).max(30).default([]),
  smsRemindersEnabled: z.boolean().default(false),
});

export const advocateRegistrationSchema = advocateProfileUpdateSchema.extend({
  barCouncilEnrolmentNo: z.string().trim().min(3).max(100),
});

export const caseSideValues = [
  "PLAINTIFF",
  "DEFENDANT",
  "PETITIONER",
  "RESPONDENT",
  "PROSECUTION",
  "DEFENCE",
  "APPELLANT",
] as const;

export const caseOutcomeValues = [
  "DECIDED_FOR_CLIENT",
  "DECIDED_AGAINST",
  "COMPROMISED",
  "WITHDRAWN",
  "TRANSFERRED",
  "PENDING_APPEAL",
] as const;

const baseCaseSchema = z.object({
  courtId: z.string().uuid(),
  caseTypeId: z.string().uuid(),
  caseNumber: z.string().trim().min(1).max(60),
  caseYear: z.coerce.number().int().min(1947).max(2100),
  sideRepresented: z.enum(caseSideValues),
  partyOneShortName: z.string().trim().min(1).max(100),
  partyTwoShortName: z.string().trim().min(1).max(100),
  previousDate: optionalIsoDateSchema,
  previousStage: z
    .union([z.string().trim().max(200), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  nextDate: optionalIsoDateSchema,
  nextStage: z
    .union([z.string().trim().max(200), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  privateNotes: z
    .union([z.string().trim().max(5000), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  isPublic: z.boolean().default(false),
  involvesChild: z.boolean().default(false),
  isSexualOffence: z.boolean().default(false),
  isFamilyMatter: z.boolean().default(false),
  isClosedHearing: z.boolean().default(false),
});

export const caseWriteSchema = baseCaseSchema.superRefine((data, ctx) => {
  const isSensitive =
    data.involvesChild ||
    data.isSexualOffence ||
    data.isFamilyMatter ||
    data.isClosedHearing;
  if (isSensitive && data.isPublic) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["isPublic"],
      message:
        "Cases involving children, sexual offences, family matters, or closed hearings can never be made public.",
    });
  }
});

export const hearingUpdateSchema = z.object({
  nextDate: isoDateSchema,
  nextStage: z
    .union([z.string().trim().max(200), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  previousNote: z
    .union([z.string().trim().max(2000), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const caseCloseSchema = z.object({
  outcome: z.enum(caseOutcomeValues),
  outcomeNote: z
    .union([z.string().trim().max(2000), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const courtWriteSchema = z.object({
  districtId: z.string().uuid(),
  parentCourtId: z
    .union([z.string().uuid(), z.literal(""), z.null(), z.undefined()])
    .transform((v) => (v && v.length > 0 ? v : null)),
  nameBn: z.string().trim().min(2).max(220),
  nameEn: z.string().trim().min(2).max(220),
  courtType: z.enum(ALL_COURT_TYPE_VALUES),
  designation: z
    .union([z.string().trim().max(120), z.literal(""), z.null(), z.undefined()])
    .transform((v) => (v && v.length > 0 ? v : null)),
  unitNumber: z
    .union([z.coerce.number().int().min(1).max(200), z.null(), z.undefined()])
    .transform((v) => (typeof v === "number" && Number.isFinite(v) ? v : null)),
  address: z
    .union([z.string().trim().max(500), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  latitude: z.union([z.coerce.number().min(-90).max(90), z.null()]).optional(),
  longitude: z.union([z.coerce.number().min(-180).max(180), z.null()]).optional(),
  phone: z
    .union([z.string().trim().max(80), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  email: z
    .union([z.string().trim().email().max(254), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  officialLinks: z
    .array(
      z.object({
        labelBn: z.string().trim().min(1).max(120),
        labelEn: z.string().trim().min(1).max(120),
        url: z.string().trim().url().refine((u) => u.startsWith("https://") || u.startsWith("http://")),
      })
    )
    .max(10)
    .default([]),
  source: z.string().trim().min(2).max(400),
  isActive: z.boolean().default(true),
});

export const courtBulkGenerateSchema = z.object({
  districtId: z.string().uuid(),
  parentCourtId: z
    .union([z.string().uuid(), z.literal(""), z.null(), z.undefined()])
    .transform((v) => (v && v.length > 0 ? v : null)),
  source: z.string().trim().min(2).max(400),
  address: z
    .union([z.string().trim().max(500), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  items: z
    .array(
      z.object({
        templateKey: z.string().trim().min(1).max(120),
        count: z.coerce.number().int().min(1).max(30),
        startFrom: z.coerce.number().int().min(1).max(200).default(1),
      })
    )
    .min(1)
    .max(30),
});

export const correctionRequestSchema = z.object({
  targetType: z.enum(["ADVOCATE", "COURT", "CASE", "OTHER"]),
  targetId: z
    .union([z.string().trim().max(160), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  requesterName: z.string().trim().min(2).max(160),
  requesterContact: z.string().trim().min(5).max(200),
  requestType: z.enum(["CORRECTION", "REMOVAL", "PRIVACY_CONCERN"]),
  details: z.string().trim().min(10).max(3000),
});

export const isCaseSensitive = (c: {
  involvesChild: boolean;
  isSexualOffence: boolean;
  isFamilyMatter: boolean;
  isClosedHearing: boolean;
}): boolean =>
  c.involvesChild || c.isSexualOffence || c.isFamilyMatter || c.isClosedHearing;
