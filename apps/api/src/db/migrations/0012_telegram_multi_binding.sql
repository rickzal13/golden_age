ALTER TABLE telegram_bindings
  DROP CONSTRAINT IF EXISTS telegram_bindings_user_id_key;

CREATE INDEX IF NOT EXISTS ix_telegram_bindings_user
  ON telegram_bindings(user_id);
