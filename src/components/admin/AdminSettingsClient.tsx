"use client";

/**
 * [বাংলা নোট] সাইটের গ্লোবাল সুইচ (পাবলিক ফলাফল পরিসংখ্যান ডিফল্ট OFF) এবং শর্তাবলি/গোপনীয়তা নীতির খসড়া সম্পাদনা।
 */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/i18n/client";

export function AdminSettingsClient({
  outcomeStatsEnabled,
  contents,
}: {
  outcomeStatsEnabled: boolean;
  contents: Array<{
    slug: string;
    titleBn: string;
    titleEn: string;
    bodyBn: string;
    bodyEn: string;
    isDraft: boolean;
  }>;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [enabled, setEnabled] = useState(outcomeStatsEnabled);
  const [msg, setMsg] = useState<string | null>(null);

  async function toggleStats() {
    const next = !enabled;
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "toggleOutcomeStats", enabled: next }),
    });
    if (res.ok) {
      setEnabled(next);
      setMsg(`Public outcome statistics display turned ${next ? "ON" : "OFF"}.`);
      router.refresh();
    }
  }

  return (
    <div className="space-y-5">
      {msg && <div className="rounded-lg bg-civic-50 p-3 text-sm text-civic-900">{msg}</div>}

      <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">{t.admin.outcomeSwitchLabel}</h2>
          <p className="mt-1 text-xs text-slate-600">{t.admin.outcomeSwitchHint}</p>
        </div>
        <button
          type="button"
          onClick={toggleStats}
          className={enabled ? "btn-danger" : "btn-primary"}
        >
          {enabled ? "Turn OFF" : "Turn ON"}
        </button>
      </div>

      {contents.map((c) => (
        <ContentEditorCard key={c.slug} item={c} onSaved={() => { setMsg(`Saved ${c.slug}`); router.refresh(); }} />
      ))}
    </div>
  );
}

function ContentEditorCard({
  item,
  onSaved,
}: {
  item: {
    slug: string;
    titleBn: string;
    titleEn: string;
    bodyBn: string;
    bodyEn: string;
    isDraft: boolean;
  };
  onSaved: () => void;
}) {
  const [titleBn, setTitleBn] = useState(item.titleBn);
  const [titleEn, setTitleEn] = useState(item.titleEn);
  const [bodyBn, setBodyBn] = useState(item.bodyBn);
  const [bodyEn, setBodyEn] = useState(item.bodyEn);
  const [isDraft, setIsDraft] = useState(item.isDraft);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "content",
        slug: item.slug,
        titleBn,
        titleEn,
        bodyBn,
        bodyEn,
        isDraft,
      }),
    });
    if (res.ok) onSaved();
  }

  return (
    <form onSubmit={save} className="card space-y-3 p-5">
      <div className="flex items-center justify-between">
        <h3 className="font-mono text-sm font-bold text-slate-900">{item.slug}</h3>
        <label className="inline-flex items-center gap-2 text-xs">
          <input type="checkbox" checked={isDraft} onChange={(e) => setIsDraft(e.target.checked)} />
          Draft (needs legal review)
        </label>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input value={titleBn} onChange={(e) => setTitleBn(e.target.value)} className="input-field" placeholder="Title (Bangla)" />
        <input value={titleEn} onChange={(e) => setTitleEn(e.target.value)} className="input-field" placeholder="Title (English)" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <textarea rows={4} value={bodyBn} onChange={(e) => setBodyBn(e.target.value)} className="input-field" placeholder="Body (Bangla)" />
        <textarea rows={4} value={bodyEn} onChange={(e) => setBodyEn(e.target.value)} className="input-field" placeholder="Body (English)" />
      </div>
      <button type="submit" className="btn-primary !py-2 !text-xs">Save {item.slug}</button>
    </form>
  );
}
