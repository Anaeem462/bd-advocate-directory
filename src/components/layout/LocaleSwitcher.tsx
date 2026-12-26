"use client";

/**
 * [বাংলা নোট] এক ক্লিকে বাংলা ও ইংরেজি ভাষা পরিবর্তনের বাটন (`/api/locale`-এ কুকি সেট করে)।
 */

import { useRouter } from "next/navigation";
import { Globe } from "lucide-react";
import { useState } from "react";
import type { AppLocale } from "@/i18n";

export function LocaleSwitcher({ locale, label }: { locale: AppLocale; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    const nextLocale: AppLocale = locale === "bn" ? "en" : "bn";
    try {
      await fetch("/api/locale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: nextLocale }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
      aria-label={`Switch language to ${label}`}
    >
      <Globe className="h-3.5 w-3.5 text-civic-700" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
