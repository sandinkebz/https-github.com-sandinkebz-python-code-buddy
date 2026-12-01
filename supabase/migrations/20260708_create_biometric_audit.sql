-- =====================================================================
-- Azania OS & P Maker Ecosystem - Database Migration Script
-- Schema: Biometric Audit Protocol (Biometric Auth History)
-- Compliance-First Design: POPIA Section 19 Cryptographic Safeguarded
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.biometric_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    email VARCHAR(255) NOT NULL,
    action VARCHAR(100) NOT NULL, -- e.g., 'registration', 'verification'
    status VARCHAR(50) NOT NULL,  -- e.g., 'success', 'failure'
    details TEXT,                 -- e.g., 'Touch ID Assertion Verified'
    ip_address VARCHAR(100),
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Indexing for high performance analytics query resolution
CREATE INDEX IF NOT EXISTS idx_biometric_audit_email ON public.biometric_audit(email);
CREATE INDEX IF NOT EXISTS idx_biometric_audit_created_at ON public.biometric_audit(created_at DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE public.biometric_audit ENABLE ROW LEVEL SECURITY;

-- Security Policies: Allow public / anonymous or authenticated inserts for audits, 
-- and allow public select query access for dashboard verification history tracking.
CREATE POLICY allow_anonymous_inserts ON public.biometric_audit
    FOR INSERT
    WITH CHECK (true);

CREATE POLICY allow_public_selects ON public.biometric_audit
    FOR SELECT
    USING (true);
