import { getDictionary, getServerLocale } from "@/i18n";
import { requireAdvocate } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateDDMMYYYY } from "@/lib/utils";
import { ProfileEditor } from "@/components/advocates/ProfileEditor";

export const dynamic = "force-dynamic";

export default async function DashboardProfilePage() {
  const session = await requireAdvocate();
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const [profile, courts, expertises] = await Promise.all([
    prisma.advocateProfile.findUniqueOrThrow({
      where: { id: session.advocateProfile.id },
      include: {
        courts: { select: { courtId: true } },
        expertiseAreas: { select: { expertiseAreaId: true } },
        verificationDocuments: { orderBy: { uploadedAt: "desc" } },
      },
    }),
    prisma.court.findMany({ where: { isActive: true }, select: { id: true, nameBn: true, nameEn: true }, orderBy: { nameEn: "asc" } }),
    prisma.expertiseArea.findMany({ where: { isActive: true }, select: { id: true, nameBn: true, nameEn: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t.nav.profile}</h1>
        <p className="mt-1 text-xs text-slate-500">
          {locale === "bn" ? "এনরোলমেন্ট নম্বর (গোপন)" : "Enrolment No. (Private)"}:{" "}
          <strong>{profile.barCouncilEnrolmentNo}</strong> • {t.common.status}:{" "}
          <strong>{profile.verificationStatus}</strong>
        </p>
      </div>

      <ProfileEditor
        courts={courts}
        expertises={expertises}
        initial={{
          fullNameBn: profile.fullNameBn,
          fullNameEn: profile.fullNameEn,
          email: profile.email ?? "",
          isEmailPublic: profile.isEmailPublic,
          isMobilePublic: profile.isMobilePublic,
          homeAddress: profile.homeAddress ?? "",
          isHomeAddressPublic: profile.isHomeAddressPublic,
          chamberAddress: profile.chamberAddress ?? "",
          chamberLat: profile.chamberLat != null ? String(profile.chamberLat) : "",
          chamberLng: profile.chamberLng != null ? String(profile.chamberLng) : "",
          barAssociationName: profile.barAssociationName ?? "",
          yearsOfPractice: profile.yearsOfPractice,
          languages: profile.languages.join(", "),
          bioBn: profile.bioBn ?? "",
          bioEn: profile.bioEn ?? "",
          courtIds: profile.courts.map((c) => c.courtId),
          expertiseAreaIds: profile.expertiseAreas.map((e) => e.expertiseAreaId),
          smsRemindersEnabled: profile.smsRemindersEnabled,
        }}
      />

      <section className="card p-5">
        <h2 className="text-base font-bold text-slate-900">
          {locale === "bn" ? "আপলোডকৃত যাচাইকরণ নথি (সর্বদা গোপন)" : "Uploaded Verification Documents (Private)"}
        </h2>
        {profile.verificationDocuments.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">{t.common.noData}</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {profile.verificationDocuments.map((d) => (
              <li key={d.id} className="flex items-center justify-between py-2">
                <span>
                  {d.docType} — {d.originalName || d.mimeType}
                </span>
                <span className="text-xs text-slate-500">
                  {formatDateDDMMYYYY(d.uploadedAt, locale)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
