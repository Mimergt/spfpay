-- TABLE: shopify_stores
-- Almacena información de tiendas Shopify instaladas
CREATE TABLE IF NOT EXISTS shopify_stores (
  id SERIAL PRIMARY KEY,
  shop_domain TEXT NOT NULL UNIQUE,
  access_token TEXT NOT NULL,
  scope TEXT,
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- TABLE: payment_intents
-- Almacena intenciones de pago antes de ser procesadas
CREATE TABLE IF NOT EXISTS payment_intents (
  id UUID PRIMARY KEY,
  shop_domain TEXT NOT NULL REFERENCES shopify_stores(shop_domain),
  order_id TEXT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'GTQ',
  customer_email TEXT,
  status TEXT DEFAULT 'pending',
  redirect_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP,
  metadata JSONB
);

-- TABLE: payment_transactions
-- Almacena registro completo de transacciones
CREATE TABLE IF NOT EXISTS payment_transactions (
  id UUID PRIMARY KEY,
  payment_intent_id UUID NOT NULL REFERENCES payment_intents(id),
  shop_domain TEXT NOT NULL REFERENCES shopify_stores(shop_domain),
  order_id TEXT NOT NULL,
  recurrente_transaction_id TEXT,
  amount DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'GTQ',
  status TEXT DEFAULT 'pending', -- pending, completed, failed
  payment_method TEXT,
  raw_response JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- TABLE: webhooks
-- Alamenca registro de eventos de Shopify
CREATE TABLE IF NOT EXISTS webhooks (
  id SERIAL PRIMARY KEY,
  shop_domain TEXT NOT NULL REFERENCES shopify_stores(shop_domain),
  webhook_id TEXT NOT NULL,
  topic TEXT NOT NULL,
  payload JSONB,
  processed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_payment_intents_shop_domain ON payment_intents(shop_domain);
CREATE INDEX IF NOT EXISTS idx_payment_intents_status ON payment_intents(status);
CREATE INDEX IF NOT EXISTS idx_payment_intents_created_at ON payment_intents(created_at);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_order_id ON payment_transactions(order_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_status ON payment_transactions(status);
CREATE INDEX IF NOT EXISTS idx_webhooks_shop_domain ON webhooks(shop_domain);
CREATE INDEX IF NOT EXISTS idx_webhooks_processed ON webhooks(processed);
