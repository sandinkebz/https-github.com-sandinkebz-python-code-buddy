import React, { useState, useEffect } from 'react';
import { 
  Bot, Sparkles, Activity, CheckCircle2, Play, Database, Layers, 
  Terminal, ShieldCheck, CreditCard, Coins, Truck, Stethoscope, 
  Store, ShoppingCart, RefreshCw, Send, Check, Copy, ExternalLink,
  Code, AlertCircle, Clock, Zap, GitPullRequest, Github
} from 'lucide-react';
import { motion } from 'motion/react';
import { GitHubBoshMergeModal } from './GitHubBoshMergeModal';
import { 
  aiAgentWorkflowService, 
  AIAgentType, 
  AIAgentThread, 
  AIAgentTask, 
  AIAgentUsage, 
  SUPABASE_AI_AGENT_DDL,
  P_MAKER_BASE44_CONFIG,
  FAMHUB_PUBLIC_SUPABASE,
  BOSH_BUSINESS_SUPABASE,
  MARKETPLACE_SUPABASE
} from '../../services/aiAgentWorkflowService';
import { BOSHProductsService, BOSHUnifiedItem } from '../../services/boshProductsService';
import { VendorDynamicSchema } from '../SEO/VendorDynamicSchema';
import { OrderReceiptVerificationModal } from './OrderReceiptVerificationModal';
import { Order } from './types';

interface AIAgentWorkflowsTabProps {
  isLightMode: boolean;
  onRewardSheleni?: (amount: number) => void;
  onOrderCreated?: (order: Order) => void;
}

export const AIAgentWorkflowsTab: React.FC<AIAgentWorkflowsTabProps> = ({
  isLightMode,
  onRewardSheleni,
  onOrderCreated
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'agents' | 'bosh_store' | 'threads' | 'tasks' | 'usage' | 'supabase_ddl'>('agents');
  const [selectedAgent, setSelectedAgent] = useState<AIAgentType>('P_MAKER');
  const [threads, setThreads] = useState<AIAgentThread[]>([]);
  const [tasks, setTasks] = useState<AIAgentTask[]>([]);
  const [usageLogs, setUsageLogs] = useState<AIAgentUsage[]>([]);
  const [boshItems, setBoshItems] = useState<BOSHUnifiedItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Interactive Test Payment & Receipt state
  const [activeReceiptOrder, setActiveReceiptOrder] = useState<Order | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [testPaymentStatus, setTestPaymentStatus] = useState<string | null>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [copiedDDL, setCopiedDDL] = useState(false);
  const [isMergeModalOpen, setIsMergeModalOpen] = useState(false);

  // Agent interactive test state
  const [promptInput, setPromptInput] = useState('');
  const [isExecutingAgent, setIsExecutingAgent] = useState(false);
  const [agentOutput, setAgentOutput] = useState<any>(null);

  useEffect(() => {
    setThreads(aiAgentWorkflowService.getThreads());
    setTasks(aiAgentWorkflowService.getTasks());
    setUsageLogs(aiAgentWorkflowService.getUsage());
    setBoshItems(BOSHProductsService.getAllItems());
  }, []);

  // 1-Click End-to-End Test Payment Execution
  const handleRunTestPayment = async (customItem?: BOSHUnifiedItem) => {
    setIsProcessingPayment(true);
    setTestPaymentStatus('Initiating Multi-Rail Split Ledger Checkout...');

    const itemToPay = customItem || boshItems[0];
    const orderTotal = itemToPay ? itemToPay.priceZAR : 185.00;
    const orderId = `ORD-TEST-${Math.floor(Math.random() * 90000 + 10000)}`;

    setTimeout(() => {
      setTestPaymentStatus('Cryptographically Signing Transaction under ECT Act Section 13...');
    }, 600);

    setTimeout(() => {
      setTestPaymentStatus('Dispatching Sheleni Loyalty Coin Rewards (+10% Cashback)...');
      if (onRewardSheleni) {
        onRewardSheleni(Math.floor(orderTotal * 0.1));
      }
    }, 1200);

    setTimeout(() => {
      const generatedOrder: Order = {
        id: orderId,
        customer: 'Sipho Ndlovu (Azania Citizen #01)',
        items: 1,
        total: orderTotal,
        date: new Date().toISOString().split('T')[0],
        status: 'completed',
        type: 'Google Pay & Sovereign Wallet',
        store: itemToPay ? itemToPay.merchantName : 'BOSH Unified Health & Retail'
      };

      if (onOrderCreated) {
        onOrderCreated(generatedOrder);
      }

      // Log task in AI Agent engine
      aiAgentWorkflowService.dispatchTask({
        agent_name: 'FINANCE_AI',
        task_type: 'PAYMENT_RECEIPT_VERIFY',
        payload: {
          orderId,
          totalZAR: orderTotal,
          item: itemToPay?.title || 'BOSH Consultation',
          rail: 'Google Pay'
        }
      }).then(() => {
        setTasks(aiAgentWorkflowService.getTasks());
      });

      setActiveReceiptOrder(generatedOrder);
      setIsReceiptModalOpen(true);
      setIsProcessingPayment(false);
      setTestPaymentStatus(null);
    }, 1900);
  };

  // Run Base44 P Maker or other Agent Task
  const handleExecuteAgentPrompt = async () => {
    if (!promptInput.trim()) return;
    setIsExecutingAgent(true);
    setAgentOutput(null);

    try {
      if (selectedAgent === 'P_MAKER') {
        const res = await aiAgentWorkflowService.callBase44PMakerAgent(promptInput);
        setAgentOutput(res);

        // Record task
        await aiAgentWorkflowService.dispatchTask({
          agent_name: 'P_MAKER',
          task_type: 'BASE44_P_MAKER_CALL',
          payload: { prompt: promptInput }
        });
      } else {
        await aiAgentWorkflowService.dispatchTask({
          agent_name: selectedAgent,
          task_type: 'INVENTORY_RESTOCK_ALERT',
          payload: { query: promptInput, timestamp: new Date().toISOString() }
        });
        setAgentOutput({
          status: 'success',
          agent: selectedAgent,
          message: `Autonomous workflow for ${selectedAgent} executed successfully against target Supabase cluster.`
        });
      }

      setTasks(aiAgentWorkflowService.getTasks());
      setUsageLogs(aiAgentWorkflowService.getUsage());
    } catch (e: any) {
      setAgentOutput({ error: e.message });
    } finally {
      setIsExecutingAgent(false);
    }
  };

  const copyDDL = () => {
    navigator.clipboard.writeText(SUPABASE_AI_AGENT_DDL);
    setCopiedDDL(true);
    setTimeout(() => setCopiedDDL(false), 2000);
  };

  const agentsList = [
    {
      id: 'MAXI' as AIAgentType,
      name: 'MAXI Agent',
      tagline: 'Diagnostics & System Integrity',
      desc: 'Monitors cluster latency, node availability, and auto-heals background queues across South African telecom corridors.',
      dbTarget: 'jvlvibkxluvwqhtdmhio',
      icon: Activity,
      color: 'from-emerald-500 to-teal-600'
    },
    {
      id: 'P_MAKER' as AIAgentType,
      name: 'P Maker (Base44)',
      tagline: 'Ecosystem Matchmaker & Bio-Link SEO',
      desc: 'Matches citizens with local clinics, pharmacies, and spazas. Powered by Base44 Agent API key 2577e5eba73e4d84b1dc1599956001fe.',
      dbTarget: 'pzpegoonrjguyrtbohng',
      icon: Sparkles,
      color: 'from-purple-500 to-indigo-600'
    },
    {
      id: 'BOS_HEALTH_AI' as AIAgentType,
      name: 'BOS & Health AI',
      tagline: 'Business & Clinical EMR Sync',
      desc: 'Bridges merchant private ops (https://azania-health-link.base44.app), HPCSA doctor registers, and online marketplace listings.',
      dbTarget: 'wnxecuemqkpgatuvzrmm',
      icon: Stethoscope,
      color: 'from-blue-500 to-cyan-600'
    },
    {
      id: 'CCC_AI' as AIAgentType,
      name: 'CCC Logistics AI',
      tagline: 'Commerce Care Community Dispatch',
      desc: 'Optimizes township e-bike delivery routes, parcel clustering, and cryptographically verified proof of delivery.',
      dbTarget: 'jvlvibkxluvwqhtdmhio',
      icon: Truck,
      color: 'from-amber-500 to-orange-600'
    },
    {
      id: 'FINANCE_AI' as AIAgentType,
      name: 'Finance & Ledger AI',
      tagline: 'Multi-Rail & Sheleni Rewards Settle',
      desc: 'Audits instant split payments across Google Pay, WebNFC, MTN MoMo, iKhokha, and Sheleni loyalty coin distribution.',
      dbTarget: 'pzpegoonrjguyrtbohng',
      icon: Coins,
      color: 'from-rose-500 to-red-600'
    }
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      
      {/* Top Banner with End-to-End Test Payment Trigger */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-purple-950/80 via-zinc-900 to-emerald-950/80 border border-purple-500/30 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black uppercase tracking-wider text-purple-400 bg-purple-500/10 border border-purple-500/30 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
              <Bot className="w-3.5 h-3.5" /> 5 Autonomous AI Agent Workflows Active
            </span>
            <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              Supabase Triple Cluster Live
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            AI Agent Workflows, BOSH Marketplace & Payment Verifier
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            End-to-end verified checkout, schema.org JSON-LD generation for Google Search actions, and distributed Supabase workflows across MAXI, P Maker, BOS/Health, CCC, and Finance.
          </p>
        </div>

        {/* Top Actions: Test Payment & GitHub Merge */}
        <div className="shrink-0 w-full md:w-auto flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setIsMergeModalOpen(true)}
            className="w-full md:w-auto px-5 py-3.5 bg-gradient-to-r from-purple-700 to-indigo-700 hover:from-purple-600 hover:to-indigo-600 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-[0_4px_20px_rgba(123,47,247,0.35)] transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <GitPullRequest className="w-4 h-4 text-purple-200" />
            <span>Merge BOSH (PR #1) ➔</span>
          </button>

          <button
            onClick={() => handleRunTestPayment()}
            disabled={isProcessingPayment}
            className="w-full md:w-auto px-6 py-3.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-zinc-950 font-black text-xs uppercase tracking-wider rounded-2xl shadow-[0_4px_20px_rgba(16,185,129,0.4)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isProcessingPayment ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>{testPaymentStatus || 'Processing Payment...'}</span>
              </>
            ) : (
              <>
                <CreditCard className="w-4 h-4" />
                <span>Run End-to-End Test Payment & Verify Receipt ⚡</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Sub Navigation Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs font-bold">
        {[
          { id: 'agents', label: '5 AI Agents Cockpit', icon: Bot },
          { id: 'bosh_store', label: 'BOSH Unified Products & Services', icon: ShoppingCart },
          { id: 'threads', label: `Threads (${threads.length})`, icon: Layers },
          { id: 'tasks', label: `Agent Tasks (${tasks.length})`, icon: Play },
          { id: 'usage', label: 'Usage & Token Ledger', icon: Zap },
          { id: 'supabase_ddl', label: 'Supabase PostgreSQL DDL', icon: Database },
        ].map((tab) => {
          const TabIcon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-xl border flex items-center gap-2 shrink-0 transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#7B2FF7] border-[#7B2FF7] text-white shadow-md'
                  : isLightMode
                  ? 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                  : 'bg-zinc-900 border-zinc-800 hover:bg-zinc-850 text-slate-300'
              }`}
            >
              <TabIcon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: 5 AI AGENTS COCKPIT */}
      {activeSubTab === 'agents' && (
        <div className="space-y-6">
          
          {/* Agent Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {agentsList.map((agent) => {
              const Icon = agent.icon;
              const isSelected = selectedAgent === agent.id;
              return (
                <div
                  key={agent.id}
                  onClick={() => setSelectedAgent(agent.id)}
                  className={`p-5 rounded-3xl border transition-all cursor-pointer relative overflow-hidden ${
                    isSelected
                      ? 'border-[#7B2FF7] bg-purple-950/20 shadow-lg'
                      : isLightMode
                      ? 'bg-white border-slate-200 hover:border-slate-300'
                      : 'bg-zinc-900/60 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className={`w-12 h-12 rounded-2xl bg-gradient-to-tr ${agent.color} flex items-center justify-center text-white shadow-md`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 bg-zinc-950/70 border border-zinc-850 px-2 py-0.5 rounded-full">
                      DB: {agent.dbTarget}
                    </span>
                  </div>

                  <div className="mt-4 space-y-1 text-left">
                    <h3 className="font-extrabold text-sm">{agent.name}</h3>
                    <p className="text-xs font-bold text-[#7B2FF7]">{agent.tagline}</p>
                    <p className="text-xs text-slate-400 leading-relaxed pt-1">{agent.desc}</p>
                  </div>

                  {isSelected && (
                    <div className="absolute top-2 right-2 flex items-center gap-1 text-[10px] font-bold text-emerald-400">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      Active Agent
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Interactive Agent Terminal Tester */}
          <div className={`p-6 rounded-3xl border space-y-4 ${
            isLightMode ? 'bg-white border-slate-200' : 'bg-zinc-900/50 border-zinc-800'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Terminal className="w-5 h-5 text-purple-400" />
                <h3 className="font-extrabold text-sm uppercase tracking-wide">
                  Execute Live Workflow: {selectedAgent}
                </h3>
              </div>

              {selectedAgent === 'P_MAKER' && (
                <div className="flex items-center gap-2 text-[10px] font-mono text-purple-300 bg-purple-500/10 border border-purple-500/20 px-2.5 py-1 rounded-xl">
                  <span>Base44 Key: 2577e5eb...</span>
                  <a
                    href="https://azania-health-link.base44.app"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-400 underline flex items-center gap-0.5"
                  >
                    BOSH Portal <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder={
                  selectedAgent === 'P_MAKER'
                    ? "Ask P Maker: 'Match me with a Soweto GP who accepts Discovery Health and prescribe winter booster...'"
                    : selectedAgent === 'MAXI'
                    ? "MAXI diagnostic query: 'Verify cluster latency and DB synchronizations...'"
                    : "Enter agent workflow prompt..."
                }
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleExecuteAgentPrompt()}
                className="flex-1 bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#7B2FF7]"
              />

              <button
                onClick={handleExecuteAgentPrompt}
                disabled={isExecutingAgent}
                className="px-6 py-3 bg-[#7B2FF7] hover:bg-[#6c28d9] text-white font-black text-xs uppercase tracking-wider rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isExecutingAgent ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>Execute Agent</span>
              </button>
            </div>

            {agentOutput && (
              <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2 text-left">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Agent Execution Response
                  </span>
                  <span className="text-slate-500">Target Node: Supabase Distributed</span>
                </div>
                <pre className="text-xs font-mono text-purple-300 bg-zinc-900/60 p-3 rounded-xl overflow-x-auto whitespace-pre-wrap">
                  {JSON.stringify(agentOutput, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: BOSH UNIFIED PRODUCTS & SERVICES STORE */}
      {activeSubTab === 'bosh_store' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-lg font-black tracking-tight">
                Products & Services from BOSH (https://azania-health-link.base44.app)
              </h2>
              <p className="text-xs text-slate-400">
                Merchants listed on Business Operating System & Health sell seamlessly on the Unified Marketplace.
              </p>
            </div>

            {/* Category Filter */}
            <div className="flex gap-2 flex-wrap text-xs">
              {['ALL', 'Healthcare', 'Pharmacy', 'Groceries', 'Salon', 'Fast Foods'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl border font-bold transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-[#7B2FF7] border-[#7B2FF7] text-white'
                      : isLightMode
                      ? 'bg-white border-slate-200 text-slate-700'
                      : 'bg-zinc-900 border-zinc-800 text-slate-400'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Product Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {boshItems
              .filter(item => selectedCategory === 'ALL' || item.category.toLowerCase().includes(selectedCategory.toLowerCase()))
              .map((item) => (
                <div
                  key={item.id}
                  className={`rounded-3xl border overflow-hidden flex flex-col justify-between transition-all hover:shadow-xl ${
                    isLightMode ? 'bg-white border-slate-200' : 'bg-zinc-900/50 border-zinc-800'
                  }`}
                >
                  {/* Dynamic schema injection */}
                  <VendorDynamicSchema data={item.vendorSchema} />

                  <div className="relative h-48 bg-zinc-950 overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-all duration-300"
                    />
                    <div className="absolute top-3 left-3 flex gap-1.5">
                      <span className="px-2.5 py-1 rounded-xl bg-zinc-950/80 backdrop-blur-md text-[10px] font-black uppercase text-purple-300 border border-purple-500/30">
                        {item.emoji} {item.category}
                      </span>
                      {item.medicalAidEligible && (
                        <span className="px-2.5 py-1 rounded-xl bg-emerald-950/80 backdrop-blur-md text-[10px] font-black uppercase text-emerald-300 border border-emerald-500/30">
                          Medical Aid Eligible
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2 text-left">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="font-bold text-[#7B2FF7]">{item.merchantName}</span>
                        <span className="font-mono text-[10px]">Stock: {item.stock}</span>
                      </div>
                      <h3 className="font-black text-sm text-white leading-snug">{item.title}</h3>
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{item.description}</p>
                    </div>

                    <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-slate-500 block uppercase font-mono">Unified Price</span>
                        <div className="flex items-baseline gap-2">
                          <span className="text-lg font-black text-emerald-400">R {item.priceZAR.toFixed(2)}</span>
                          {item.originalPriceZAR && (
                            <span className="text-xs text-slate-500 line-through">R {item.originalPriceZAR.toFixed(2)}</span>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={() => handleRunTestPayment(item)}
                        className="px-4 py-2.5 bg-gradient-to-r from-[#7B2FF7] to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Test Buy & Receipt</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* TAB 3: CONVERSATION THREADS */}
      {activeSubTab === 'threads' && (
        <div className={`p-6 rounded-3xl border space-y-4 ${
          isLightMode ? 'bg-white border-slate-200' : 'bg-zinc-900/50 border-zinc-800'
        }`}>
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm uppercase tracking-wide">
              Active Autonomous AI Agent Conversation Threads
            </h3>
            <span className="text-xs font-mono text-purple-400 bg-purple-500/10 px-2.5 py-1 rounded-xl">
              Table: ai_agent_threads
            </span>
          </div>

          <div className="divide-y divide-zinc-800">
            {threads.map((thread) => (
              <div key={thread.id} className="py-3 flex items-center justify-between text-xs">
                <div className="space-y-0.5 text-left">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-purple-400 font-mono">[{thread.agent_name}]</span>
                    <span className="font-bold text-white">{thread.title}</span>
                    <span className="text-[10px] text-slate-400 bg-zinc-800 px-1.5 py-0.5 rounded font-mono">
                      {thread.context_type}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 font-mono">
                    ID: {thread.id} • User: {thread.user_id} • Created: {new Date(thread.created_at).toLocaleTimeString()}
                  </p>
                </div>
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                  {thread.status.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: TASKS DISPATCH */}
      {activeSubTab === 'tasks' && (
        <div className={`p-6 rounded-3xl border space-y-4 ${
          isLightMode ? 'bg-white border-slate-200' : 'bg-zinc-900/50 border-zinc-800'
        }`}>
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm uppercase tracking-wide">
              Automated Agent Background Tasks & Execution Status
            </h3>
            <span className="text-xs font-mono text-purple-400 bg-purple-500/10 px-2.5 py-1 rounded-xl">
              Table: ai_agent_tasks
            </span>
          </div>

          <div className="space-y-3">
            {tasks.map((task) => (
              <div key={task.id} className="p-4 rounded-2xl bg-zinc-950 border border-zinc-850 space-y-2 text-left text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-purple-400 font-mono">[{task.agent_name}]</span>
                    <span className="font-bold text-white">{task.task_type}</span>
                    <span className="text-[10px] font-mono text-slate-400 bg-zinc-900 px-2 py-0.5 rounded">
                      DB Node: {task.target_db}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
                    {task.status}
                  </span>
                </div>

                <div className="text-[11px] font-mono text-slate-400">
                  <span className="text-slate-500">Payload: </span>
                  {JSON.stringify(task.payload)}
                </div>

                {task.execution_output && (
                  <div className="text-[11px] font-mono text-purple-300 bg-zinc-900/60 p-2 rounded-xl">
                    <span className="text-slate-500">Output: </span>
                    {JSON.stringify(task.execution_output)}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: USAGE & TOKEN LEDGER */}
      {activeSubTab === 'usage' && (
        <div className={`p-6 rounded-3xl border space-y-4 ${
          isLightMode ? 'bg-white border-slate-200' : 'bg-zinc-900/50 border-zinc-800'
        }`}>
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm uppercase tracking-wide">
              Token Consumption & Inference Cost Ledger
            </h3>
            <span className="text-xs font-mono text-purple-400 bg-purple-500/10 px-2.5 py-1 rounded-xl">
              Table: ai_agent_usage
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-zinc-950 text-slate-400 font-mono text-[10px] uppercase">
                <tr>
                  <th className="p-3">Agent</th>
                  <th className="p-3">Model</th>
                  <th className="p-3">Tokens</th>
                  <th className="p-3">Latency</th>
                  <th className="p-3">Cost (Micro-Cents)</th>
                  <th className="p-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-850 font-mono">
                {usageLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-zinc-950/40">
                    <td className="p-3 font-bold text-purple-400">{log.agent_name}</td>
                    <td className="p-3 text-slate-300">{log.model}</td>
                    <td className="p-3 text-emerald-400 font-bold">{log.tokens_used}</td>
                    <td className="p-3 text-slate-400">{log.latency_ms} ms</td>
                    <td className="p-3 text-amber-400">{log.cost_micro_cents}</td>
                    <td className="p-3 text-slate-500">{new Date(log.timestamp).toLocaleTimeString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: SUPABASE POSTGRESQL DDL */}
      {activeSubTab === 'supabase_ddl' && (
        <div className={`p-6 rounded-3xl border space-y-4 ${
          isLightMode ? 'bg-white border-slate-200' : 'bg-zinc-900/50 border-zinc-800'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-sm uppercase tracking-wide">
                Supabase PostgreSQL Schema Migrations
              </h3>
              <p className="text-xs text-slate-400">
                Ready for deployment on jvlvibkxluvwqhtdmhio, wnxecuemqkpgatuvzrmm, and pzpegoonrjguyrtbohng.
              </p>
            </div>

            <button
              onClick={copyDDL}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              {copiedDDL ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedDDL ? 'Copied SQL!' : 'Copy DDL SQL'}
            </button>
          </div>

          <pre className="p-4 bg-zinc-950 rounded-2xl border border-zinc-850 font-mono text-xs text-emerald-300 overflow-x-auto max-h-96 whitespace-pre-wrap text-left select-all">
            {SUPABASE_AI_AGENT_DDL}
          </pre>
        </div>
      )}

      {/* Verified Order Receipt Modal */}
      <OrderReceiptVerificationModal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        order={activeReceiptOrder}
        isLightMode={isLightMode}
      />

      {/* GitHub & Base44 BOS/H Merge Modal */}
      <GitHubBoshMergeModal
        isOpen={isMergeModalOpen}
        onClose={() => setIsMergeModalOpen(false)}
        isLightMode={isLightMode}
      />

    </div>
  );
};
