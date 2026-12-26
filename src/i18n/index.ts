/**
 * [বাংলা নোট] সার্ভার-সাইড ভাষা (বাংলা `bn` ডিফল্ট, ইংরেজি `en`) নির্বাচন ও কুকি থেকে ডিকশনারি লোড করার হেল্পার।
 */

import { cookies } from "next/headers";
import { bn } from "./bn";
import { en } from "./en";
import type { AppLocale, Dictionary } from "./types";

export const LOCALE_COOKIE = "bd_adv_locale";

export function getDictionary(locale: AppLocale): Dictionary {
  return locale === "en" ? en : bn;
}

export async function getServerLocale(): Promise<AppLocale> {
  const store = await cookies();
  const val = store.get(LOCALE_COOKIE)?.value;
  return val === "en" ? "en" : "bn";
}

export function pickLocalized(
  locale: AppLocale,
  bnValue: string | null | undefined,
  enValue: string | null | undefined
): string {
  if (locale === "en") {
    return enValue || bnValue || "";
  }
  return bnValue || enValue || "";
}

export type { AppLocale, Dictionary };
