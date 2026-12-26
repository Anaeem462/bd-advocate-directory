import { getDictionary, getServerLocale } from "@/i18n";
import { CorrectionRequestForm } from "@/components/shared/CorrectionRequestForm";

export default async function RequestsPage() {
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-900">{t.nav.requests}</h1>
      <p className="mt-1.5 text-sm text-slate-600">
        {locale === "bn"
          ? "কোনো আইনজীবীর প্রোফাইল, আদালতের তথ্য বা প্রকাশিত মামলায় ভুল বা গোপনীয়তার সমস্যা থাকলে এখানে জানান।"
          : "Report inaccurate records, removal requests, or privacy concerns regarding any profile, court, or published case."}
      </p>
      <div className="mt-6">
        <CorrectionRequestForm />
      </div>
    </div>
  );
}
