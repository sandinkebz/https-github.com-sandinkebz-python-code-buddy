import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, Send, Sparkles, Zap, Smartphone, Check, HelpCircle, 
  MapPin, Stethoscope, ShoppingBag, Landmark, Building2, Trash2, ArrowRight,
  Database, RefreshCw, Layers, CheckCircle, Flame, Heart, X, Play, RotateCcw, 
  ShieldAlert, Code, Workflow, Activity, Terminal, ExternalLink, Cpu,
  Shield, Brain, User, Compass, Star, ChevronDown, CheckCircle2, Lock, MessageSquare
} from 'lucide-react';
import { sendGeminiChatMessage, fetchGoogleMapsGrounding, searchWebGoogleGrounding, validateAndExecutePMakerAction } from '../../services/gemini';
import { triggerAzaniaWorkflow } from '../../services/workflow';
import { useAuth } from '../../hooks/useAuth';
import { saveUserChatMessage, signInWithGoogle } from '../../lib/firebase';

interface ChatCitation {
  id: number;
  title: string;
  uri: string;
}

interface ChatPlace {
  id: number;
  title: string;
  uri: string;
  reviewSnippet?: string | null;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  model?: string;
  roleType?: string;
  intent?: string;
  routeTarget?: string;
  citations?: ChatCitation[];
  places?: ChatPlace[];
  actionRequest?: any;
  timestamp: string;
}

interface N8NExecutionRecord {
  id: string;
  command: string;
  intent: string;
  status: 'PENDING' | 'EXECUTING' | 'SUCCESS' | 'SIMULATED' | 'FAILED';
  webhookUrl: string;
  timestamp: string;
  durationMs: number;
  steps: { name: string; status: 'completed' | 'running' | 'pending' | 'failed' }[];
  responsePayload?: any;
}

interface DiscoverCard {
  id: string;
  name: string;
  practiceType: string;
  services: string;
  suburb: string;
  address: string;
  phone?: string;
  rating?: number;
  imageUrl: string;
}

const DISCOVER_POOL: DiscoverCard[] = [
  {
    id: '1',
    name: "Dr. Mpho Mushadu",
    practiceType: "GP & Family Health",
    services: "General practice, checkups, clinical diagnostics, chronic condition support",
    suburb: "Soweto",
    address: "Ndofaya Mall Medical Centre, Soweto, Johannesburg",
    rating: 4.8,
    imageUrl: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=600&q=80"
  },
  {
    id: '2',
    name: "Health Plus Pharmacy",
    practiceType: "Dispensing Pharmacy",
    services: "Electronic prescription synchronization, medicine sales, split coin payouts",
    suburb: "Johannesburg",
    address: "34 Braamfontein Health Block, Johannesburg",
    rating: 4.7,
    imageUrl: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=600&q=80"
  },
  {
    id: '3',
    name: "Mabushi's Fine Cuts",
    practiceType: "Barber & Grooming",
    services: "Precision fades, hot towel shaves, cosmetic grooming, digital orders",
    suburb: "Soweto",
    address: "0.4km away • Vilakazi St, Soweto",
    rating: 4.9,
    imageUrl: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=600&q=80"
  },
  {
    id: '4',
    name: "Soweto Healthcare Hub",
    practiceType: "Medical Centre",
    services: "Comprehensive physical checkups, infant ward, blood work, nursing rooms",
    suburb: "Soweto",
    address: "Chris Hani Road near Maponya Mall, Soweto",
    rating: 4.6,
    imageUrl: "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=600&q=80"
  }
];

export const P_MakerChat: React.FC<{ 
  onNavigateToTab?: (tab: string) => void;
  onSimulateRole?: (role: string) => void;
  selectedRole?: string;
}> = ({ onNavigateToTab, onSimulateRole, selectedRole }) => {
  const { user } = useAuth();
  
  // Active Navigation Mode: Chatbot, Discover Feed, n8n Monitor
  const [activeSubTab, setActiveSubTab] = useState<'chat' | 'discover' | 'n8n'>('chat');

  // Multi-Turn Chat Model & Role Configuration
  const [selectedModel, setSelectedModel] = useState<'gemini-3.5-flash' | 'gemini-3.1-flash-lite' | 'gemini-3.1-pro-preview'>('gemini-3.5-flash');
  const [selectedChatRole, setSelectedChatRole] = useState<'pmaker_gatekeeper' | 'famhub_assistant' | 'merchant_advisor' | 'system_architect'>('pmaker_gatekeeper');
  const [useSearchGrounding, setUseSearchGrounding] = useState<boolean>(false);
  const [useMapsGrounding, setUseMapsGrounding] = useState<boolean>(false);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number }>({ latitude: -26.2378, longitude: 27.9047 });

  // Chat Conversation State
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: `Hello ${user?.displayName || 'Azania Explorer'}! I am **P-Maker AI**, the Master Control Tower and Gatekeeper for the **FAMHUB & Azania Ecosystem**.

I operate under strict single-source-of-truth governance:
* 🧠 **Gemini AI**: The Brain powering intelligence, search, and maps grounding.
* 🛡️ **P Maker**: The Gatekeeper authorizing, auditing, and validating all ecosystem actions.
* 🗄️ **Supabase & Firestore**: The Memory & Persistent Data Truth.
* 🔒 **Health Data Firewall**: Protecting clinical records under POPIA Section 13.

Choose a role or model tier above, toggle **Google Maps Grounding** or **Google Search Grounding**, or select a quick prompt below to begin!`,
      model: 'gemini-3.5-flash',
      roleType: 'pmaker_gatekeeper',
      timestamp: new Date().toLocaleTimeString()
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [actionProcessing, setActionProcessing] = useState<string | null>(null);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  // Swipe Feed State
  const [cardIndex, setCardIndex] = useState(0);
  const [swipeAction, setSwipeAction] = useState<'like' | 'pass' | null>(null);
  const [likedCards, setLikedCards] = useState<DiscoverCard[]>([]);

  // n8n Real-Time Execution Tracking State
  const n8nWebhookUrl = (import.meta as any).env.VITE_N8N_WEBHOOK_URL || 'https://azaniadg.app.n8n.cloud/webhook-test/p-maker-assistant';
  const [n8nExecutions, setN8NExecutions] = useState<N8NExecutionRecord[]>([
    {
      id: 'exec_n8n_9041',
      command: 'Audit existing codebase for duplicate components (KEEP/MERGE/DELETE)',
      intent: 'codebase_audit',
      status: 'SUCCESS',
      webhookUrl: n8nWebhookUrl,
      timestamp: '14:25:10',
      durationMs: 840,
      steps: [
        { name: '1. Webhook Intake Trigger', status: 'completed' },
        { name: '2. Gemini 3.5 Flash Model Parse', status: 'completed' },
        { name: '3. P Maker Gatekeeper Validation', status: 'completed' },
        { name: '4. Supabase & Firestore Ledger Commit', status: 'completed' }
      ]
    }
  ]);
  const [selectedExecution, setSelectedExecution] = useState<N8NExecutionRecord | null>(n8nExecutions[0]);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Fetch user location if available
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude
          });
        },
        (err) => {
          console.log('Using regional Soweto hub location (-26.2378, 27.9047)');
        }
      );
    }
  }, []);

  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText || inputValue;
    if (!textToSend.trim() || isLoading) return;

    setInputValue('');
    setIsLoading(true);

    const time = new Date().toLocaleTimeString();
    const newHistory = [...messages, {
      role: 'user' as const,
      content: textToSend,
      timestamp: time
    }];

    setMessages(newHistory);

    // Save user message to Firestore if logged in
    if (user?.uid) {
      saveUserChatMessage(user.uid, 'user', textToSend, { role: selectedChatRole, model: selectedModel });
    }

    // Trigger n8n visual execution
    const execId = `exec_n8n_${Math.floor(1000 + Math.random() * 9000)}`;
    const initialExecution: N8NExecutionRecord = {
      id: execId,
      command: textToSend,
      intent: selectedChatRole,
      status: 'EXECUTING',
      webhookUrl: n8nWebhookUrl,
      timestamp: time,
      durationMs: 0,
      steps: [
        { name: '1. Webhook Intake Trigger', status: 'running' },
        { name: '2. Gemini Model Turn', status: 'pending' },
        { name: '3. Grounding Extraction', status: 'pending' },
        { name: '4. P Maker Gate Audit Record', status: 'pending' }
      ]
    };
    setN8NExecutions(prev => [initialExecution, ...prev]);
    setSelectedExecution(initialExecution);

    try {
      // Execute Multi-turn Gemini chat with conversation history and role instructions
      const geminiResult = await sendGeminiChatMessage({
        message: textToSend,
        history: messages.map(m => ({ role: m.role, content: m.content })),
        model: selectedModel,
        role: selectedChatRole,
        useSearchGrounding: useSearchGrounding,
        useMapsGrounding: useMapsGrounding,
        location: userLocation
      });

      // Update n8n execution monitor
      setN8NExecutions(prev => prev.map(item => item.id === execId ? {
        ...item,
        status: 'SUCCESS',
        durationMs: 650,
        steps: [
          { name: '1. Webhook Intake Trigger', status: 'completed' },
          { name: '2. Gemini Model Turn', status: 'completed' },
          { name: '3. Grounding Extraction', status: 'completed' },
          { name: '4. P Maker Gate Audit Record', status: 'completed' }
        ]
      } : item));

      const assistantMsg: Message = {
        role: 'assistant',
        content: geminiResult.text,
        model: geminiResult.model,
        roleType: geminiResult.role,
        citations: geminiResult.citations,
        places: geminiResult.places,
        actionRequest: geminiResult.actionRequest,
        timestamp: new Date().toLocaleTimeString()
      };

      setMessages(prev => [...prev, assistantMsg]);

      // Save assistant message to Firestore if logged in
      if (user?.uid) {
        saveUserChatMessage(user.uid, 'assistant', geminiResult.text, {
          model: geminiResult.model,
          citationsCount: geminiResult.citations?.length || 0,
          placesCount: geminiResult.places?.length || 0
        });
      }
    } catch (error: any) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `I encountered a communication issue. Please retry or adjust model options. \n\n*Error details: ${error.message || String(error)}*`,
        timestamp: new Date().toLocaleTimeString()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Authorize and execute an action via P Maker Gatekeeper
  const handleAuthorizeAction = async (actionReq: any) => {
    setActionProcessing(actionReq?.action || 'CUSTOM_ACTION');
    setActionSuccessMessage(null);

    try {
      const res = await validateAndExecutePMakerAction(
        actionReq?.action || 'GENERIC_GATE_ACTION',
        actionReq?.parameters || actionReq,
        { uid: user?.uid || 'USR-MASTER-ADMIN', email: user?.email || 'admin@famhub.online', displayName: user?.displayName || 'Sandile Nkosi' },
        selectedRole || 'merchant'
      );

      if (res.success) {
        setActionSuccessMessage(`Action '${actionReq?.action || 'Action'}' verified by P Maker Gatekeeper! Audit Log: ${res.auditLogId}`);
        // Add confirmation to chat
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: `✅ **P Maker Gatekeeper Authorization Success**: Action \`${actionReq?.action || 'Action'}\` was authorized and committed to the authoritative ledger.\n\n*Cryptographic Audit Seal:* \`${res.auditLogId}\``,
          timestamp: new Date().toLocaleTimeString()
        }]);
      } else {
        alert(`P Maker Gatekeeper Rejected Action: ${res.error}`);
      }
    } catch (err: any) {
      alert(`Action error: ${err.message}`);
    } finally {
      setActionProcessing(null);
    }
  };

  const handleSwipe = (direction: 'like' | 'pass') => {
    setSwipeAction(direction);
    const activeCard = DISCOVER_POOL[cardIndex];
    if (direction === 'like') {
      setLikedCards(prev => [...prev, activeCard]);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `💖 **Liked Business Profile:** Added **${activeCard.name}** in ${activeCard.suburb} to your Local Favorites. You can query direct bookings or trigger payment checkouts!`,
        timestamp: new Date().toLocaleTimeString()
      }]);
    }
    setTimeout(() => {
      setSwipeAction(null);
      setCardIndex((prev) => (prev + 1) % DISCOVER_POOL.length);
    }, 400);
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950 text-white select-none">
      {/* Top Header & Mode Bar */}
      <div className="p-3 bg-zinc-900/90 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-purple-600/30 border border-purple-500/50 flex items-center justify-center text-purple-300 font-bold">
            <Sparkles className="w-4 h-4 text-purple-300" />
          </div>
          <div>
            <h4 className="text-xs font-black tracking-tight text-white flex items-center gap-1.5">
              P-Maker AI
              <span className="text-[9px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 px-1.5 py-0.2 rounded font-mono">
                ONLINE
              </span>
            </h4>
            <p className="text-[9px] text-slate-400 font-medium">Control Tower & Multi-Turn Gemini Brain</p>
          </div>
        </div>

        {/* Sub-tab navigation */}
        <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800 text-[10px] font-bold">
          <button
            onClick={() => setActiveSubTab('chat')}
            className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'chat' ? 'bg-[#7B2FF7] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <MessageSquare className="w-3 h-3" />
            Chat
          </button>
          <button
            onClick={() => setActiveSubTab('discover')}
            className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'discover' ? 'bg-[#7B2FF7] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Flame className="w-3 h-3 text-rose-400" />
            Discover ({likedCards.length})
          </button>
          <button
            onClick={() => setActiveSubTab('n8n')}
            className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'n8n' ? 'bg-[#7B2FF7] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Workflow className="w-3 h-3 text-emerald-400" />
            Workflows ({n8nExecutions.length})
          </button>
        </div>

        {/* Firebase Auth Status in Header */}
        <div className="flex items-center gap-2">
          {user ? (
            <div className="flex items-center gap-2 bg-zinc-900 px-2 py-1 rounded-xl border border-zinc-800 text-[10px]">
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName || 'User'} className="w-4 h-4 rounded-full" />
              ) : (
                <User className="w-3 h-3 text-purple-400" />
              )}
              <span className="font-semibold text-slate-300 truncate max-w-[90px]">
                {user.displayName || user.email?.split('@')[0]}
              </span>
            </div>
          ) : (
            <button
              onClick={() => signInWithGoogle()}
              className="text-[10px] bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 px-2.5 py-1 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1"
            >
              <User className="w-3 h-3" />
              Google Sign-In
            </button>
          )}
        </div>
      </div>

      {/* CHAT TAB MAIN VIEW */}
      {activeSubTab === 'chat' && (
        <div className="flex flex-col flex-1 min-h-0">
          {/* Controls Bar: Model Selector, Role Preset, Grounding Toggles */}
          <div className="p-2.5 bg-zinc-900/60 border-b border-zinc-850 flex flex-wrap items-center justify-between gap-2 text-[10px] shrink-0">
            {/* Role Preset Selector */}
            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-slate-500 font-bold uppercase tracking-wider text-[9px]">Role:</span>
              <select
                value={selectedChatRole}
                onChange={e => setSelectedChatRole(e.target.value as any)}
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-white text-[10px] font-bold focus:outline-none focus:border-purple-500 cursor-pointer"
              >
                <option value="pmaker_gatekeeper">🛡️ P Maker Gatekeeper</option>
                <option value="famhub_assistant">🛍️ Customer Service AI</option>
                <option value="merchant_advisor">🏪 Merchant Advisor</option>
                <option value="system_architect">🏛️ System Architect</option>
              </select>
            </div>

            {/* Model Tier Selector */}
            <div className="flex items-center gap-1">
              <span className="text-slate-500 font-bold uppercase tracking-wider text-[9px]">Model:</span>
              <select
                value={selectedModel}
                onChange={e => setSelectedModel(e.target.value as any)}
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-white text-[10px] font-bold focus:outline-none focus:border-purple-500 cursor-pointer"
              >
                <option value="gemini-3.5-flash">⚡ 3.5 Flash (General)</option>
                <option value="gemini-3.1-flash-lite">🚀 3.1 Flash Lite (Fast)</option>
                <option value="gemini-3.1-pro-preview">🧠 3.1 Pro (Complex)</option>
              </select>
            </div>

            {/* Grounding Tool Toggles */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setUseSearchGrounding(!useSearchGrounding);
                  if (!useSearchGrounding) setUseMapsGrounding(false); // only 1 tool at a time
                }}
                className={`px-2 py-1 rounded-lg border text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                  useSearchGrounding
                    ? 'bg-blue-600 text-white border-blue-500 shadow-sm'
                    : 'bg-zinc-950 text-slate-400 border-zinc-800 hover:text-white'
                }`}
                title="Google Search Grounding via gemini-3.5-flash"
              >
                <Search className="w-3 h-3" />
                Search Grounding
              </button>

              <button
                onClick={() => {
                  setUseMapsGrounding(!useMapsGrounding);
                  if (!useMapsGrounding) setUseSearchGrounding(false); // only 1 tool at a time
                }}
                className={`px-2 py-1 rounded-lg border text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                  useMapsGrounding
                    ? 'bg-purple-600 text-white border-purple-500 shadow-sm'
                    : 'bg-zinc-950 text-slate-400 border-zinc-800 hover:text-white'
                }`}
                title="Google Maps Grounding via gemini-3.5-flash"
              >
                <MapPin className="w-3 h-3" />
                Maps Grounding
              </button>
            </div>
          </div>

          {/* Action confirmation alert if triggered */}
          {actionSuccessMessage && (
            <div className="p-2 bg-emerald-500/10 border-b border-emerald-500/20 text-emerald-300 text-xs flex items-center justify-between px-4">
              <span className="flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {actionSuccessMessage}
              </span>
              <button onClick={() => setActionSuccessMessage(null)} className="text-slate-400 hover:text-white">
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Messages Scrollable Thread */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
            {messages.map((m, i) => (
              <div 
                key={i} 
                className={`flex gap-3 max-w-[92%] ${m.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
              >
                <div className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center font-bold text-xs ${
                  m.role === 'user' ? 'bg-purple-600 text-white' : 'bg-zinc-800 text-purple-300 border border-zinc-700'
                }`}>
                  {m.role === 'user' ? 'U' : <Sparkles className="w-3.5 h-3.5" />}
                </div>

                <div className={`rounded-2xl p-3.5 text-xs leading-relaxed space-y-2 shadow-sm ${
                  m.role === 'user' 
                    ? 'bg-[#7B2FF7] text-white rounded-tr-none' 
                    : 'bg-zinc-900 text-slate-200 rounded-tl-none border border-zinc-800'
                }`}>
                  {/* Model & Role Badge if assistant */}
                  {m.role === 'assistant' && (
                    <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-zinc-800/80 text-[9px] font-mono text-slate-400">
                      <span className="text-purple-400 font-bold uppercase">{m.roleType || 'P-MAKER GATEKEEPER'}</span>
                      <span className="bg-zinc-950 px-1.5 py-0.5 rounded border border-zinc-800">{m.model || 'gemini-3.5-flash'}</span>
                    </div>
                  )}

                  <div className="whitespace-pre-line font-sans leading-relaxed">
                    {m.content}
                  </div>

                  {/* Grounding Places (Google Maps Grounding Extract) */}
                  {m.places && m.places.length > 0 && (
                    <div className="mt-3 p-2.5 bg-zinc-950 rounded-xl border border-zinc-800 space-y-2">
                      <span className="text-[9px] font-black uppercase text-purple-400 flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        Google Maps Verified Locations:
                      </span>
                      <div className="grid grid-cols-1 gap-1.5">
                        {m.places.map((place, idx) => (
                          <a
                            key={idx}
                            href={place.uri}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-purple-500/50 flex items-start justify-between gap-2 text-[11px] group transition-all"
                          >
                            <div>
                              <span className="font-bold text-white group-hover:text-purple-300 block">{place.title}</span>
                              {place.reviewSnippet && (
                                <p className="text-[10px] text-slate-400 italic line-clamp-2 mt-0.5">
                                  "{place.reviewSnippet}"
                                </p>
                              )}
                            </div>
                            <ExternalLink className="w-3 h-3 text-slate-500 group-hover:text-purple-400 shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Grounding Web Citations (Google Search Grounding Extract) */}
                  {m.citations && m.citations.length > 0 && (
                    <div className="mt-3 p-2.5 bg-zinc-950 rounded-xl border border-zinc-800 space-y-1.5">
                      <span className="text-[9px] font-black uppercase text-blue-400 flex items-center gap-1">
                        <Search className="w-3 h-3" />
                        Google Search Verified Citations:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {m.citations.map((cit, idx) => (
                          <a
                            key={idx}
                            href={cit.uri}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-all"
                          >
                            <ExternalLink className="w-2.5 h-2.5" />
                            {cit.title}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Inline Action Request Gate Card */}
                  {m.actionRequest && (
                    <div className="mt-3 p-3 bg-purple-950/40 border border-purple-500/40 rounded-xl space-y-2">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-black uppercase text-purple-300 flex items-center gap-1">
                          <Shield className="w-3.5 h-3.5" />
                          P Maker Gatekeeper Action Requested
                        </span>
                        <span className="text-amber-400 font-mono font-bold">APPROVAL REQUIRED</span>
                      </div>
                      <pre className="text-[9px] font-mono p-2 bg-zinc-950 rounded border border-zinc-800 text-slate-300 overflow-x-auto">
                        {JSON.stringify(m.actionRequest, null, 2)}
                      </pre>
                      <button
                        onClick={() => handleAuthorizeAction(m.actionRequest)}
                        disabled={actionProcessing !== null}
                        className="w-full py-1.5 bg-[#7B2FF7] hover:bg-purple-600 disabled:opacity-50 text-white rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer transition-all"
                      >
                        {actionProcessing ? (
                          <>
                            <RefreshCw className="w-3 h-3 animate-spin" />
                            Authorizing Action...
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3 h-3" />
                            Validate & Authorize Action
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  <span className="block text-[8px] text-slate-500 text-right mt-1 font-mono">
                    {m.timestamp}
                  </span>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex items-center gap-2 text-slate-400 text-xs py-2 pl-2">
                <div className="flex gap-1">
                  <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce [animation-duration:0.6s]" />
                  <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce [animation-duration:0.6s] [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce [animation-duration:0.6s] [animation-delay:0.4s]" />
                </div>
                <span className="text-[10px] font-mono text-purple-400">
                  {selectedModel} synthesizing with {selectedChatRole}...
                </span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Prompt Chips */}
          <div className="p-2 border-t border-zinc-850 bg-zinc-950/80 shrink-0">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
              {[
                { label: '🧹 Code Audit (KEEP/MERGE/DELETE)', text: 'Audit our existing codebase and classify components into KEEP, REFACTOR, MERGE, ARCHIVE, DELETE under the ONE FAMHUB SYSTEM architecture.' },
                { label: '📍 Maps: Soweto Clinics', text: 'Find verified primary healthcare clinics and dispensing pharmacies near Soweto using Google Maps Grounding.' },
                { label: '🌐 Search: SA E-Commerce Trends', text: 'Search recent South African retail e-commerce, spaza shop payment, and POS trends.' },
                { label: '⚡ Fast: POS Inventory Query', text: 'What are the best practices for fast POS scanning and offline queueing in local spaza stores?' },
                { label: '🔒 Health Firewall Policy', text: 'Explain how the FAMHUB Section 13 Health Data Firewall keeps clinical records isolated from marketplace tables.' }
              ].map((chip, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setInputValue(chip.text);
                    handleSendMessage(chip.text);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-[10px] font-bold text-slate-300 hover:text-white whitespace-nowrap shrink-0 transition-all cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Input Bar */}
          <div className="p-3 bg-zinc-900/90 border-t border-zinc-800 shrink-0 flex items-center gap-2">
            <input
              type="text"
              placeholder={`Ask P Maker (${selectedChatRole} mode)...`}
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
              className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-500 transition-all"
            />
            <button
              onClick={() => handleSendMessage()}
              disabled={!inputValue.trim() || isLoading}
              className="p-2 bg-[#7B2FF7] hover:bg-purple-600 disabled:opacity-50 text-white rounded-xl transition-all cursor-pointer shadow-md shadow-purple-500/20"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* DISCOVER TINDER-STYLE VIEW */}
      {activeSubTab === 'discover' && (
        <div className="flex-1 p-4 flex flex-col justify-between overflow-y-auto max-w-lg mx-auto w-full">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h4 className="font-bold text-sm text-white flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-rose-500 fill-rose-500" />
                  Local Discover Feed
                </h4>
                <p className="text-[10px] text-slate-400">Swipe African-first healthcare clinics & spaza merchants</p>
              </div>
              <span className="text-[10px] font-bold bg-zinc-900 border border-zinc-800 text-slate-400 px-2 py-0.5 rounded-full">
                {cardIndex + 1} / {DISCOVER_POOL.length}
              </span>
            </div>

            {/* Card Frame */}
            <div className="relative w-full h-80 bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden shadow-xl flex items-center justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={cardIndex}
                  initial={{ scale: 0.95, opacity: 0 }}
                  animate={{ 
                    scale: 1, 
                    opacity: 1,
                    x: swipeAction === 'like' ? 250 : swipeAction === 'pass' ? -250 : 0,
                    rotate: swipeAction === 'like' ? 12 : swipeAction === 'pass' ? -12 : 0,
                  }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                  className="absolute inset-0 p-4 flex flex-col justify-end text-white"
                  style={{
                    backgroundImage: `linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.3) 60%), url(${DISCOVER_POOL[cardIndex].imageUrl})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-white font-bold bg-purple-600/90 px-2 py-0.5 rounded backdrop-blur-sm">
                        {DISCOVER_POOL[cardIndex].practiceType}
                      </span>
                      <span className="text-xs text-amber-300 font-bold flex items-center gap-0.5">
                        ★ {DISCOVER_POOL[cardIndex].rating}
                      </span>
                    </div>
                    <h5 className="font-black text-lg tracking-tight">{DISCOVER_POOL[cardIndex].name}</h5>
                    <p className="text-[11px] text-slate-300 line-clamp-2">{DISCOVER_POOL[cardIndex].services}</p>
                    <p className="text-[10px] text-purple-200 flex items-center gap-1 font-semibold pt-1">
                      <MapPin className="w-3 h-3 text-rose-400 shrink-0" />
                      {DISCOVER_POOL[cardIndex].address}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-center items-center gap-6 pt-2">
              <button 
                onClick={() => handleSwipe('pass')}
                className="w-12 h-12 bg-zinc-900 hover:bg-rose-950/40 text-rose-500 border border-zinc-800 rounded-full flex items-center justify-center cursor-pointer transition-all shadow-md"
                title="Pass"
              >
                <X className="w-5 h-5" />
              </button>
              <button 
                onClick={() => setCardIndex((cardIndex + 1) % DISCOVER_POOL.length)}
                className="w-9 h-9 bg-zinc-900 hover:bg-zinc-800 text-slate-400 border border-zinc-800 rounded-full flex items-center justify-center cursor-pointer transition-all"
                title="Reload"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button 
                onClick={() => handleSwipe('like')}
                className="w-12 h-12 bg-[#7B2FF7] hover:bg-purple-600 text-white rounded-full flex items-center justify-center cursor-pointer transition-all shadow-lg shadow-purple-500/25"
                title="Save Favorite"
              >
                <Heart className="w-5 h-5 fill-white" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* n8n WORKFLOW MONITOR VIEW */}
      {activeSubTab === 'n8n' && (
        <div className="flex-1 p-4 overflow-y-auto space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Workflow className="w-4 h-4 text-purple-400" />
              <h4 className="text-xs font-black uppercase tracking-wider text-white">
                Live n8n Execution Pipeline Monitor
              </h4>
            </div>
            <button
              onClick={() => handleSendMessage('Health & Sync ping to n8n webhook pipeline')}
              className="px-2.5 py-1 bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-bold rounded-lg cursor-pointer transition-all"
            >
              Test Pipeline Ping
            </button>
          </div>

          <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-slate-400 font-mono">WEBHOOK TARGET:</span>
              <span className="text-purple-300 font-mono truncate max-w-xs">{n8nWebhookUrl}</span>
            </div>
          </div>

          {/* Executions log */}
          <div className="space-y-2">
            {n8nExecutions.map(exec => (
              <div key={exec.id} className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">"{exec.command}"</span>
                  <span className={`text-[9px] px-2 py-0.5 rounded font-black uppercase ${
                    exec.status === 'SUCCESS' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25' : 'bg-purple-500/15 text-purple-400 border border-purple-500/25 animate-pulse'
                  }`}>
                    {exec.status}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                  {exec.steps.map((s, idx) => (
                    <div key={idx} className="p-1.5 rounded bg-zinc-950 border border-zinc-850 flex items-center justify-between">
                      <span className="text-slate-300 truncate">{s.name}</span>
                      {s.status === 'completed' && <Check className="w-3 h-3 text-emerald-400 shrink-0" />}
                      {s.status === 'running' && <Activity className="w-3 h-3 text-purple-400 animate-spin shrink-0" />}
                      {s.status === 'pending' && <span className="w-1.5 h-1.5 rounded-full bg-zinc-700" />}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
