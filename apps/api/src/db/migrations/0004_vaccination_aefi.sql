CREATE TABLE IF NOT EXISTS vaccination_aefi_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vaccination_record_id uuid NOT NULL REFERENCES vaccination_records(id) ON DELETE CASCADE,
  symptoms jsonb NOT NULL DEFAULT '[]',
  temperature_c numeric(4,1),
  severity varchar(20) NOT NULL DEFAULT 'mild',
  onset_hours integer,
  care_given text,
  notes text,
  reported_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT vaccination_aefi_unique UNIQUE (vaccination_record_id)
);
