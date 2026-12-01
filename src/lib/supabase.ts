import { createClient } from '@supabase/supabase-js'

const supabaseBusinessUrl = import.meta.env.VITE_SUPABASE_URL || import.meta.env.NEXT_PUBLIC_SUPABASE_URL || "https://pzpegoonrjguyrtbohng.supabase.co";
const supabaseBusinessAnonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6cGVnb29ucmpndXlydGJvaG5nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYzNjA3NDIsImV4cCI6MjA5MTkzNjc0Mn0.bt58j3yLIif_HF80jHaknUK-j--OR6QFSgINwCGQnMg";

if (!supabaseBusinessUrl || !supabaseBusinessAnonKey) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in environment variables.');
}

const supabaseHealthUrl = import.meta.env.VITE_HEALTH_SUPABASE_URL || "https://jvlvibkxluvwqhtdmhio.supabase.co";
const supabaseHealthAnonKey = import.meta.env.VITE_HEALTH_SUPABASE_ANON_KEY || "sb_publishable_3v45P1XbZoxAx3_LJ9u1iw_f81D209f";

if (!supabaseHealthUrl || !supabaseHealthAnonKey) {
  throw new Error('Missing VITE_HEALTH_SUPABASE_URL or VITE_HEALTH_SUPABASE_ANON_KEY in environment variables.');
}

const pMakerUrl = import.meta.env.VITE_P_MAKER_SUPABASE_URL || "https://jvlvibkxluvwqhtdmhio.supabase.co";
const pMakerAnonKey = import.meta.env.VITE_P_MAKER_SUPABASE_ANON_KEY || "sb_publishable_3v45P1XbZoxAx3_LJ9u1iw_f81D209f";

export const businessSupabase = createClient(supabaseBusinessUrl, supabaseBusinessAnonKey);
export const healthSupabase = createClient(supabaseHealthUrl, supabaseHealthAnonKey);
export const pMakerSupabase = createClient(pMakerUrl, pMakerAnonKey);

// Backwards compatibility aliases
export const supabaseBusiness = businessSupabase;
export const supabaseHealth = healthSupabase;
export const supabasePMaker = pMakerSupabase;

/**
 * Dynamic DB client selector based on table name.
 * - Patients, medical lists, bookings, clinical schedules -> Azania Health DB
 * - Chats, messages, agents, prompts, splits & payment webhooks -> P Maker DB
 * - Ledger, products, merchant stores, audit logs -> Azania Business DB
 */
export function getSupabaseClient(table?: string) {
  if (!table) return businessSupabase;
  
  const lowercaseTable = table.toLowerCase();
  
  const healthTables = ['patients', 'bookings', 'clinical', 'prescriptions', 'doctors', 'health'];
  if (healthTables.some(ht => lowercaseTable.includes(ht))) {
    return healthSupabase;
  }
  
  const pMakerTables = [
    'pmaker', 'p_maker', 'chats', 'messages', 'agents', 'prompts', 
    'ecosystem', 'splits', 'commission', 'split_payments', 'split_logs', 
    'assistant', 'n8n_logs'
  ];
  if (pMakerTables.some(pt => lowercaseTable.includes(pt))) {
    return pMakerSupabase;
  }
  
  return businessSupabase;
}

/**
 * ES6 Transparent Proxy for backward compatibility.
 * Intercepts .from(tableName) calls and routes to the correct database container seamlessly.
 */
export const supabase = new Proxy(businessSupabase, {
  get(target, prop, receiver) {
    if (prop === 'from') {
      return (relation: string) => {
        const client = getSupabaseClient(relation);
        let dbName = 'Azania Business DB';
        if (client === healthSupabase) dbName = 'Azania Health DB';
        if (client === pMakerSupabase) dbName = 'P Maker DB';
        console.log(`[Supabase Router] Routing query for table "${relation}" -> ${dbName}`);
        return client.from(relation);
      };
    }
    return Reflect.get(target, prop, receiver);
  }
});

import { localDb } from './localDb';

/**
 * Automates point updates triggered by purchase, deposit, or checkout events: 1 Rand = 1 Sheleni Point.
 * Keeps both the multi-tenant Supabase real-time database and local Dexie IndexedDB in perfect sync.
 */
export async function awardSheleniPoints(email: string, amount: number, userId?: string) {
  if (!email) {
    console.warn('[Supabase Loyalty] Cannot award points - empty email.');
    return null;
  }
  const pointsDelta = Math.max(0, Math.round(amount));
  if (pointsDelta === 0) return null;

  try {
    // 1. Fetch current loyalty details from Supabase if they exist
    const { data, error } = await pMakerSupabase
      .from('loyalty_points')
      .select('*')
      .eq('email', email)
      .maybeSingle();

    let existingPoints = 185; // Default Silver start
    let currentVouchers: any[] = [];
    let dbUserUid = userId || null;

    if (error) {
      console.warn('[Supabase Loyalty] Failed to query online table. Falling back to default baseline:', error.message);
    }

    if (data) {
      existingPoints = data.points ?? data.current_points ?? 185;
      dbUserUid = userId || data.user_id || null;
      if (data.vouchers) {
        try {
          currentVouchers = typeof data.vouchers === 'string' ? JSON.parse(data.vouchers) : data.vouchers;
        } catch (e) {
          currentVouchers = [];
        }
      }
    } else {
      // If no online record, let's check Dexie first before defaulting
      try {
        const cached = await localDb.loyalty_points.get(email);
        if (cached) {
          existingPoints = cached.points;
          currentVouchers = cached.vouchers ?? [];
        }
      } catch (dbErr) {
        console.warn('[Supabase Loyalty] Dexie read failure in points award fallback:', dbErr);
      }
    }

    const newPoints = existingPoints + pointsDelta;
    const calculatedTier = newPoints >= 250 ? 'Soweto Chief' : newPoints >= 100 ? 'Silver Citizen' : 'Bronze Citizen';

    console.log(`[Supabase Loyalty] Adding +${pointsDelta} points to ${email}. Previous: ${existingPoints}, New: ${newPoints}, Tier: ${calculatedTier}`);

    // 2. Transmit / Upsert loyalty ledger records dynamically
    const { error: upsertError } = await pMakerSupabase
      .from('loyalty_points')
      .upsert({
        email,
        user_id: dbUserUid,
        points: newPoints,
        current_points: newPoints,
        total_earned: newPoints,
        tier: calculatedTier,
        tier_level: calculatedTier,
        vouchers: JSON.stringify(currentVouchers),
        updated_at: new Date().toISOString()
      }, { onConflict: 'email' });

    if (upsertError) {
      console.warn('[Supabase Loyalty] Online upsert sync failed:', upsertError.message);
    }

    // 3. Keep Dexie local database in perfect sync
    try {
      await localDb.loyalty_points.put({
        email,
        points: newPoints,
        vouchers: currentVouchers,
        tier: calculatedTier,
        updatedAt: new Date().toISOString()
      });
    } catch (localErr) {
      console.warn('[Supabase Loyalty] Failed to write to Dexie table:', localErr);
    }

    // 4. Update legacy localStorage triggers for seamless backward-compatibility
    localStorage.setItem('azania_local_sheleni_points', String(newPoints));
    localStorage.setItem('azania_local_sheleni_vouchers', JSON.stringify(currentVouchers));

    return { points: newPoints, tier: calculatedTier, vouchers: currentVouchers };
  } catch (err) {
    console.error('[Supabase Loyalty] Critical error in awardSheleniPoints routine:', err);
    return null;
  }
}

/**
 * Automates loyalty points updates triggered when a purchase order is finalized.
 * For every 1 ZAR spent in a successful transaction, 1 Sheleni point is added.
 */
export async function updateLoyaltyPoints(email: string, amount: number, userId?: string) {
  console.log(`[Supabase updateLoyaltyPoints] Automating points update for ${email}: ${amount} ZAR spend -> +${Math.round(amount)} points.`);
  return await awardSheleniPoints(email, amount, userId);
}

/**
 * Executes a batch update against the Supabase sync database to resolve multiple stock conflicts
 * in a single atomic transaction.
 */
export async function bulkResolveConflicts(payload: Array<{ id: string; product_id: number; store_id: string; resolved_stock: number; status: string; updated_at: string }>) {
  console.log(`[Supabase Sync Utility] Dispatching batch update with ${payload.length} resolutions...`);
  try {
    const { data, error } = await supabase
      .from('store_notifications')
      .upsert(payload, { onConflict: 'id' });
      
    if (error) {
      console.error('[Supabase Sync Utility] Batch atomic transaction error:', error.message);
      return { success: false, error: error.message };
    }
    return { success: true, data };
  } catch (err: any) {
    console.error('[Supabase Sync Utility] Critical batch update exception:', err);
    return { success: false, error: err.message || String(err) };
  }
}



