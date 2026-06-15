-- ================================================================
-- APPLEHUB GLOBAL — Database Schema  v1.0
-- "Connecting the World's Apple Industry"
-- ================================================================

-- ── Profiles ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name    TEXT,
  last_name     TEXT,
  email         TEXT UNIQUE NOT NULL,
  phone         TEXT,
  role          TEXT NOT NULL DEFAULT 'buyer'
                CHECK (role IN ('grower','exporter','importer','retailer','distributor','manufacturer','logistics','buyer','admin')),
  country       TEXT,
  company       TEXT,
  verified      BOOLEAN DEFAULT FALSE,
  verification_badge TEXT,
  bio           TEXT,
  website       TEXT,
  avatar_url    TEXT,
  annual_volume_mt NUMERIC,
  varieties_traded TEXT[],
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ── Apple Listings ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS listings (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title             TEXT NOT NULL,
  description       TEXT,
  variety           TEXT NOT NULL,
  grade             TEXT DEFAULT 'Class I',
  origin_country    TEXT NOT NULL,
  origin_region     TEXT,
  price_per_kg      NUMERIC NOT NULL CHECK (price_per_kg >= 0),
  currency          TEXT NOT NULL DEFAULT 'USD',
  min_order_kg      NUMERIC NOT NULL DEFAULT 1000,
  max_order_kg      NUMERIC,
  organic           BOOLEAN DEFAULT FALSE,
  certifications    TEXT[],
  trade_type        TEXT DEFAULT 'B2B' CHECK (trade_type IN ('B2B','B2C','C2C','B2G','G2B')),
  export_ready      BOOLEAN DEFAULT TRUE,
  available         BOOLEAN DEFAULT TRUE,
  harvest_season    TEXT,
  shelf_life_days   INTEGER,
  packaging_options TEXT[],
  images            TEXT[],
  views_count       INTEGER DEFAULT 0,
  inquiry_count     INTEGER DEFAULT 0,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

-- ── RFQ Requests ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS rfq_requests (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rfq_ref     TEXT UNIQUE NOT NULL,
  buyer_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  variety     TEXT NOT NULL,
  quantity    NUMERIC NOT NULL,
  unit        TEXT NOT NULL DEFAULT 'MT',
  grade       TEXT,
  destination TEXT NOT NULL,
  deadline    DATE,
  notes       TEXT,
  trade_type  TEXT DEFAULT 'B2B',
  status      TEXT DEFAULT 'open' CHECK (status IN ('open','quoted','awarded','closed','expired')),
  views_count INTEGER DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  expires_at  TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '30 days')
);

-- ── RFQ Quotes ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS rfq_quotes (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rfq_id          UUID NOT NULL REFERENCES rfq_requests(id) ON DELETE CASCADE,
  supplier_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  price_per_unit  NUMERIC NOT NULL,
  unit            TEXT NOT NULL DEFAULT 'kg',
  quantity        NUMERIC NOT NULL,
  valid_until     DATE,
  notes           TEXT,
  status          TEXT DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected','expired')),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ── Orders ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_ref        TEXT UNIQUE NOT NULL,
  buyer_id         UUID NOT NULL REFERENCES profiles(id),
  seller_id        UUID REFERENCES profiles(id),
  listing_id       UUID REFERENCES listings(id),
  quantity         NUMERIC NOT NULL,
  unit             TEXT DEFAULT 'MT',
  total_price      NUMERIC NOT NULL,
  currency         TEXT DEFAULT 'USD',
  shipping_address TEXT,
  incoterm         TEXT DEFAULT 'FOB',
  status           TEXT DEFAULT 'pending_payment'
                   CHECK (status IN ('pending_payment','payment_confirmed','processing','quality_check','shipped','in_transit','delivered','completed','cancelled','disputed')),
  tracking_number  TEXT,
  vessel_name      TEXT,
  eta              DATE,
  notes            TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ── Messages ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS conversations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id    UUID NOT NULL REFERENCES profiles(id),
  seller_id   UUID NOT NULL REFERENCES profiles(id),
  listing_id  UUID REFERENCES listings(id),
  rfq_id      UUID REFERENCES rfq_requests(id),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS messages (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id  UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id        UUID NOT NULL REFERENCES profiles(id),
  content          TEXT NOT NULL,
  attachments      TEXT[],
  is_read          BOOLEAN DEFAULT FALSE,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ── Market Prices ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS market_prices (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variety     TEXT NOT NULL,
  country     TEXT NOT NULL,
  region      TEXT,
  price_kg    NUMERIC NOT NULL,
  currency    TEXT DEFAULT 'USD',
  grade       TEXT,
  incoterm    TEXT DEFAULT 'FOB',
  source      TEXT,
  change_pct  NUMERIC,
  recorded_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── Trade Statistics ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS trade_statistics (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  year          INTEGER NOT NULL,
  country       TEXT NOT NULL,
  trade_type    TEXT CHECK (trade_type IN ('export','import')),
  variety       TEXT,
  volume_mt     NUMERIC,
  value_usd     NUMERIC,
  top_partners  TEXT[],
  recorded_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ── KYC Records ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS kyc_records (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id       UUID UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  business_name    TEXT,
  registration_no  TEXT,
  trade_license_url TEXT,
  passport_url     TEXT,
  bank_statement_url TEXT,
  export_cert_url  TEXT,
  status           TEXT DEFAULT 'pending' CHECK (status IN ('pending','under_review','approved','rejected')),
  reviewer_notes   TEXT,
  submitted_at     TIMESTAMPTZ,
  reviewed_at      TIMESTAMPTZ,
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ── Support Tickets ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS support_tickets (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT NOT NULL,
  email        TEXT NOT NULL,
  company      TEXT,
  subject      TEXT NOT NULL,
  message      TEXT NOT NULL,
  ticket_type  TEXT DEFAULT 'general',
  status       TEXT DEFAULT 'open' CHECK (status IN ('open','in_progress','resolved','closed')),
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ── Indexes ───────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_listings_supplier    ON listings(supplier_id);
CREATE INDEX IF NOT EXISTS idx_listings_variety     ON listings(variety);
CREATE INDEX IF NOT EXISTS idx_listings_country     ON listings(origin_country);
CREATE INDEX IF NOT EXISTS idx_listings_available   ON listings(available);
CREATE INDEX IF NOT EXISTS idx_rfq_buyer            ON rfq_requests(buyer_id);
CREATE INDEX IF NOT EXISTS idx_rfq_status           ON rfq_requests(status);
CREATE INDEX IF NOT EXISTS idx_rfq_quotes_rfq       ON rfq_quotes(rfq_id);
CREATE INDEX IF NOT EXISTS idx_orders_buyer         ON orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_orders_seller        ON orders(seller_id);
CREATE INDEX IF NOT EXISTS idx_messages_conv        ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_market_prices_var    ON market_prices(variety);
CREATE INDEX IF NOT EXISTS idx_market_prices_time   ON market_prices(recorded_at DESC);

-- ── Enable Realtime ───────────────────────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
ALTER PUBLICATION supabase_realtime ADD TABLE market_prices;
