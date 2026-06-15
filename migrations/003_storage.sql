-- ================================================================
-- APPLEHUB GLOBAL — Supabase Storage Buckets  v1.0
-- ================================================================

-- ── KYC Documents ────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'kyc-documents',
  'kyc-documents',
  FALSE,
  10485760, -- 10MB
  ARRAY['image/jpeg','image/png','image/webp','application/pdf']
) ON CONFLICT (id) DO NOTHING;

-- ── Apple Listing Images ──────────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'listing-images',
  'listing-images',
  TRUE,
  5242880, -- 5MB
  ARRAY['image/jpeg','image/png','image/webp','image/avif']
) ON CONFLICT (id) DO NOTHING;

-- ── Profile Avatars ───────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  TRUE,
  2097152, -- 2MB
  ARRAY['image/jpeg','image/png','image/webp']
) ON CONFLICT (id) DO NOTHING;

-- ── Trade Documents ───────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'trade-documents',
  'trade-documents',
  FALSE,
  20971520, -- 20MB
  ARRAY['application/pdf','image/jpeg','image/png','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
) ON CONFLICT (id) DO NOTHING;

-- ── Storage Policies ──────────────────────────────────────────

-- KYC: users can upload/read their own files
CREATE POLICY "KYC: users can manage their own files"
  ON storage.objects FOR ALL
  USING (
    bucket_id = 'kyc-documents'
    AND auth.uid()::text = (storage.foldername(name))[1]
  )
  WITH CHECK (
    bucket_id = 'kyc-documents'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Listing images: publicly readable, owners can upload
CREATE POLICY "Listing images: public read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'listing-images');

CREATE POLICY "Listing images: authenticated users can upload"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'listing-images'
    AND auth.role() = 'authenticated'
  );

-- Avatars: publicly readable, users manage their own
CREATE POLICY "Avatars: public read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE POLICY "Avatars: users manage their own"
  ON storage.objects FOR ALL
  USING (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Trade documents: authenticated access only
CREATE POLICY "Trade docs: authenticated read"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'trade-documents'
    AND auth.role() = 'authenticated'
  );

CREATE POLICY "Trade docs: users manage their own"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'trade-documents'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
