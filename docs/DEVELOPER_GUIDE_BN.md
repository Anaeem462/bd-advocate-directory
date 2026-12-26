# ডেভেলপার গাইড (বাংলা) — বাংলাদেশ অ্যাডভোকেট ডিরেক্টরি ও কজ লিস্ট

এই নথিটি তৈরি করা হয়েছে যাতে যেকোনো ডেভেলপার খুব সহজেই প্রজেক্টের ফোল্ডার কাঠামো, ডেটাবেজ, গোপনীয়তা নিয়ম এবং প্রতিটি ফিচার কোথায় এডিট করতে হবে তা বুঝতে পারেন।

---

## ১. প্রজেক্টের ফোল্ডার কাঠামো

```text
bd-advocate-directory/
├── docs/
│   ├── DEVELOPER_GUIDE_BN.md          # এই বাংলা ডেভেলপার গাইড
│   └── sample-courts.fictional.csv    # কাল্পনিক নমুনা CSV টেমপ্লেট (Admin ইমপোর্টের জন্য)
├── prisma/
│   ├── schema.prisma                  # PostgreSQL ডেটাবেজ স্কিমা (সব টেবিল ও Enum)
│   ├── seed.ts                        # কাল্পনিক ডেমো ডেটা ও ৮ বিভাগ/৬৪ জেলা সিড
│   ├── data/bangladesh-geo.ts         # বাংলাদেশের ৮ বিভাগ ও ৬৪ জেলার অফিসিয়াল তালিকা
│   └── sql/                           # অতিরিক্ত SQL স্ক্রিপ্ট ও CHECK কনস্ট্রেইন্ট
├── scripts/
│   ├── apply-constraints.ts           # সংবেদনশীল মামলা প্রাইভেট রাখার DB CHECK কনস্ট্রেইন্ট
│   ├── backup-db.ts                   # দৈনিক pg_dump ব্যাকআপ স্ক্রিপ্ট
│   ├── deploy-vercel.ps1              # এক-কমান্ড Vercel প্রোডাকশন ডিপ্লয় স্ক্রিপ্ট
│   └── run-reminders.ts               # শুনানির আগের দিনের রিমাইন্ডার রানার
├── src/
│   ├── app/                           # Next.js App Router (পেজ ও API রুট)
│   │   ├── layout.tsx                 # গ্লোবাল লেআউট, ফন্ট (Noto Sans Bengali), Navbar ও Footer
│   │   ├── page.tsx                   # হোম পেজ (/)
│   │   ├── advocates/                 # পাবলিক আইনজীবী তালিকা ও প্রোফাইল পেজ
│   │   ├── cause-list/                # পাবলিক কজ লিস্ট সার্চ পেজ
│   │   ├── courts/                    # পাবলিক আদালতের তালিকা ও বিস্তারিত পেজ
│   │   ├── requests/                  # সংশোধন / অপসারণ অনুরোধ ফর্ম
│   │   ├── legal/                     # ব্যবহারের শর্তাবলি ও গোপনীয়তা নীতি (খসড়া)
│   │   ├── auth/                      # মোবাইল OTP লগইন ও নিবন্ধন
│   │   ├── dashboard/                 # আইনজীবীর ব্যক্তিগত কেস ডায়েরি ও ক্যালেন্ডার
│   │   ├── admin/                     # অ্যাডমিন প্যানেল
│   │   └── api/                       # সকল সার্ভার-সাইড API রুট (RBAC সুরক্ষিত)
│   ├── components/                    # ফিচার অনুযায়ী সাজানো UI কম্পোনেন্ট
│   │   ├── layout/                    # Navbar, Footer, LocaleSwitcher
│   │   ├── shared/                    # MapEmbed, PrintToolbar, CorrectionRequestForm
│   │   ├── advocates/                 # AdvocatesDirectoryClient, ProfileEditor
│   │   ├── courts/                    # CourtsBrowserClient
│   │   ├── cause-list/                # PublicCauseListClient
│   │   ├── auth/                      # RegisterFlow
│   │   ├── cases/                     # CaseForm, CaseDetailClient
│   │   ├── dashboard/                 # NotificationActions
│   │   └── admin/                     # AdminAdvocateActions, AdminCourtsManager, ইত্যাদি
│   ├── i18n/                          # বাংলা (`bn`) ও ইংরেজি (`en`) অনুবাদ ফাইলসমূহ
│   └── lib/                           # কোর ব্যাকএন্ড লজিক, Auth, DB, Validation, Security
└── tests/
    └── acceptance.test.ts             # অটোমেটেড Vitest গ্রহণযোগ্যতা ও নিরাপত্তা টেস্ট
```

---

## ২. কোন ফিচার কোথায় এডিট করবেন?

| আপনি যা বদলাতে চান | কোন ফাইল এডিট করবেন |
| --- | --- |
| নেভিগেশন মেনু বা ফুটার | `src/components/layout/Navbar.tsx`, `Footer.tsx` |
| বাংলা বা ইংরেজি লেখা (UI টেক্সট) | `src/i18n/bn.ts`, `src/i18n/en.ts`, `src/i18n/types.ts` |
| রং, ফন্ট বা বাটনের স্টাইল | `tailwind.config.ts`, `src/app/globals.css` |
| বিভাগ/জেলার তালিকা | `prisma/data/bangladesh-geo.ts` |
| আদালতের ধরন ও টেমপ্লেট | `src/lib/court-templates.ts` |
| অ্যাডমিন বাল্ক আদালত বিল্ডার | `src/components/admin/AdminCourtsManager.tsx`, `src/app/api/admin/courts/bulk-generate/route.ts` |
| পাবলিক আদালত ব্রাউজার (৪-ধাপ ফিল্টার) | `src/components/courts/CourtsBrowserClient.tsx` |
| পাবলিক কজ লিস্ট সার্চ | `src/components/cause-list/PublicCauseListClient.tsx`, `src/app/api/public/cause-list/route.ts` |
| পাবলিক আইনজীবী তালিকা ও কার্ড | `src/components/advocates/AdvocatesDirectoryClient.tsx`, `src/lib/projections.ts` |
| মামলার ফর্ম ও শুনানির ইতিহাস | `src/components/cases/CaseForm.tsx`, `src/lib/cases.ts` |
| মোবাইল OTP / SMS গেটওয়ে | `src/lib/sms.ts`, `src/app/api/auth/otp/` |
| ছবি ও গোপন নথি আপলোড (S3/R2) | `src/lib/storage.ts`, `src/app/api/upload/` |
| ফর্ম ভ্যালিডেশন নিয়ম (Zod) | `src/lib/validation.ts` |
| তারিখ ও বাংলাদেশ সময় (`Asia/Dhaka`) | `src/lib/utils.ts` |

---

## ৩. যে ৪টি নিরাপত্তা নিয়ম কখনোই ভাঙবেন না

1. **পাবলিক প্রোজেকশন (`src/lib/projections.ts`):** কখনোই পাবলিক API বা পেজে `barCouncilEnrolmentNo`, `verificationDocuments`, `privateNotes`, `outcomeNote` পাঠাবেন না।
2. **সংবেদনশীল মামলা (`cases_sensitive_cannot_be_public`):** শিশু, যৌন অপরাধ, পারিবারিক বিষয় বা রুদ্ধদ্বার শুনানির মামলা কখনোই পাবলিক করা যাবে না (UI, Zod এবং PostgreSQL `CHECK` কনস্ট্রেইন্ট — তিন স্তরে সুরক্ষিত)।
3. **সার্ভার-সাইড RBAC (`src/lib/auth.ts`):** প্রতিটি প্রাইভেট API-তে অবশ্যই `requireAuth()`, `requireAdvocate()`, অথবা `requireAdmin()` ব্যবহার করবেন এবং মামলার ক্ষেত্রে `advocateId` মালিকানা যাচাই করবেন।
4. **নিরপেক্ষ ডিরেক্টরি:** আইনজীবীদের ফলাফল পরিসংখ্যান দিয়ে কখনোই র‍্যাংকিং, স্টার রেটিং বা সর্টিং করবেন না।

---

## ৪. সাধারণ কমান্ডসমূহ

```bash
npm run dev          # লোকাল ডেভেলপমেন্ট সার্ভার চালু
npm run typecheck    # TypeScript এরর চেক
npm test             # সব অটোমেটেড নিরাপত্তা ও কার্যকারিতা টেস্ট
npm run build        # প্রোডাকশন বিল্ড
```

---

## ৫. নতুন কোনো পরিবর্তন লাইভ করার নিয়ম

1. কোড এডিট করুন এবং লোকালি `npm run typecheck` চালিয়ে নিশ্চিত হন কোনো এরর নেই।
2. GitHub-এ পুশ করুন:
   ```bash
   git add .
   git commit -m "আপনার পরিবর্তনের সংক্ষিপ্ত বর্ণনা"
   git push origin main
   ```
3. Vercel-এ GitHub ইন্টিগ্রেশন চালু থাকলে নিজে থেকেই ডিপ্লয় হবে; অথবা ম্যানুয়ালি `scripts/deploy-vercel.ps1` চালান।
