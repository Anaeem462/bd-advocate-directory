import { getDictionary, getServerLocale, pickLocalized } from "@/i18n";
import { requireAdvocate } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { withSerialNumbers } from "@/lib/cases";
import { formatDateDDMMYYYY, formatNum, getDhakaTodayISO, isoToUtcDate } from "@/lib/utils";
import { PrintToolbar } from "@/components/shared/PrintToolbar";

export const dynamic = "force-dynamic";

export default async function PrintCauseListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireAdvocate();
  const sp = await searchParams;
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const dateISO =
    typeof sp.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.date)
      ? sp.date
      : getDhakaTodayISO();

  const raw = await prisma.case.findMany({
    where: {
      advocateId: session.advocateProfile.id,
      archivedAt: null,
      nextDate: isoToUtcDate(dateISO),
    },
    include: {
      court: { select: { nameBn: true, nameEn: true } },
      caseType: { select: { code: true } },
    },
  });
  const rows = withSerialNumbers(raw);

  return (
    <div>
      <PrintToolbar dateISO={dateISO} />
      <div className="card p-6">
        <div className="flex items-end justify-between border-b-2 border-civic-800 pb-3">
          <div>
            <h1 className="text-xl font-bold text-civic-950">
              {locale === "bn" ? "দৈনিক কজ লিস্ট (কেস ডায়েরি)" : "Daily Cause List (Case Diary)"}
            </h1>
            <p className="text-sm text-slate-700">
              {pickLocalized(
                locale,
                session.advocateProfile.fullNameBn,
                session.advocateProfile.fullNameEn
              )}
            </p>
          </div>
          <p className="text-base font-bold text-civic-900">
            {formatDateDDMMYYYY(isoToUtcDate(dateISO), locale, { isDateOnly: true })}
          </p>
        </div>

        <table className="mt-4 w-full border-collapse text-xs">
          <thead>
            <tr className="bg-civic-50 text-left">
              <th className="border border-slate-300 px-2 py-2">{t.case.serialNo}</th>
              <th className="border border-slate-300 px-2 py-2">{t.case.caseType}</th>
              <th className="border border-slate-300 px-2 py-2">{t.case.court}</th>
              <th className="border border-slate-300 px-2 py-2">{t.case.parties}</th>
              <th className="border border-slate-300 px-2 py-2">{t.case.previousDate}</th>
              <th className="border border-slate-300 px-2 py-2">{t.case.nextStage}</th>
              <th className="border border-slate-300 px-2 py-2">{t.case.privateNotes}</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="border border-slate-300 px-3 py-8 text-center text-slate-500">
                  {t.common.noData}
                </td>
              </tr>
            ) : (
              rows.map((c) => (
                <tr key={c.id}>
                  <td className="border border-slate-300 px-2 py-2 text-center font-semibold">
                    {formatNum(c.serialNo, locale)}
                  </td>
                  <td className="border border-slate-300 px-2 py-2 font-semibold">
                    {c.caseType.code} {c.caseNumber}/{c.caseYear}
                    <div className="text-[10px] font-normal text-slate-500">
                      {c.isPublic ? t.case.publicLabel : t.case.privateLabel}
                    </div>
                  </td>
                  <td className="border border-slate-300 px-2 py-2">
                    {pickLocalized(locale, c.court.nameBn, c.court.nameEn)}
                  </td>
                  <td className="border border-slate-300 px-2 py-2">
                    {c.partyOneShortName} vs {c.partyTwoShortName}
                    <div className="text-[10px] text-slate-500">{t.case.sides[c.sideRepresented]}</div>
                  </td>
                  <td className="border border-slate-300 px-2 py-2">
                    {formatDateDDMMYYYY(c.previousDate, locale, { isDateOnly: true })}
                    {c.previousStage && <div className="text-[10px] text-slate-500">{c.previousStage}</div>}
                  </td>
                  <td className="border border-slate-300 px-2 py-2">{c.nextStage || "—"}</td>
                  <td className="border border-slate-300 px-2 py-2 whitespace-pre-wrap">
                    {c.privateNotes || "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
