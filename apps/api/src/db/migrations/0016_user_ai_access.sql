-- Golden Age — Super Admin AI Feature Access Approval Gate
-- Safe to run multiple times (idempotent) in local Postgres or Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS "public"."user_ai_access" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "feature" varchar(32) NOT NULL,
  "status" varchar(20) DEFAULT 'none' NOT NULL,
  "request_note" text,
  "admin_note" text,
  "requested_at" timestamp with time zone,
  "reviewed_at" timestamp with time zone,
  "reviewed_by" uuid,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "user_ai_access_user_id_users_id_fk"
    FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade,
  CONSTRAINT "user_ai_access_reviewed_by_users_id_fk"
    FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null
);

CREATE UNIQUE INDEX IF NOT EXISTS "user_ai_access_user_feature_uidx"
  ON "public"."user_ai_access" ("user_id", "feature");

CREATE INDEX IF NOT EXISTS "user_ai_access_status_idx"
  ON "public"."user_ai_access" ("status");
