CREATE TABLE IF NOT EXISTS "public"."play_activities" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "code" varchar(64) NOT NULL,
  "age_range" varchar(16) NOT NULL,
  "domain" varchar(32) NOT NULL,
  "title_id" varchar(200) NOT NULL,
  "title_en" varchar(200) NOT NULL,
  "summary_id" text NOT NULL,
  "summary_en" text NOT NULL,
  "steps_id" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "steps_en" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "materials_id" varchar(255) NOT NULL,
  "materials_en" varchar(255) NOT NULL,
  "why_it_matters_id" text NOT NULL,
  "why_it_matters_en" text NOT NULL,
  "duration_minutes" integer DEFAULT 10 NOT NULL,
  "milestone_codes" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "mode" varchar(20) DEFAULT 'offline' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "play_activities_code_unique" UNIQUE ("code")
);

CREATE INDEX IF NOT EXISTS "play_activities_age_range_idx"
  ON "public"."play_activities" ("age_range");

CREATE TABLE IF NOT EXISTS "public"."play_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "child_id" uuid NOT NULL,
  "activity_id" uuid,
  "custom_title" varchar(200) NOT NULL,
  "domain" varchar(32) NOT NULL,
  "reaction" varchar(20) NOT NULL,
  "notes" text,
  "duration_minutes" integer DEFAULT 10 NOT NULL,
  "played_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_by" uuid NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "play_logs_child_id_children_id_fk"
    FOREIGN KEY ("child_id") REFERENCES "public"."children"("id") ON DELETE cascade,
  CONSTRAINT "play_logs_activity_id_play_activities_id_fk"
    FOREIGN KEY ("activity_id") REFERENCES "public"."play_activities"("id") ON DELETE set null,
  CONSTRAINT "play_logs_created_by_users_id_fk"
    FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE cascade
);

CREATE INDEX IF NOT EXISTS "play_logs_child_played_at_idx"
  ON "public"."play_logs" ("child_id", "played_at" DESC);

CREATE TABLE IF NOT EXISTS "public"."child_play_preferences" (
  "child_id" uuid PRIMARY KEY NOT NULL,
  "daily_telegram_play" boolean DEFAULT false NOT NULL,
  "screen_time_limit_minutes" integer DEFAULT 10 NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "child_play_preferences_child_id_children_id_fk"
    FOREIGN KEY ("child_id") REFERENCES "public"."children"("id") ON DELETE cascade
);
