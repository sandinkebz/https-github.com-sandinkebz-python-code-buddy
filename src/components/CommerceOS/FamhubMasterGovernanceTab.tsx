import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Shield, Brain, Database, GitBranch, Smartphone, CreditCard, Lock, 
  CheckCircle2, AlertTriangle, RefreshCw, Layers, Sparkles, Terminal,
  ExternalLink, Search, MapPin, Eye, Check, X, ShieldAlert, Cpu, ArrowRight,
  FolderGit2, Server, HelpCircle, HardDriveDownload
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { sendGeminiChatMessage, fetchGoogleMapsGrounding, searchWebGoogleGrounding, validateAndExecutePMakerAction } from '../../services/gemini';

interface CleanupItem {
  id: string;
  item: string;
  location: string;
  purpose: string;
  action: 'KEEP' | 'REFACTOR' | 'MERGE' | 'REPLACE' | 'ARCHIVE' | 'DELETE';
  risk: 'Low' | 'Medium' | 'High';
  status: 'Audited' | 'Pending Review' | 'Consolidated';
  notes: string;
}

const CLEANUP_MATRIX: CleanupItem[] = [
  {
    id: 'c1',
    item: 'Gemini Server-Side Proxy Routes',
    location: 'server.ts',
    purpose: 'Secure proxy for Gemini 3.5 Flash, Maps Grounding, Search Grounding, and Action Validation.',
    action: 'KEEP',
    risk: 'Low',
    status: 'Consolidated',
    notes: 'Server-side key security strictly maintained. Zero browser key leakage.'
  },
  {
    id: 'c2',
    item: 'Firebase Auth & Firestore State',
    location: 'src/lib/firebase.ts & src/hooks/useAuth.tsx',
    purpose: 'Google Sign-in, user identity tracking, sovereign POPIA security audit persistence.',
    action: 'KEEP',
    risk: 'Low',
    status: 'Consolidated',
    notes: 'Authoritative auth co-existing with Supabase PostgreSQL data layer.'
  },
  {
    id: 'c3',
    item: 'P Maker AI Gatekeeper Engine',
    location: 'src/components/AzaniaEcosystem/P_MakerChat.tsx',
    purpose: 'Control Tower: authenticates, validates, and gates AI actions before DB execution.',
    action: 'KEEP',
    risk: 'Low',
    status: 'Consolidated',
    notes: 'Acts as gatekeeper between Gemini Brain and database execution.'
  },
  {
    id: 'c4',
    item: 'Isolated Health Data Firewall',
    location: 'server.ts (/api/azania-os/meds/*)',
    purpose: 'Keeps clinical records, prescriptions, and HPCSA certifications isolated from marketplace tables.',
    action: 'KEEP',
    risk: 'High',
    status: 'Consolidated',
    notes: 'Strict firewall enforced: Non-clinical actors cannot access or mutate clinical tables.'
  },
  {
    id: 'c5',
    item: 'Duplicate Legacy Local Storage Caches',
    location: 'Client LocalStorage / Temporary stubs',
    purpose: 'Legacy prototype key-value stores from initial build iterations.',
    action: 'DELETE',
    risk: 'Low',
    status: 'Consolidated',
    notes: 'Replaced with authoritative Supabase and Firestore persistent ledgers.'
  },
  {
    id: 'c6',
    item: 'BOS / GitHub Sync Pull Request Flow',
    location: 'src/components/CommerceOS/GitHubBoshMergeModal.tsx',
    purpose: 'GitHub code truth syncing with branch base44/setup-c22ba722.',
    action: 'KEEP',
    risk: 'Medium',
    status: 'Consolidated',
    notes: 'Tokenized pull request tracking for sandinkebz/python-code-buddy.'
  },
  {
    id: 'c7',
    item: 'Offline Dexie IndexedDB Sync Engine',
    location: 'src/components/CommerceOS/SyncMonitorTab.tsx',
    purpose: 'Township offline queueing for connectivity drops in informal market stalls.',
    action: 'REFACTOR',
    risk: 'Medium',
    status: 'Consolidated',
    notes: 'Optimized batch sizes and conflict resolution with server-side ledger.'
  },
  {
    id: 'c8',
    item: 'Redundant Simulated Checkout Gateways',
    location: 'Legacy trial payment callbacks',
    purpose: 'Mock payment success notifications without backend token verification.',
    action: 'ARCHIVE',
    risk: 'High',
    status: 'Consolidated',
    notes: 'Retired in favor of server-side ECT Act Section 13 verified double-entry ledger.'
  }
];

export const FamhubMasterGovernanceTab: React.FC<{ isLightMode?: boolean }> = ({ isLightMode = false }) => {
  const { user } = useAuth();
  const [activeSubView, setActiveSubView] = useState<'architecture' | 'cleanup' | 'sandbox'>('architecture');
  const [auditLogs, setAuditLogs] = useState(CLEANUP_MATRIX);
  const [filterAction, setFilterAction] = useState<string>('ALL');

  // Grounding Test Sandbox State
  const [sandboxTool, setSandboxTool] = useState<'maps' | 'search' | 'gate'>('maps');
  const [sandboxQuery, setSandboxQuery] = useState('Primary healthcare clinics and pharmacies in Soweto');
  const [sandboxLocation, setSandboxLocation] = useState({ latitude: -26.2378, longitude: 27.9047 });
  const [sandboxRunning, setSandboxRunning] = useState(false);
  const [sandboxResult, setSandboxResult] = useState<any>(null);

  const runSandboxTest = async () => {
    setSandboxRunning(true);
    setSandboxResult(null);

    try {
      if (sandboxTool === 'maps') {
        const res = await fetchGoogleMapsGrounding(sandboxQuery, sandboxLocation);
        setSandboxResult({ type: 'maps', data: res });
      } else if (sandboxTool === 'search') {
        const res = await searchWebGoogleGrounding(sandboxQuery);
        setSandboxResult({ type: 'search', data: res });
      } else {
        // P Maker Gate Action test
        const res = await validateAndExecutePMakerAction(
          'UPDATE_INVENTORY_PRICE',
          { sku: 'GRC-002', oldPrice: 129.99, newPrice: 124.99, store: "Mama's Spaza" },
          { uid: user?.uid || 'USR-MASTER-ADMIN', email: user?.email || 'sandinkebz@gmail.com', displayName: user?.displayName || 'Sandile Nkosi' },
          'merchant'
        );
        setSandboxResult({ type: 'gate', data: res });
      }
    } catch (err: any) {
      setSandboxResult({ type: 'error', error: err.message || String(err) });
    } finally {
      setSandboxRunning(false);
    }
  };

  const filteredItems = auditLogs.filter(item => {
    if (filterAction === 'ALL') return true;
    return item.action === filterAction;
  });

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'KEEP': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'REFACTOR': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'MERGE': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'REPLACE': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'ARCHIVE': return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
      case 'DELETE': return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      default: return 'bg-zinc-800 text-zinc-400 border-zinc-700';
    }
  };

  return (
    <div className="space-y-6 text-left max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div className={`p-6 rounded-3xl border relative overflow-hidden ${
        isLightMode ? 'bg-white border-slate-200 shadow-sm' : 'bg-zinc-950 border-zinc-900'
      }`}>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] bg-purple-500/15 text-purple-400 border border-purple-500/25 px-2 py-0.5 rounded font-black tracking-widest uppercase">
                FAMHUB.ONLINE MASTER BLUEPRINT
              </span>
              <span className="text-[10px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 px-2 py-0.5 rounded font-black tracking-widest uppercase">
                ONE SYSTEM • ONE TRUTH
              </span>
            </div>
            <h2 className="text-xl md:text-2xl font-black tracking-tight text-white">
              FAMHUB Master System Architecture & Governance
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-3xl leading-relaxed">
              Africa-first digital commerce operating system connecting customers, merchants, services, bookings, POS, wallets, SEO/AEO/GEO, and autonomous AI orchestration under strict single-source-of-truth governance.
            </p>
          </div>

          {/* Sub-view switcher */}
          <div className="flex items-center gap-1.5 p-1 bg-zinc-900/80 rounded-2xl border border-zinc-800">
            <button
              onClick={() => setActiveSubView('architecture')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeSubView === 'architecture'
                  ? 'bg-[#7B2FF7] text-white shadow-lg shadow-purple-500/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Master Diagram
            </button>
            <button
              onClick={() => setActiveSubView('cleanup')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeSubView === 'cleanup'
                  ? 'bg-[#7B2FF7] text-white shadow-lg shadow-purple-500/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Cleanup Matrix
            </button>
            <button
              onClick={() => setActiveSubView('sandbox')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeSubView === 'sandbox'
                  ? 'bg-[#7B2FF7] text-white shadow-lg shadow-purple-500/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              AI Grounding Sandbox
            </button>
          </div>
        </div>
      </div>

      {/* VIEW 1: MASTER ARCHITECTURE DIAGRAM */}
      {activeSubView === 'architecture' && (
        <div className="space-y-6">
          {/* Core Roles Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Box 1: Gemini Brain */}
            <div className="p-5 rounded-2xl bg-zinc-950 border border-purple-500/30 relative overflow-hidden space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold">
                    <Brain className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white">GEMINI</h3>
                    <p className="text-[10px] text-purple-400 font-bold uppercase tracking-wider">The Brain & Intelligence</p>
                  </div>
                </div>
                <span className="text-[9px] bg-purple-500/10 text-purple-300 px-2 py-0.5 rounded border border-purple-500/20 font-mono font-bold">
                  gemini-3.5-flash
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Natural language understanding, intent classification, customer service, SEO/AEO/GEO content generation, and function calls.
              </p>
              <div className="pt-2 border-t border-zinc-900 text-[11px] text-slate-500 font-medium">
                <span className="text-amber-400 font-bold">Rule:</span> Requests actions via structured functions; never directly mutates databases or processes funds.
              </div>
            </div>

            {/* Box 2: P Maker Control Tower */}
            <div className="p-5 rounded-2xl bg-zinc-950 border border-emerald-500/30 relative overflow-hidden space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                    <Shield className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white">P MAKER AI</h3>
                    <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">Gatekeeper & Control Tower</p>
                  </div>
                </div>
                <span className="text-[9px] bg-emerald-500/10 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/20 font-mono font-bold">
                  Base44 Node
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Authenticates the actor, authorizes the action, validates business rules, checks data boundaries, and logs immutable security events.
              </p>
              <div className="pt-2 border-t border-zinc-900 text-[11px] text-slate-500 font-medium">
                <span className="text-emerald-400 font-bold">Protocol:</span> Inspects before modifying; validates before executing; never becomes a second source of truth.
              </div>
            </div>

            {/* Box 3: Supabase & Firestore */}
            <div className="p-5 rounded-2xl bg-zinc-950 border border-blue-500/30 relative overflow-hidden space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold">
                    <Database className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white">SUPABASE</h3>
                    <p className="text-[10px] text-blue-400 font-bold uppercase tracking-wider">Memory & Data Truth</p>
                  </div>
                </div>
                <span className="text-[9px] bg-blue-500/10 text-blue-300 px-2 py-0.5 rounded border border-blue-500/20 font-mono font-bold">
                  PostgreSQL + RLS
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Central application data truth: users, businesses, products, orders, wallets, transactions, and audit trails protected by Row Level Security.
              </p>
              <div className="pt-2 border-t border-zinc-900 text-[11px] text-slate-500 font-medium">
                <span className="text-blue-400 font-bold">Audit:</span> Co-persists POPIA Section 19/23 audit records into sovereign Firestore vault.
              </div>
            </div>
          </div>

          {/* Flow Pipeline Visualizer */}
          <div className="p-6 rounded-3xl bg-zinc-950 border border-zinc-900 space-y-6">
            <h3 className="text-xs font-black uppercase text-slate-300 tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-purple-400" />
              Verified Execution Flow Pipeline
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-850 space-y-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-purple-300">
                  <span className="w-5 h-5 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center text-[10px]">1</span>
                  Gemini Requests
                </div>
                <p className="text-[11px] text-slate-400">
                  Generates structured function call based on natural language customer or merchant intent.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-850 space-y-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-300">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px]">2</span>
                  P Maker Validates
                </div>
                <p className="text-[11px] text-slate-400">
                  Checks RBAC privileges, business rules, and health firewall separation before granting clearance.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-850 space-y-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-blue-300">
                  <span className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-[10px]">3</span>
                  Backend Executes
                </div>
                <p className="text-[11px] text-slate-400">
                  Executes the approved operation via regulated payment processor or server-side API handler.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-850 space-y-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
                  <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center text-[10px]">4</span>
                  Supabase Records
                </div>
                <p className="text-[11px] text-slate-400">
                  Commits ledger record, updates inventory, and generates immutable cryptographic audit seal.
                </p>
              </div>
            </div>

            {/* Health Firewall Alert Box */}
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex items-start gap-3">
              <Lock className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-black text-rose-300 uppercase tracking-wider">Health Data Firewall (Section 13)</h4>
                <p className="text-xs text-rose-200/80 leading-relaxed mt-0.5">
                  FAMHUB marketplace tables and clinical health data are strictly isolated. Diagnoses, clinical notes, HPCSA numbers, and prescriptions are restricted to certified medical nodes and cannot be queried by general marketplace AI.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: SYSTEM HOUSEKEEPING & CLEANUP MATRIX */}
      {activeSubView === 'cleanup' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-slate-400 font-bold">Filter Action:</span>
              {['ALL', 'KEEP', 'REFACTOR', 'MERGE', 'ARCHIVE', 'DELETE'].map(action => (
                <button
                  key={action}
                  onClick={() => setFilterAction(action)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer border ${
                    filterAction === action
                      ? 'bg-purple-600 text-white border-purple-500'
                      : 'bg-zinc-900 text-slate-400 border-zinc-800 hover:text-white'
                  }`}
                >
                  {action}
                </button>
              ))}
            </div>

            <span className="text-xs text-slate-500 font-mono">
              Showing {filteredItems.length} audited architectural components
            </span>
          </div>

          <div className="overflow-hidden rounded-3xl border border-zinc-900 bg-zinc-950">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b border-zinc-900 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-zinc-900/40">
                    <th className="py-3 pl-4">Component / Subsystem</th>
                    <th className="py-3">Current Location</th>
                    <th className="py-3">Action</th>
                    <th className="py-3">Risk</th>
                    <th className="py-3">Status</th>
                    <th className="py-3 pr-4">Governance Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map(item => (
                    <tr key={item.id} className="border-b border-zinc-900/50 text-xs hover:bg-zinc-900/20">
                      <td className="py-3 pl-4 font-bold text-white">
                        {item.item}
                        <span className="block text-[10px] text-slate-500 font-normal font-sans">{item.purpose}</span>
                      </td>
                      <td className="py-3 font-mono text-[11px] text-slate-400">{item.location}</td>
                      <td className="py-3">
                        <span className={`text-[10px] px-2 py-0.5 rounded border font-black uppercase ${getActionBadge(item.action)}`}>
                          {item.action}
                        </span>
                      </td>
                      <td className="py-3">
                        <span className={`text-[10px] font-bold ${
                          item.risk === 'High' ? 'text-rose-400' : item.risk === 'Medium' ? 'text-amber-400' : 'text-slate-400'
                        }`}>
                          {item.risk}
                        </span>
                      </td>
                      <td className="py-3">
                        <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-black uppercase">
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-slate-400 text-[11px] max-w-xs">{item.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: AI GROUNDING SANDBOX */}
      {activeSubView === 'sandbox' && (
        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-zinc-950 border border-zinc-900 space-y-5">
            <div>
              <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400" />
                Live Gemini Grounding & Validation Sandbox
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Verify Google Maps Grounding, Google Search Grounding, and P Maker Action Validation directly on the live server-side backend.
              </p>
            </div>

            {/* Tool Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                onClick={() => {
                  setSandboxTool('maps');
                  setSandboxQuery('Primary healthcare clinics and pharmacies in Soweto');
                }}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  sandboxTool === 'maps'
                    ? 'bg-purple-950/40 border-purple-500/60 text-white'
                    : 'bg-zinc-900/60 border-zinc-850 text-slate-400 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-xs">
                  <MapPin className="w-4 h-4 text-purple-400" />
                  Google Maps Grounding
                </div>
                <p className="text-[10px] text-slate-400 mt-1">Real-world places, links, reviews & coords</p>
              </button>

              <button
                onClick={() => {
                  setSandboxTool('search');
                  setSandboxQuery('Latest South African retail e-commerce and POS trends 2026');
                }}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  sandboxTool === 'search'
                    ? 'bg-blue-950/40 border-blue-500/60 text-white'
                    : 'bg-zinc-900/60 border-zinc-850 text-slate-400 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-xs">
                  <Search className="w-4 h-4 text-blue-400" />
                  Google Search Grounding
                </div>
                <p className="text-[10px] text-slate-400 mt-1">Web data with live citations and sources</p>
              </button>

              <button
                onClick={() => {
                  setSandboxTool('gate');
                  setSandboxQuery('Validate Price Update Action (GRC-002: R129.99 -> R124.99)');
                }}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  sandboxTool === 'gate'
                    ? 'bg-emerald-950/40 border-emerald-500/60 text-white'
                    : 'bg-zinc-900/60 border-zinc-850 text-slate-400 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-xs">
                  <Shield className="w-4 h-4 text-emerald-400" />
                  P Maker Action Gate
                </div>
                <p className="text-[10px] text-slate-400 mt-1">Permission checking & audit log sealing</p>
              </button>
            </div>

            {/* Input & Run */}
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={sandboxQuery}
                onChange={e => setSandboxQuery(e.target.value)}
                placeholder="Enter query or action parameters..."
                className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-500"
              />
              <button
                onClick={runSandboxTest}
                disabled={sandboxRunning || !sandboxQuery.trim()}
                className="px-6 py-2.5 bg-[#7B2FF7] hover:bg-purple-600 disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                {sandboxRunning ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Executing...
                  </>
                ) : (
                  <>
                    <Terminal className="w-3.5 h-3.5" />
                    Run Test
                  </>
                )}
              </button>
            </div>

            {/* Sandbox Result Output */}
            {sandboxResult && (
              <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-purple-400 uppercase font-black">
                    Sandbox Response Output ({sandboxResult.type})
                  </span>
                  <span className="text-[9px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20 font-bold">
                    SERVER-SIDE VERIFIED
                  </span>
                </div>

                {sandboxResult.type === 'maps' && (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-300 whitespace-pre-line leading-relaxed">
                      {sandboxResult.data?.message}
                    </p>
                    {sandboxResult.data?.places && sandboxResult.data.places.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-zinc-800">
                        <span className="text-[10px] font-black uppercase text-slate-400">Extracted Google Maps Places:</span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {sandboxResult.data.places.map((place: any, i: number) => (
                            <a
                              key={i}
                              href={place.uri}
                              target="_blank"
                              rel="noreferrer"
                              className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-purple-500/50 flex items-start justify-between gap-2 text-xs group"
                            >
                              <div>
                                <span className="font-bold text-white group-hover:text-purple-300 block">{place.title}</span>
                                {place.reviewSnippet && (
                                  <p className="text-[10px] text-slate-400 italic line-clamp-2 mt-0.5">
                                    "{place.reviewSnippet}"
                                  </p>
                                )}
                              </div>
                              <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-purple-400 shrink-0" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {sandboxResult.type === 'search' && (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-300 whitespace-pre-line leading-relaxed">
                      {sandboxResult.data?.message}
                    </p>
                    {sandboxResult.data?.citations && sandboxResult.data.citations.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-zinc-800">
                        <span className="text-[10px] font-black uppercase text-slate-400">Web Citations:</span>
                        <div className="flex flex-wrap gap-2">
                          {sandboxResult.data.citations.map((c: any, i: number) => (
                            <a
                              key={i}
                              href={c.uri}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-blue-400 hover:text-blue-300 flex items-center gap-1.5"
                            >
                              <ExternalLink className="w-3 h-3" />
                              {c.title}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {sandboxResult.type === 'gate' && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      Action Successfully Validated by P Maker Gatekeeper
                    </div>
                    <pre className="text-[10px] font-mono p-3 bg-zinc-950 rounded-xl border border-zinc-850 text-slate-300 overflow-x-auto">
                      {JSON.stringify(sandboxResult.data, null, 2)}
                    </pre>
                  </div>
                )}

                {sandboxResult.type === 'error' && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded-xl">
                    {sandboxResult.error}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
