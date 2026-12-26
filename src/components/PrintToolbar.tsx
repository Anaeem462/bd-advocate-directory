"use client";

import { Printer, FileDown } from "lucide-react";
import { useI18n } from "@/i18n/client";

export function PrintToolbar({ dateISO }: { dateISO: string }) {
  const { locale, t } = useI18n();
  return (
    <div className="no-print mb-4 flex flex-wrap gap-2">
      <button type="button" onClick={() => window.print()} className="btn-secondary">
        <Printer className="h-4 w-4" aria-hidden="true" />
        {t.common.print}
      </button>
      <a
        href={`/api/cases/export/pdf?date=${dateISO}&lang=${locale}`}
        className="btn-primary"
      >
        <FileDown className="h-4 w-4" aria-hidden="true" />
        {t.common.exportPdf}
      </a>
    </div>
  );
}
