# AppleHub Global — Database Migrations

## Overview
This folder contains all Supabase SQL migrations for the AppleHub Global platform.

## Migration Files

| File | Description |
|------|-------------|
| `001_initial_schema.sql` | Core tables: profiles, listings, rfq_requests, rfq_quotes, orders, conversations, messages, market_prices, trade_statistics, kyc_records, support_tickets |
| `002_rls_policies.sql` | Row Level Security policies for all tables |
| `003_storage.sql` | Supabase Storage buckets and policies |

## How to Apply

1. Go to your [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Go to **SQL Editor**
4. Run each migration file **in order** (001 → 002 → 003)

## Supabase Setup

1. Create a new Supabase project
2. Copy your **Project URL** and **Anon Public Key** from Settings → API
3. Replace the placeholder values in `js/supabase.js`:

```js
const SUPABASE_URL = 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_KEY = 'YOUR_ANON_PUBLIC_KEY';
```

## Authentication

AppleHub Global uses Supabase Auth with:
- Email/Password authentication
- Session persistence
- Auto token refresh
- Role-based access (grower, exporter, importer, retailer, distributor, manufacturer, logistics, buyer, admin)

## Key Tables

### `profiles`
Extended user profile linked to `auth.users`. Stores role, country, company, and verification status.

### `listings`
Apple product listings with variety, grade, origin, pricing, certifications, and availability.

### `rfq_requests` + `rfq_quotes`
Request for Quotation system. Buyers post requirements, suppliers submit competitive quotes.

### `orders`
Full order lifecycle from payment to delivery with tracking support.

### `market_prices`
Real-time and historical apple price data from global markets.

### `kyc_records`
Business verification documents and status tracking for supplier verification.

## Security Model

- All tables use Row Level Security (RLS)
- Users can only read/write their own data
- Active listings and market prices are publicly readable
- Admin role has elevated read access for moderation
