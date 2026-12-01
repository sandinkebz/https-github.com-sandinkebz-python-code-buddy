import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Coins, Award, Sparkles, Copy, Plus, HelpCircle, Gift, Check, Clock 
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { localDb } from '../../lib/localDb';

export const useSupabaseLoyalty = (email: string | null) => {
  const [points, setPoints] = useState<number>(185);
  const [vouchers, setVouchers] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLoyaltyData = async (targetEmail: string) => {
    setLoading(true);
    try {
      // 1. Load cached records from local IndexedDB (Dexie) if available
      const cached = await localDb.loyalty_points.get(targetEmail);
      if (cached) {
        setPoints(cached.points);
        setVouchers(cached.vouchers || []);
      }

      // 2. Load from Supabase Live Backend
      const { data, error: sbError } = await supabase
        .from('loyalty_points')
        .select('*')
        .eq('email', targetEmail)
        .maybeSingle();

      if (sbError) {
        console.warn('[Supabase Loyalty] Fetch error details (falling back to Dexie):', sbError.message);
        setError(sbError.message);
      } else if (data) {
        const dbPoints = data.points ?? 185;
        let dbVouchers: any[] = [];
        if (data.vouchers) {
          try {
            dbVouchers = typeof data.vouchers === 'string' ? JSON.parse(data.vouchers) : data.vouchers;
          } catch (e) {
            dbVouchers = [];
          }
        }
        setPoints(dbPoints);
        setVouchers(dbVouchers);

        // Update Dexie database
        const userTier = dbPoints >= 250 ? 'Soweto Chief' : dbPoints >= 100 ? 'Silver Citizen' : 'Bronze Citizen';
        await localDb.loyalty_points.put({
          email: targetEmail,
          points: dbPoints,
          vouchers: dbVouchers,
          tier: userTier,
          updatedAt: new Date().toISOString()
        });
      } else {
        // Record does not exist in Supabase yet, create a default record
        const initialPoints = 185;
        const initialVouchers: any[] = [];
        setPoints(initialPoints);
        setVouchers(initialVouchers);

        await supabase.from('loyalty_points').insert([{
          email: targetEmail,
          points: initialPoints,
          vouchers: JSON.stringify(initialVouchers),
          tier: 'Silver Citizen',
          updated_at: new Date().toISOString()
        }]);

        await localDb.loyalty_points.put({
          email: targetEmail,
          points: initialPoints,
          vouchers: initialVouchers,
          tier: 'Silver Citizen',
          updatedAt: new Date().toISOString()
        });
      }
    } catch (err: any) {
      console.error('[Supabase Loyalty] Catch-all error:', err);
      // fallback to localStorage
      const localPts = localStorage.getItem('azania_local_sheleni_points');
      if (localPts) {
        setPoints(parseInt(localPts, 10));
      }
      const localVouch = localStorage.getItem('azania_local_sheleni_vouchers');
      if (localVouch) {
        setVouchers(JSON.parse(localVouch));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!email) return;

    fetchLoyaltyData(email);

    // Setup real-time postgres changes subscription for the loyalty_points table to sync UI state
    const channel = supabase
      .channel(`loyalty-realtime-${email}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'loyalty_points',
          filter: `email=eq.${email}`
        },
        async (payload) => {
          console.log('[Supabase Loyalty Realtime] Real-time point change received:', payload);
          const nextData = payload.new as any;
          if (nextData) {
            const dbPoints = nextData.points ?? nextData.current_points ?? 185;
            let dbVouchers: any[] = [];
            if (nextData.vouchers) {
              try {
                dbVouchers = typeof nextData.vouchers === 'string' ? JSON.parse(nextData.vouchers) : nextData.vouchers;
              } catch (e) {
                dbVouchers = [];
              }
            }
            setPoints(dbPoints);
            setVouchers(dbVouchers);

            // Sync with local Dexie IndexedDB cache path
            const userTier = dbPoints >= 250 ? 'Soweto Chief' : dbPoints >= 100 ? 'Silver Citizen' : 'Bronze Citizen';
            try {
              await localDb.loyalty_points.put({
                email,
                points: dbPoints,
                vouchers: dbVouchers,
                tier: userTier,
                updatedAt: new Date().toISOString()
              });
            } catch (err) {
              console.warn('[Supabase Loyalty Realtime] Dexie sync failure inside realtime callback:', err);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [email]);

  const updateLoyalty = async (newPoints: number, newVouchers: any[]) => {
    if (!email) return false;
    try {
      setPoints(newPoints);
      setVouchers(newVouchers);

      const userTier = newPoints >= 250 ? 'Soweto Chief' : newPoints >= 100 ? 'Silver Citizen' : 'Bronze Citizen';
      
      // Update IndexedDB
      await localDb.loyalty_points.put({
        email,
        points: newPoints,
        vouchers: newVouchers,
        tier: userTier,
        updatedAt: new Date().toISOString()
      });

      // Sync with Supabase (using upsert fallback)
      const { error: upsertError } = await supabase
        .from('loyalty_points')
        .upsert({
          email,
          points: newPoints,
          vouchers: JSON.stringify(newVouchers),
          tier: userTier,
          updated_at: new Date().toISOString()
        }, { onConflict: 'email' });

      if (upsertError) {
        console.warn('[Supabase Loyalty] Sync error:', upsertError.message);
      }
      return true;
    } catch (err) {
      console.error('[Supabase Loyalty] Sync failed:', err);
      return false;
    }
  };

  return { points, vouchers, loading, error, updateLoyalty, refresh: () => email && fetchLoyaltyData(email) };
};

export const REDEEMABLE_BENEFITS = [
  {
    id: 'benefit-delivery',
    title: 'R15 off Soweto Delivery',
    description: "Valid for Mama's Spaza, Pharmacy & local nodes.",
    pointsCost: 50,
    amount: 15,
    type: 'delivery',
    emoji: '🛵',
    benefitDetail: 'Apply this voucher at checkout to wave R15.00 off delivery costs across the local logistics grid.'
  },
  {
    id: 'benefit-spaza-csh',
    title: 'R30 Spaza Store Cashback',
    description: 'Instant discount off any household groceries basket.',
    pointsCost: 100,
    amount: 30,
    type: 'cashback',
    emoji: '🍲',
    benefitDetail: 'Get a direct R30.00 cash deduction on checkout from any local Mama’s Spaza retail partner.'
  },
  {
    id: 'benefit-fuel-rebt',
    title: 'R100 Puma Fuel Rebate',
    description: 'Redeem at any contributing Puma Service Station.',
    pointsCost: 250,
    amount: 100,
    type: 'fuel',
    emoji: '⛽',
    benefitDetail: 'Can be used directly at checkout or at participating Puma stations in Soweto for a R100.00 discount.'
  },
  {
    id: 'benefit-airtime',
    title: '500MB Telkom Data Bundle',
    description: 'Instant airtime/data top-up for citizen connectivity.',
    pointsCost: 80,
    amount: 15, // represent value or dummy
    type: 'airtime',
    emoji: '📶',
    benefitDetail: 'Redeem instantly to credit 500MB of high-speed Telkom mobile data directly to your registered cellphone line.'
  }
];

interface SheleniRewardsProps {
  sheleniPoints: number;
  vouchers: any[];
  onRedeemBenefit: (benefit: typeof REDEEMABLE_BENEFITS[0]) => void;
  selectedVoucherId: string | null;
  voucherSuccessMessage: string | null;
  showVouchersList: boolean;
  setShowVouchersList: (show: boolean) => void;
  showVoucherRedeemDialog: boolean;
  setShowVoucherRedeemDialog: (show: boolean) => void;
  user: any;
}

export const SheleniRewards: React.FC<SheleniRewardsProps> = ({
  sheleniPoints: propSheleniPoints,
  vouchers: propVouchers,
  onRedeemBenefit: propOnRedeemBenefit,
  selectedVoucherId,
  voucherSuccessMessage: propVoucherSuccessMessage,
  showVouchersList,
  setShowVouchersList,
  showVoucherRedeemDialog,
  setShowVoucherRedeemDialog,
  user
}) => {
  const userEmail = user?.email || 'famhubza@gmail.com';
  const { points: sheleniPoints, vouchers, loading: sLoading, updateLoyalty } = useSupabaseLoyalty(userEmail);

  const [innerSuccessMessage, setInnerSuccessMessage] = useState<string | null>(null);
  const voucherSuccessMessage = propVoucherSuccessMessage || innerSuccessMessage;
  const [activeTooltipId, setActiveTooltipId] = useState<string | null>(null);

  // Play a simple mock tick or buzzer sound
  const playSoundEffect = (type: 'beep' | 'success' | 'alert') => {
    try {
      const freq = type === 'success' ? 587.33 : type === 'alert' ? 150 : 261.63; // D5, Low Buzz, or C4
      const context = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.connect(gain);
      gain.connect(context.destination);
      osc.frequency.setValueAtTime(freq, context.currentTime);
      gain.gain.setValueAtTime(0.08, context.currentTime);
      osc.start();
      
      if (type === 'success') {
        osc.frequency.setValueAtTime(880, context.currentTime + 0.15); // A5
        osc.stop(context.currentTime + 0.3);
      } else {
        osc.stop(context.currentTime + 0.08);
      }
    } catch (e) {
      // AudioContext fails silently if blocked by browser autoplay policy
    }
  };

  const onRedeemBenefit = async (benefit: typeof REDEEMABLE_BENEFITS[0]) => {
    if (sheleniPoints < benefit.pointsCost) {
      playSoundEffect('alert');
      alert(`Insufficient Sheleni Points. You need ${benefit.pointsCost} points, but only have ${sheleniPoints}.`);
      return;
    }

    const code = `SHEL-${benefit.type.toUpperCase().substring(0, 3)}-${Math.floor(Math.random() * 8999 + 1000)}`;
    const newVoucher = {
      id: `vouch-${Date.now()}`,
      title: benefit.title,
      code,
      discount: benefit.amount,
      used: false,
      type: benefit.type,
      emoji: benefit.emoji,
      redeemedAt: new Date().toISOString()
    };

    const newPoints = sheleniPoints - benefit.pointsCost;
    const newVouchersList = [newVoucher, ...vouchers];

    await updateLoyalty(newPoints, newVouchersList);
    
    // Invoke parent hook context to sync firestore profile
    if (propOnRedeemBenefit) {
      propOnRedeemBenefit(benefit);
    }

    playSoundEffect('success');
    setInnerSuccessMessage(`Claimed: ${benefit.title}! Code is active.`);
    setTimeout(() => setInnerSuccessMessage(null), 8000);
  };

  // Determine user loyalty tier
  const getUserTier = (points: number) => {
    if (points >= 250) return { name: 'Soweto Chief', color: 'text-amber-400' };
    if (points >= 100) return { name: 'Silver Citizen', color: 'text-slate-300' };
    return { name: 'Bronze Citizen', color: 'text-amber-600' };
  };

  const currentTier = getUserTier(sheleniPoints);

  // Calculate dynamic progress to next milestone
  const milestones = [50, 80, 100, 250];
  const nextMilestone = milestones.find(m => sheleniPoints < m) || 250;
  const prevMilestone = milestones[milestones.indexOf(nextMilestone) - 1] || 0;
  const progressPct = Math.min(
    105,
    Math.max(0, ((sheleniPoints - prevMilestone) / (nextMilestone - prevMilestone)) * 100)
  );

  const nextBenefitName = 
    nextMilestone === 50 ? 'R15 Delivery Discount' :
    nextMilestone === 80 ? '500MB Data Bundle' :
    nextMilestone === 100 ? 'R30 Spaza Cashback' : 'R100 Puma Fuel Reward';

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    playSoundEffect('beep');
    alert(`Copied voucher code ${code} to clipboard!`);
  };

  return (
    <div className="bg-slate-950 border border-amber-500/20 rounded-2xl p-4 space-y-3.5 relative overflow-hidden shadow-xl shadow-amber-500/[0.02]">
      {/* Decorative ambient background glow */}
      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-amber-500/5 to-transparent rounded-full blur-xl pointer-events-none" />
      
      {/* Header section with brand and user metrics */}
      <div className="flex items-center gap-2 justify-between">
        <div className="flex items-center gap-2">
          <div className="bg-amber-500/10 p-1.5 rounded-lg border border-amber-500/20 text-amber-400">
            <Coins className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[8px] font-black uppercase text-amber-500 tracking-widest block font-mono">Loyalty Ledger</span>
            <h4 className="text-xs font-black text-white uppercase tracking-wide">Sheleni Rewards</h4>
          </div>
        </div>
        <span className="text-[7.5px] font-mono bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-2 py-0.5 rounded-full font-bold uppercase shrink-0">
          R1 Spent = 1 pt
        </span>
      </div>

      {/* Point balance overview & Tier stats */}
      <div className="bg-slate-900/50 rounded-xl p-3 border border-indigo-950/20 flex items-center justify-between">
        <div>
          <span className="text-[9px] text-slate-400 uppercase font-black block">Available Balance</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-xl font-bold font-mono text-amber-400 tracking-tight">{sheleniPoints}</span>
            <span className="text-[10px] text-slate-350 font-black uppercase">Coins</span>
          </div>
        </div>
        <div className="text-right">
          <span className="text-[8px] text-slate-500 uppercase font-bold block">My Status Tier</span>
          <span className={`text-[9.5px] font-black uppercase tracking-wider flex items-center gap-1 mt-0.5 select-none ${currentTier.color}`}>
            <Award className="w-3.5 h-3.5 shrink-0" />
            {currentTier.name}
          </span>
        </div>
      </div>

      {/* Progress bar with Framer Motion Mount Animation */}
      <div className="space-y-1.5 font-mono">
        <div className="flex justify-between text-[8.5px] text-slate-400">
          <span className="truncate max-w-[130px]">Next: {nextBenefitName}</span>
          <span className="text-amber-400 font-extrabold shrink-0">{sheleniPoints}/{nextMilestone} pts</span>
        </div>
        
        <div className="w-full bg-slate-900 rounded-full h-1.5 border border-indigo-950 overflow-hidden p-[1px]">
          <motion.div 
            initial={{ width: "0%" }}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            className="bg-gradient-to-r from-amber-500 to-amber-300 h-full rounded-full"
          />
        </div>
        
        {sheleniPoints >= nextMilestone && (
          <p className="text-[8.5px] text-emerald-400 font-bold flex items-center gap-1 animate-pulse">
            <span>🎉 Milestone reached! Redeem a custom benefit asset below.</span>
          </p>
        )}
      </div>

      {/* Success banner notifications */}
      <AnimatePresence>
        {voucherSuccessMessage && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-emerald-500/10 border border-emerald-500/30 p-2.5 rounded-xl text-[9px] text-emerald-400 font-semibold flex items-start gap-1.5 leading-relaxed"
          >
            <Sparkles className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
            <div>
              {voucherSuccessMessage}
              <p className="text-[8px] text-slate-400 mt-0.5">Your voucher code is active & selectable in digital checkout.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Selector Action Buttons triggers */}
      <div className="grid grid-cols-2 gap-2 pt-1 text-[9.5px]">
        <button
          type="button"
          onClick={() => {
            setShowVouchersList(false);
            setShowVoucherRedeemDialog(!showVoucherRedeemDialog);
            playSoundEffect('beep');
          }}
          className={`p-2 rounded-xl font-extrabold uppercase text-center border transition-all cursor-pointer ${
            showVoucherRedeemDialog 
              ? 'bg-amber-500 border-amber-500 text-black font-black' 
              : 'bg-slate-900 border-indigo-950 text-slate-300 hover:text-white hover:border-slate-800'
          }`}
        >
          🎁 Get Benefits
        </button>
        <button
          type="button"
          onClick={() => {
            setShowVoucherRedeemDialog(false);
            setShowVouchersList(!showVouchersList);
            playSoundEffect('beep');
          }}
          className={`p-2 rounded-xl font-extrabold uppercase text-center border transition-all cursor-pointer flex items-center justify-center gap-1 ${
            showVouchersList 
              ? 'bg-indigo-600 border-indigo-650 text-white shadow font-black' 
              : 'bg-slate-900 border-indigo-950 text-slate-300 hover:text-white hover:border-slate-800'
          }`}
        >
          🎟️ My Vouchers
          {vouchers.filter(v => !v.used).length > 0 && (
            <span className="bg-amber-400 text-black px-1.5 py-0.2 rounded-full font-bold text-[8px] shrink-0 font-mono">
              {vouchers.filter(v => !v.used).length}
            </span>
          )}
        </button>
      </div>

      {/* REDEEM BENEFITS ACCORDION DRAWER */}
      {showVoucherRedeemDialog && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="pt-2 border-t border-indigo-950/50 space-y-2"
        >
          <span className="text-[8.5px] uppercase tracking-wider text-slate-400 font-extrabold block font-mono">Redeemable Rewards:</span>
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {REDEEMABLE_BENEFITS.map((benefit) => {
              const canClaim = sheleniPoints >= benefit.pointsCost;
              const hasTooltipActive = activeTooltipId === benefit.id;

              return (
                <div 
                  key={benefit.id} 
                  className={`p-2 rounded-xl border flex flex-col gap-1.5 transition-all ${
                    canClaim 
                      ? 'bg-slate-900/80 border-indigo-950/40 hover:bg-slate-850/60' 
                      : 'bg-slate-950/20 border-slate-950/50 opacity-60'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <div className="min-w-0 flex-1 pr-2 flex items-center gap-1.5">
                      <span className="text-sm shrink-0">{benefit.emoji}</span>
                      <div className="min-w-0">
                        <h5 className="font-extrabold text-[10px] text-slate-200 truncate leading-tight flex items-center gap-1">
                          {benefit.title}
                        </h5>
                        <p className="text-[8px] text-slate-450 mt-0.5 leading-tight">{benefit.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {/* Tooltip trigger with HelpCircle icon */}
                      <div className="relative">
                        <button
                          type="button"
                          onMouseEnter={() => setActiveTooltipId(benefit.id)}
                          onMouseLeave={() => setActiveTooltipId(null)}
                          onClick={() => {
                            setActiveTooltipId(hasTooltipActive ? null : benefit.id);
                            playSoundEffect('beep');
                          }}
                          className="p-1 hover:bg-slate-800 rounded-md text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer"
                          aria-label="Explain reward benefits"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                        </button>

                        <AnimatePresence>
                          {hasTooltipActive && (
                            <motion.div 
                              initial={{ opacity: 0, scale: 0.95, y: 5 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95, y: 5 }}
                              className="absolute bottom-full right-0 mb-2 w-48 p-2 bg-slate-900 border border-slate-850 text-[9px] text-slate-200 rounded-lg shadow-2xl z-50 pointer-events-none break-words"
                            >
                              <p className="font-extrabold text-amber-400 mb-0.5 uppercase tracking-wide">Reward Details</p>
                              {benefit.benefitDetail}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onRedeemBenefit(benefit);
                          playSoundEffect('beep');
                        }}
                        disabled={!canClaim}
                        className={`px-2 py-1 rounded-lg text-[8.5px] font-black uppercase transition-all cursor-pointer ${
                          canClaim 
                            ? 'bg-amber-400 hover:bg-amber-500 text-black shadow shadow-amber-400/10' 
                            : 'bg-zinc-900 text-zinc-500 border border-indigo-950/40 cursor-not-allowed'
                        }`}
                      >
                        {benefit.pointsCost} P
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* ACTIVE REWARD VOUCHERS DRAWER */}
      {showVouchersList && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="pt-2 border-t border-indigo-950/50 space-y-2"
        >
          <span className="text-[8.5px] uppercase tracking-wider text-slate-400 font-extrabold block font-mono">Active Reward Vouchers:</span>
          {vouchers.filter(v => !v.used).length === 0 ? (
            <p className="text-[9px] text-slate-500 text-center py-3 font-semibold">No active codes. Redeem points above!</p>
          ) : (
            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
              {vouchers.filter(v => !v.used).map((vc: any) => (
                <div key={vc.id} className="bg-slate-900 border border-indigo-950/55 p-2 rounded-xl space-y-1 relative">
                  <div className="flex justify-between items-start gap-1">
                    <div className="min-w-0 flex-1">
                      <h6 className="font-bold text-[9.5px] text-white leading-tight flex items-center gap-1">
                        <span>{vc.emoji}</span>
                        <span className="truncate">{vc.title}</span>
                      </h6>
                      <p className="text-[8px] text-slate-450 uppercase font-mono mt-0.5 leading-none">Code: <strong className="text-amber-400">{vc.code}</strong></p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(vc.code)}
                      className="p-1 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white rounded transition-colors self-start shrink-0 relative cursor-pointer"
                      title="Copy code"
                    >
                      <Copy className="w-2.5 h-2.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* Sync footer indicator */}
      <div className="flex items-center gap-1.5 text-[8px] text-slate-500 font-mono text-center justify-center border-t border-indigo-950/30 pt-2 select-none">
        <div className={`w-1.2 h-1.2 rounded-full ${user ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`} />
        <span className="truncate">
          {user 
            ? `Ledger Synced ID: ...${user.uid.substring(0, 6).toUpperCase()}` 
            : 'Offline: cached locally'}
        </span>
      </div>
    </div>
  );
};
