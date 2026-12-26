"use client";

/**
 * [বাংলা নোট] সংশোধন/অপসারণ অনুরোধের অবস্থা (`In Review`, `Resolved`, `Rejected`) হালনাগাদ করার অ্যাকশন।
 */

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AdminRequestAction({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function update(nextStatus: string) {
    setBusy(true);
    try {
      await fetch(`/api/admin/requests/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, adminNote: note || null }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        placeholder="Resolution note"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className="input-field !w-48 !py-1 !text-xs"
      />
      {status !== "IN_REVIEW" && (
        <button disabled={busy} onClick={() => update("IN_REVIEW")} className="btn-secondary !px-2 !py-1 !text-xs">
          In Review
        </button>
      )}
      {status !== "RESOLVED" && (
        <button disabled={busy} onClick={() => update("RESOLVED")} className="btn-primary !px-2 !py-1 !text-xs">
          Resolve
        </button>
      )}
      {status !== "REJECTED" && (
        <button disabled={busy} onClick={() => update("REJECTED")} className="btn-danger !px-2 !py-1 !text-xs">
          Reject
        </button>
      )}
    </div>
  );
}
