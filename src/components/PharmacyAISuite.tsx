import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  ShieldCheck, 
  AlertTriangle, 
  RefreshCw, 
  Zap, 
  TrendingDown, 
  DollarSign, 
  Calendar, 
  Sparkles, 
  MessageSquare, 
  Pill, 
  CheckCircle2, 
  Lock, 
  HelpCircle, 
  ArrowRightLeft, 
  FileCheck2, 
  HeartHandshake, 
  Award, 
  Search, 
  Plus, 
  Trash2,
  Clock,
  ThumbsUp,
  Mail,
  ArrowUpDown,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';

interface Prescription {
  id: string;
  patientName: string;
  doctorName: string;
  medications: string[];
  status: 'issued' | 'dispensed' | 'cancelled';
  date: string;
  amount: number;
  category?: string;
  dispensedAt?: string;
  dosageInstructions?: string;
  consultationNotes?: string;
}

interface PharmacyAISuiteProps {
  prescriptions: Prescription[];
  onUpdatePrescriptions: (updated: Prescription[]) => void;
  currentUserRole: 'patient' | 'doctor' | 'pharmacy' | 'admin';
}

// Preset South African medical aid models
const MEDICAL_SCHEMES = [
  { id: 'discovery-key', name: 'Discovery Health (Classic Comprehensive)', rate: 0.90, desc: '90% Core Scheme rate cover, Low co-payments', VitalityMultiplier: 1.5 },
  { id: 'gems-key', name: 'GEMS (Government Employees - Ruby)', rate: 0.85, desc: '85% Formulary cover, CDL standard rates apply', VitalityMultiplier: 1.0 },
  { id: 'bonitas-key', name: 'Bonitas (Prestige Savings Option)', rate: 0.82, desc: '82% General chronic tier limits, Co-insurance applicable', VitalityMultiplier: 1.2 },
  { id: 'cash-key', name: 'Cash / Private Patient (No Scheme)', rate: 0.0, desc: '100% Out-of-pocket settlement, self-claim logic', VitalityMultiplier: 0.0 }
];

// Prescribed Medication lists for substitutes & pricing
const MEDICATION_CATALOG: Record<string, { brand: string; brandPrice: number; generic: string; genericPrice: number; indication: string; savingPct: number }> = {
  'Amoxicillin 500mg': {
    brand: 'Amoxil 500mg (Brand)',
    brandPrice: 280,
    generic: 'Austell-Amoxicillin 500mg (Generic)',
    genericPrice: 110,
    indication: 'Bacterial acute infection therapy',
    savingPct: 60
  },
  'Lisinopril 10mg': {
    brand: 'Zestril 10mg (Brand)',
    brandPrice: 195,
    generic: 'Cipla-Lisinopril 10mg (Generic)',
    genericPrice: 85,
    indication: 'Hypertension chronic blood management',
    savingPct: 56
  },
  'Paracetamol 500mg': {
    brand: 'Panado 500mg (Brand)',
    brandPrice: 120,
    generic: 'Adco-Paracetamol 500mg (Generic)',
    genericPrice: 45,
    indication: 'Acute pain & thermal reduction agent',
    savingPct: 62
  },
  'Default Generic Substitute': {
    brand: 'Generic Substitute Brand Product',
    brandPrice: 320,
    generic: 'Azania-Generic Equivalent Unit',
    genericPrice: 145,
    indication: 'Standard therapeutics',
    savingPct: 54
  }
};

// Preset drug-drug interaction risk matrix for sandbox
const INTERACTION_MATRIX: Array<{
  drugA: string;
  drugB: string;
  severity: 'high' | 'medium' | 'low';
  message: string;
  mechanism: string;
}> = [
  {
    drugA: 'Sildenafil',
    drugB: 'Nitrates (Glyceryl Trinitrate)',
    severity: 'high',
    message: 'CRITICAL WARNING: Synergistic vasodilation leads to life-threatening acute hypotension!',
    mechanism: 'Nitric oxide pathway booster compounding cGMP enzyme suppression.'
  },
  {
    drugA: 'Aspirin',
    drugB: 'Warfarin',
    severity: 'high',
    message: 'WARNING: Major risk of gastric ulceration, bleeding, and internal hemorrhage.',
    mechanism: 'Additive platelet inhibition & vitamin K cycle restriction increases bleeding factors.'
  },
  {
    drugA: 'Amoxicillin',
    drugB: 'Alcohol',
    severity: 'medium',
    message: 'AMBER NOTICE: Enhanced risk of gastrointestinal spasm and liver clearance delay.',
    mechanism: 'Competitive hepatic metabolization reducing overall systemic clearance.'
  },
  {
    drugA: 'Ibuprofen',
    drugB: 'Lisinopril',
    severity: 'medium',
    message: 'AMBER NOTICE: Antagonism of blood pressure control & risk of renal impairment.',
    mechanism: 'NSAIDs inhibit prostaglandin synthesis, elevating renal vascular strain.'
  }
];

export interface InventoryItem {
  id: string;
  name: string;
  stock: number;
  minThreshold: number;
  category: string;
  location: string;
}

const INITIAL_INVENTORY: InventoryItem[] = [
  { id: 'INV-001', name: 'Amoxicillin 500mg', stock: 8, minThreshold: 15, category: 'Antibiotic', location: 'Shelf A3' },
  { id: 'INV-002', name: 'Lisinopril 10mg', stock: 45, minThreshold: 15, category: 'Chronic', location: 'Shelf B1' },
  { id: 'INV-003', name: 'Paracetamol 500mg', stock: 12, minThreshold: 30, category: 'Acute', location: 'OTC Section' },
  { id: 'INV-004', name: 'Sildenafil 50mg', stock: 4, minThreshold: 10, category: 'Specialty', location: 'Locked Safe' },
  { id: 'INV-005', name: 'Warfarin 5mg', stock: 12, minThreshold: 20, category: 'Chronic', location: 'Shelf B4' },
  { id: 'INV-006', name: 'Ibuprofen 400mg', stock: 2, minThreshold: 25, category: 'Acute', location: 'OTC Section' },
  { id: 'INV-012', name: 'Lisinopril 10mg (Blood pressure support)', stock: 9, minThreshold: 15, category: 'Chronic', location: 'Shelf B1' },
  { id: 'INV-007', name: 'Salbutamol Inhaler', stock: 18, minThreshold: 15, category: 'Acute', location: 'Shelf C2' },
  { id: 'INV-008', name: 'Atorvastatin 20mg', stock: 30, minThreshold: 15, category: 'Chronic', location: 'Shelf B2' },
];

export function PharmacyAISuite({ prescriptions, onUpdatePrescriptions, currentUserRole }: PharmacyAISuiteProps) {
  const [activeTab, setActiveTab] = useState<'interactions' | 'claims' | 'substitutes' | 'compliance' | 'advisor' | 'inventory'>('interactions');
  const [inventory, setInventory] = useState<InventoryItem[]>(INITIAL_INVENTORY);
  const [selectedScriptId, setSelectedScriptId] = useState<string>('');

  // Custom States for Inventory Sorting and n8n Integration
  const [inventorySort, setInventorySort] = useState<'critical' | 'alphabetical'>('critical');
  const [n8nWebhookUrl, setN8nWebhookUrl] = useState(() => localStorage.getItem('n8n_webhook_url') || 'https://azaniadg.app.n8n.cloud/webhook/inventory-alert');
  const [n8nManagerEmail, setN8nManagerEmail] = useState(() => localStorage.getItem('n8n_manager_email') || 'famhubza@gmail.com');
  const [n8nEnabled, setN8nEnabled] = useState(() => localStorage.getItem('n8n_webhook_enabled') !== 'false');
  const [webhookLogs, setWebhookLogs] = useState<Array<{
    id: string;
    timestamp: string;
    medication: string;
    stock: number;
    threshold: number;
    url: string;
    status: string;
  }>>([]);

  // Persist configurations to localStorage
  useEffect(() => {
    localStorage.setItem('n8n_webhook_url', n8nWebhookUrl);
  }, [n8nWebhookUrl]);

  useEffect(() => {
    localStorage.setItem('n8n_manager_email', n8nManagerEmail);
  }, [n8nManagerEmail]);

  useEffect(() => {
    localStorage.setItem('n8n_webhook_enabled', String(n8nEnabled));
  }, [n8nEnabled]);

  // Unified webhook trigger helper
  const triggerN8nWebhook = async (item: { id: string; name: string; stock: number; minThreshold: number }) => {
    if (!n8nEnabled) return;
    const logId = `LOG-${Math.floor(Math.random() * 8999) + 1000}`;
    const newLog = {
      id: logId,
      timestamp: new Date().toISOString(),
      medication: item.name,
      stock: item.stock,
      threshold: item.minThreshold,
      url: n8nWebhookUrl,
      status: 'Sending...'
    };
    setWebhookLogs(prev => [newLog, ...prev]);

    try {
      const payload = {
        medication_id: item.id,
        medication_name: item.name,
        current_stock: item.stock,
        minimum_threshold: item.minThreshold,
        manager_email: n8nManagerEmail,
        timestamp: new Date().toISOString(),
        alert_status: 'CRITICAL_STOCK_DEFICIT',
        restock_suggestion: item.minThreshold * 2 - item.stock,
        system_node: 'Azania Provider Node v4'
      };

      await fetch(n8nWebhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload),
        mode: 'no-cors'
      });

      setWebhookLogs(prev => prev.map(l => l.id === logId ? { ...l, status: 'Success (Dispatched Payload)' } : l));
    } catch (e: any) {
      setWebhookLogs(prev => prev.map(l => l.id === logId ? { ...l, status: `Error: ${e.message || 'Network Refused'}` } : l));
    }
  };

  // Safe stock modification helper
  const updateStock = (itemId: string, delta: number) => {
    setInventory(prev => {
      return prev.map(item => {
        if (item.id === itemId) {
          const newStock = Math.max(0, item.stock + delta);
          const crossedUnder = item.stock >= item.minThreshold && newStock < item.minThreshold;
          
          if (crossedUnder) {
            // Asynchronously dispatch the n8n webhook alert
            setTimeout(() => {
              triggerN8nWebhook({ id: item.id, name: item.name, stock: newStock, minThreshold: item.minThreshold });
            }, 50);
          }
          return { ...item, stock: newStock };
        }
        return item;
      });
    });
  };
  
  // Script Selection helper
  const selectedScript = prescriptions.find(p => p.id === selectedScriptId) || prescriptions[0] || null;

  // Checks for low stock on currently prescribed items
  const lowStockPrescribedItems = selectedScript ? selectedScript.medications.filter(medName => {
    const inv = inventory.find(i => 
      medName.toLowerCase().includes(i.name.toLowerCase()) || 
      i.name.toLowerCase().includes(medName.toLowerCase())
    );
    return inv ? inv.stock <= inv.minThreshold : false;
  }).map(medName => {
    const inv = inventory.find(i => 
      medName.toLowerCase().includes(i.name.toLowerCase()) || 
      i.name.toLowerCase().includes(medName.toLowerCase())
    )!;
    return { name: medName, stock: inv.stock, minThreshold: inv.minThreshold, id: inv.id };
  }) : [];

  // Interaction Sandbox State
  const [sandboxDrugs, setSandboxDrugs] = useState<string[]>([]);
  const [newSandboxDrug, setNewSandboxDrug] = useState<string>('');
  const [sandboxAnalysisResult, setSandboxAnalysisResult] = useState<any>(null);
  const [isAnalyzingSandbox, setIsAnalyzingSandbox] = useState(false);

  // Claims Calculator State
  const [selectedSchemeId, setSelectedSchemeId] = useState<string>('discovery-key');
  const [isSimulatingClaim, setIsSimulatingClaim] = useState(false);
  const [claimResponse, setClaimResponse] = useState<any>(null);

  // AI Chat Assistant State
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'ai'; text: string; time: string }>>([
    { sender: 'ai', text: 'Prescription AI Hub active. Ask me about ICD-10 codes, medical scheme copay laws, pediatric dosing thresholds, or Unisolve dispensing rules.', time: '01:07' }
  ]);
  const [userInput, setUserInput] = useState<string>('');
  const [isTyping, setIsTyping] = useState(false);

  // Set default prescription ID upon mounting if available
  useEffect(() => {
    if (prescriptions.length > 0 && !selectedScriptId) {
      setSelectedScriptId(prescriptions[0].id);
    }
  }, [prescriptions]);

  // Handle addition of drugs to the Interaction Sandbox
  const handleAddSandboxDrug = (name: string) => {
    if (!name.trim()) return;
    if (!sandboxDrugs.includes(name.trim())) {
      setSandboxDrugs(prev => [...prev, name.trim()]);
    }
    setNewSandboxDrug('');
  };

  // Run Drug-Drug Interaction safety check
  const runSandboxSafetyCheck = () => {
    setIsAnalyzingSandbox(true);
    setSandboxAnalysisResult(null);

    setTimeout(() => {
      const activeAnalyses: any[] = [];
      let maxSeverity: 'high' | 'medium' | 'low' = 'low';

      // Compare every drug pair
      for (let i = 0; i < sandboxDrugs.length; i++) {
        for (let j = i + 1; j < sandboxDrugs.length; j++) {
          const drug1 = sandboxDrugs[i].toLowerCase();
          const drug2 = sandboxDrugs[j].toLowerCase();

          // Search the matrix
          const match = INTERACTION_MATRIX.find(rule => {
            const ruleA = rule.drugA.toLowerCase();
            const ruleB = rule.drugB.toLowerCase();
            return (
              (drug1.includes(ruleA) && drug2.includes(ruleB)) ||
              (drug1.includes(ruleB) && drug2.includes(ruleA))
            );
          });

          if (match) {
            activeAnalyses.push(match);
            if (match.severity === 'high') maxSeverity = 'high';
            else if (match.severity === 'medium' && maxSeverity !== 'high') maxSeverity = 'medium';
          }
        }
      }

      setSandboxAnalysisResult({
        interactions: activeAnalyses,
        maxSeverity,
        overallSummary: activeAnalyses.length === 0 
          ? 'Clear clinical safety score. No potential drug-drug adverse interactions detected via current drug catalog indexes.' 
          : `CAUTION: Found ${activeAnalyses.length} potential interaction warning(s). Review dosage frequencies or consult prescribing physician.`,
        checkedCount: sandboxDrugs.length,
        timestamp: new Date().toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })
      });
      setIsAnalyzingSandbox(false);
    }, 1200);
  };

  // Populate Sandbox from a real active script
  const populateFromPrescription = (script: Prescription) => {
    const cleanNames = script.medications.map(m => {
      // Strips "(Antibiotic)" or other auxiliary details for easier matching
      return m.split('(')[0].trim();
    });
    setSandboxDrugs(cleanNames);
    setSandboxAnalysisResult(null);
  };

  // e-Claims pre-authorization simulator (Discovery GEMS style)
  const handleSimulateClaim = () => {
    if (!selectedScript) return;
    setIsSimulatingClaim(true);
    setClaimResponse(null);

    setTimeout(() => {
      const scheme = MEDICAL_SCHEMES.find(s => s.id === selectedSchemeId) || MEDICAL_SCHEMES[0];
      const isCash = scheme.id === 'cash-key';
      
      const rate = scheme.rate;
      const coverageAmount = parseFloat((selectedScript.amount * rate).toFixed(2));
      const coPayment = parseFloat((selectedScript.amount - coverageAmount).toFixed(2));
      
      const isChronic = selectedScript.category === 'Chronic';
      const isAntibiotic = selectedScript.category === 'Antibiotic';
      
      // Calculate random/realistic validation variables
      const icdCode = isChronic ? 'I10 (Essential Hypertension)' : isAntibiotic ? 'J03.9 (Acute Tonsillitis)' : 'K29.7 (Gastritis)';
      const claimsProb = isChronic ? 98 : isAntibiotic ? 92 : 84;
      
      setClaimResponse({
        schemeName: scheme.name,
        icd10Code: icdCode,
        preAuthStatus: isCash ? 'EXEMPT (CASHPAY)' : claimsProb > 90 ? 'PRE-APPROVED' : 'MANUAL AUDIT REQ',
        probability: claimsProb,
        schemeCoverPct: isCash ? 0 : rate * 100,
        amountCovered: coverageAmount,
        patientCoPay: coPayment,
        benefitPool: isChronic ? 'Chronic Disease Benefit (CDL)' : 'General Out-of-Hospital acute savings',
        activeRewardsVitality: isCash ? 0 : Math.round(100 * scheme.VitalityMultiplier),
        referenceId: `AUTH-${Math.floor(Math.random() * 900000) + 100000}`
      });
      setIsSimulatingClaim(false);
    }, 1000);
  };

  // Generic Swap Trigger - Updates the local client memory prescription state
  const handleGenericSwap = (scriptId: string, medicationIndex: number, originalMed: string) => {
    // Determine generic key
    const matchKey = Object.keys(MEDICATION_CATALOG).find(k => originalMed.toLowerCase().includes(k.toLowerCase())) || 'Default Generic Substitute';
    const mapping = MEDICATION_CATALOG[matchKey];

    const updated = prescriptions.map(p => {
      if (p.id === scriptId) {
        const medsCopy = [...p.medications];
        // Replace original with the generic alternative
        medsCopy[medicationIndex] = mapping.generic;
        
        // Dynamic price calculation change
        const difference = mapping.brandPrice - mapping.genericPrice;
        const newAmount = Math.max(50, p.amount - difference);
        
        return {
          ...p,
          medications: medsCopy,
          amount: newAmount,
          consultationNotes: (p.consultationNotes || '') + ` [AI Generic Substitution Swapped: ${mapping.generic}]`
        };
      }
      return p;
    });

    onUpdatePrescriptions(updated);
    
    // Auto-update if claims or interaction tab relies on this
    if (claimResponse) {
      setTimeout(() => handleSimulateClaim(), 100);
    }
  };

  // Cognitive AI chatbot handler
  const handleSendChatMessage = () => {
    if (!userInput.trim()) return;
    const userMsg = userInput.trim();
    const timeNow = new Date().toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' });

    setChatMessages(prev => [...prev, { sender: 'user', text: userMsg, time: timeNow }]);
    setUserInput('');
    setIsTyping(true);

    setTimeout(() => {
      let aiResponseText = `I have logged your clinical query: "${userMsg}". Here is the eMD expert pharmaceutical recommendation: \n\n`;
      const queryLower = userMsg.toLowerCase();

      if (queryLower.includes('icd') || queryLower.includes('code')) {
        aiResponseText += `• **ICD-10 Regulatory Compliance:** In South African medical schemes (e.g., Discovery Health, GEMS), all prescription claims must carry an accurate ICD-10 code to override rejected transactions. Essential hypertension uses **I10**, Bacterial Infections query acute tonsillitis **J03.9**, and Acute Bronchitis **J20.9**. Ensure the clinic EMR is synced to transmit these diagnostic tags directly to the pharmacy dispensing terminal.`;
      } else if (queryLower.includes('pregnancy') || queryLower.includes('pregnant') || queryLower.includes('safe')) {
        aiResponseText += `• **Pregnancy/Maternity Clinical Risk Assessment:** Many standard acute drugs pose safety exceptions. 
        - *Amoxicillin*: Generally considered safe (FDA Category B). 
        - *Ibuprofen (NSAID)*: Highly restricted in the third trimester (Category D) due to early closure of fetal ductus arteriosus. 
        - *Lisinopril (ACE Inhibitor)*: Strictly **Contraindicated** in pregnancy (FDA Category D/X) as it can cause fetal skull malformations, severe oligohydramnios, or neonatal kidney death. Immediate alternative: Methyldopa or Labetalol.`;
      } else if (queryLower.includes('saving') || queryLower.includes('generic') || queryLower.includes('cheap')) {
        aiResponseText += `• **Generic Substitution Laws:** Under Section 22F of the Medicines Control Amendment Act in South Africa, pharmacists are legally mandated to offer generic alternatives to patients unless explicitly indicated otherwise by a doctor on the script (written "No Substitution" or "NS"). Brand-generic swaps typically cut costs by 50% to 75% without compromising physiological bioavailability.`;
      } else if (queryLower.includes('unisolve') || queryLower.includes('emd') || queryLower.includes('stock')) {
        aiResponseText += `• **Unisolve & eMD Clinical ERP Sync:** Ensure your physical pharmacy inventory registers use the synchronized API gateway. Once a script is finalized inside the citizen EMR, a real-time MQTT trigger notifies the local store's dispensing engine, reserving prescription boxes automatically and reserving the split-account FastPay checkout commission ledger.`;
      } else if (queryLower.includes('dosage') || queryLower.includes('kid') || queryLower.includes('child')) {
        aiResponseText += `• **Pediatric Dosing Safeguards:** Children do not have linear adult dosage requirements. Dosing must always track mg/kg body weight ratios (e.g. Paracetamol is 10-15mg/kg every 4-6 hours max). eMD triggers automatic warning limits if daily pediatric paracetamol volume exceeds 75mg/kg to avoid hepatic toxicity.`;
      } else {
        aiResponseText += `Under the integrated **Discovery Medical Scheme and Unisolve Electronic Health Ledger**, this script is currently structured under safe parameters. 
        - **Compliance rating:** A+ (Highly continuous)
        - **Suggested workflow:** Run the "e-Claims Pre-Authorization Plan" to review co-payment thresholds, or utilize the biological equivalent substitution tool to optimize costs instantly by up to 60%.`;
      }

      setChatMessages(prev => [...prev, { sender: 'ai', text: aiResponseText, time: timeNow }]);
      setIsTyping(false);
    }, 1500);
  };

  return (
    <div id="pharmacy-ai-suite-container" className="bg-slate-900 border border-slate-800 text-slate-100 rounded-3xl p-6 shadow-xl space-y-6">
      
      {/* HEADER SECTION METADATA */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-2xl animate-pulse">
              <Pill className="w-5 h-5 text-indigo-400" />
            </span>
            <h3 className="text-base font-black uppercase tracking-wider text-white">
              Azania Smart Pharmacy AI Suite
            </h3>
            <span className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest">
              Unisolve & eMD v3.5 On Steroids
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Real-time drug interactions, Discovery Health benefit pre-authorizer, generic bio-equivalent substitutes, and compliancy engines.
          </p>
        </div>
        
        {/* Prescription Select Dropdown */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <span className="text-[10px] font-bold text-slate-400 whitespace-nowrap">Active Script:</span>
          {prescriptions.length === 0 ? (
            <span className="text-xs text-rose-450 italic font-bold">No synchronization matches found</span>
          ) : (
            <select
              value={selectedScriptId}
              onChange={(e) => {
                setSelectedScriptId(e.target.value);
                setClaimResponse(null);
              }}
              className="bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-extrabold w-full md:w-48 capitalize"
            >
              {prescriptions.map(p => (
                <option key={p.id} value={p.id}>
                  {p.id} ({p.patientName.split(' ')[0]})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* CORE NAVIGATION TABS */}
      <div className="flex flex-wrap gap-1.5 bg-slate-950/60 p-1.5 rounded-2xl border border-slate-800/80">
        <button
          onClick={() => setActiveTab('interactions')}
          className={`flex-1 min-w-[120px] py-2 px-3 rounded-xl text-[10px] font-extrabold uppercase tracking-wider text-center transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'interactions' 
              ? 'bg-slate-800 text-white shadow-md border border-slate-700' 
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          eMD Safety Sandbox
        </button>

        <button
          onClick={() => setActiveTab('claims')}
          className={`flex-1 min-w-[120px] py-2 px-3 rounded-xl text-[10px] font-extrabold uppercase tracking-wider text-center transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'claims' 
              ? 'bg-slate-800 text-white shadow-md border border-slate-700' 
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          Discovery Pre-Auth
        </button>

        <button
          onClick={() => setActiveTab('substitutes')}
          className={`flex-1 min-w-[120px] py-2 px-3 rounded-xl text-[10px] font-extrabold uppercase tracking-wider text-center transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'substitutes' 
              ? 'bg-slate-800 text-white shadow-md border border-slate-700' 
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
          }`}
        >
          <ArrowRightLeft className="w-3.5 h-3.5" />
          Netcare Saving Hub
        </button>

        <button
          onClick={() => setActiveTab('compliance')}
          className={`flex-1 min-w-[120px] py-2 px-3 rounded-xl text-[10px] font-extrabold uppercase tracking-wider text-center transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'compliance' 
              ? 'bg-slate-800 text-white shadow-md border border-slate-700' 
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          Compliance Reminders
        </button>

        <button
          onClick={() => setActiveTab('advisor')}
          className={`flex-1 min-w-[120px] py-2 px-3 rounded-xl text-[10px] font-extrabold uppercase tracking-wider text-center transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'advisor' 
              ? 'bg-slate-800 text-white shadow-md border border-slate-700' 
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5 animate-pulse" />
          eMD Clinical AI Advisor
        </button>

        <button
          onClick={() => setActiveTab('inventory')}
          className={`flex-1 min-w-[120px] py-2 px-3 rounded-xl text-[10px] font-extrabold uppercase tracking-wider text-center transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'inventory' 
              ? 'bg-slate-800 text-white shadow-md border border-slate-700' 
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
          Inventory Alerts
          {inventory.filter(i => i.stock <= i.minThreshold).length > 0 && (
            <span className="ml-1 px-1.5 py-0.2 bg-rose-600 text-white font-mono text-[8px] rounded-full animate-bounce">
              {inventory.filter(i => i.stock <= i.minThreshold).length}
            </span>
          )}
        </button>
      </div>

      {/* DYNAMIC PRESCRIPTION LOW STOCK ALERT BANNER */}
      {lowStockPrescribedItems.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="bg-rose-500/10 border border-rose-500/25 p-4 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
        >
          <div className="flex items-start gap-3">
            <span className="p-2 bg-rose-500/15 border border-rose-500/30 text-rose-400 rounded-xl mt-0.5 animate-pulse">
              <AlertTriangle className="w-4 h-4 text-rose-400" />
            </span>
            <div>
              <span className="text-[9px] font-black uppercase text-rose-400 tracking-wider block">Critical Active Prescription stockout warning</span>
              <p className="text-xs font-bold text-white leading-relaxed">
                Active selected script ({selectedScript?.id}) requires medications that are critically low in stock:
              </p>
              <div className="flex flex-wrap gap-2 mt-1.5">
                {lowStockPrescribedItems.map((item, idx) => (
                  <span key={idx} className="bg-slate-950/80 border border-rose-500/20 px-2 py-0.5 rounded text-[10px] font-mono text-rose-350">
                    {item.name}: <strong className="text-white">{item.stock}</strong> (Min: {item.minThreshold})
                  </span>
                ))}
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              // Restock all low items in the prescription
              setInventory(prev => prev.map(inv => {
                const match = lowStockPrescribedItems.find(low => low.id === inv.id);
                if (match) {
                  return { ...inv, stock: inv.stock + 50 };
                }
                return inv;
              }));
            }}
            className="w-full sm:w-auto px-3 py-1.5 bg-rose-600 hover:bg-rose-550 text-white font-extrabold text-[9px] uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-md"
          >
            Instant Restock Script Items (+50)
          </button>
        </motion.div>
      )}

      {/* RENDERED CONTENT VIEWS */}
      <div className="bg-slate-950/30 rounded-2xl border border-slate-800 p-5 min-h-[300px] flex flex-col justify-between">
        
        {/* TAB 1: eMD DRUG INTERACTION SAFETY SANDBOX */}
        {activeTab === 'interactions' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3 flex-wrap gap-2">
              <div className="space-y-0.5">
                <h4 className="text-xs font-black uppercase text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  eMD Clinical Safety Sandbox
                </h4>
                <p className="text-[10px] text-slate-400">
                  Add chemical substances to analyze cross-synergies, physiological contraindications, and organ stress warnings.
                </p>
              </div>
              
              {selectedScript && (
                <button
                  onClick={() => populateFromPrescription(selectedScript)}
                  className="px-2.5 py-1 bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500/20 text-indigo-300 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer"
                >
                  Load Selected Script ({selectedScript.id})
                </button>
              )}
            </div>

            {/* Sandbox input */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-1 space-y-3 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
                <label className="text-[9px] font-black uppercase text-slate-400 tracking-wider block">Add Substance to Sandbox</label>
                
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSandboxDrug}
                    onChange={(e) => setNewSandboxDrug(e.target.value)}
                    placeholder="e.g. Sildenafil, Aspirin, Warfarin"
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-indigo-500 font-semibold"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddSandboxDrug(newSandboxDrug);
                    }}
                  />
                  <button
                    onClick={() => handleAddSandboxDrug(newSandboxDrug)}
                    className="p-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1.5 pt-2">
                  <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block">Active Substances Check-list ({sandboxDrugs.length})</span>
                  {sandboxDrugs.length === 0 ? (
                    <p className="text-[10px] text-slate-500 italic">No drugs in sandbox. Add manually or load from an active medical script above.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1 max-h-36 overflow-y-auto pr-1">
                      {sandboxDrugs.map((d, idx) => (
                        <div key={idx} className="bg-slate-800 border border-slate-700/80 rounded-md px-2 py-0.5 flex items-center gap-1.5">
                          <span className="text-[10px] text-indigo-300 font-bold">{d}</span>
                          <button 
                            onClick={() => setSandboxDrugs(prev => prev.filter((_, i) => i !== idx))}
                            className="text-slate-500 hover:text-rose-400 transition-colors"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {sandboxDrugs.length > 0 && (
                  <button
                    onClick={runSandboxSafetyCheck}
                    disabled={isAnalyzingSandbox}
                    className="w-full mt-2 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[10px] rounded-xl transition-all cursor-pointer disabled:opacity-50 uppercase tracking-wider flex items-center justify-center gap-1.5"
                  >
                    <Activity className={`w-3.5 h-3.5 ${isAnalyzingSandbox ? 'animate-spin' : ''}`} />
                    {isAnalyzingSandbox ? 'AI Audit Diagnostic Running...' : 'Execute Safety Synthesis'}
                  </button>
                )}
              </div>

              {/* Sandbox output results */}
              <div className="md:col-span-2 bg-slate-900/40 p-5 rounded-xl border border-slate-800/60 min-h-[160px] flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider block">Unisolve Clinical Diagnostic Output Code</span>
                    {sandboxAnalysisResult && (
                      <span className="text-[8px] text-slate-500 font-bold">Checked at {sandboxAnalysisResult.timestamp}</span>
                    )}
                  </div>

                  <AnimatePresence mode="wait">
                    {sandboxAnalysisResult ? (
                      <motion.div 
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="space-y-3"
                      >
                        {/* Overall Warning Banner */}
                        <div className={`p-3 rounded-lg flex items-start gap-2.5 border ${
                          sandboxAnalysisResult.maxSeverity === 'high' 
                            ? 'bg-rose-500/10 border-rose-500/30 text-rose-350' 
                            : sandboxAnalysisResult.maxSeverity === 'medium' 
                            ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' 
                            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-350'
                        }`}>
                          <AlertTriangle className={`w-4 animate-bounce h-4 shrink-0 mt-0.5 ${
                            sandboxAnalysisResult.maxSeverity === 'high' ? 'text-rose-500' : sandboxAnalysisResult.maxSeverity === 'medium' ? 'text-amber-500' : 'text-emerald-500'
                          }`} />
                          <div>
                            <span className="text-[9px] font-black uppercase tracking-widest block">
                              Diagnostic Status: Severity {sandboxAnalysisResult.maxSeverity}
                            </span>
                            <p className="text-xs font-bold leading-relaxed">{sandboxAnalysisResult.overallSummary}</p>
                          </div>
                        </div>

                        {/* List of active warnings */}
                        {sandboxAnalysisResult.interactions.length > 0 && (
                          <div className="space-y-2">
                            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block">Detailed Inter-Chemical Pathophysiology:</span>
                            {sandboxAnalysisResult.interactions.map((warn: any, idx: number) => (
                              <div key={idx} className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-extrabold text-white">{warn.drugA}</span>
                                  <span className="text-slate-500 text-xs">↔</span>
                                  <span className="text-[10px] font-extrabold text-white">{warn.drugB}</span>
                                </div>
                                <p className="text-[11px] font-bold text-rose-400">{warn.message}</p>
                                <p className="text-[10px] text-slate-400 italic">Bio-mechanism: {warn.mechanism}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Standard Compliance details if no warnings */}
                        {sandboxAnalysisResult.interactions.length === 0 && (
                          <div className="space-y-2 text-slate-450 text-xs leading-relaxed p-4 border border-dashed border-slate-800 rounded-lg bg-slate-950/20">
                            <p className="flex items-center gap-1.5 text-emerald-400 font-extrabold text-[11px]">
                              <CheckCircle2 className="w-3.5 h-3.5" /> High-Fidelity Substance Clearance Approved
                            </p>
                            <p>No major contraindications identified between the active products listed above. Under GEMS/Discovery standard protocols, this sequence can be co-dispensed safely. Patients should continually adhere to recommended food-intake guidelines to bypass minor gastrointestinal reactions.</p>
                          </div>
                        )}
                      </motion.div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-6 text-center space-y-2">
                        <Activity className="w-8 h-8 text-indigo-500/40 animate-pulse" />
                        <p className="text-xs text-slate-400">Add materials like <strong>Sildenafil</strong> & <strong>Nitrates</strong> or <strong>Aspirin</strong> & <strong>Warfarin</strong> into the selector, then click analyze to simulate the advanced pharmaceutical advisory model.</p>
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DISCOVERY/GEMS MEDICAL AID PRE-AUTHORIZATION SCHEME */}
        {activeTab === 'claims' && (
          <div className="space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <h4 className="text-xs font-black uppercase text-white flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-400" />
                Discovery Health & GEMS Pre-Authorization e-Claims Monitor
              </h4>
              <p className="text-[10px] text-slate-400">
                Predict claims approval probabilities, calculate chronic disease list (CDL) coverage, and evaluate digital co-payments.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              
              {/* Left Selector Form */}
              <div className="bg-slate-900/60 p-4 border border-slate-800 rounded-xl space-y-4">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Claims Configuration</span>
                
                {/* Scheme Selector */}
                <div className="space-y-1.5">
                  <label className="text-[8px] font-black uppercase text-slate-500 block">Select Medical Scheme Option</label>
                  <select
                    value={selectedSchemeId}
                    onChange={(e) => {
                      setSelectedSchemeId(e.target.value);
                      setClaimResponse(null);
                    }}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-500 font-extrabold"
                  >
                    {MEDICAL_SCHEMES.map(scheme => (
                      <option key={scheme.id} value={scheme.id}>{scheme.name}</option>
                    ))}
                  </select>
                </div>

                {/* Patient / Script overview */}
                {selectedScript ? (
                  <div className="p-3 bg-slate-950 border border-slate-805 rounded-xl space-y-1">
                    <div className="flex justify-between text-[10px] font-bold">
                      <span className="text-slate-400">Script ID</span>
                      <span className="font-mono text-indigo-400">{selectedScript.id}</span>
                    </div>
                    <div className="flex justify-between text-[10px] font-bold">
                      <span className="text-slate-400">Total Price</span>
                      <span className="text-white">R{selectedScript.amount.toFixed(2)}</span>
                    </div>
                    <span className="text-[8px] font-extrabold bg-slate-830 text-indigo-300 px-1.5 py-0.2 rounded uppercase block text-center mt-1.5">
                      Category Match: {selectedScript.category || 'Not specified'}
                    </span>
                  </div>
                ) : (
                  <div className="p-3 bg-slate-955 border border-dashed border-slate-800 text-center rounded-xl text-xs text-rose-300 italic font-bold">
                    No active script selected.
                  </div>
                )}

                <button
                  onClick={handleSimulateClaim}
                  disabled={isSimulatingClaim || !selectedScript}
                  className="w-full py-2 bg-amber-600 hover:bg-amber-500 text-white font-extrabold text-[10px] rounded-xl transition-all cursor-pointer disabled:opacity-50 uppercase tracking-widest flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSimulatingClaim ? 'animate-spin' : ''}`} />
                  {isSimulatingClaim ? 'Pre-Auth Sync Running...' : 'Verify Scheme e-Claims Benefit'}
                </button>
              </div>

              {/* Right Claims Analysis Dashboard */}
              <div className="md:col-span-2 bg-slate-900/30 p-4 border border-slate-850 rounded-xl min-h-[220px]">
                
                <AnimatePresence mode="wait">
                  {claimResponse ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className="space-y-4"
                    >
                      {/* Top status card */}
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-900 p-3 rounded-xl border border-slate-800">
                        <div>
                          <span className="text-[8px] font-black uppercase text-slate-400 block tracking-widest">Pre-Auth Reference code</span>
                          <span className="text-xs font-black text-indigo-400 font-mono">{claimResponse.referenceId}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`text-[9px] font-black px-2 py-0.7 border rounded-lg ${
                            claimResponse.preAuthStatus === 'PRE-APPROVED' 
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                              : 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300'
                          }`}>
                            {claimResponse.preAuthStatus}
                          </span>
                          <span className="text-xs font-black text-white">{claimResponse.probability}% Approval Prob.</span>
                        </div>
                      </div>

                      {/* Financial Splitting breakdown */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-1">
                          <span className="text-[9px] font-black uppercase text-slate-500 block">Scheme Tariff Breakdown</span>
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-slate-400">Scheme Covered Portion ({claimResponse.schemeCoverPct}%)</span>
                            <span className="text-sm font-extrabold text-emerald-400">R{claimResponse.amountCovered.toFixed(2)}</span>
                          </div>
                          <p className="text-[9px] text-slate-500">Funded from: {claimResponse.benefitPool}</p>
                        </div>

                        <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-1">
                          <span className="text-[9px] font-black uppercase text-slate-500 block">Out of pocket Co-payment</span>
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-slate-400">Patient Due Copay</span>
                            <span className="text-sm font-extrabold text-amber-500">R{claimResponse.patientCoPay.toFixed(2)}</span>
                          </div>
                          <p className="text-[9px] text-slate-500">Immediate cash settlement required.</p>
                        </div>
                      </div>

                      {/* Vitality compliance bonuses */}
                      {claimResponse.activeRewardsVitality > 0 && (
                        <div className="p-3 bg-indigo-505/10 border border-indigo-500/20 rounded-xl flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Award className="w-5 h-5 text-indigo-400 animate-pulse" />
                            <div>
                              <span className="text-[9px] font-black uppercase text-indigo-300 block">Discovery Active Rewards points</span>
                              <p className="text-xs font-bold text-white">Earn +{claimResponse.activeRewardsVitality} Vitality compliance points for adhering to electronic scripts!</p>
                            </div>
                          </div>
                          <span className="text-[9px] font-black bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 px-1.5 py-0.5 rounded uppercase">Vitality Boost</span>
                        </div>
                      )}

                      {/* Mini breakdown chart */}
                      <div className="pt-2">
                        <span className="text-[9px] font-black uppercase text-slate-500 block mb-1">Visual split payment analysis (R ZAR)</span>
                        <div className="h-4 bg-slate-900 rounded-full overflow-hidden flex">
                          {claimResponse.amountCovered > 0 && (
                            <div 
                              style={{ width: `${claimResponse.schemeCoverPct}%` }} 
                              className="bg-emerald-500 h-full flex items-center justify-center text-[8px] font-black text-slate-950 uppercase"
                              title={`Scheme covers R${claimResponse.amountCovered}`}
                            >
                              Scheme Port: {claimResponse.schemeCoverPct}%
                            </div>
                          )}
                          {claimResponse.patientCoPay > 0 && (
                            <div 
                              style={{ width: `${100 - claimResponse.schemeCoverPct}%` }} 
                              className="bg-amber-500 h-full flex items-center justify-center text-[8px] font-black text-slate-950 uppercase"
                              title={`Patient copay R${claimResponse.patientCoPay}`}
                            >
                              Copay: {Math.round(100 - claimResponse.schemeCoverPct)}%
                            </div>
                          )}
                        </div>
                      </div>

                    </motion.div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-center py-5 space-y-1.5">
                      <Zap className="w-8 h-8 text-amber-500/40 animate-pulse" />
                      <p className="text-xs text-slate-400">Click Verification above to test instant Discovery medical aid rules engine compliance audits.</p>
                    </div>
                  )}
                </AnimatePresence>

              </div>

            </div>
          </div>
        )}

        {/* TAB 3: NETCARE BIO-EQUIVALENT GENERIC SUBSTITUTE SAVING OPTIMIZER */}
        {activeTab === 'substitutes' && (
          <div className="space-y-4">
            <div className="border-b border-slate-800 pb-3 flex justify-between items-center flex-wrap gap-2">
              <div className="space-y-0.5">
                <h4 className="text-xs font-black uppercase text-white flex items-center gap-1.5">
                  <ArrowRightLeft className="w-4 h-4 text-indigo-400" />
                  Netcare Generic Substitute & Claims Cost-Optimizer
                </h4>
                <p className="text-[10px] text-slate-400">
                  Reduce medical aid out-of-pocket spend and chronic limits depletion by swapping prescription brand names to bio-equivalent generics.
                </p>
              </div>
            </div>

            {selectedScript ? (
              <div className="space-y-3">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Diagnosed Medications Substitution Advisor:</span>
                
                <div className="grid grid-cols-1 gap-3">
                  {selectedScript.medications.map((med, index) => {
                    // Match catalogs
                    const matchKey = Object.keys(MEDICATION_CATALOG).find(k => med.toLowerCase().includes(k.toLowerCase()));
                    const substitute = matchKey ? MEDICATION_CATALOG[matchKey] : null;
                    const isGenericAlready = med.toLowerCase().includes('generic') || (substitute && med.toLowerCase().includes(substitute.generic.split(' ')[0].toLowerCase()));

                    return (
                      <div key={index} className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="p-1.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-lg">
                              <Pill className="w-4 h-4" />
                            </span>
                            <div>
                              <span className="text-[10px] font-black text-slate-400 uppercase block">Prescribed Item #{index + 1}</span>
                              <span className="text-xs font-black text-white">{med}</span>
                            </div>
                          </div>
                          
                          {substitute && (
                            <p className="text-[9px] text-slate-500 italic mt-0.5">
                              Indicated for: {substitute.indication}
                            </p>
                          )}
                        </div>

                        {substitute && !isGenericAlready ? (
                          <div className="flex flex-col sm:items-end gap-1.5 w-full sm:w-auto mt-2 sm:mt-0">
                            <div className="bg-emerald-500/10 border border-emerald-500/20 p-2 rounded-xl text-xs space-y-0.5 text-emerald-400 font-extrabold flex items-center gap-3">
                              <div>
                                <span className="text-[8px] uppercase tracking-wider block text-slate-400">Generic Substitute Alternative</span>
                                <span className="text-[11px] text-white font-extrabold">{substitute.generic}</span>
                              </div>
                              <div className="text-right whitespace-nowrap">
                                <span className="text-[11px] text-emerald-400 block font-bold">Save {substitute.savingPct}% co-pay</span>
                                <span className="text-[9px] text-slate-400 block font-normal">R{substitute.genericPrice} instead of R{substitute.brandPrice}</span>
                              </div>
                            </div>
                            
                            <button
                              onClick={() => handleGenericSwap(selectedScript.id, index, med)}
                              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-[10px] uppercase rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                            >
                              <RefreshCw className="w-3.5 h-3.5 animate-spin-slow" />
                              Swap to Bio-Equivalent generic
                            </button>
                          </div>
                        ) : (
                          <div className="p-2 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-[9px] font-black rounded-lg uppercase tracking-widest leading-relaxed">
                            ✓ Optimized: Generic Substitute applied
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center border border-dashed border-slate-800 rounded-xl">
                <p className="text-xs text-slate-450">No synchronization link found. Create an active prescription to test cost optimizations.</p>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: ADVANCED DRUG REMINDER SCHEDULER & HEART-HANDSHAKE ENGINE */}
        {activeTab === 'compliance' && (
          <div className="space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <h4 className="text-xs font-black uppercase text-white flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-purple-400" />
                Azania Health Adherence Compliance Reminder Engine
              </h4>
              <p className="text-[10px] text-slate-400">
                Auto-generate compliant, patient-centric reminder alerts synchronized with daily biological cycle structures.
              </p>
            </div>

            {selectedScript ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  
                  {/* Compliance Streak Tracker */}
                  <div className="bg-slate-900/65 p-4 border border-slate-800 rounded-xl space-y-3 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Adherence Performance Profile</span>
                      <div className="flex items-center gap-2">
                        <Award className="w-5 h-5 text-indigo-400" />
                        <span className="text-xs font-black text-white capitalize">{selectedScript.patientName}</span>
                      </div>
                      <div className="pt-2 flex justify-between items-center text-xs">
                        <span className="text-slate-400 font-bold">Compliance Status</span>
                        <span className="text-emerald-400 font-extrabold">94.8% Excellent</span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-400 font-bold">Current Streak</span>
                        <span className="text-indigo-400 font-extrabold">24 Days Continuous</span>
                      </div>
                    </div>

                    <div className="pt-2">
                      <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden">
                        <div className="bg-indigo-500 h-full w-[94.8%]" />
                      </div>
                      <span className="text-[8px] text-slate-500 block text-right mt-1">Goal target: 95% threshold</span>
                    </div>
                  </div>

                  {/* Generated Morning-Noon-Night Schedule */}
                  <div className="md:col-span-2 space-y-3 bg-slate-900/40 p-4 border border-slate-800 rounded-xl">
                    <span className="text-[9px] font-black text-indigo-300 uppercase block tracking-wider">Auto-Compiled eMD Biological Daily Dosing Chart</span>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-850 space-y-1">
                        <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-wider text-amber-400 border-b border-slate-800 pb-1.5">
                          <span>🌅 Morning (07:00)</span>
                          <span className="animate-pulse">Active</span>
                        </div>
                        <p className="text-[10px] font-extrabold text-white mt-1">Amoxicillin 500mg (Antibiotic)</p>
                        <p className="text-[8px] text-slate-400 leading-snug">Take with breakfast (complete course)</p>
                      </div>

                      <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-850 space-y-1">
                        <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-wider text-rose-400 border-b border-slate-800 pb-1.5">
                          <span>☀️ Midday (13:00)</span>
                          <span className="text-slate-500">Standby</span>
                        </div>
                        <p className="text-[10px] font-extrabold text-white mt-1">Paracetamol 500mg</p>
                        <p className="text-[8px] text-slate-400 leading-snug">Take only if experiencing acute physical pain</p>
                      </div>

                      <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-850 space-y-1">
                        <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-wider text-indigo-400 border-b border-slate-800 pb-1.5">
                          <span>🌃 Night (21:00)</span>
                          <span className="text-indigo-400 font-bold">Standby</span>
                        </div>
                        <p className="text-[10px] font-extrabold text-white mt-1">Lisinopril 10mg</p>
                        <p className="text-[8px] text-slate-400 leading-snug">Take immediately before bedtime routine</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => alert(`Synchronized compliance reminder schedule successfully to Azania Citizen Health calendar for ${selectedScript.patientName}!`)}
                      className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-[10px] uppercase rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      Publish Compliance Calendar Alerts
                    </button>
                  </div>

                </div>
              </div>
            ) : (
              <div className="p-6 text-center border border-dashed border-slate-800 rounded-xl text-slate-400">
                Create a synchronized prescription EMR record to configure reminder schedulers.
              </div>
            )}
          </div>
        )}

        {/* TAB 5: eMD DEEP COGNITIVE AI PHARMACEUTICAL CHATBOT */}
        {activeTab === 'advisor' && (
          <div className="space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <h4 className="text-xs font-black uppercase text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-400 animate-spin-slow" />
                eMD Expert pharmaceutical AI Assistant
              </h4>
              <p className="text-[10px] text-slate-400">
                Interactive smart counseling on South African pharmacy rules, drug exceptions, medical scheme co-payment laws, and general pediatric dosing safety index.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              
              {/* Left quick suggestions trigger list */}
              <div className="md:col-span-1 space-y-2">
                <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block mb-2">Preformed Expert Prompts</span>
                {[
                  { text: "Is Lisinopril 10mg safe during pregnancy?", label: "Pregnancy Safety check" },
                  { text: "Provide ICD-10 regulatory billing compliance codes.", label: "ICD-10 Schemes regulations" },
                  { text: "Explain Section 22F generic pharmaceutical substitution law.", label: "South African Substitutes Law" },
                  { text: "Show Pediatric dosing safeguards metrics rules.", label: "Pediatric Dose Warnings" }
                ].map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setUserInput(item.text);
                    }}
                    className="w-full text-left p-2 bg-slate-900 border border-slate-850 hover:bg-slate-800 hover:border-slate-700 rounded-lg text-[10px] font-bold text-slate-300 transition-all cursor-pointer flex justify-between items-center group gap-2"
                  >
                    <span>{item.label}</span>
                    <Plus className="w-3 h-3 text-slate-500 group-hover:text-indigo-400 transition-colors" />
                  </button>
                ))}
              </div>

              {/* Chat thread box */}
              <div className="md:col-span-3 bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between h-[300px]">
                {/* Messages scroll content */}
                <div className="flex-1 overflow-y-auto space-y-3 mb-3 pr-1 text-xs">
                  {chatMessages.map((msg, idx) => (
                    <div key={idx} className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                      <div className={`p-3 max-w-[85%] rounded-2xl ${
                        msg.sender === 'user' 
                          ? 'bg-indigo-600 text-white rounded-tr-none' 
                          : 'bg-slate-950/70 text-slate-200 border border-slate-800 rounded-tl-none'
                      }`}>
                        <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                      </div>
                      <span className="text-[8px] text-slate-550 mt-1 font-mono">{msg.time}</span>
                    </div>
                  ))}

                  {/* Typings */}
                  {isTyping && (
                    <div className="flex items-center gap-1 text-slate-500 italic text-[10px]">
                      <span className="p-1 bg-indigo-500/15 text-indigo-400 rounded-md">eMD AI Expert Advisor is thinking...</span>
                    </div>
                  )}
                </div>

                {/* Input form */}
                <div className="flex gap-2 border-t border-slate-800 pt-3">
                  <input
                    type="text"
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    placeholder="Type pharmaceutical query (e.g. pregnancy, pediatric, ICD-10, substitution)..."
                    className="flex-1 bg-slate-950 border border-slate-800 text-xs rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSendChatMessage();
                    }}
                  />
                  <button
                    onClick={handleSendChatMessage}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-505 text-white text-[10px] uppercase font-black tracking-wider rounded-xl transition-all cursor-pointer"
                  >
                    Send Query
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* TAB 6: LIVE INVENTORY ALERTS & TRACKING ENGINE */}
        {activeTab === 'inventory' && (
          <div id="inventory-alerts-tab" className="space-y-4">
            <div className="border-b border-slate-800 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h4 className="text-xs font-black uppercase text-white flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-500 animate-pulse" />
                  Live Pharmacy Inventory & Compliance Alerts
                </h4>
                <p className="text-[10px] text-slate-400 font-sans">
                  Real-time stock level auditor. Items dropping under critical thresholds flag automatic restocking orders.
                </p>
              </div>

              {/* Add New Stock Item form triggering popup or inline inputs */}
              <button
                type="button"
                onClick={() => {
                  const name = prompt("Enter medication name:");
                  if (!name) return;
                  const stockStr = prompt("Enter current stock count:", "50");
                  const minStr = prompt("Enter alert threshold stock count:", "20");
                  const cat = prompt("Enter therapeutic category:", "Acute");
                  const loc = prompt("Enter shelf location:", "Shelf A1");
                  
                  const stock = parseInt(stockStr || "50", 10);
                  const minThreshold = parseInt(minStr || "20", 10);
                  if (isNaN(stock) || isNaN(minThreshold)) {
                    alert("Invalid numeric entries.");
                    return;
                  }

                  const newItem: InventoryItem = {
                    id: 'INV-' + (inventory.length + 1).toString().padStart(3, '0'),
                    name,
                    stock,
                    minThreshold,
                    category: cat || 'General',
                    location: loc || 'Unassigned'
                  };

                  setInventory(prev => [...prev, newItem]);
                }}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-[9px] uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Enroll New Medication
              </button>
            </div>

            {/* Bento Grid Summary Card Statistics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-900/60 p-3.5 border border-slate-800 rounded-2xl flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block font-sans">Monitored Catalog</span>
                  <span className="text-xl font-black text-white">{inventory.length}</span>
                  <span className="text-[8px] text-indigo-400 block font-bold font-mono">Synchronized in local memory</span>
                </div>
                <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
                  <Pill className="w-5 h-5" />
                </div>
              </div>

              <div className={`p-3.5 border rounded-2xl flex items-center justify-between transition-colors ${
                inventory.filter(i => i.stock <= i.minThreshold).length > 0
                  ? 'bg-rose-500/10 border-rose-500/20'
                  : 'bg-emerald-500/10 border-emerald-500/20'
              }`}>
                <div className="space-y-0.5">
                  <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block font-sans">Critically Low Stock</span>
                  <span className={`text-xl font-black ${
                    inventory.filter(i => i.stock <= i.minThreshold).length > 0 ? 'text-rose-400' : 'text-emerald-400'
                  }`}>
                    {inventory.filter(i => i.stock <= i.minThreshold).length}
                  </span>
                  <span className="text-[8px] text-slate-400 block font-normal">Requires immediate reorder</span>
                </div>
                <div className={`p-2.5 rounded-xl ${
                  inventory.filter(i => i.stock <= i.minThreshold).length > 0
                    ? 'bg-rose-500/25 border border-rose-500/30 text-rose-400'
                    : 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-400'
                }`}>
                  <AlertTriangle className={`w-5 h-5 ${inventory.filter(i => i.stock <= i.minThreshold).length > 0 ? 'animate-bounce' : ''}`} />
                </div>
              </div>

              <div className="bg-slate-900/60 p-3.5 border border-slate-800 rounded-2xl flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block font-sans">Safe Stocks (Optimal Level)</span>
                  <span className="text-xl font-black text-emerald-450">
                    {inventory.filter(i => i.stock > i.minThreshold).length}
                  </span>
                  <span className="text-[8px] text-slate-400 block font-sans font-normal">Secure dispensing parameters</span>
                </div>
                <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>
            </div>

            {/* Inventory table control filters */}
            <div className="space-y-3">
              <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 bg-slate-950/40 p-3 rounded-xl border border-slate-800">
                <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Live Store Ledger Stocks</span>
                  <div className="flex items-center gap-1 bg-slate-900 border border-slate-800/80 rounded-lg p-0.5 text-[10px] shrink-0">
                    <button
                      type="button"
                      onClick={() => setInventorySort('critical')}
                      className={`px-2.5 py-1 rounded-md transition-all font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer ${
                        inventorySort === 'critical' 
                          ? 'bg-rose-500/15 text-rose-400 border border-rose-500/20' 
                          : 'text-slate-500 hover:text-slate-200 border border-transparent'
                      }`}
                    >
                      🚨 Most Critical
                    </button>
                    <button
                      type="button"
                      onClick={() => setInventorySort('alphabetical')}
                      className={`px-2.5 py-1 rounded-md transition-all font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer ${
                        inventorySort === 'alphabetical' 
                          ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/20' 
                          : 'text-slate-500 hover:text-slate-200 border border-transparent'
                      }`}
                    >
                      🔤 Alphabetical
                    </button>
                  </div>
                </div>
                
                {/* Micro search filter */}
                <div className="flex items-center gap-2 text-xs w-full lg:w-auto">
                  <span className="text-slate-500 font-bold text-[10px] uppercase shrink-0">Direct Lookup:</span>
                  <input
                    type="text"
                    placeholder="Search medicines..."
                    id="inventory-search-input"
                    className="bg-slate-900 border border-slate-800 text-white rounded-lg px-2.5 py-1 text-[11px] focus:outline-none focus:ring-1 focus:ring-indigo-500 w-full lg:w-48 font-semibold"
                    onChange={(e) => {
                      (window as any)._inventorySearch = e.target.value;
                      setInventory([...inventory]); // Trigger re-render
                    }}
                  />
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-800 rounded-2xl">
                <table className="w-full text-left text-xs text-slate-300 border-collapse font-sans">
                  <thead>
                    <tr className="bg-slate-900/80 border-b border-slate-800 text-[9px] font-black uppercase text-slate-500 tracking-wider">
                      <th className="p-3 font-sans">ID</th>
                      <th className="p-3 font-sans">Medication Name</th>
                      <th className="p-3 font-sans">Class</th>
                      <th className="p-3 font-sans">Location</th>
                      <th className="p-3 text-center font-sans">Remaining Stock</th>
                      <th className="p-3 font-sans">Alert Status</th>
                      <th className="p-3 text-right font-sans">Ledger Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 font-sans">
                    {inventory
                      .filter(item => {
                        const search = ((window as any)._inventorySearch || '').toLowerCase();
                        return item.name.toLowerCase().includes(search) || item.id.toLowerCase().includes(search) || item.category.toLowerCase().includes(search);
                      })
                      .sort((a, b) => {
                        if (inventorySort === 'critical') {
                          const deficitA = a.minThreshold - a.stock;
                          const deficitB = b.minThreshold - b.stock;
                          if (deficitB !== deficitA) {
                            return deficitB - deficitA;
                          }
                          return a.stock - b.stock;
                        } else {
                          return a.name.localeCompare(b.name);
                        }
                      })
                      .map((item) => {
                        const isLow = item.stock <= item.minThreshold;
                        return (
                          <tr key={item.id} className="hover:bg-slate-900/30 transition-all">
                            <td className="p-3 font-mono text-[10px] text-slate-500 font-bold">{item.id}</td>
                            <td className="p-3">
                              <div className="font-extrabold text-white text-[11px] font-sans">{item.name}</div>
                            </td>
                            <td className="p-3">
                              <span className="px-1.5 py-0.5 bg-slate-800 text-[9px] text-slate-300 rounded uppercase font-black font-sans">
                                {item.category}
                              </span>
                            </td>
                            <td className="p-3 text-[10px] text-slate-400 font-medium font-sans">{item.location}</td>
                            <td className="p-3 font-sans">
                              <div className="space-y-1 text-center font-mono">
                                <span className={`font-black text-[12px] block ${isLow ? 'text-rose-400 animate-pulse' : 'text-slate-200'}`}>
                                  {item.stock} <span className="text-[9px] font-normal text-slate-500 font-sans">units</span>
                                </span>
                                <div className="w-16 h-1.5 bg-slate-950 rounded-full mx-auto overflow-hidden">
                                  <div 
                                    style={{ width: `${Math.min(100, (item.stock / (item.minThreshold * 2.5)) * 100)}%` }}
                                    className={`h-full ${isLow ? 'bg-rose-500' : 'bg-emerald-500'}`} 
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="p-3 font-sans">
                              {isLow ? (
                                <span className="inline-flex items-center gap-1 bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[10px] font-black px-2 py-0.5 rounded-lg uppercase tracking-wide">
                                  <span className="h-1.5 w-1.5 rounded-full bg-rose-500 inline-block animate-ping" />
                                  low (Min: {item.minThreshold})
                                </span>
                              ) : (
                                <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-lg uppercase">
                                  OPTIMAL OK
                                </span>
                              )}
                            </td>
                            <td className="p-3 text-right font-sans">
                              <div className="flex gap-1.5 justify-end">
                                <button
                                  type="button"
                                  onClick={() => {
                                    updateStock(item.id, -5);
                                  }}
                                  className="px-2 py-1 bg-rose-550/15 hover:bg-rose-550/25 border border-rose-500/20 text-rose-400 font-extrabold text-[9px] rounded-lg uppercase transition-all cursor-pointer"
                                  title="Consume 5 units to simulate stock falling below threshold"
                                >
                                  -5 Use
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateStock(item.id, 20)}
                                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-extrabold text-[9px] rounded-lg uppercase transition-all cursor-pointer"
                                >
                                  +20 Buy
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateStock(item.id, 50)}
                                  className="px-2 py-1 bg-indigo-650 hover:bg-indigo-500 text-white font-extrabold text-[9px] rounded-lg uppercase transition-all cursor-pointer shadow"
                                >
                                  +50 Order
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* n8n Webhook Configuration Panel Area */}
            <div className="bg-slate-900/40 border border-slate-800/80 p-5 rounded-2xl space-y-4">
              <div className="flex justify-between items-start sm:items-center flex-wrap gap-2">
                <div className="space-y-1">
                  <h5 className="text-[11px] font-black text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-amber-500 animate-pulse" />
                    n8n Automated Reorder integration engine
                  </h5>
                  <p className="text-[10px] text-slate-400">
                    Map this container to an active n8n.io workflow. When any stock falls below the threshold, eMD emits a JSON notification payload to trigger manager alert emails.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[9px] text-slate-500 font-bold uppercase">Automated Trigger:</span>
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input 
                      type="checkbox" 
                      checked={n8nEnabled}
                      onChange={(e) => setN8nEnabled(e.target.checked)}
                      className="sr-only peer" 
                    />
                    <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600 peer-checked:after:bg-indigo-200" />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Pharmacy Manager Email Notification Recipient</label>
                  <div className="relative">
                    <input
                      type="email"
                      value={n8nManagerEmail}
                      onChange={(e) => setN8nManagerEmail(e.target.value)}
                      placeholder="e.g. sandinkebz@gmail.com"
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 text-white rounded-xl px-3 py-2 text-[11px] font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all pl-8"
                    />
                    <Mail className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-500" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block font-sans">n8n.io Workflow Webhook Target URL (POST Endpoint)</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={n8nWebhookUrl}
                      onChange={(e) => setN8nWebhookUrl(e.target.value)}
                      placeholder="https://n8n.yourdomain.com/webhook/..."
                      className="flex-1 bg-slate-950 border border-slate-800 hover:border-slate-700 text-white rounded-xl px-3 py-2 text-[11px] font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        // Manually trigger a quick mock alert log to test
                        triggerN8nWebhook({
                          id: 'INV-MOCK',
                          name: 'Amoxicillin Manual Test Trigger Medication',
                          stock: 4,
                          minThreshold: 15
                        });
                      }}
                      className="px-3 bg-indigo-600 hover:bg-indigo-500 text-white text-[9px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer shrink-0"
                    >
                      Instant Test Sync
                    </button>
                  </div>
                </div>
              </div>

              {/* Webhook Logs listing */}
              {webhookLogs.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block font-sans">Active Webhook Transmission Logs</span>
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-900 max-h-[140px] overflow-y-auto space-y-2 font-mono text-[10px]">
                    {webhookLogs.map((log) => (
                      <div key={log.id} className="flex justify-between items-start gap-2 border-b border-slate-900/50 pb-1.5 last:border-0 last:pb-0 text-indigo-300">
                        <div className="space-y-0.5">
                          <span className="font-bold text-yellow-500">{log.id}</span>
                          <span className="text-slate-500"> | {log.timestamp.split('T')[1].substring(0, 8)}</span>
                          <span className="block text-slate-300">Target payload: <strong className="text-white">{log.medication}</strong> fell to <strong className="text-rose-400">{log.stock}</strong> units.</span>
                        </div>
                        <span className={`text-[9px] font-black px-1.5 py-0.5 rounded capitalize ${
                          log.status.includes('Success') 
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' 
                            : 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/20'
                        }`}>
                          {log.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Mini n8n workflow steps recipe box for direct help */}
              <div className="bg-slate-950/20 p-3 rounded-xl border border-slate-800/80 text-[10px] text-slate-400 space-y-1 leading-relaxed">
                <span className="text-slate-300 font-bold uppercase text-[9px] flex items-center gap-1">
                  <span className="h-1 text-slate-400 inline-block w-1 rounded" /> Setup n8n workflow recipe:
                </span>
                <ol className="list-decimal list-inside space-y-0.5 font-sans pl-1">
                  <li>Create a new workflow in n8n and add a Webhook Trigger node (Method: POST).</li>
                  <li>Copy the production webhook URL and paste it into the Webhook Target URL field above.</li>
                  <li>Add an Email node targeting the variable <code className="text-amber-500">{"{{ $json.manager_email }}"}</code>.</li>
                  <li>In the email subject, draft: <code className="text-emerald-400">{"[CRITICAL STOCK WARNING] Restock required for {{ $json.medication_name }}"}</code></li>
                </ol>
              </div>
            </div>

            {/* Quick action simulation restock all button */}
            <div className="bg-indigo-950/20 border border-indigo-500/15 p-4 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div className="space-y-1">
                <span className="text-[9px] font-black uppercase text-indigo-400 block font-sans">Universal Automated Unisolve restock gateway</span>
                <p className="text-xs text-slate-300 font-sans">
                  Bulk order and dispatch clinical replenishment sweeps for all flagged products with one secure webhook sync.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setInventory(prev => prev.map(item => {
                    if (item.stock <= item.minThreshold) {
                      return { ...item, stock: item.stock + 100 };
                    }
                    return item;
                  }));
                  alert("Decentralized clinical suppliers notified. All low medications replenished to optimal levels (+100 items each)!");
                }}
                className="w-full sm:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[10px] uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5 animate-spin-slow" />
                Dispatch Bulk Replenishment Sweep
              </button>
            </div>
          </div>
        )}

      </div>

      {/* FOOTER AUDITING AND TELEMETRY INFO */}
      <div className="flex justify-between items-center text-[9px] text-slate-500 pt-1 flex-wrap gap-2">
        <span>Azania Healthcare Network SHA-256 Ledger Synchronized Node #PH-X85</span>
        <span className="flex items-center gap-1 text-emerald-500 font-extrabold uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block animate-ping" />
          eMD and Unisolve Cloud Systems Live Linked
        </span>
      </div>

    </div>
  );
}
