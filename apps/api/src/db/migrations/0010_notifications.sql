CREATE TABLE IF NOT EXISTS telegram_bindings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  chat_id varchar(64) UNIQUE,
  username varchar(64),
  connect_token varchar(64),
  connect_token_expires_at timestamptz,
  connected_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_telegram_bindings_connect_token
  ON telegram_bindings(connect_token);

CREATE TABLE IF NOT EXISTS notification_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  child_id uuid REFERENCES children(id) ON DELETE CASCADE,
  type varchar(30) NOT NULL,
  dedupe_key varchar(255) UNIQUE,
  message text NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'sent',
  error text,
  sent_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_notification_logs_user_sent
  ON notification_logs(user_id, sent_at DESC);
