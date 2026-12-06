CREATE TABLE IF NOT EXISTS nutrition_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  log_date date NOT NULL,
  logged_at varchar(5) NOT NULL DEFAULT '08:00',
  feeding_type varchar(20) NOT NULL,
  meal_slot varchar(20),
  food_name varchar(255),
  texture varchar(20),
  portion varchar(20),
  food_groups jsonb NOT NULL DEFAULT '[]'::jsonb,
  volume_ml integer,
  duration_minutes integer,
  breast_side varchar(10),
  has_reaction boolean NOT NULL DEFAULT false,
  reaction_notes varchar(500),
  notes text,
  created_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_nutrition_child_date
  ON nutrition_logs(child_id, log_date DESC, created_at DESC);
