CREATE TABLE IF NOT EXISTS kpsp_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  age_months integer NOT NULL,
  question_number integer NOT NULL,
  domain text NOT NULL,
  question_text text NOT NULL,
  instruction_text text
);

CREATE UNIQUE INDEX IF NOT EXISTS kpsp_question_age_num_unique
  ON kpsp_questions(age_months, question_number);

CREATE TABLE IF NOT EXISTS kpsp_screenings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  age_months integer NOT NULL,
  screening_date date NOT NULL,
  answers jsonb NOT NULL,
  yes_count integer NOT NULL,
  total_questions integer NOT NULL,
  interpretation varchar(20) NOT NULL,
  notes text,
  created_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_kpsp_screenings_child_date
  ON kpsp_screenings(child_id, screening_date DESC);
