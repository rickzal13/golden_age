CREATE TABLE IF NOT EXISTS medical_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  record_type varchar(30) NOT NULL,
  title varchar(255) NOT NULL,
  record_date date NOT NULL,
  end_date date,
  severity varchar(20) NOT NULL DEFAULT 'mild',
  allergy_status varchar(20),
  symptoms text,
  diagnosis varchar(255),
  treatment text,
  doctor_name varchar(255),
  facility_name varchar(255),
  follow_up_date date,
  notes text,
  created_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_medical_child_date
  ON medical_records(child_id, record_date DESC, created_at DESC);
