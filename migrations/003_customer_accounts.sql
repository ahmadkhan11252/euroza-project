CREATE TABLE IF NOT EXISTS customer_accounts (
  email TEXT PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  verified_at TIMESTAMPTZ,
  verify_hash TEXT,
  verify_expires TIMESTAMPTZ,
  reset_hash TEXT,
  reset_expires TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS customer_accounts_verify_hash_idx
  ON customer_accounts (verify_hash) WHERE verify_hash IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS customer_accounts_reset_hash_idx
  ON customer_accounts (reset_hash) WHERE reset_hash IS NOT NULL;
