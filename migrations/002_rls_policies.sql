-- ================================================================
-- APPLEHUB GLOBAL — Row Level Security Policies  v1.0
-- ================================================================

-- Enable RLS on all tables
ALTER TABLE profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE listings          ENABLE ROW LEVEL SECURITY;
ALTER TABLE rfq_requests      ENABLE ROW LEVEL SECURITY;
ALTER TABLE rfq_quotes        ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders            ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations     ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages          ENABLE ROW LEVEL SECURITY;
ALTER TABLE market_prices     ENABLE ROW LEVEL SECURITY;
ALTER TABLE trade_statistics  ENABLE ROW LEVEL SECURITY;
ALTER TABLE kyc_records       ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets   ENABLE ROW LEVEL SECURITY;

-- ── Profiles ─────────────────────────────────────────────────
CREATE POLICY "Public profiles are viewable by all"
  ON profiles FOR SELECT USING (TRUE);

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- ── Listings ─────────────────────────────────────────────────
CREATE POLICY "Active listings are publicly viewable"
  ON listings FOR SELECT USING (available = TRUE);

CREATE POLICY "Suppliers can manage their own listings"
  ON listings FOR ALL USING (auth.uid() = supplier_id);

-- ── RFQ Requests ─────────────────────────────────────────────
CREATE POLICY "Open RFQs are viewable by authenticated users"
  ON rfq_requests FOR SELECT
  USING (status = 'open' OR auth.uid() = buyer_id);

CREATE POLICY "Buyers can create and manage their RFQs"
  ON rfq_requests FOR ALL USING (auth.uid() = buyer_id);

-- ── RFQ Quotes ───────────────────────────────────────────────
CREATE POLICY "Quotes viewable by RFQ owner or quote supplier"
  ON rfq_quotes FOR SELECT
  USING (
    auth.uid() = supplier_id
    OR auth.uid() IN (SELECT buyer_id FROM rfq_requests WHERE id = rfq_quotes.rfq_id)
  );

CREATE POLICY "Authenticated suppliers can submit quotes"
  ON rfq_quotes FOR INSERT
  WITH CHECK (auth.uid() = supplier_id);

-- ── Orders ───────────────────────────────────────────────────
CREATE POLICY "Orders visible to buyer and seller only"
  ON orders FOR SELECT
  USING (auth.uid() = buyer_id OR auth.uid() = seller_id);

CREATE POLICY "Buyers can create orders"
  ON orders FOR INSERT WITH CHECK (auth.uid() = buyer_id);

CREATE POLICY "Seller can update order status"
  ON orders FOR UPDATE USING (auth.uid() = seller_id OR auth.uid() = buyer_id);

-- ── Conversations & Messages ──────────────────────────────────
CREATE POLICY "Conversation participants can view messages"
  ON conversations FOR SELECT
  USING (auth.uid() = buyer_id OR auth.uid() = seller_id);

CREATE POLICY "Conversation participants can send messages"
  ON messages FOR SELECT
  USING (
    auth.uid() IN (
      SELECT buyer_id FROM conversations WHERE id = messages.conversation_id
      UNION
      SELECT seller_id FROM conversations WHERE id = messages.conversation_id
    )
  );

CREATE POLICY "Authenticated users can send messages"
  ON messages FOR INSERT WITH CHECK (auth.uid() = sender_id);

-- ── Market Prices ─────────────────────────────────────────────
CREATE POLICY "Market prices are publicly readable"
  ON market_prices FOR SELECT USING (TRUE);

-- ── Trade Statistics ──────────────────────────────────────────
CREATE POLICY "Trade stats are publicly readable"
  ON trade_statistics FOR SELECT USING (TRUE);

-- ── KYC Records ───────────────────────────────────────────────
CREATE POLICY "Users can view and manage their own KYC"
  ON kyc_records FOR ALL USING (auth.uid() = profile_id);

CREATE POLICY "Admins can view all KYC records"
  ON kyc_records FOR SELECT
  USING (
    auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin')
  );

-- ── Support Tickets ───────────────────────────────────────────
CREATE POLICY "Anyone can submit support tickets"
  ON support_tickets FOR INSERT WITH CHECK (TRUE);

CREATE POLICY "Admins can view all tickets"
  ON support_tickets FOR SELECT
  USING (
    auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin')
  );
