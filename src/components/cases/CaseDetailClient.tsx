"use client";

/**
 * [বাংলা নোট] মামলার বিস্তারিত পেজের অ্যাকশন: পরবর্তী তারিখ হালনাগাদ (ইতিহাস সংরক্ষণসহ), মামলা নিষ্পত্তি/বন্ধ ও আর্কাইভ/পুনরুদ্ধার।
 */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/i18n/client";

export function CaseDetailActions({
  caseId,
  isArchived,
  status,
}: {
  caseId: string;
  isArchived: boolean;
  status: "OPEN" | "CLOSED";
}) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [nextDate, setNextDate] = useState("");
  const [nextStage, setNextStage] = useState("");
  const [prevNote, setPrevNote] = useState("");
  const [outcome, setOutcome] = useState("DECIDED_FOR_CLIENT");
  const [outcomeNote, setOutcomeNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function updateHearing(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch(`/api/cases/${caseId}/hearing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nextDate,
          nextStage: nextStage || null,
          previousNote: prevNote || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) setErr(data.error || "Failed to update hearing");
      else {
        setMsg(
          locale === "bn"
            ? "নতুন তারিখ সংরক্ষিত হয়েছে এবং পূর্ববর্তী তারিখ শুনানির ইতিহাসে যুক্ত হয়েছে।"
            : "Next date updated and previous hearing preserved in history."
        );
        setNextDate("");
        setNextStage("");
        setPrevNote("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function closeCase(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch(`/api/cases/${caseId}/close`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outcome, outcomeNote: outcomeNote || null }),
      });
      const data = await res.json();
      if (!res.ok) setErr(data.error || "Failed to close case");
      else {
        setMsg(locale === "bn" ? "মামলাটি নিষ্পত্তি হিসেবে নথিভুক্ত হয়েছে।" : "Case closed and outcome recorded.");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function toggleArchive() {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch(`/api/cases/${caseId}/archive`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archived: !isArchived }),
      });
      if (!res.ok) {
        const data = await res.json();
        setErr(data.error || "Action failed");
      } else {
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {msg && (
        <div className="rounded-lg border border-civic-200 bg-civic-50 p-3 text-sm text-civic-900">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {err}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <form onSubmit={updateHearing} className="card space-y-3 p-5">
          <h2 className="text-base font-bold text-slate-900">{t.case.updateNextDate}</h2>
          <p className="text-xs text-slate-500">
            {locale === "bn"
              ? "নতুন তারিখ দিলে বর্তমান তারিখ ও পর্যায় স্বয়ংক্রিয়ভাবে শুনানির ইতিহাসে সংরক্ষিত হবে।"
              : "Setting a new date automatically moves the old date and stage into hearing history."}
          </p>
          <input
            type="date"
            required
            value={nextDate}
            onChange={(e) => setNextDate(e.target.value)}
            className="input-field"
          />
          <input
            placeholder={t.case.nextStage}
            value={nextStage}
            onChange={(e) => setNextStage(e.target.value)}
            className="input-field"
          />
          <input
            placeholder={
              locale === "bn" ? "পূর্ববর্তী শুনানির নোট (ব্যক্তিগত)" : "Note for previous hearing (private)"
            }
            value={prevNote}
            onChange={(e) => setPrevNote(e.target.value)}
            className="input-field"
          />
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {t.case.updateNextDate}
          </button>
        </form>

        <div className="card space-y-4 p-5">
          {status === "OPEN" ? (
            <form onSubmit={closeCase} className="space-y-3">
              <h2 className="text-base font-bold text-slate-900">{t.case.closeCase}</h2>
              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
                className="input-field"
              >
                {Object.entries(t.case.outcomes).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
              <input
                placeholder={t.case.outcomeNote}
                value={outcomeNote}
                onChange={(e) => setOutcomeNote(e.target.value)}
                className="input-field"
              />
              <button type="submit" disabled={busy} className="btn-secondary w-full">
                {t.case.closeCase}
              </button>
            </form>
          ) : (
            <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              {t.case.closed}
            </div>
          )}

          <div className="border-t border-slate-100 pt-3">
            <button
              type="button"
              disabled={busy}
              onClick={toggleArchive}
              className={isArchived ? "btn-secondary w-full" : "btn-danger w-full"}
            >
              {isArchived ? t.common.restore : t.common.archive}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
