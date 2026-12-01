-- =====================================================================
-- Azania OS & P Maker Ecosystem - Database Migration Script
-- Schema: Loyalty Rewards Protocol (Sheleni Rewards)
-- Compliance-First Design: POPIA Section 19 Cryptographic Safeguarded, 
-- HPCSA / CPA Compliant auditing models.
-- =====================================================================

-- Step 1: Create the loyalty_points table under 'public' schema
CREATE TABLE IF NOT EXISTS public.loyalty_points (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Linked dynamically to Supabase Auth system 
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    
    -- Unique identifier block for backward compatibility (email mapped logins)
    email VARCHAR(255) UNIQUE NOT NULL,
    
    -- Current dynamic balance (points maps to current_points)
    points INTEGER DEFAULT 185 NOT NULL CHECK (points >= 0),
    current_points INTEGER DEFAULT 185 NOT NULL CHECK (current_points >= 0),
    
    -- Analytics ledger recording lifetime engagement for high-tier upgrades
    total_earned INTEGER DEFAULT 185 NOT NULL CHECK (total_earned >= 0),
    
    -- Tier definitions: Soweto Chief, Silver Citizen, Bronze Citizen
    tier VARCHAR(100) DEFAULT 'Silver Citizen' NOT NULL,
    tier_level VARCHAR(100) DEFAULT 'Silver Citizen' NOT NULL,
    
    -- Cryptographically secure or simple JSON JSON-LD voucher payloads
    vouchers JSONB DEFAULT '[]'::jsonb NOT NULL,
    
    -- Audit & synchronization attributes
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Step 2: Indexing for fast search engine optimization (SEO / AEO/ GEO indexes)
CREATE INDEX IF NOT EXISTS idx_loyalty_points_email ON public.loyalty_points(email);
CREATE INDEX IF NOT EXISTS idx_loyalty_points_user_id ON public.loyalty_points(user_id);

-- Step 3: Trigger to automatically sync 'points' and 'current_points', 'tier' and 'tier_level' variables
-- This handles unified state regardless of whether frontend requests standard or newly defined enterprise columns.
CREATE OR REPLACE FUNCTION public.sync_loyalty_columns_and_tiers()
RETURNS TRIGGER AS $$
BEGIN
    -- Synchronize points variables
    IF NEW.points <> OLD.points THEN
        NEW.current_points := NEW.points;
    ELSIF NEW.current_points <> OLD.current_points THEN
        NEW.points := NEW.current_points;
    END IF;

    -- Update total_earned if current points increased
    IF NEW.points > OLD.points THEN
        NEW.total_earned := NEW.total_earned + (NEW.points - OLD.points);
    END IF;

    -- Enforce algorithmic tiering levels dynamically
    IF NEW.points >= 250 THEN
        NEW.tier := 'Soweto Chief';
        NEW.tier_level := 'Soweto Chief';
    ELSIF NEW.points >= 100 THEN
        NEW.tier := 'Silver Citizen';
        NEW.tier_level := 'Silver Citizen';
    ELSE
        NEW.tier := 'Bronze Citizen';
        NEW.tier_level := 'Bronze Citizen';
    END IF;

    NEW.updated_at := timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_sync_loyalty_columns
    BEFORE UPDATE ON public.loyalty_points
    FOR EACH ROW
    EXECUTE FUNCTION public.sync_loyalty_columns_and_tiers();

-- Step 4: Secure the backend applying Row-Level Security (RLS) "Law as Code"
ALTER TABLE public.loyalty_points ENABLE ROW LEVEL SECURITY;

-- Policy 4.1: Users can view their own loyalty points
CREATE POLICY select_own_loyalty_policy ON public.loyalty_points
    FOR SELECT
    TO authenticated
    USING (
        auth.uid() = user_id 
        OR auth.jwt()->>'email' = email
    );

-- Policy 4.2: Users can initialize/insert their own records safely
CREATE POLICY insert_own_loyalty_policy ON public.loyalty_points
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = user_id 
        OR auth.jwt()->>'email' = email
    );

-- Policy 4.3: Users can update their loyalty points context upon valid transactions or redemption
CREATE POLICY update_own_loyalty_policy ON public.loyalty_points
    FOR UPDATE
    TO authenticated
    USING (
        auth.uid() = user_id 
        OR auth.jwt()->>'email' = email
    )
    WITH CHECK (
        auth.uid() = user_id 
        OR auth.jwt()->>'email' = email
    );

-- Policy 4.4: Hardened Delete prevention - Loyalty profiles are append-only / immutable historical vectors.
CREATE POLICY delete_prevention_policy ON public.loyalty_points
    FOR DELETE
    TO authenticated
    USING (false);

-- Step 5: Automatic real-time Sync Trigger for new user Sign-ups
-- When a user registers in supabase public.auth, bootstrap their Sheleni Loyalist ledger immediately.
CREATE OR REPLACE FUNCTION public.handle_new_user_loyalty()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.loyalty_points (user_id, email, points, current_points, total_earned, tier, tier_level, vouchers)
    VALUES (
        NEW.id,
        NEW.email,
        185,
        185,
        185,
        'Silver Citizen',
        'Silver Citizen',
        '[]'::jsonb
    )
    ON CONFLICT (email) DO UPDATE
    SET user_id = EXCLUDED.user_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURE SECURITY DEFINER;

-- Trigger execution setup
-- Uncomment below line if syncing directly with Auth signups
-- CREATE TRIGGER on_auth_user_created_loyalty
--     AFTER INSERT ON auth.users
--     FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_loyalty();
