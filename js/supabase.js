// ================================================================
// APPLEHUB GLOBAL — Supabase Client & Enterprise Services  v1.0
// "Connecting the World's Apple Industry"
// ================================================================
'use strict';

// ── Replace with your real Supabase project credentials ──────
const SUPABASE_URL = 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_KEY = 'YOUR_ANON_PUBLIC_KEY';

const _sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    storageKey: 'applehub_global_session'
  }
});

// ================================================================
// AUTH SERVICE
// ================================================================
const SupabaseAuth = {

  async signUp({ firstName, lastName, email, password, phone, role, country, company }) {
    const { data, error } = await _sb.auth.signUp({
      email,
      password,
      options: {
        data: {
          first_name:   firstName,
          last_name:    lastName,
          role:         role || 'buyer',
          phone:        phone || null,
          country:      country || null,
          company:      company || null,
        }
      }
    });
    if (error) throw error;
    const uid = data.user?.id;
    if (!uid) throw new Error('Sign-up failed — no user ID returned.');

    // Upsert profile row
    const { error: pErr } = await _sb.from('profiles').upsert({
      id:         uid,
      first_name: firstName,
      last_name:  lastName,
      email,
      phone:      phone || null,
      role:       role || 'buyer',
      country:    country || null,
      company:    company || null,
      verified:   false,
      created_at: new Date().toISOString(),
    }, { onConflict: 'id' });
    if (pErr) console.warn('Profile upsert warning:', pErr.message);

    return data;
  },

  async signIn(email, password) {
    const { data, error } = await _sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  },

  async signOut() {
    await _sb.auth.signOut();
    window.location.href = 'login.html';
  },

  async getSession() {
    const { data: { session } } = await _sb.auth.getSession();
    return session;
  },

  async getUser() {
    const { data: { user } } = await _sb.auth.getUser();
    return user;
  },

  async getProfile() {
    const user = await this.getUser();
    if (!user) return null;
    const { data } = await _sb.from('profiles').select('*').eq('id', user.id).single();
    return data;
  },

  async updateProfile(updates) {
    const user = await this.getUser();
    if (!user) throw new Error('Not authenticated');
    const { error } = await _sb.from('profiles').update({
      ...updates,
      updated_at: new Date().toISOString()
    }).eq('id', user.id);
    if (error) throw error;
  },

  async isLoggedIn() {
    return !!(await this.getSession());
  },

  async requireAuth(redirectTo = 'login.html') {
    if (!(await this.isLoggedIn())) {
      window.location.href = redirectTo;
      return false;
    }
    return true;
  },

  async resetPassword(email) {
    const { error } = await _sb.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + '/login.html'
    });
    if (error) throw error;
  }
};

// ================================================================
// LISTINGS SERVICE
// ================================================================
const ListingsService = {

  async search({ variety, country, minQty, maxPrice, organic, page = 1, limit = 20 } = {}) {
    let query = _sb.from('listings')
      .select('*, profiles(first_name,last_name,company,verified)', { count: 'exact' })
      .eq('available', true)
      .order('created_at', { ascending: false })
      .range((page - 1) * limit, page * limit - 1);

    if (variety)  query = query.ilike('variety', `%${variety}%`);
    if (country)  query = query.eq('origin_country', country);
    if (organic)  query = query.eq('organic', true);
    if (maxPrice) query = query.lte('price_per_kg', maxPrice);
    if (minQty)   query = query.gte('min_order_kg', minQty);

    const { data, error, count } = await query;
    if (error) throw error;
    return { listings: data || [], total: count || 0 };
  },

  async getById(id) {
    const { data, error } = await _sb.from('listings')
      .select('*, profiles(*)')
      .eq('id', id)
      .single();
    if (error) throw error;
    return data;
  },

  async create(listing) {
    const user = await SupabaseAuth.getUser();
    if (!user) throw new Error('Not authenticated');
    const { data, error } = await _sb.from('listings').insert({
      ...listing,
      supplier_id: user.id,
      available:   true,
      created_at:  new Date().toISOString()
    }).select().single();
    if (error) throw error;
    return data;
  },

  async getMine() {
    const user = await SupabaseAuth.getUser();
    if (!user) return [];
    const { data } = await _sb.from('listings')
      .select('*')
      .eq('supplier_id', user.id)
      .order('created_at', { ascending: false });
    return data || [];
  }
};

// ================================================================
// RFQ SERVICE
// ================================================================
const RFQService = {

  async submit({ variety, quantity, unit, destination, deadline, notes, tradeType }) {
    const user = await SupabaseAuth.getUser();
    if (!user) throw new Error('Not authenticated');
    const rfqRef = 'RFQ-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    const { data, error } = await _sb.from('rfq_requests').insert({
      rfq_ref:     rfqRef,
      buyer_id:    user.id,
      variety,
      quantity,
      unit,
      destination,
      deadline,
      notes:       notes || null,
      trade_type:  tradeType || 'B2B',
      status:      'open',
      created_at:  new Date().toISOString()
    }).select().single();
    if (error) throw error;
    return data;
  },

  async getMyRFQs() {
    const user = await SupabaseAuth.getUser();
    if (!user) return [];
    const { data } = await _sb.from('rfq_requests')
      .select('*, rfq_quotes(count)')
      .eq('buyer_id', user.id)
      .order('created_at', { ascending: false });
    return data || [];
  },

  async getOpenRFQs() {
    const { data } = await _sb.from('rfq_requests')
      .select('*, profiles(first_name,last_name,company,country)')
      .eq('status', 'open')
      .order('created_at', { ascending: false })
      .limit(50);
    return data || [];
  },

  async submitQuote({ rfqId, price, unit, quantity, validUntil, notes }) {
    const user = await SupabaseAuth.getUser();
    if (!user) throw new Error('Not authenticated');
    const { data, error } = await _sb.from('rfq_quotes').insert({
      rfq_id:      rfqId,
      supplier_id: user.id,
      price_per_unit: price,
      unit,
      quantity,
      valid_until: validUntil,
      notes:       notes || null,
      status:      'pending',
      created_at:  new Date().toISOString()
    }).select().single();
    if (error) throw error;
    return data;
  }
};

// ================================================================
// ORDERS SERVICE
// ================================================================
const OrdersService = {

  async create({ listingId, quantity, totalPrice, currency, shippingAddress }) {
    const user = await SupabaseAuth.getUser();
    if (!user) throw new Error('Not authenticated');
    const orderRef = 'AHG-' + Date.now().toString(36).toUpperCase();
    const { data, error } = await _sb.from('orders').insert({
      order_ref:        orderRef,
      buyer_id:         user.id,
      listing_id:       listingId,
      quantity,
      total_price:      totalPrice,
      currency,
      shipping_address: shippingAddress,
      status:           'pending_payment',
      created_at:       new Date().toISOString()
    }).select().single();
    if (error) throw error;
    return data;
  },

  async getMyOrders() {
    const user = await SupabaseAuth.getUser();
    if (!user) return [];
    const { data } = await _sb.from('orders')
      .select('*, listings(title,variety,origin_country)')
      .eq('buyer_id', user.id)
      .order('created_at', { ascending: false });
    return data || [];
  },

  async getMySales() {
    const user = await SupabaseAuth.getUser();
    if (!user) return [];
    const { data } = await _sb.from('orders')
      .select('*, listings!inner(title,variety), profiles(first_name,last_name,company)')
      .eq('listings.supplier_id', user.id)
      .order('created_at', { ascending: false });
    return data || [];
  },

  async updateStatus(orderId, status) {
    const { error } = await _sb.from('orders')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', orderId);
    if (error) throw error;
  }
};

// ================================================================
// MESSAGES SERVICE
// ================================================================
const MessagingService = {

  async getConversations() {
    const user = await SupabaseAuth.getUser();
    if (!user) return [];
    const { data } = await _sb.from('conversations')
      .select('*, messages(content,created_at,is_read)')
      .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
      .order('updated_at', { ascending: false });
    return data || [];
  },

  async sendMessage({ conversationId, content }) {
    const user = await SupabaseAuth.getUser();
    if (!user) throw new Error('Not authenticated');
    const { data, error } = await _sb.from('messages').insert({
      conversation_id: conversationId,
      sender_id:       user.id,
      content,
      is_read:         false,
      created_at:      new Date().toISOString()
    }).select().single();
    if (error) throw error;
    // Update conversation timestamp
    await _sb.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', conversationId);
    return data;
  },

  subscribeToMessages(conversationId, callback) {
    return _sb.channel(`conv:${conversationId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`
      }, payload => callback(payload.new))
      .subscribe();
  }
};

// ================================================================
// MARKET DATA SERVICE
// ================================================================
const MarketDataService = {

  async getPrices({ variety, country } = {}) {
    let query = _sb.from('market_prices')
      .select('*')
      .order('recorded_at', { ascending: false })
      .limit(100);
    if (variety) query = query.ilike('variety', `%${variety}%`);
    if (country) query = query.eq('country', country);
    const { data } = await query;
    return data || [];
  },

  async getLatestPrices() {
    const { data } = await _sb
      .from('market_prices')
      .select('*')
      .order('recorded_at', { ascending: false })
      .limit(20);
    return data || [];
  },

  async getTradeStats() {
    const { data } = await _sb
      .from('trade_statistics')
      .select('*')
      .order('year', { ascending: false })
      .limit(50);
    return data || [];
  }
};

// ================================================================
// DIRECTORY SERVICE
// ================================================================
const DirectoryService = {

  async search({ role, country, verified, query, page = 1, limit = 20 } = {}) {
    let q = _sb.from('profiles')
      .select('*', { count: 'exact' })
      .neq('role', 'buyer')
      .range((page - 1) * limit, page * limit - 1)
      .order('verified', { ascending: false });

    if (role)     q = q.eq('role', role);
    if (country)  q = q.eq('country', country);
    if (verified) q = q.eq('verified', true);
    if (query)    q = q.or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%,company.ilike.%${query}%`);

    const { data, error, count } = await q;
    if (error) throw error;
    return { businesses: data || [], total: count || 0 };
  }
};

// ================================================================
// KYC SERVICE
// ================================================================
const KYCService = {

  async getMine() {
    const user = await SupabaseAuth.getUser();
    if (!user) return null;
    const { data } = await _sb.from('kyc_records')
      .select('*')
      .eq('profile_id', user.id)
      .maybeSingle();
    return data;
  },

  async submit(payload) {
    const user = await SupabaseAuth.getUser();
    if (!user) throw new Error('Not authenticated');
    const { error } = await _sb.from('kyc_records').upsert({
      profile_id:   user.id,
      ...payload,
      status:       'under_review',
      submitted_at: new Date().toISOString()
    }, { onConflict: 'profile_id' });
    if (error) throw error;
  },

  async uploadDocument(file, folder) {
    const user = await SupabaseAuth.getUser();
    if (!user) throw new Error('Not authenticated');
    const ext  = file.name.split('.').pop();
    const path = `${user.id}/${folder}/${Date.now()}.${ext}`;
    const { error } = await _sb.storage
      .from('kyc-documents')
      .upload(path, file, { upsert: true });
    if (error) throw error;
    const { data } = await _sb.storage
      .from('kyc-documents')
      .createSignedUrl(path, 604800);
    return data?.signedUrl || path;
  }
};

// ================================================================
// CONTACT / SUPPORT SERVICE
// ================================================================
const SupportService = {
  async sendMessage({ name, email, company, subject, message, type }) {
    const { error } = await _sb.from('support_tickets').insert({
      name, email, company: company || null, subject,
      message, ticket_type: type || 'general',
      status: 'open',
      created_at: new Date().toISOString()
    });
    if (error) throw error;
  }
};

// Expose globally
window.SupabaseAuth      = SupabaseAuth;
window.ListingsService   = ListingsService;
window.RFQService        = RFQService;
window.OrdersService     = OrdersService;
window.MessagingService  = MessagingService;
window.MarketDataService = MarketDataService;
window.DirectoryService  = DirectoryService;
window.KYCService        = KYCService;
window.SupportService    = SupportService;
window._sb               = _sb;
