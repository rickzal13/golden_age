CREATE TABLE IF NOT EXISTS "public"."oauth_accounts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "provider" varchar(50) NOT NULL,
  "provider_account_id" varchar(255) NOT NULL,
  "email" varchar(255),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "oauth_accounts_user_id_users_id_fk"
    FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade,
  CONSTRAINT "oauth_accounts_provider_account_unique"
    UNIQUE ("provider", "provider_account_id"),
  CONSTRAINT "oauth_accounts_user_provider_unique"
    UNIQUE ("user_id", "provider")
);

CREATE INDEX IF NOT EXISTS "oauth_accounts_user_id_idx"
  ON "public"."oauth_accounts" ("user_id");
