-- Database-level privacy guarantee: sensitive cases can NEVER be marked public.
-- Applied right after `prisma db push` or included in the first Prisma migration SQL.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'cases_sensitive_cannot_be_public'
  ) THEN
    ALTER TABLE "cases"
      ADD CONSTRAINT "cases_sensitive_cannot_be_public"
      CHECK (
        NOT (
          "is_public" = TRUE AND (
            "involves_child" = TRUE OR
            "is_sexual_offence" = TRUE OR
            "is_family_matter" = TRUE OR
            "is_closed_hearing" = TRUE
          )
        )
      );
  END IF;
END $$;
