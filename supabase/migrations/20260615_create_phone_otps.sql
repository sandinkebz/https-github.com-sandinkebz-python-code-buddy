-- =====================================================================
-- Azania OS & P Maker Ecosystem - Database Migration Script
-- Schema: Phone OTP Registry (phone_otps)
-- Security: Row-Level Security (RLS) Restricted, Service Role Access Only
-- =====================================================================

-- Create phone_otps table under 'public' schema
CREATE TABLE IF NOT EXISTS public.phone_otps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT 'login',
  attempts INT NOT NULL DEFAULT 0,
  verified BOOLEAN NOT NULL DEFAULT false,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row-Level Security
ALTER TABLE public.phone_otps ENABLE ROW LEVEL SECURITY;

-- Apply zero-trust policies: Only supabase service_role has full control to create and verify OTP hashes
CREATE POLICY otp_service ON public.phone_otps FOR ALL TO service_role USING (true);

-- Indexing for highly optimized searches on active/expired session lookups
CREATE INDEX IF NOT EXISTS idx_otp_phone ON public.phone_otps(phone, purpose, verified, expires_at);
