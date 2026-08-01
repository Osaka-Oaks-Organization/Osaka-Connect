-- Migration: Add Plaid tables for bank account linking
-- Created: 2026-08-01

-- Linked bank accounts (Items)
CREATE TABLE IF NOT EXISTS plaid_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id VARCHAR NOT NULL,
  item_id VARCHAR UNIQUE NOT NULL,
  access_token_encrypted TEXT NOT NULL,
  institution_id VARCHAR,
  institution_name VARCHAR,
  accounts JSONB,
  status VARCHAR DEFAULT 'active',
  cursor VARCHAR,
  consent_expiration TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_plaid_items_person_id ON plaid_items(person_id);
CREATE INDEX IF NOT EXISTS idx_plaid_items_item_id ON plaid_items(item_id);
CREATE INDEX IF NOT EXISTS idx_plaid_items_status ON plaid_items(status);

-- Individual accounts within an Item
CREATE TABLE IF NOT EXISTS plaid_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plaid_item_id UUID REFERENCES plaid_items(id) ON DELETE CASCADE,
  account_id VARCHAR UNIQUE NOT NULL,
  name VARCHAR,
  official_name VARCHAR,
  type VARCHAR,
  subtype VARCHAR,
  mask VARCHAR,
  current_balance DECIMAL(15,2),
  available_balance DECIMAL(15,2),
  limit_amount DECIMAL(15,2),
  iso_currency_code VARCHAR(3),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_plaid_accounts_plaid_item_id ON plaid_accounts(plaid_item_id);
CREATE INDEX IF NOT EXISTS idx_plaid_accounts_account_id ON plaid_accounts(account_id);

-- Transactions
CREATE TABLE IF NOT EXISTS plaid_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plaid_account_id UUID REFERENCES plaid_accounts(id) ON DELETE CASCADE,
  transaction_id VARCHAR UNIQUE NOT NULL,
  amount DECIMAL(15,2) NOT NULL,
  date DATE NOT NULL,
  name VARCHAR,
  merchant_name VARCHAR,
  pending BOOLEAN DEFAULT false,
  category JSONB,
  payment_channel VARCHAR,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_plaid_transactions_account_id ON plaid_transactions(plaid_account_id);
CREATE INDEX IF NOT EXISTS idx_plaid_transactions_date ON plaid_transactions(date DESC);
CREATE INDEX IF NOT EXISTS idx_plaid_transactions_pending ON plaid_transactions(pending);

-- Webhook logs for debugging
CREATE TABLE IF NOT EXISTS plaid_webhook_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_type VARCHAR,
  webhook_code VARCHAR,
  item_id VARCHAR,
  payload JSONB,
  processed_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_plaid_webhook_logs_item_id ON plaid_webhook_logs(item_id);
CREATE INDEX IF NOT EXISTS idx_plaid_webhook_logs_processed_at ON plaid_webhook_logs(processed_at DESC);

-- Add comments
COMMENT ON TABLE plaid_items IS 'Plaid Items represent a user login at a financial institution';
COMMENT ON TABLE plaid_accounts IS 'Individual financial accounts (checking, savings, credit cards, etc.)';
COMMENT ON TABLE plaid_transactions IS 'Transaction data synced from Plaid';
COMMENT ON TABLE plaid_webhook_logs IS 'Log of all Plaid webhooks received';

COMMENT ON COLUMN plaid_items.access_token_encrypted IS 'Encrypted access token - NEVER store unencrypted';
COMMENT ON COLUMN plaid_items.cursor IS 'Cursor for /transactions/sync pagination';
COMMENT ON COLUMN plaid_items.status IS 'active | needs_reauth | revoked | error';
