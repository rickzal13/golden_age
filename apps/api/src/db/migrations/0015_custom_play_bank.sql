CREATE TABLE IF NOT EXISTS "public"."custom_sound_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "category" varchar(32) NOT NULL,
  "label_id" varchar(80) NOT NULL,
  "label_en" varchar(80) NOT NULL,
  "sound_cue_id" varchar(160) NOT NULL,
  "sound_cue_en" varchar(160) NOT NULL,
  "fun_fact_id" text NOT NULL,
  "fun_fact_en" text NOT NULL,
  "image_url" text,
  "audio_url" text,
  "icon_key" varchar(32) DEFAULT 'music' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "custom_sound_items_user_id_users_id_fk"
    FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade
);

CREATE INDEX IF NOT EXISTS "custom_sound_items_user_id_idx"
  ON "public"."custom_sound_items" ("user_id");

CREATE TABLE IF NOT EXISTS "public"."custom_stories" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "age_label_id" varchar(40) DEFAULT '2–5 Tahun' NOT NULL,
  "age_label_en" varchar(40) DEFAULT '2–5 Years' NOT NULL,
  "domain" varchar(32) DEFAULT 'language' NOT NULL,
  "title_id" varchar(160) NOT NULL,
  "title_en" varchar(160) NOT NULL,
  "summary_id" text NOT NULL,
  "summary_en" text NOT NULL,
  "pages" jsonb NOT NULL,
  "discussion_id" text NOT NULL,
  "discussion_en" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "custom_stories_user_id_users_id_fk"
    FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade
);

CREATE INDEX IF NOT EXISTS "custom_stories_user_id_idx"
  ON "public"."custom_stories" ("user_id");
