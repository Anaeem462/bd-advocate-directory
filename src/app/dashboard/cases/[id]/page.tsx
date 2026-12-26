import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, History } from "lucide-react";
import { getDictionary, getServerLocale } from "@/i18n";
import { requireAdvocate } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateDDMMYYYY, utcDateToISO } from "@/lib/utils";
import { CaseForm } from "@/components/CaseForm";
import { CaseDetailActions } from "@/components/CaseDetailClient";

export const dynamic = "force-dynamic";

export default async function CaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireAdvocate();
  const { id } = await params;
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const [existing, courts, caseTypes] = await Promise.all([
    prisma.case.findUnique({
      where: { id },
      include: {
        court: { select: { id: true, nameBn: true, nameEn: true } },
        caseType: { select: { id: true, code: true, nameBn: true, nameEn: true } },
        hearings: { orderBy: [{ hearingDate: "desc" }, { createdAt: "desc" }] },
      },
    }),
    prisma.court.findMany({
      where: { isActive: true },
      select: { id: true, nameBn: true, nameEn: true },
      orderBy: { nameEn: "asc" },
    }),
    prisma.caseType.findMany({
      where: { isActive: true },
      select: { id: true, code: true, nameBn: true, nameEn: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  if (!existing) notFound();
  if (session.role !== "ADMIN" && existing.advocateId !== session.advocateProfile.id) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link href="/dashboard/cases" className="inline-flex items-center gap-1 text-sm font-medium text-civic-700 hover:underline">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t.common.back}
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            {existing.caseType.code} {existing.caseNumber}/{existing.caseYear}
          </h1>
          <p className="text-sm text-slate-600">
            {existing.partyOneShortName} vs {existing.partyTwoShortName}
          </p>
        </div>
        <div className="flex gap-2">
          {existing.archivedAt && (
            <span className="badge bg-rose-50 text-rose-800">{t.case.archived}</span>
          )}
          <span className={`badge ${existing.isPublic ? "bg-civic-50 text-civic-800" : "bg-slate-100 text-slate-700"}`}>
            {existing.isPublic ? t.case.publicLabel : t.case.privateLabel}
          </span>
        </div>
      </div>

      <CaseDetailActions
        caseId={existing.id}
        isArchived={Boolean(existing.archivedAt)}
        status={existing.status}
      />

      <section className="card p-5">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <History className="h-4 w-4 text-civic-700" aria-hidden="true" />
          {t.case.hearingHistory}
        </h2>
        {existing.hearings.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">{t.common.noData}</p>
        ) : (
          <ol className="mt-4 divide-y divide-slate-100 text-sm">
            {existing.hearings.map((h) => (
              <li key={h.id} className="flex flex-col justify-between gap-1 py-2.5 sm:flex-row">
                <div>
                  <span className="font-semibold text-slate-900">
                    {formatDateDDMMYYYY(h.hearingDate, locale, { isDateOnly: true })}
                  </span>
                  {h.stage && <span className="ml-2 text-slate-700">— {h.stage}</span>}
                </div>
                {h.note && <span className="text-xs text-slate-500">{h.note}</span>}
              </li>
            ))}
          </ol>
        )}
      </section>

      <div>
        <h2 className="mb-3 text-base font-bold text-slate-900">{t.case.editCase}</h2>
        <CaseForm
          mode="edit"
          courts={courts}
          caseTypes={caseTypes}
          initial={{
            id: existing.id,
            courtId: existing.courtId,
            caseTypeId: existing.caseTypeId,
            caseNumber: existing.caseNumber,
            caseYear: existing.caseYear,
            sideRepresented: existing.sideRepresented,
            partyOneShortName: existing.partyOneShortName,
            partyTwoShortName: existing.partyTwoShortName,
            previousDate: utcDateToISO(existing.previousDate),
            previousStage: existing.previousStage ?? "",
            nextDate: utcDateToISO(existing.nextDate),
            nextStage: existing.nextStage ?? "",
            privateNotes: existing.privateNotes ?? "",
            isPublic: existing.isPublic,
            involvesChild: existing.involvesChild,
            isSexualOffence: existing.isSexualOffence,
            isFamilyMatter: existing.isFamilyMatter,
            isClosedHearing: existing.isClosedHearing,
          }}
        />
      </div>
    </div>
  );
}
