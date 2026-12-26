import { getDictionary, getServerLocale, pickLocalized } from "@/i18n";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AdminAdvocateActions } from "@/components/admin/AdminAdvocateActions";

export const dynamic = "force-dynamic";

export default async function AdminAdvocatesPage() {
  await requireAdmin();
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const advocates = await prisma.advocateProfile.findMany({
    include: {
      user: { select: { mobile: true, status: true } },
      verificationDocuments: { select: { id: true, docType: true } },
    },
    orderBy: [{ verificationStatus: "asc" }, { createdAt: "desc" }],
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">{t.admin.advocates}</h1>
      <div className="space-y-3">
        {advocates.map((a) => (
          <div key={a.id} className="card flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
            <div className="space-y-1 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-bold text-slate-900">
                  {pickLocalized(locale, a.fullNameBn, a.fullNameEn)}
                </h2>
                <span className="badge bg-slate-100 text-slate-800">{a.verificationStatus}</span>
              </div>
              <p className="text-xs text-slate-600">
                Mobile: {a.user.mobile} • Enrolment (Admin only):{" "}
                <strong>{a.barCouncilEnrolmentNo}</strong>
              </p>
              {a.barAssociationName && (
                <p className="text-xs text-slate-500">{a.barAssociationName}</p>
              )}
            </div>
            <AdminAdvocateActions
              advocateId={a.id}
              currentStatus={a.verificationStatus}
              docIds={a.verificationDocuments}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
