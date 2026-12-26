"use client";

/**
 * [বাংলা নোট] ড্যাশবোর্ডে শুনানির রিমাইন্ডার বা বিজ্ঞপ্তি 'পঠিত' হিসেবে চিহ্নিত করার বাটন।
 */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/i18n/client";

export function NotificationActions({ id, markAll }: { id?: string; markAll?: boolean }) {
  const { locale } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function mark() {
    setBusy(true);
    try {
      await fetch("/api/notifications/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(markAll ? { all: true } : { id }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button type="button" disabled={busy} onClick={mark} className="btn-secondary !px-2.5 !py-1 !text-xs">
      {markAll
        ? locale === "bn"
          ? "সবগুলো পঠিত চিহ্নিত করুন"
          : "Mark all read"
        : locale === "bn"
        ? "পঠিত"
        : "Mark read"}
    </button>
  );
}
