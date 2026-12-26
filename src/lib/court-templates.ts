/**
 * [বাংলা নোট] বাংলাদেশের আদালতের স্ট্যান্ডার্ড ধরন, ক্যাটাগরি ম্যাপিং ও নাম তৈরির টেমপ্লেট (কোনো জেলায় কাল্পনিক সংখ্যা অনুমান করা হয় না)।
 */

import type { CourtType } from "@prisma/client";
import { toBanglaDigits } from "./utils";

export type CourtCategory =
  | "SUPREME"
  | "CIVIL_AND_SESSIONS"
  | "JUDICIAL_MAGISTRACY"
  | "METROPOLITAN_MAGISTRACY"
  | "TRIBUNALS_AND_SPECIAL";

export interface CourtTemplate {
  key: string;
  category: CourtCategory;
  courtType: CourtType;
  labelBn: string;
  labelEn: string;
  /** Default count shown in Admin bulk generator UI (Admin always confirms/adjusts!) */
  suggestedCount: number;
  supportsMultiple: boolean;
}

export const COURT_CATEGORY_LABELS: Record<CourtCategory, { bn: string; en: string }> = {
  SUPREME: {
    bn: "সুপ্রিম কোর্ট",
    en: "Supreme Court",
  },
  CIVIL_AND_SESSIONS: {
    bn: "জেলা ও দায়রা জজ আদালতসমূহ",
    en: "District & Sessions Judge Courts",
  },
  JUDICIAL_MAGISTRACY: {
    bn: "চিফ জুডিশিয়াল ম্যাজিস্ট্রেট আদালতসমূহ",
    en: "Chief Judicial Magistrate Courts",
  },
  METROPOLITAN_MAGISTRACY: {
    bn: "মেট্রোপলিটন ম্যাজিস্ট্রেট আদালতসমূহ",
    en: "Metropolitan Magistrate Courts",
  },
  TRIBUNALS_AND_SPECIAL: {
    bn: "ট্রাইব্যুনাল ও বিশেষ আদালতসমূহ",
    en: "Tribunals & Special Courts",
  },
};

export function getCourtCategoryForType(courtType: CourtType | string): CourtCategory {
  switch (courtType) {
    case "SUPREME_APPELLATE":
    case "SUPREME_HIGH_COURT":
      return "SUPREME";
    case "DISTRICT_JUDGE":
    case "ADDITIONAL_DISTRICT_JUDGE":
    case "JOINT_DISTRICT_JUDGE":
    case "SENIOR_ASSISTANT_JUDGE":
    case "ASSISTANT_JUDGE":
    case "SESSIONS":
    case "METROPOLITAN_SESSIONS":
      return "CIVIL_AND_SESSIONS";
    case "CHIEF_JUDICIAL_MAGISTRATE":
    case "ADDITIONAL_CHIEF_JUDICIAL_MAGISTRATE":
    case "SENIOR_JUDICIAL_MAGISTRATE":
    case "JUDICIAL_MAGISTRATE":
      return "JUDICIAL_MAGISTRACY";
    case "CHIEF_METROPOLITAN_MAGISTRATE":
    case "ADDITIONAL_CHIEF_METROPOLITAN_MAGISTRATE":
    case "METROPOLITAN_MAGISTRATE":
      return "METROPOLITAN_MAGISTRACY";
    default:
      return "TRIBUNALS_AND_SPECIAL";
  }
}

/**
 * Standard Bangladesh court designations (templates only — NO district-specific
 * invented counts). Admins select which courts exist in each district and enter
 * the exact count & verified source attribution.
 */
export const BANGLADESH_COURT_TEMPLATES: CourtTemplate[] = [
  // Civil & Sessions
  {
    key: "DISTRICT_AND_SESSIONS_JUDGE",
    category: "CIVIL_AND_SESSIONS",
    courtType: "DISTRICT_JUDGE",
    labelBn: "জেলা ও দায়রা জজ আদালত",
    labelEn: "District & Sessions Judge Court",
    suggestedCount: 1,
    supportsMultiple: false,
  },
  {
    key: "ADDITIONAL_DISTRICT_AND_SESSIONS_JUDGE",
    category: "CIVIL_AND_SESSIONS",
    courtType: "ADDITIONAL_DISTRICT_JUDGE",
    labelBn: "অতিরিক্ত জেলা ও দায়রা জজ আদালত",
    labelEn: "Additional District & Sessions Judge Court",
    suggestedCount: 2,
    supportsMultiple: true,
  },
  {
    key: "JOINT_DISTRICT_AND_SESSIONS_JUDGE",
    category: "CIVIL_AND_SESSIONS",
    courtType: "JOINT_DISTRICT_JUDGE",
    labelBn: "যুগ্ম জেলা ও দায়রা জজ আদালত",
    labelEn: "Joint District & Sessions Judge Court",
    suggestedCount: 2,
    supportsMultiple: true,
  },
  {
    key: "SENIOR_ASSISTANT_JUDGE",
    category: "CIVIL_AND_SESSIONS",
    courtType: "SENIOR_ASSISTANT_JUDGE",
    labelBn: "সিনিয়র সহকারী জজ আদালত",
    labelEn: "Senior Assistant Judge Court",
    suggestedCount: 1,
    supportsMultiple: true,
  },
  {
    key: "ASSISTANT_JUDGE",
    category: "CIVIL_AND_SESSIONS",
    courtType: "ASSISTANT_JUDGE",
    labelBn: "সহকারী জজ আদালত",
    labelEn: "Assistant Judge Court",
    suggestedCount: 1,
    supportsMultiple: true,
  },
  {
    key: "METROPOLITAN_SESSIONS_JUDGE",
    category: "CIVIL_AND_SESSIONS",
    courtType: "METROPOLITAN_SESSIONS",
    labelBn: "মহানগর দায়রা জজ আদালত",
    labelEn: "Metropolitan Sessions Judge Court",
    suggestedCount: 1,
    supportsMultiple: true,
  },

  // Judicial Magistracy
  {
    key: "CHIEF_JUDICIAL_MAGISTRATE",
    category: "JUDICIAL_MAGISTRACY",
    courtType: "CHIEF_JUDICIAL_MAGISTRATE",
    labelBn: "চিফ জুডিশিয়াল ম্যাজিস্ট্রেট আদালত",
    labelEn: "Chief Judicial Magistrate Court",
    suggestedCount: 1,
    supportsMultiple: false,
  },
  {
    key: "ADDITIONAL_CHIEF_JUDICIAL_MAGISTRATE",
    category: "JUDICIAL_MAGISTRACY",
    courtType: "ADDITIONAL_CHIEF_JUDICIAL_MAGISTRATE",
    labelBn: "অতিরিক্ত চিফ জুডিশিয়াল ম্যাজিস্ট্রেট আদালত",
    labelEn: "Additional Chief Judicial Magistrate Court",
    suggestedCount: 1,
    supportsMultiple: true,
  },
  {
    key: "SENIOR_JUDICIAL_MAGISTRATE",
    category: "JUDICIAL_MAGISTRACY",
    courtType: "SENIOR_JUDICIAL_MAGISTRATE",
    labelBn: "সিনিয়র জুডিশিয়াল ম্যাজিস্ট্রেট আদালত",
    labelEn: "Senior Judicial Magistrate Court",
    suggestedCount: 2,
    supportsMultiple: true,
  },
  {
    key: "JUDICIAL_MAGISTRATE",
    category: "JUDICIAL_MAGISTRACY",
    courtType: "JUDICIAL_MAGISTRATE",
    labelBn: "জুডিশিয়াল ম্যাজিস্ট্রেট আদালত",
    labelEn: "Judicial Magistrate Court",
    suggestedCount: 2,
    supportsMultiple: true,
  },

  // Metropolitan Magistracy
  {
    key: "CHIEF_METROPOLITAN_MAGISTRATE",
    category: "METROPOLITAN_MAGISTRACY",
    courtType: "CHIEF_METROPOLITAN_MAGISTRATE",
    labelBn: "চিফ মেট্রোপলিটন ম্যাজিস্ট্রেট আদালত",
    labelEn: "Chief Metropolitan Magistrate Court",
    suggestedCount: 1,
    supportsMultiple: false,
  },
  {
    key: "ADDITIONAL_CHIEF_METROPOLITAN_MAGISTRATE",
    category: "METROPOLITAN_MAGISTRACY",
    courtType: "ADDITIONAL_CHIEF_METROPOLITAN_MAGISTRATE",
    labelBn: "অতিরিক্ত চিফ মেট্রোপলিটন ম্যাজিস্ট্রেট আদালত",
    labelEn: "Additional Chief Metropolitan Magistrate Court",
    suggestedCount: 1,
    supportsMultiple: true,
  },
  {
    key: "METROPOLITAN_MAGISTRATE",
    category: "METROPOLITAN_MAGISTRACY",
    courtType: "METROPOLITAN_MAGISTRATE",
    labelBn: "মেট্রোপলিটন ম্যাজিস্ট্রেট আদালত",
    labelEn: "Metropolitan Magistrate Court",
    suggestedCount: 2,
    supportsMultiple: true,
  },

  // Tribunals & Special Courts
  {
    key: "NARI_O_SHISHU_TRIBUNAL",
    category: "TRIBUNALS_AND_SPECIAL",
    courtType: "NARI_O_SHISHU_TRIBUNAL",
    labelBn: "নারী ও শিশু নির্যাতন দমন ট্রাইব্যুনাল",
    labelEn: "Nari o Shishu Nirjatan Daman Tribunal",
    suggestedCount: 1,
    supportsMultiple: true,
  },
  {
    key: "SPEEDY_TRIAL_TRIBUNAL",
    category: "TRIBUNALS_AND_SPECIAL",
    courtType: "SPEEDY_TRIAL_TRIBUNAL",
    labelBn: "দ্রুত বিচার ট্রাইব্যুনাল",
    labelEn: "Speedy Trial Tribunal",
    suggestedCount: 1,
    supportsMultiple: true,
  },
  {
    key: "CYBER_TRIBUNAL",
    category: "TRIBUNALS_AND_SPECIAL",
    courtType: "CYBER_TRIBUNAL",
    labelBn: "সাইবার ট্রাইব্যুনাল",
    labelEn: "Cyber Tribunal",
    suggestedCount: 1,
    supportsMultiple: true,
  },
  {
    key: "SPECIAL_JUDGE_COURT",
    category: "TRIBUNALS_AND_SPECIAL",
    courtType: "SPECIAL_JUDGE",
    labelBn: "বিশেষ জজ আদালত",
    labelEn: "Special Judge Court",
    suggestedCount: 1,
    supportsMultiple: true,
  },
  {
    key: "FAMILY_COURT",
    category: "TRIBUNALS_AND_SPECIAL",
    courtType: "FAMILY",
    labelBn: "পারিবারিক আদালত",
    labelEn: "Family Court",
    suggestedCount: 1,
    supportsMultiple: true,
  },
  {
    key: "ARTHA_RIN_ADALAT",
    category: "TRIBUNALS_AND_SPECIAL",
    courtType: "ARTHA_RIN",
    labelBn: "অর্থ ঋণ আদালত",
    labelEn: "Artha Rin Adalat (Money Loan Court)",
    suggestedCount: 1,
    supportsMultiple: true,
  },
  {
    key: "LABOUR_COURT",
    category: "TRIBUNALS_AND_SPECIAL",
    courtType: "LABOUR",
    labelBn: "শ্রম আদালত",
    labelEn: "Labour Court",
    suggestedCount: 1,
    supportsMultiple: true,
  },
  {
    key: "ADMINISTRATIVE_TRIBUNAL",
    category: "TRIBUNALS_AND_SPECIAL",
    courtType: "ADMINISTRATIVE",
    labelBn: "প্রশাসনিক ট্রাইব্যুনাল",
    labelEn: "Administrative Tribunal",
    suggestedCount: 1,
    supportsMultiple: true,
  },
  {
    key: "ENVIRONMENT_COURT",
    category: "TRIBUNALS_AND_SPECIAL",
    courtType: "ENVIRONMENT_COURT",
    labelBn: "পরিবেশ আদালত",
    labelEn: "Environment Court",
    suggestedCount: 1,
    supportsMultiple: true,
  },
  {
    key: "LAND_SURVEY_TRIBUNAL",
    category: "TRIBUNALS_AND_SPECIAL",
    courtType: "LAND_SURVEY_TRIBUNAL",
    labelBn: "ল্যান্ড সার্ভে ট্রাইব্যুনাল",
    labelEn: "Land Survey Tribunal",
    suggestedCount: 1,
    supportsMultiple: true,
  },
  {
    key: "SPECIAL_TRIBUNAL",
    category: "TRIBUNALS_AND_SPECIAL",
    courtType: "TRIBUNAL",
    labelBn: "বিশেষ ট্রাইব্যুনাল",
    labelEn: "Special Tribunal",
    suggestedCount: 1,
    supportsMultiple: true,
  },
];

export function buildGeneratedCourtName(params: {
  template: CourtTemplate;
  districtNameBn: string;
  districtNameEn: string;
  unitNumber: number | null;
  totalCount: number;
}): { nameBn: string; nameEn: string } {
  const { template, districtNameBn, districtNameEn, unitNumber, totalCount } = params;
  const showNumber = unitNumber != null && (totalCount > 1 || unitNumber > 1);
  if (showNumber) {
    return {
      nameBn: `${template.labelBn}-${toBanglaDigits(unitNumber)}, ${districtNameBn}`,
      nameEn: `${template.labelEn}-${unitNumber}, ${districtNameEn}`,
    };
  }
  return {
    nameBn: `${template.labelBn}, ${districtNameBn}`,
    nameEn: `${template.labelEn}, ${districtNameEn}`,
  };
}

export const ALL_COURT_TYPE_VALUES = [
  "SUPREME_APPELLATE",
  "SUPREME_HIGH_COURT",
  "DISTRICT_JUDGE",
  "ADDITIONAL_DISTRICT_JUDGE",
  "JOINT_DISTRICT_JUDGE",
  "SENIOR_ASSISTANT_JUDGE",
  "ASSISTANT_JUDGE",
  "SESSIONS",
  "METROPOLITAN_SESSIONS",
  "CHIEF_JUDICIAL_MAGISTRATE",
  "ADDITIONAL_CHIEF_JUDICIAL_MAGISTRATE",
  "SENIOR_JUDICIAL_MAGISTRATE",
  "JUDICIAL_MAGISTRATE",
  "CHIEF_METROPOLITAN_MAGISTRATE",
  "ADDITIONAL_CHIEF_METROPOLITAN_MAGISTRATE",
  "METROPOLITAN_MAGISTRATE",
  "SPECIAL_JUDGE",
  "NARI_O_SHISHU_TRIBUNAL",
  "SPEEDY_TRIAL_TRIBUNAL",
  "CYBER_TRIBUNAL",
  "TRIBUNAL",
  "LABOUR",
  "ADMINISTRATIVE",
  "FAMILY",
  "ARTHA_RIN",
  "ENVIRONMENT_COURT",
  "LAND_SURVEY_TRIBUNAL",
  "OTHER",
] as const;
