"use client";

/**
 * [বাংলা নোট] অ্যাডমিন প্যানেলে আইনজীবী যাচাই, প্রত্যাখ্যান, স্থগিত, পুনরুদ্ধার এবং স্বাক্ষরিত লিংকে গোপন নথি দেখার বাটনসমূহ।
 */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/i18n/client";

export function AdminAdvocateActions({
  advocateId,
  currentStatus,
  docIds,
}: {
  advocateId: string;
  currentStatus: string;
  docIds: Array<{ id: string; docType: string }>;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);

  async function setStatus(status: "VERIFIED" | "REJECTED" | "SUSPENDED" | "PENDING") {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch(`/api/admin/advocates/${advocateId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verificationStatus: status, statusNote: note || null }),
      });
      const data = await res.json();
      if (!res.ok) setErr(data.error || "Action failed");
      else {
        setNote("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function openDoc(docId: string) {
    const res = await fetch(`/api/admin/documents/${docId}/signed-url`);
    const data = await res.json();
    if (res.ok && data.url) {
      window.open(data.url, "_blank", "noopener,noreferrer");
    } else {
      setErr(data.error || "Could not open document");
    }
  }

  return (
    <div className="space-y-2">
      {err && <p className="text-xs text-rose-700">{err}</p>}
      <div className="flex flex-wrap gap-1.5">
        {docIds.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => openDoc(d.id)}
            className="btn-secondary !px-2 !py-1 !text-[11px]"
          >
            {t.admin.viewDocument} ({d.docType})
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <input
          placeholder="Admin note (optional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="input-field !w-44 !py-1 !text-xs"
        />
        {currentStatus !== "VERIFIED" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setStatus("VERIFIED")}
            className="btn-primary !px-2.5 !py-1 !text-xs"
          >
            {t.admin.verify}
          </button>
        )}
        {currentStatus !== "REJECTED" && currentStatus === "PENDING" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setStatus("REJECTED")}
            className="btn-secondary !px-2.5 !py-1 !text-xs"
          >
            {t.admin.reject}
          </button>
        )}
        {currentStatus !== "SUSPENDED" ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => setStatus("SUSPENDED")}
            className="btn-danger !px-2.5 !py-1 !text-xs"
          >
            {t.admin.suspend}
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => setStatus("VERIFIED")}
            className="btn-secondary !px-2.5 !py-1 !text-xs"
          >
            {t.admin.restore}
          </button>
        )}
      </div>
    </div>
  );
}
