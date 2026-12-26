-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADVOCATE', 'ADMIN');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "Locale" AS ENUM ('bn', 'en');

-- CreateEnum
CREATE TYPE "OtpPurpose" AS ENUM ('LOGIN', 'REGISTER', 'VERIFY_MOBILE');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "VerificationDocType" AS ENUM ('BAR_COUNCIL_CERT', 'NID_COPY', 'OTHER');

-- CreateEnum
CREATE TYPE "CourtType" AS ENUM ('SUPREME_APPELLATE', 'SUPREME_HIGH_COURT', 'DISTRICT_JUDGE', 'SESSIONS', 'CHIEF_JUDICIAL_MAGISTRATE', 'METROPOLITAN_MAGISTRATE', 'TRIBUNAL', 'LABOUR', 'ADMINISTRATIVE', 'FAMILY', 'OTHER');

-- CreateEnum
CREATE TYPE "CaseSide" AS ENUM ('PLAINTIFF', 'DEFENDANT', 'PETITIONER', 'RESPONDENT', 'PROSECUTION', 'DEFENCE', 'APPELLANT');

-- CreateEnum
CREATE TYPE "CaseStatus" AS ENUM ('OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "CaseOutcome" AS ENUM ('DECIDED_FOR_CLIENT', 'DECIDED_AGAINST', 'COMPROMISED', 'WITHDRAWN', 'TRANSFERRED', 'PENDING_APPEAL');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('HEARING_REMINDER', 'VERIFICATION_UPDATE', 'SYSTEM');

-- CreateEnum
CREATE TYPE "ReminderChannel" AS ENUM ('IN_APP', 'SMS');

-- CreateEnum
CREATE TYPE "ReminderStatus" AS ENUM ('SENT', 'FAILED');

-- CreateEnum
CREATE TYPE "CorrectionTargetType" AS ENUM ('ADVOCATE', 'COURT', 'CASE', 'OTHER');

-- CreateEnum
CREATE TYPE "CorrectionRequestType" AS ENUM ('CORRECTION', 'REMOVAL', 'PRIVACY_CONCERN');

-- CreateEnum
CREATE TYPE "CorrectionStatus" AS ENUM ('OPEN', 'IN_REVIEW', 'RESOLVED', 'REJECTED');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "mobile" VARCHAR(20) NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'ADVOCATE',
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "preferred_locale" "Locale" NOT NULL DEFAULT 'bn',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "otp_challenges" (
    "id" UUID NOT NULL,
    "mobile" VARCHAR(20) NOT NULL,
    "purpose" "OtpPurpose" NOT NULL,
    "code_hash" VARCHAR(128) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 5,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "consumed_at" TIMESTAMPTZ(6),
    "ip_hash" VARCHAR(128),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "otp_challenges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" VARCHAR(128) NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "ip_hash" VARCHAR(128),
    "user_agent" VARCHAR(512),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "advocate_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "verification_status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "verified_at" TIMESTAMPTZ(6),
    "verified_by_id" UUID,
    "status_note" TEXT,
    "full_name_bn" VARCHAR(160) NOT NULL,
    "full_name_en" VARCHAR(160) NOT NULL,
    "photo_key" VARCHAR(512),
    "email" VARCHAR(254),
    "is_email_public" BOOLEAN NOT NULL DEFAULT false,
    "is_mobile_public" BOOLEAN NOT NULL DEFAULT true,
    "chamber_address" TEXT,
    "chamber_lat" DOUBLE PRECISION,
    "chamber_lng" DOUBLE PRECISION,
    "bar_association_name" VARCHAR(200),
    "years_of_practice" INTEGER NOT NULL DEFAULT 0,
    "languages" TEXT[] DEFAULT ARRAY['Bangla']::TEXT[],
    "bio_bn" TEXT,
    "bio_en" TEXT,
    "home_address" TEXT,
    "is_home_address_public" BOOLEAN NOT NULL DEFAULT false,
    "bar_council_enrolment_no" VARCHAR(100) NOT NULL,
    "sms_reminders_enabled" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "advocate_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification_documents" (
    "id" UUID NOT NULL,
    "advocate_id" UUID NOT NULL,
    "doc_type" "VerificationDocType" NOT NULL,
    "storage_key" VARCHAR(512) NOT NULL,
    "original_name" VARCHAR(255),
    "mime_type" VARCHAR(120) NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "uploaded_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_by_id" UUID,
    "review_note" TEXT,

    CONSTRAINT "verification_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "expertise_areas" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "name_bn" VARCHAR(160) NOT NULL,
    "name_en" VARCHAR(160) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "expertise_areas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "advocate_expertise" (
    "advocate_id" UUID NOT NULL,
    "expertise_area_id" UUID NOT NULL,

    CONSTRAINT "advocate_expertise_pkey" PRIMARY KEY ("advocate_id","expertise_area_id")
);

-- CreateTable
CREATE TABLE "divisions" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "name_bn" VARCHAR(120) NOT NULL,
    "name_en" VARCHAR(120) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "divisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "districts" (
    "id" UUID NOT NULL,
    "division_id" UUID NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "name_bn" VARCHAR(120) NOT NULL,
    "name_en" VARCHAR(120) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "districts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "courts" (
    "id" UUID NOT NULL,
    "district_id" UUID NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "name_bn" VARCHAR(220) NOT NULL,
    "name_en" VARCHAR(220) NOT NULL,
    "court_type" "CourtType" NOT NULL,
    "address" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "phone" VARCHAR(80),
    "email" VARCHAR(254),
    "official_links" JSONB NOT NULL DEFAULT '[]',
    "source" TEXT NOT NULL,
    "last_updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "courts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "advocate_courts" (
    "advocate_id" UUID NOT NULL,
    "court_id" UUID NOT NULL,

    CONSTRAINT "advocate_courts_pkey" PRIMARY KEY ("advocate_id","court_id")
);

-- CreateTable
CREATE TABLE "case_types" (
    "id" UUID NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "name_bn" VARCHAR(160) NOT NULL,
    "name_en" VARCHAR(160) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "case_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cases" (
    "id" UUID NOT NULL,
    "advocate_id" UUID NOT NULL,
    "court_id" UUID NOT NULL,
    "case_type_id" UUID NOT NULL,
    "case_number" VARCHAR(60) NOT NULL,
    "case_number_norm" VARCHAR(60) NOT NULL,
    "case_year" INTEGER NOT NULL,
    "side_represented" "CaseSide" NOT NULL,
    "party_one_short_name" VARCHAR(100) NOT NULL,
    "party_two_short_name" VARCHAR(100) NOT NULL,
    "previous_date" DATE,
    "previous_stage" VARCHAR(200),
    "next_date" DATE,
    "next_stage" VARCHAR(200),
    "private_notes" TEXT,
    "is_public" BOOLEAN NOT NULL DEFAULT false,
    "involves_child" BOOLEAN NOT NULL DEFAULT false,
    "is_sexual_offence" BOOLEAN NOT NULL DEFAULT false,
    "is_family_matter" BOOLEAN NOT NULL DEFAULT false,
    "is_closed_hearing" BOOLEAN NOT NULL DEFAULT false,
    "status" "CaseStatus" NOT NULL DEFAULT 'OPEN',
    "outcome" "CaseOutcome",
    "closed_at" TIMESTAMPTZ(6),
    "outcome_note" TEXT,
    "archived_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "cases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_hearings" (
    "id" UUID NOT NULL,
    "case_id" UUID NOT NULL,
    "hearing_date" DATE NOT NULL,
    "stage" VARCHAR(200),
    "note" TEXT,
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "case_hearings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title_bn" VARCHAR(200) NOT NULL,
    "title_en" VARCHAR(200) NOT NULL,
    "body_bn" TEXT NOT NULL,
    "body_en" TEXT NOT NULL,
    "link_url" VARCHAR(300),
    "read_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reminder_logs" (
    "id" UUID NOT NULL,
    "case_id" UUID NOT NULL,
    "hearing_date" DATE NOT NULL,
    "channel" "ReminderChannel" NOT NULL,
    "status" "ReminderStatus" NOT NULL,
    "provider_ref" VARCHAR(200),
    "error_msg" TEXT,
    "sent_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reminder_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "correction_requests" (
    "id" UUID NOT NULL,
    "target_type" "CorrectionTargetType" NOT NULL,
    "target_id" VARCHAR(160),
    "requester_name" VARCHAR(160) NOT NULL,
    "requester_contact" VARCHAR(200) NOT NULL,
    "request_type" "CorrectionRequestType" NOT NULL,
    "details" TEXT NOT NULL,
    "status" "CorrectionStatus" NOT NULL DEFAULT 'OPEN',
    "admin_note" TEXT,
    "resolved_by_id" UUID,
    "resolved_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "correction_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "site_settings" (
    "key" VARCHAR(100) NOT NULL,
    "value_json" JSONB NOT NULL,
    "updated_by_id" UUID,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "site_settings_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "site_contents" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "title_bn" VARCHAR(200) NOT NULL,
    "title_en" VARCHAR(200) NOT NULL,
    "body_bn" TEXT NOT NULL,
    "body_en" TEXT NOT NULL,
    "is_draft" BOOLEAN NOT NULL DEFAULT true,
    "updated_by_id" UUID,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "site_contents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "actor_id" UUID,
    "actor_role" VARCHAR(40) NOT NULL,
    "action" VARCHAR(100) NOT NULL,
    "entity_type" VARCHAR(80) NOT NULL,
    "entity_id" VARCHAR(160),
    "diff_json" JSONB,
    "ip_hash" VARCHAR(128),
    "user_agent" VARCHAR(512),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_mobile_key" ON "users"("mobile");

-- CreateIndex
CREATE INDEX "otp_challenges_mobile_created_at_idx" ON "otp_challenges"("mobile", "created_at" DESC);

-- CreateIndex
CREATE INDEX "otp_challenges_ip_hash_created_at_idx" ON "otp_challenges"("ip_hash", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "advocate_profiles_user_id_key" ON "advocate_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "advocate_profiles_slug_key" ON "advocate_profiles"("slug");

-- CreateIndex
CREATE INDEX "advocate_profiles_verification_status_full_name_en_idx" ON "advocate_profiles"("verification_status", "full_name_en");

-- CreateIndex
CREATE INDEX "advocate_profiles_bar_council_enrolment_no_idx" ON "advocate_profiles"("bar_council_enrolment_no");

-- CreateIndex
CREATE INDEX "verification_documents_advocate_id_idx" ON "verification_documents"("advocate_id");

-- CreateIndex
CREATE UNIQUE INDEX "expertise_areas_slug_key" ON "expertise_areas"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "divisions_slug_key" ON "divisions"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "districts_slug_key" ON "districts"("slug");

-- CreateIndex
CREATE INDEX "districts_division_id_idx" ON "districts"("division_id");

-- CreateIndex
CREATE UNIQUE INDEX "courts_slug_key" ON "courts"("slug");

-- CreateIndex
CREATE INDEX "courts_district_id_court_type_idx" ON "courts"("district_id", "court_type");

-- CreateIndex
CREATE UNIQUE INDEX "case_types_code_key" ON "case_types"("code");

-- CreateIndex
CREATE INDEX "cases_advocate_id_next_date_idx" ON "cases"("advocate_id", "next_date");

-- CreateIndex
CREATE INDEX "cases_advocate_id_archived_at_status_idx" ON "cases"("advocate_id", "archived_at", "status");

-- CreateIndex
CREATE INDEX "cases_advocate_id_court_id_case_type_id_case_number_norm_ca_idx" ON "cases"("advocate_id", "court_id", "case_type_id", "case_number_norm", "case_year");

-- CreateIndex
CREATE INDEX "cases_is_public_archived_at_next_date_court_id_idx" ON "cases"("is_public", "archived_at", "next_date", "court_id");

-- CreateIndex
CREATE INDEX "cases_case_year_case_number_norm_idx" ON "cases"("case_year", "case_number_norm");

-- CreateIndex
CREATE INDEX "case_hearings_case_id_hearing_date_idx" ON "case_hearings"("case_id", "hearing_date" DESC);

-- CreateIndex
CREATE INDEX "notifications_user_id_read_at_created_at_idx" ON "notifications"("user_id", "read_at", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "reminder_logs_case_id_hearing_date_channel_key" ON "reminder_logs"("case_id", "hearing_date", "channel");

-- CreateIndex
CREATE INDEX "correction_requests_status_created_at_idx" ON "correction_requests"("status", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "site_contents_slug_key" ON "site_contents"("slug");

-- CreateIndex
CREATE INDEX "audit_logs_actor_id_created_at_idx" ON "audit_logs"("actor_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "audit_logs_action_created_at_idx" ON "audit_logs"("action", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "advocate_profiles" ADD CONSTRAINT "advocate_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "advocate_profiles" ADD CONSTRAINT "advocate_profiles_verified_by_id_fkey" FOREIGN KEY ("verified_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_documents" ADD CONSTRAINT "verification_documents_advocate_id_fkey" FOREIGN KEY ("advocate_id") REFERENCES "advocate_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_documents" ADD CONSTRAINT "verification_documents_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "advocate_expertise" ADD CONSTRAINT "advocate_expertise_advocate_id_fkey" FOREIGN KEY ("advocate_id") REFERENCES "advocate_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "advocate_expertise" ADD CONSTRAINT "advocate_expertise_expertise_area_id_fkey" FOREIGN KEY ("expertise_area_id") REFERENCES "expertise_areas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "districts" ADD CONSTRAINT "districts_division_id_fkey" FOREIGN KEY ("division_id") REFERENCES "divisions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "courts" ADD CONSTRAINT "courts_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "advocate_courts" ADD CONSTRAINT "advocate_courts_advocate_id_fkey" FOREIGN KEY ("advocate_id") REFERENCES "advocate_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "advocate_courts" ADD CONSTRAINT "advocate_courts_court_id_fkey" FOREIGN KEY ("court_id") REFERENCES "courts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_advocate_id_fkey" FOREIGN KEY ("advocate_id") REFERENCES "advocate_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_court_id_fkey" FOREIGN KEY ("court_id") REFERENCES "courts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_case_type_id_fkey" FOREIGN KEY ("case_type_id") REFERENCES "case_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_hearings" ADD CONSTRAINT "case_hearings_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_hearings" ADD CONSTRAINT "case_hearings_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reminder_logs" ADD CONSTRAINT "reminder_logs_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "correction_requests" ADD CONSTRAINT "correction_requests_resolved_by_id_fkey" FOREIGN KEY ("resolved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_contents" ADD CONSTRAINT "site_contents_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

