-- Golden Age — Family Member Sharing (Invite by Email, Auto-Link on Login)
-- Safe to run multiple times (idempotent) in local Postgres or Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS "public"."family_members" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "owner_user_id" uuid NOT NULL,
  "member_email" varchar(255) NOT NULL,
  "member_user_id" uuid,
  "relation_label" varchar(60),
  "status" varchar(20) DEFAULT 'invited' NOT NULL,
  "invited_at" timestamp with time zone DEFAULT now() NOT NULL,
  "joined_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "family_members_owner_user_id_users_id_fk"
    FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade,
  CONSTRAINT "family_members_member_user_id_users_id_fk"
    FOREIGN KEY ("member_user_id") REFERENCES "public"."users"("id") ON DELETE set null
);

CREATE UNIQUE INDEX IF NOT EXISTS "family_members_member_email_uidx"
  ON "public"."family_members" ("member_email");

CREATE INDEX IF NOT EXISTS "family_members_owner_user_id_idx"
  ON "public"."family_members" ("owner_user_id");

CREATE INDEX IF NOT EXISTS "family_members_member_user_id_idx"
  ON "public"."family_members" ("member_user_id");
