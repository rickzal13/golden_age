CREATE TABLE IF NOT EXISTS developmental_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  age_range text NOT NULL,
  age_start_months integer NOT NULL,
  age_end_months integer NOT NULL,
  domain text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS child_milestone_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  milestone_id uuid NOT NULL REFERENCES developmental_milestones(id) ON DELETE CASCADE,
  achieved boolean NOT NULL DEFAULT false,
  achieved_date date,
  notes text,
  created_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS child_milestone_record_unique ON child_milestone_records(child_id, milestone_id);
