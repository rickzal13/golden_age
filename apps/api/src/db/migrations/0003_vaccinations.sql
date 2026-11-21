CREATE TABLE IF NOT EXISTS vaccine_schedules (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code text NOT NULL UNIQUE,
 country_code text NOT NULL, version text NOT NULL, vaccine_name text NOT NULL,
 dose_number integer NOT NULL, age_months integer NOT NULL, source text NOT NULL
);
CREATE TABLE IF NOT EXISTS vaccination_records (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), child_id uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
 vaccine_schedule_id uuid NOT NULL REFERENCES vaccine_schedules(id), administered_date date,
 location varchar(255), notes text, created_by uuid NOT NULL REFERENCES users(id),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS vaccination_child_schedule_unique ON vaccination_records(child_id,vaccine_schedule_id);
