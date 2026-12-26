# Bangladesh Advocates Directory & Cause List (অ্যাডভোকেট ডিরেক্টরি ও কজ লিস্ট)

A secure, mobile-first, neutral web platform for advocates in Bangladesh built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **PostgreSQL + Prisma**, configurable **mobile OTP authentication**, pluggable **object storage**, full **Unicode Bangla (default) & English** localization, **`Asia/Dhaka`** timezone (`DD/MM/YYYY`), and **HarfBuzz-shaped Bangla PDF export** via headless Chromium.

> **Important Notice:** All seeded advocates, courts, cases, phone numbers, and enrolment numbers are **100% fictional** and clearly marked `[FICTIONAL]` / `[কাল্পনিক]`. Never invent or scrape real court data without permission; enter real courts manually or via the Admin CSV importer with recorded source attribution.
>
> **বাংলা ডেভেলপার গাইড:** ফোল্ডার কাঠামো ও কোন ফিচার কোথায় এডিট করতে হবে তা জানতে পড়ুন [docs/DEVELOPER_GUIDE_BN.md](./docs/DEVELOPER_GUIDE_BN.md)।

## Key Features

- **Neutral Advocate Directory** — verified profiles only, alphabetical/recently-verified sorting only, no paid placements, ratings, endorsements, or solicitation.
- **Strict Privacy & Security** — Bar Council enrolment numbers and verification documents are never public; home address/email are opt-in; private notes are never exposed; sensitive cases (`children`, `sexual offences`, `family matters`, `closed hearings`) are locked private at UI, Zod, **and PostgreSQL `CHECK` constraint** levels.
- **Private Cause List (Case Diary)** — automatic daily serial numbering, append-only hearing history (updating `nextDate` preserves the old date and stage), month & day calendar views, full search filters, duplicate/clash/overdue warnings, in-app & optional SMS reminders, print stylesheet, and Unicode Bangla PDF export.
- **Court Information Portal** — browse by Division → District → Court type, lightweight click-to-load OpenStreetMap embed, source & last-updated date, manual CRUD + Admin CSV import with dry-run validation.
- **Case Outcomes & Statistics** — calculated separately for Claimant side vs. Defence side (total counts only, no win rates or rankings). Public display is behind an Admin switch that is **OFF by default** and labeled *self-reported and unverified*.
- **Admin Panel** — verify/reject/suspend/restore advocates, signed-URL viewer for private verification docs, court CSV import, case type & expertise taxonomies, correction/removal requests, legal content drafts, redacted audit log, CSV/JSON exports, and `pg_dump` backup script.

## Local Setup

1. Copy `.env.example` to `.env` and fill in strong random secrets (`SESSION_SECRET`, `OTP_SECRET`, `IP_HASH_SALT`, `CRON_SECRET`).
2. Start PostgreSQL 16 (e.g. `docker compose up -d postgres`).
3. Install dependencies and initialize DB:
   ```bash
   npm install
   npx prisma generate
   npx prisma db push
   npx tsx --env-file=.env scripts/apply-constraints.ts
   npx tsx --env-file=.env prisma/seed.ts
   ```
4. Run the development server:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000`.

### Fictional Development Accounts (OTP printed in server console)

| Role | Mobile | Status |
| --- | --- | --- |
| Admin | `+8801700000000` (from `ADMIN_MOBILE`) | Active |
| Advocate 1 | `+8801700000001` | Verified |
| Advocate 2 | `+8801700000002` | Verified |
| Advocate 3 | `+8801700000003` | Pending verification (hidden publicly) |

## Useful Scripts

- `npm run typecheck` — TypeScript check
- `npm run build` — Prisma generate + production build
- `npm test` — Vitest acceptance suite (privacy, RBAC, DB `CHECK` constraint, hearing history, reminders, Bangla PDF)
- `npm run reminders:run` — Run tomorrow's hearing reminders (idempotent)
- `npm run db:backup` — Create a timestamped `pg_dump` custom-format backup (retains 30 snapshots)

See [DEPLOYMENT.md](./DEPLOYMENT.md) for production deployment, HTTPS, SMS/S3 configuration, daily backups, and legal review checklist.
