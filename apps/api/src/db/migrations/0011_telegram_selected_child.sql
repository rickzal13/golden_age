ALTER TABLE telegram_bindings
  ADD COLUMN IF NOT EXISTS selected_child_id uuid REFERENCES children(id) ON DELETE SET NULL;
