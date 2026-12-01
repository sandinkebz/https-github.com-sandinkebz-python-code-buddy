import React, { useState } from 'react';
import { 
  ShieldCheck, ArrowRight, Sparkles, Coins, Users, Cpu, Code, 
  Store, HeartPulse, Truck, UserCheck, ExternalLink, MessageSquare, Landmark, HelpCircle
} from 'lucide-react';
import { RoleType } from './types';
import { PWAInstallButton } from '../PWA/PWAInstallButton';

interface LandingPageProps {
  onLoginDemo: (role: RoleType) => void;
  onLoginReal: () => void;
  isLightMode: boolean;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onLoginDemo,
  onLoginReal,
  isLightMode
}) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber) return;
    setOtpSent(true);
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode) return;
    onLoginDemo('merchant'); // Default to merchant on OTP success
  };

  // Redesigned structured gateways
  const coreGateways = [
    {
      title: "Citizen & Sovereign Shopper",
      desc: "For local customers looking to browse spaza shops, redeem Sheleni coins, and trial clothes virtually.",
      emoji: "🛒",
      accent: "from-blue-600 to-indigo-600",
      roles: [
        { id: 'customer' as RoleType, label: 'Enter Citizen Space', emoji: '👥', desc: 'Settle localized bills & try apparel' }
      ],
      links: [
        { label: "Sign Up / Auth Redirect", url: "https://preview--famhubonline.lovable.app/auth?redirect=/profile", badge: "Live Citizen Auth" },
        { label: "FAM Hub Storefront", url: "https://preview--famhubonline.lovable.app/", badge: "Central Storefront" }
      ]
    },
    {
      title: "Merchant & Spaza Operator",
      desc: "For physical store owners managing point-of-sale tills, cash-ups, stock rooms, and n8n suppliers. Real-time sync with Firebase, Google Cloud, and Gemini AI.",
      emoji: "🏪",
      accent: "from-emerald-600 to-teal-600",
      roles: [
        { id: 'merchant' as RoleType, label: 'Enter Store Owner', emoji: '🏪', desc: 'Full POS checkout & stock control' },
        { id: 'manager' as RoleType, label: 'Enter Store Manager', emoji: '📊', desc: 'Track sales & cashier shifts' },
        { id: 'cashier' as RoleType, label: 'Enter POS Cashier', emoji: '💳', desc: 'Rapid till settlement interface' },
        { id: 'inventory' as RoleType, label: 'Enter Stock Manager', emoji: '📦', desc: 'Supplier B2B replenishment' }
      ],
      links: [
        { label: "Full Merchant Experience", url: "https://ais-pre-q26oxooml4asdmgmqsc7sr-654734640551.europe-west2.run.app", badge: "Firebase & GCP Synced" },
        { label: "Central POS & CRM Link", url: "https://azania-health-link.base44.app/", badge: "Lovable CRM" }
      ]
    },
    {
      title: "Azania Health Specialist",
      desc: "For clinicians, general practitioners, and pharmacies managing EMRs, appointments, and medical aids.",
      emoji: "🏥",
      accent: "from-purple-600 to-pink-600",
      roles: [
        { id: 'admin' as RoleType, label: 'Super Admin Operator', emoji: '🩺', desc: 'Secure medical EMRs & ledger sync' }
      ],
      links: [
        { label: "Health Hub & Clinic Link", url: "https://azania-health-link.base44.app", badge: "Base44 Medical" },
        { label: "Azania Health EMR Hub", url: "https://preview--famhubonline.lovable.app/diagnostics", badge: "EMR Diagnostics" }
      ]
    },
    {
      title: "Cooperative Courier Delivery",
      desc: "For local CCC logistics drivers managing deliveries, packages dispatch logs, and routing optimization.",
      emoji: "🚚",
      accent: "from-amber-600 to-orange-600",
      roles: [
        { id: 'driver' as RoleType, label: 'Enter Logistics Driver', emoji: '🚚', desc: 'Dispatch routes & delivery logs' }
      ],
      links: [
        { label: "CCC Logistics Fleet Console", url: "https://azania-health-link.base44.app/", badge: "Logistics Hub" }
      ]
    }
  ];

  return (
    <div className={`min-h-screen flex flex-col justify-between py-8 px-6 relative overflow-hidden text-left ${
      isLightMode ? 'bg-slate-50 text-slate-900' : 'bg-[#09090b] text-slate-100'
    }`}>
      {/* Absolute background visual ambient blobs */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-[#7B2FF7]/5 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-[#00C853]/5 rounded-full blur-[140px] pointer-events-none" />

      {/* Modern Grid Container */}
      <div className="max-w-7xl mx-auto w-full space-y-12 relative z-10 flex-1 my-auto py-4">
        
        {/* Elegant Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-zinc-900/40 pb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-tr from-[#7B2FF7] to-[#00C853] rounded-2xl flex items-center justify-center text-white font-black shadow-lg shadow-purple-500/20">
              ✨
            </div>
            <div>
              <h1 className="text-xl font-black tracking-widest leading-none">AZANIA DYNASTY OS</h1>
              <span className="text-[10px] text-[#7B2FF7] font-black tracking-widest uppercase mt-1 block">Unified Cooperative Ecosystem Portal</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <PWAInstallButton isLightMode={isLightMode} variant="compact" />
            <span className="text-xs bg-zinc-950 border border-zinc-900 text-emerald-400 px-3 py-1.5 rounded-full font-bold uppercase tracking-wider flex items-center gap-1.5 select-none">
              <span className="w-2 h-2 bg-emerald-400 rounded-full animate-ping" />
              Sovereign Node v1.2
            </span>
          </div>
        </div>

        {/* Dynamic Overview Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Main Title & Value Statement (8 cols) */}
          <div className="lg:col-span-8 space-y-8">
            <div className="space-y-4">
              <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-none text-white max-w-2xl">
                The integrated operating system for the <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#7B2FF7] to-[#00C853]">Soweto Cooperatives</span>.
              </h2>
              <p className="text-xs text-slate-400 font-semibold leading-relaxed max-w-2xl">
                Select your role or navigate to any of our connected services below. This unified console coordinates Point of Sale, clinical medical records, split-payment gateways, and P-Maker expert forecasting.
              </p>
            </div>

            {/* REDESIGNED: Highly categorized quadrant grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {coreGateways.map((group, idx) => (
                <div 
                  key={idx} 
                  className="p-5 rounded-3xl bg-zinc-900/30 border border-zinc-900/80 space-y-4 flex flex-col justify-between hover:border-zinc-700/50 transition-all group"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{group.emoji}</span>
                      <h4 className="text-sm font-black text-white">{group.title}</h4>
                    </div>
                    <p className="text-[10.5px] text-slate-500 font-medium leading-relaxed">{group.desc}</p>
                  </div>

                  {/* Demo Login Buttons for this group */}
                  <div className="space-y-1.5">
                    <p className="text-[9px] font-black uppercase text-[#7B2FF7] tracking-wider mb-1">Enter Integrated Demo State</p>
                    {group.roles.map((role) => (
                      <button
                        key={role.id}
                        onClick={() => onLoginDemo(role.id)}
                        className="w-full text-left p-2 rounded-xl bg-zinc-950/60 hover:bg-zinc-950 border border-zinc-900 hover:border-[#7B2FF7] flex items-center justify-between text-xs transition-all group/btn cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <span className="p-1 bg-zinc-900 rounded-lg">{role.emoji}</span>
                          <div>
                            <span className="font-extrabold text-slate-200 group-hover/btn:text-white">{role.label}</span>
                            <span className="text-[9px] text-slate-500 block truncate max-w-[170px]">{role.desc}</span>
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover/btn:text-[#7B2FF7] group-hover/btn:translate-x-1 transition-all" />
                      </button>
                    ))}
                  </div>

                  {/* Connected External Hub Hyperlinks */}
                  <div className="border-t border-zinc-900/60 pt-3 space-y-1.5">
                    <p className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Connected Ecosystem Links</p>
                    <div className="flex flex-wrap gap-1.5">
                      {group.links.map((link, lIdx) => (
                        <a
                          key={lIdx}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[9.5px] font-bold text-indigo-400 hover:text-indigo-300 bg-indigo-500/5 hover:bg-indigo-500/10 border border-indigo-500/10 px-2 py-1 rounded-lg transition-all"
                        >
                          {link.label}
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick OTP Login Sidecard & Live Stats (4 cols) */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Unified Access Port Card */}
            <div className="p-6 bg-zinc-950/80 border border-zinc-900 rounded-3xl space-y-6 relative overflow-hidden shadow-2xl">
              <div className="absolute top-0 right-0 w-32 h-32 bg-[#00C853]/5 rounded-full blur-3xl pointer-events-none" />

              <div className="space-y-1.5 text-left select-none">
                <div className="flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-[#7B2FF7]" />
                  <h3 className="text-xs font-black text-white uppercase tracking-wider">Citizen & Staff Verification</h3>
                </div>
                <p className="text-[10.5px] text-slate-500 font-semibold leading-relaxed">Input your South African mobile number to request a secure simulated OTP code directly on postgreSQL schemas.</p>
              </div>

              {/* OTP Form */}
              {!otpSent ? (
                <form onSubmit={handleSendOtp} className="space-y-3 text-left">
                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Mobile Number</label>
                    <input
                      type="tel"
                      required
                      placeholder="+27 72 000 0000"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#7B2FF7]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-gradient-to-r from-[#7B2FF7] to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white rounded-xl text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer min-h-[38px] flex items-center justify-center gap-1.5 shadow-md shadow-purple-900/10"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Request Simulated OTP
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-3 text-left">
                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Simulated OTP Code</label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      placeholder="123456"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#7B2FF7] text-center font-mono text-base font-bold tracking-widest"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer min-h-[38px] flex items-center justify-center gap-1.5"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Verify & Access Console
                  </button>
                </form>
              )}

              {/* Google/Alternative authentication placeholder line */}
              <div className="relative flex items-center justify-center shrink-0 py-1 select-none">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-zinc-900" /></div>
                <span className="relative px-3 text-[9px] bg-zinc-950 text-slate-500 font-bold uppercase tracking-wider">Database Ledger Specs</span>
              </div>

              {/* Live database info metrics */}
              <div className="p-3 bg-zinc-900/50 border border-zinc-900 rounded-2xl text-[10px] leading-relaxed text-slate-400 space-y-1.5 font-mono">
                <p className="flex justify-between">
                  <span className="text-slate-500">PostgreSQL Status:</span>
                  <span className="text-emerald-400 font-bold">ONLINE</span>
                </p>
                <p className="flex justify-between">
                  <span className="text-slate-500">Central Tenant:</span>
                  <span className="text-indigo-400 font-bold">wnxecuemqk...</span>
                </p>
                <p className="flex justify-between">
                  <span className="text-slate-500">Identity Protocol:</span>
                  <span className="text-purple-400 font-bold">Sovereign JWT</span>
                </p>
              </div>

            </div>

            {/* P-Maker Quick Floating Context Info */}
            <div className="p-5 rounded-3xl bg-gradient-to-tr from-[#7B2FF7]/10 to-[#00C853]/5 border border-purple-950/40 text-left space-y-3 relative overflow-hidden">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400 animate-spin [animation-duration:8s]" />
                <h4 className="text-xs font-black uppercase text-white tracking-wider">P-Maker AI Agent Node</h4>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal font-medium">
                Once logged in, click the glowing purple AI floaty on the bottom-right of the screen to interact with <strong>P-Maker</strong>, your master intent routing companion!
              </p>
            </div>

          </div>

        </div>

      </div>

      {/* Structured Footer */}
      <footer className="border-t border-zinc-900/60 py-4 text-center text-[10px] text-slate-500 flex flex-col sm:flex-row justify-between items-center gap-2 max-w-7xl mx-auto w-full mt-12 shrink-0 select-none">
        <p className="font-semibold">© 2026 Azania Business Group. All transactions secured on POPIA-compliant PostgreSQL sub-ledgers.</p>
        <div className="flex gap-4 font-mono text-[9px] text-zinc-650">
          <span>COOP_ID: SOW_MAMA_01</span>
          <span>LATENCY: 42ms</span>
        </div>
      </footer>
    </div>
  );
};

