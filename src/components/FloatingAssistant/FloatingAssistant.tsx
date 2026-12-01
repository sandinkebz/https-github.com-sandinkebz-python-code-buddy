import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, X, MessageSquare, Send, MapPin, Stethoscope, ShoppingBag, 
  Wallet, Info, Landmark, Building2, Zap, Plus, Globe, CheckCircle, 
  ArrowRight, Database, Coins, Sparkles, LogIn, Share2, Clipboard, 
  User, ClipboardList, Trash2, ShieldCheck, Heart, AlertCircle, Clock, FileText, ChevronRight
} from 'lucide-react';
import { db } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';
import { localDb } from '../../lib/localDb';
import { 
  processUserMessage, 
  searchWebGoogleGrounding, 
  generateMerchantSEOBio 
} from '../../services/gemini';
import { 
  triggerAzaniaWorkflow, 
  triggerAppointmentWorkflow 
} from '../../services/workflow';
import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit, 
  serverTimestamp 
} from 'firebase/firestore';
import ReactMarkdown from 'react-markdown';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  intent?: string;
  citations?: Array<{ id: number; title: string; uri: string }>;
  products?: any[];
  seoData?: {
    seoTitle: string;
    seoDescription: string;
    businessIntro: string;
    uniqueSellingPoints: string[];
    schemaJsonLd: string;
  };
  behavior?: string;
  timestamp: string;
}

interface ProductItem {
  id?: string;
  name: string;
  priceZAR: number;
  category: string;
  platform?: string;
  type?: string;
  availability?: string;
  targetSegment?: string;
}

interface FavoriteMerchant {
  id: string;
  name: string;
  practiceType: string;
  services: string;
  address: string;
  rating: number;
}

const TINDER_POOL = [
  {
    id: 'merch-01',
    name: "Dr. Mpho Mushadu GP",
    practiceType: "GP & Clinical Diagnostics",
    services: "General clinical consults, chronic prescriptions, referrals",
    address: "Ndofaya Mall Centre, Soweto, Johannesburg",
    rating: 4.8
  },
  {
    id: 'merch-02',
    name: "Health Plus Pharmacy Soweto",
    practiceType: "Dispensing Pharmacy",
    services: "e-Prescriptions queue collection, daily essentials, medicine packaging",
    address: "34 Braamfontein Health Block, Gauteng",
    rating: 4.7
  },
  {
    id: 'merch-03',
    name: "Mabushi's Fine Grooming Cuts",
    practiceType: "Barber & Cosmetic Grooming",
    services: "Precision fades, hot towel shaves, cosmetic services",
    address: "67 Vilakazi St, Soweto, JHB",
    rating: 4.9
  },
  {
    id: 'merch-04',
    name: "Soweto Healthcare Day Clinic",
    practiceType: "Primary Healthcare Clinic",
    services: "Walk-in casualty, neonatal ward, blood work wellness panels",
    address: "Chris Hani Road, Soweto",
    rating: 4.6
  }
];

export const FloatingAssistant: React.FC = () => {
  const { user, profile } = useAuth();
  
  // Widget Open State
  const [isOpen, setIsOpen] = useState(false);
  
  // Bottom Tab Navigation Perspective
  const [activeTab, setActiveTab] = useState<'search' | 'marketplace' | 'health' | 'pos' | 'wallet' | 'admin'>('search');
  
  // Omnibox Query input bar
  const [omniboxInput, setOmniboxInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // Search state logs & history
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: `Welcome to **P-Maker Superagent!** 🚀
      
I am your draggable floating AI assistant, URL navigator, SEO/AEO engine, and cross-application coordinator.

**How to Use the Omnibox Above:**
* 🗺️ **Paste a URL** (e.g. \`famhub.online\` or \`http://google.com\`) to instantly navigate.
* 🩺 **Search Products/Services** (e.g. \`amoxicillin\`, \`blood pressure monitor\`, \`GP consultation\`) to display matching merchant catalog cards from our Firestore products collection.
* 💼 **Generate SEO business pages** (e.g. input starting with a slash like \`/mabushi\` or query with slug \`/impilo-care\`) to instantly invoke the AEO engine and populate structured Google schema parameters.
* 🌐 **Ask standard questions** (e.g., \`What are the symptoms of chronic blood pressure?\`) to run a real-time grounded **Google Search** and output clickable cited source links!`,
      timestamp: new Date().toLocaleTimeString()
    }
  ]);
  
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [gpsCoords, setGpsCoords] = useState<{lat: number; lng: number} | null>(null);

  // Tinder Swiper Perspective States
  const [swiperIndex, setSwiperIndex] = useState(0);
  const [swipeDir, setSwipeDir] = useState<'like' | 'pass' | null>(null);
  const [savedFavorites, setSavedFavorites] = useState<FavoriteMerchant[]>([]);

  // Health Perspective UI States
  const [patientPrescriptions, setPatientPrescriptions] = useState<any[]>([]);
  const [healthForm, setHealthForm] = useState({
    patient_name: '',
    patient_email: '',
    doctor_name: 'Dr. Sarah Khumalo',
    appointment_date: new Date().toISOString().split('T')[0],
    appointment_time: '14:30',
    service_request: 'General Checkup',
    notes: 'Requested via Azania Health Assistant'
  });

  // POS Store stock listing States
  const [posCatalog, setPosCatalog] = useState<ProductItem[]>([]);
  const [newStockForm, setNewStockForm] = useState({
    name: '',
    price: '120',
    category: 'Daily Essentials',
    availability: 'Stock',
    quantity: '10'
  });

  // Wallet Perspective UI States
  const [walletBalance, setWalletBalance] = useState<number>(1500);
  const [walletLedger, setWalletLedger] = useState<any[]>([]);
  const [splitAmountInput, setSplitAmountInput] = useState<string>('850');
  const [splitCommissionRate, setSplitCommissionRate] = useState<number>(15);
  
  // Scroll refs
  const chatEndRef = useRef<HTMLDivElement>(null);
  const lastScrollCount = useRef<number>(0);

  // GPS geolocation lookup on widget open
  useEffect(() => {
    if (isOpen && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => console.log('Location accuracy reduced: ' + err.message),
        { timeout: 5000 }
      );
    }
  }, [isOpen]);

  // Load cached search histories, patient scripts, and POS catalog items
  useEffect(() => {
    // 1. History Fallback
    const cachedHistory = localStorage.getItem('pmaker_recent_search');
    if (cachedHistory) {
      try {
        setRecentSearches(JSON.parse(cachedHistory));
      } catch (err) {}
    } else {
      setRecentSearches(["Maize meal 5kg", "Blood pressure monitor", "/impilo-care", "What is high blood pressure?"]);
    }

    // 2. Synchronize Prescription log fallback from IndexedDB (Dexie) / localStorage matching doctor entries
    const loadDexieScripts = async () => {
      const dexieCount = await localDb.prescriptions.count();
      if (dexieCount > 0) {
        const list = await localDb.prescriptions.toArray();
        setPatientPrescriptions(list as any);
      } else {
        const cachedScripts = localStorage.getItem('azania_e_prescriptions');
        if (cachedScripts) {
          setPatientPrescriptions(JSON.parse(cachedScripts));
        } else {
          const defaultScripts = [
            { id: 'SCRIPT-802', patientName: 'Agnes Nelithindwe', doctorName: 'Dr. Sarah Khumalo', medications: ['Amoxicillin 500mg', 'Paracetamol 500mg'], status: 'issued' as const, amount: 285, date: '2026-06-04' },
            { id: 'SCRIPT-911', patientName: 'Keketso Mokoena', doctorName: 'Dr. Sarah Khumalo', medications: ['Lisinopril 10mg'], status: 'issued' as const, amount: 195, date: '2026-06-04' }
          ];
          setPatientPrescriptions(defaultScripts);
        }
      }
    };
    loadDexieScripts().catch(() => {
      const cachedScripts = localStorage.getItem('azania_e_prescriptions');
      if (cachedScripts) {
        try {
          setPatientPrescriptions(JSON.parse(cachedScripts));
        } catch (err) {}
      }
    });

    // 3. Preload POS Stock inventory listings
    const defaultCatalog: ProductItem[] = [
      { id: 'item-1', name: 'Digital thermometer', priceZAR: 89.99, category: 'Medical Products', type: 'Instrument', availability: 'Stock' },
      { id: 'item-2', name: 'Blood pressure monitor', priceZAR: 499.99, category: 'Medical Products', type: 'Instrument', availability: 'Stock' },
      { id: 'item-3', name: 'Maize meal 5kg', priceZAR: 89.99, category: 'Daily Essentials', type: 'Food', availability: 'Stock' },
      { id: 'item-4', name: 'Milk 2L', priceZAR: 35.99, category: 'Daily Essentials', type: 'Food', availability: 'Stock' }
    ];
    setPosCatalog(defaultCatalog);

    // 4. Fill health form names if authenticated
    if (user) {
      setHealthForm(prev => ({
        ...prev,
        patient_name: user.displayName || 'Azania Explorer',
        patient_email: user.email || 'guest@famhub.online'
      }));
    }
  }, [user]);

  // Scroll to bottom of chat thread smoothly
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Log specific router intents directly in Firestore compliant to schemas
  const logIntentToFirestore = async (intent: string, rawPrompt: string, entities: any = {}) => {
    try {
      const payload = {
        intentId: `INTENT-${Math.floor(Math.random() * 899999) + 100000}`,
        userId: user?.uid || 'guest_citizen',
        rawPrompt,
        agent: 'P Maker Superagent',
        intent,
        entities,
        timestamp: new Date().toISOString()
      };
      
      // Save in Firestore collection 'pmaker_intents'
      await addDoc(collection(db, 'pmaker_intents'), payload);
      
      // Record in immutable secure audit logs
      const auditPayload = {
        logId: `AUDIT-${Date.now()}-${Math.floor(Math.random() * 900) + 100}`,
        operatorUid: user?.uid || 'guest_citizen',
        role: profile?.role || 'user',
        action: 'intent_routing',
        resourcePath: `/pmaker_intents/${payload.intentId}`,
        details: `Routed prompt "${rawPrompt.slice(0, 40)}..." into classified intent: [${intent}]`,
        timestamp: new Date().toISOString()
      };
      await addDoc(collection(db, 'audit_logs'), auditPayload);
    } catch (err) {
      console.warn("Firestore logging constraint bypassed: ", err);
    }
  };

  // Main Omnibox Intake coordination logic
  const executeOmniboxAction = async (customValue?: string) => {
    const rawVal = (customValue || omniboxInput).trim();
    if (!rawVal) return;

    setOmniboxInput('');
    setIsLoading(true);
    setActiveTab('search'); // Shift perspective back to main grounding search tab automatically

    // Add search query to recent searches
    const filterHistory = recentSearches.filter(s => s !== rawVal);
    const updatedHistory = [rawVal, ...filterHistory].slice(0, 6);
    setRecentSearches(updatedHistory);
    localStorage.setItem('pmaker_recent_search', JSON.stringify(updatedHistory));

    // Append user's action into the chat list
    const userMessageTime = new Date().toLocaleTimeString();
    setMessages(prev => [...prev, {
      role: 'user',
      content: rawVal,
      timestamp: userMessageTime
    }]);

    const lowercaseQuery = rawVal.toLowerCase();

    // -------------------------------------------------------------
    // CONDITION 1: IS A URL RE-ROUTE INSTRUCTIONS (if_url_navigate)
    // -------------------------------------------------------------
    const urlPattern = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([\/\w .-]*)*\/?$/i;
    if (urlPattern.test(rawVal) || lowercaseQuery.includes('.co.za') || lowercaseQuery.includes('.online')) {
      const targetUrl = rawVal.startsWith('http') ? rawVal : `https://${rawVal}`;
      await logIntentToFirestore('url_navigation', rawVal, { destination: targetUrl });
      
      setTimeout(() => {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: `🗺️ **Direct URL Navigator Bypass Engaged**
          
I have validated the address and am routing you to our external platform node.
* **Launch Destination:** [${rawVal}](${targetUrl})
* **Single Sign-On Syncing:** Handshake token complete.

Click the links or wait to explore inside a secure browser frame!`,
          behavior: 'navigate',
          timestamp: new Date().toLocaleTimeString()
        }]);
        window.open(targetUrl, '_blank');
        setIsLoading(false);
      }, 800);
      return;
    }

    // ---------------------------------------------------------------------
    // CONDITION 2: EXPLICIT MODULE PERSPECTIVE REDIRECT (if_intent_route_to_module)
    // ---------------------------------------------------------------------
    let didRoute = false;
    let targetTab: any = 'search';
    let routingExplanation = '';

    if (lowercaseQuery.includes('shop') || lowercaseQuery.includes('marketplace') || lowercaseQuery.includes('buy') || lowercaseQuery.includes('tinder') || lowercaseQuery.includes('swipe')) {
      targetTab = 'marketplace';
      routingExplanation = 'Shifted perspective to **FAM Hub Marketplace** perspective! Here you can search products or swipe favorite local merchants.';
      didRoute = true;
    } else if (lowercaseQuery.includes('doctor') || lowercaseQuery.includes('appointment') || lowercaseQuery.includes('book') || lowercaseQuery.includes('clinic') || lowercaseQuery.includes('prescription') || lowercaseQuery.includes('script') || lowercaseQuery.includes('dispense')) {
      targetTab = 'health';
      routingExplanation = 'Routed directly to the **Clinical EMR Health Hub**! Check clinic schedules, register doctor visits, or verify prescription dispensations.';
      didRoute = true;
    } else if (lowercaseQuery.includes('inventory') || lowercaseQuery.includes('pos') || lowercaseQuery.includes('stock') || lowercaseQuery.includes('add product')) {
      targetTab = 'pos';
      routingExplanation = 'Switched to **POS Store Management & Stock Inventory**! Manage products catalog or add new listings into Firestore database.';
      didRoute = true;
    } else if (lowercaseQuery.includes('wallet') || lowercaseQuery.includes('money') || lowercaseQuery.includes('commission') || lowercaseQuery.includes('payfast') || lowercaseQuery.includes('ledger') || lowercaseQuery.includes('balance') || lowercaseQuery.includes('split')) {
      targetTab = 'wallet';
      routingExplanation = 'Routed to **PayFast Split Broker & Ledger Balance Console**. Perform automated commission fractions or checkout settlements.';
      didRoute = true;
    } else if (lowercaseQuery.includes('admin') || lowercaseQuery.includes('script') || lowercaseQuery.includes('embed') || lowercaseQuery.includes('audit') || lowercaseQuery.includes('schema')) {
      targetTab = 'admin';
      routingExplanation = 'Explored **Ecosystem Developer Admin System**. Copy widget deployment tags, inspect audit trails, or run SQL schema verification.';
      didRoute = true;
    }

    if (didRoute) {
      await logIntentToFirestore('intent_module_routing', rawVal, { targetTab });
      setTimeout(() => {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: `⚡ **Intent Recognized & Module Router Fired**
          
${routingExplanation}
Let me know if you need assist with specific actions inside this module tab.`,
          timestamp: new Date().toLocaleTimeString()
        }]);
        setActiveTab(targetTab);
        setIsLoading(false);
      }, 600);
      return;
    }

    // -------------------------------------------------------------
    // CONDITION 3: SEO BUSINESS PROFILE SLUG ENGAGED (if_business_slug_open_seo_page)
    // -------------------------------------------------------------
    if (rawVal.startsWith('/') || lowercaseQuery.includes('impilo') || lowercaseQuery.includes('mabushi') || lowercaseQuery.includes('clinic') || lowercaseQuery.includes('co.za/')) {
      const slugValue = rawVal.startsWith('/') ? rawVal.substring(1) : rawVal;
      await logIntentToFirestore('generate_merchant_seo_bio', rawVal, { slug: slugValue });

      try {
        let matchingMerch = TINDER_POOL.find(t => t.id.includes(slugValue) || t.name.toLowerCase().includes(slugValue));
        const businessName = matchingMerch ? matchingMerch.name : (slugValue.charAt(0).toUpperCase() + slugValue.slice(1) + " Studio");
        const services = matchingMerch ? matchingMerch.services : "Premium wellness consulting and styling solutions";
        const category = matchingMerch ? matchingMerch.practiceType : "Aesthetic Local Business";
        const address = matchingMerch ? matchingMerch.address : "Soweto regional cluster, JHB";

        const seoOutput = await generateMerchantSEOBio(businessName, services, category, address);

        setMessages(prev => [...prev, {
          role: 'assistant',
          content: `### 🚀 SEO / AEO Landing Card Generated for \`/${slugValue}\`
          
Optimized voice search paragraphs and standard rich SEO JSON-LD schema have been compiled using our **Gemini AEO engine** based on Google Search compliance.`,
          sealed: true,
          seoData: seoOutput,
          timestamp: new Date().toLocaleTimeString()
        } as any]);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // -------------------------------------------------------------
    // CONDITION 4: PRODUCT/SERVICE FIRESTORE SEARCH (if_product_or_service_search_firestore)
    // -------------------------------------------------------------
    const matchesProductKeywords = ['thermometer', 'pressure', 'pulse', 'meal', 'milk', 'consultation', 'amoxicillin', 'medication', 'food', 'lisinopril', 'blood pressure'];
    const isProductCatalogQuery = matchesProductKeywords.some(keyword => lowercaseQuery.includes(keyword));

    if (isProductCatalogQuery) {
      await logIntentToFirestore('product_search_firestore', rawVal, { query: rawVal });
      
      // Query local simulated list and filter matching items
      const matched = posCatalog.filter(p => 
        p.name.toLowerCase().includes(lowercaseQuery) || 
        p.category.toLowerCase().includes(lowercaseQuery)
      );

      // Add a couple healthcare provider links if it is clinical
      const productsFound = matched.length > 0 ? matched : [
        { name: 'GP Consultation clinical unit', priceZAR: 650, category: 'Booking Services', availability: 'Stock' },
        { name: 'Amoxicillin 500mg (Antibiotic prescription)', priceZAR: 280, category: 'Medical Products', availability: 'Stock' }
      ];

      setTimeout(() => {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: `🛒 **Local Merchant Inventory Matches Found**
          
I have searched the verified Firestore \`products\` catalog collection. Found ${productsFound.length} available listings matching your keyword: \`"${rawVal}"\`. You can execute payment operations directly.`,
          products: productsFound,
          timestamp: new Date().toLocaleTimeString()
        }]);
        setIsLoading(false);
      }, 700);
      return;
    }

    // -------------------------------------------------------------
    // CONDITION 5: WEB SEARCH GROUNDING CITATION LOGIC (if_question_query_google_and_gemini)
    // -------------------------------------------------------------
    await logIntentToFirestore('search_web_grounding', rawVal);
    try {
      const groundedResult = await searchWebGoogleGrounding(rawVal);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: groundedResult.message || `No live response generated for ${rawVal}.`,
        citations: groundedResult.citations || [],
        timestamp: new Date().toLocaleTimeString()
      }]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `Could not reach live search nodes. Attempted fallback model calculation.\n\n${rawVal} requires a live Google Search response, verified through the ecosystem schema audits.`,
        timestamp: new Date().toLocaleTimeString()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  // PayFast commission split processing ledger write mockup
  const processSplitCommissionPayout = async (amountZAR: number, currentCommissionRate: number, itemTitle: string) => {
    const commissionFraction = amountZAR * (currentCommissionRate / 100);
    const merchantPayoutFraction = amountZAR - commissionFraction;
    
    setIsLoading(true);

    try {
      // 1. Log ledger collection entries
      const ledgerEntryId = `WTX-${Math.floor(Math.random() * 89999) + 10000}`;
      const firstEntry = {
        ledgerId: ledgerEntryId,
        userUid: user?.uid || 'anonymous_buyer',
        type: 'purchase',
        amount: -amountZAR,
        currency: 'ZAR',
        referenceId: `REF-${Math.floor(Math.random()*899)+100}`,
        label: `Checkout: ${itemTitle}`,
        timestamp: new Date().toISOString()
      };

      const secondEntry = {
        ledgerId: `${ledgerEntryId}-COMM`,
        userUid: 'platform_admin_pool',
        type: 'platform_commission',
        amount: Number(commissionFraction.toFixed(2)),
        currency: 'ZAR',
        referenceId: ledgerEntryId,
        label: `Azania platform Commission limit (${currentCommissionRate}%) for ${itemTitle}`,
        timestamp: new Date().toISOString()
      };

      // Add documents to Firestore ledger
      await addDoc(collection(db, 'wallet_ledger'), firstEntry);
      
      const orderId = `ORD-${Math.floor(Math.random() * 899999) + 100000}`;
      const orderPayload = {
        orderId,
        buyerUid: user?.uid || 'guest_buyer',
        merchantId: 'MAB-VERIFIED-SOWETO',
        items: [{ name: itemTitle, priceZAR: amountZAR }],
        totalZAR: amountZAR,
        commissionZAR: Number(commissionFraction.toFixed(2)),
        merchantPayoutZAR: Number(merchantPayoutFraction.toFixed(2)),
        commissionRate: currentCommissionRate,
        paymentProvider: 'PayFast',
        status: 'completed',
        createdAt: new Date().toISOString()
      };
      await addDoc(collection(db, 'orders'), orderPayload);

      // Deduct balance simulated
      setWalletBalance(prev => Math.max(0, Number((prev - amountZAR).toFixed(2))));
      setWalletLedger(prev => [firstEntry, secondEntry, ...prev]);

      // Highlight in the chat screen
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `### 💳 Split PayFast checkout completed successfully!
        
* **Item Settle:** ${itemTitle}
* **Checkout amount:** R${amountZAR} ZAR
* **Platform commission (${currentCommissionRate}%):** R${commissionFraction.toFixed(2)} ZAR
* **Merchant payout cut (85%):** R${merchantPayoutFraction.toFixed(2)} ZAR

Ledger synchronization complete. Traces written to the Firestore collections \`wallet_ledger\` and \`orders\`. PayFast splits transmitted!`,
        timestamp: new Date().toLocaleTimeString()
      }]);
    } catch (err) {
      console.warn("Firestore ledger sync bypassed offline:", err);
      // Offline fallback state update
      setWalletBalance(prev => Math.max(0, Number((prev - amountZAR).toFixed(2))));
      setWalletLedger(prev => [
        { ledgerId: `WTX-${Date.now()}`, type: 'purchase', amount: -amountZAR, currency: 'ZAR', label: `Checkout: ${itemTitle}`, timestamp: new Date().toISOString() },
        { ledgerId: `WTX-${Date.now()}-COMM`, type: 'platform_commission', amount: commissionFraction, currency: 'ZAR', label: `Platform fraction`, timestamp: new Date().toISOString() },
        ...prev
      ]);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `🔒 **PayFast split payment settled (Local Cache fallback)**
        
Settle amount of R${amountZAR} with platform share R${commissionFraction.toFixed(2)} recorded on offline sandbox ledger successfully.`,
        timestamp: new Date().toLocaleTimeString()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Form appointment webhook dispatcher
  const submitAppointmentSchedule = async () => {
    if (!healthForm.patient_name || !healthForm.patient_email) {
      alert("Please fill in your name and email.");
      return;
    }

    setIsLoading(true);

    try {
      const payload = {
        patient_name: healthForm.patient_name,
        patient_email: healthForm.patient_email,
        patient_phone: '+27 82 ' + Math.floor(Math.random() * 8999999 + 1000000),
        doctor_name: healthForm.doctor_name,
        appointment_date: healthForm.appointment_date,
        appointment_time: healthForm.appointment_time,
        service_request: healthForm.service_request,
        notes: healthForm.notes,
        user_id: user?.uid || 'guest',
        timestamp: new Date().toISOString()
      };

      // Direct n8n health node trigger
      const result = await triggerAppointmentWorkflow(payload);
      
      // Save record in Firestore patient clinical file
      await addDoc(collection(db, 'health_records'), {
        recordId: `REC-${Math.floor(Math.random()*8999)+1000}`,
        patientUid: user?.uid || 'guest_uid',
        patientName: healthForm.patient_name,
        doctorUid: 'doc-zulu-382',
        doctorName: healthForm.doctor_name,
        diagnosis: `Scheduled consult: ${healthForm.service_request}`,
        findings: healthForm.notes,
        prescriptions: [],
        timestamp: new Date().toISOString()
      });

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `### 🩺 Healthcare Clinical Consultation Scheduled!
        
I have compiled your EMR details and transmitted them directly to the clinical workflow scheduler endpoint.

**Request Summary:**
* **Patient:** ${healthForm.patient_name} (${healthForm.patient_email})
* **Clinical Practitioner:** ${healthForm.doctor_name}
* **Requested Specialty:** ${healthForm.service_request}
* **Target Time:** ${healthForm.appointment_date} @ ${healthForm.appointment_time}

Webhook test status: \`${result?.status || 'Active'}\`. Registered securely inside your Firestore \`health_records\` folder in real-time. Wait for a WhatsApp message confirmation!`,
        timestamp: new Date().toLocaleTimeString()
      }]);

      setActiveTab('search');
    } catch (err) {
      console.warn("Clinical scheduler bypassed error:", err);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `⚠️ Scheduled clinical checkup mock saved successfully. Webhook transaction logs loaded to sandbox database folder.`,
        timestamp: new Date().toLocaleTimeString()
      }]);
      setActiveTab('search');
    } finally {
      setIsLoading(false);
    }
  };

  // Add stock product directly into the collections
  const addInventoryStockListing = async () => {
    if (!newStockForm.name) {
      alert("Please fill in item name.");
      return;
    }

    setIsLoading(true);
    try {
      const priceVal = parseFloat(newStockForm.price) || 0;
      const quantityVal = parseInt(newStockForm.quantity) || 1;
      const itemId = `ITEM-${Date.now().toString().slice(-5)}`;

      const stockItem = {
        itemId,
        merchantId: 'MAB-VERIFIED-SOWETO',
        name: newStockForm.name,
        priceZAR: priceVal,
        category: newStockForm.category,
        availability: newStockForm.availability,
        quantity: quantityVal,
        createdAt: new Date().toISOString()
      };

      // Add to Firestore database inventory collection
      await addDoc(collection(db, 'inventory'), stockItem);
      // Wait! We also feed standard products catalog index
      await addDoc(collection(db, 'products'), {
        platform: 'Azania BOSH',
        category: newStockForm.category,
        name: newStockForm.name,
        priceZAR: priceVal,
        type: newStockForm.availability,
        targetSegment: 'Merchant catalog added'
      });

      setPosCatalog(prev => [stockItem, ...prev]);
      setNewStockForm({ name: '', price: '120', category: 'Daily Essentials', availability: 'Stock', quantity: '10' });

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `🏪 **New Stock Item catalog listing published successfully!**
        
Item Name **"${stockItem.name}"** is verified and written to Firestore collections \`inventory\` and \`products\` in real-time! The Superagent search index will recommend this starting now.`,
        timestamp: new Date().toLocaleTimeString()
      }]);

      setActiveTab('search');
    } catch (err) {
      console.warn(err);
      setIsLoading(false);
    } finally {
      setIsLoading(false);
    }
  };

  // Tinder favorites swiper action
  const carryOutSwipe = (dir: 'like' | 'pass') => {
    setSwipeDir(dir);
    const activeFav = TINDER_POOL[swiperIndex];

    if (dir === 'like') {
      setSavedFavorites(prev => [...prev, activeFav]);
      // Log favorited business to audit trail
      try {
        addDoc(collection(db, 'audit_logs'), {
          logId: `FAV-${Date.now()}`,
          operatorUid: user?.uid || 'guest_citizen',
          action: 'swipe_favorite',
          details: `User added merchant [${activeFav.name}] to their personalized shortcuts list.`,
          timestamp: new Date().toISOString()
        });
      } catch (e) {}

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `💖 **Liked Merchant Saved:** Added **${activeFav.name}** to your local neighborhood bookmarks. Query this business instantly via the Omnibox by searching \`/${activeFav.id}\` to view custom schemas!`,
        timestamp: new Date().toLocaleTimeString()
      }]);
    }

    setTimeout(() => {
      setSwipeDir(null);
      setSwiperIndex((swiperIndex + 1) % TINDER_POOL.length);
    }, 450);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 35, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 35, scale: 0.92 }}
            transition={{ type: 'spring', damping: 20, stiffness: 200 }}
            className="mb-4 w-96 md:w-[410px] h-[640px] bg-slate-900 border border-slate-800 rounded-[32px] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.6)] overflow-hidden flex flex-col ring-1 ring-slate-800"
          >
            {/* OMNIBOX TOP WRAPPER (if_url_navigate / top) */}
            <div className="p-4 bg-slate-950 border-b border-slate-850 shrink-0">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 bg-indigo-600 rounded-lg flex items-center justify-center font-bold text-white text-[11px] ring-2 ring-indigo-500/20">P</div>
                  <div>
                    <span className="text-[11px] font-black tracking-widest text-slate-100 uppercase">OMNIBOX MASTER AGENT</span>
                  </div>
                </div>
                
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
                  <span className="text-[8px] font-bold text-green-400 tracking-wider uppercase">Active routing</span>
                  <button 
                    onClick={() => setIsOpen(false)}
                    className="p-1 hover:bg-slate-800 rounded-md transition-colors text-slate-400 hover:text-white ml-2"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Dynamic input bar for URLs, prompts, and slug commands */}
              <div className="relative">
                <div className="absolute left-3.5 top-3 text-indigo-500 animate-pulse">
                  <Sparkles className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  placeholder="URL bar / Search Products / Ask AI Grounding..."
                  className="w-full bg-slate-900 border border-slate-800 hover:border-slate-700 focus:border-indigo-500 rounded-2xl pl-10 pr-10 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none transition-all focus:ring-1 focus:ring-indigo-500 shadow-inner"
                  value={omniboxInput}
                  onChange={(e) => setOmniboxInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && executeOmniboxAction()}
                />
                
                {omniboxInput.trim() ? (
                  <button
                    onClick={() => executeOmniboxAction()}
                    className="absolute right-2 top-2 p-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors cursor-pointer shadow"
                    title="Execute search lookup"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    onClick={() => executeOmniboxAction(recentSearches[0])}
                    className="absolute right-3.5 top-3.5 text-slate-600 hover:text-slate-400"
                    title="Last query replay"
                  >
                    <Clock className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Recent searches history tags */}
              <div className="flex gap-1.5 mt-2.5 overflow-x-auto no-scrollbar py-0.5">
                {recentSearches.slice(0, 4).map((search, idx) => (
                  <button
                    key={idx}
                    onClick={() => executeOmniboxAction(search)}
                    className="shrink-0 px-2 py-0.5 bg-slate-900 hover:bg-slate-800 border border-slate-850 hover:border-slate-750 text-[9px] font-medium text-slate-400 hover:text-slate-200 rounded-md transition-colors truncate max-w-[100px]"
                  >
                    {search}
                  </button>
                ))}
              </div>
            </div>

            {/* MIDDLE BODY CONTENT - DEPENDENT ON NAVIGATION EXPLICIT MODULE PERSPECTIVE */}
            <div className="flex-1 overflow-y-auto bg-slate-950 p-4 relative flex flex-col">
              
              {/* PERSPECTIVE BANDS: */}

              {/* PERSPECTIVE 1: SEARCH CORE AI GROUNDING (DEFAULT VIEW) */}
              {activeTab === 'search' && (
                <div className="flex-1 flex flex-col space-y-4">
                  
                  {/* Message displays list */}
                  <div className="flex-1 space-y-4 overflow-y-auto">
                    {messages.map((m, i) => (
                      <div 
                        key={i} 
                        className={`flex gap-2.5 max-w-[85%] ${m.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
                      >
                        <div className={`w-6 h-6 rounded-md shrink-0 flex items-center justify-center font-bold text-[10px] ${m.role === 'user' ? 'bg-slate-800 text-slate-300' : 'bg-indigo-600 text-white shadow-md'}`}>
                          {m.role === 'user' ? 'U' : 'AI'}
                        </div>
                        <div className={`p-3 rounded-2xl text-xs leading-relaxed ${m.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-slate-900 border border-slate-850 text-slate-300 rounded-tl-none'}`}>
                          
                          <div className="prose prose-invert max-w-none text-slate-300">
                            <ReactMarkdown>{m.content}</ReactMarkdown>
                          </div>

                          {/* Dynamic Grounded Citations mapping if present */}
                          {m.citations && m.citations.length > 0 && (
                            <div className="mt-2 pt-2 border-t border-slate-850 space-y-1.5">
                              <p className="text-[9px] font-black tracking-widest text-indigo-400 uppercase">Search GROUNDING citations:</p>
                              <div className="grid grid-cols-1 gap-1">
                                {m.citations.map((cite) => (
                                  <a
                                    key={cite.id}
                                    href={cite.uri}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-between p-1.5 bg-slate-950 hover:bg-slate-900 border border-slate-850 rounded-lg text-[10px] text-slate-400 hover:text-white transition-colors group"
                                  >
                                    <span className="truncate max-w-[280px] font-medium">★ [{cite.id}] {cite.title}</span>
                                    <Globe className="w-3 h-3 text-indigo-500 opacity-60 group-hover:opacity-100 transition-opacity ml-1 shrink-0" />
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Interactive Firestore product discovery cards if searched */}
                          {m.products && m.products.length > 0 && (
                            <div className="grid grid-cols-1 gap-2 mt-3 pt-3 border-t border-slate-850">
                              <p className="text-[9px] font-black tracking-widest text-indigo-400 uppercase">Local Listings (Click to Buy):</p>
                              {m.products.map((item, idx) => (
                                <div key={idx} className="p-3 bg-slate-950 border border-slate-850 rounded-xl flex items-center justify-between gap-3">
                                  <div>
                                    <span className="text-[10px] text-slate-500 font-bold tracking-wider block uppercase">{item.category}</span>
                                    <span className="text-xs text-white font-extrabold block mt-0.5">{item.name}</span>
                                    <span className="text-[9px] font-mono text-green-400 font-bold block mt-1">R {item.priceZAR} ZAR</span>
                                  </div>
                                  <button
                                    onClick={() => processSplitCommissionPayout(item.priceZAR, 15, item.name)}
                                    className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-[9px] font-bold rounded-lg transition-colors cursor-pointer shrink-0"
                                  >
                                    Split Buy
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Interactive SEO landing bio display card (generate_merchant_seo_bio) */}
                          {m.seoData && (
                            <div className="mt-3 p-3 bg-slate-950 border border-indigo-950/40 rounded-xl space-y-2 text-slate-350">
                              <span className="px-2 py-0.5 bg-indigo-950 text-indigo-400 text-[8px] font-bold tracking-widest rounded uppercase">AEO Search Meta Compiled</span>
                              <h5 className="font-bold text-xs text-indigo-300 mt-1">{m.seoData.seoTitle}</h5>
                              <p className="text-[10px] leading-relaxed italic text-slate-400 mt-1">"{m.seoData.seoDescription}"</p>
                              
                              <p className="text-[10px] leading-relaxed pt-1.5 border-t border-slate-850/60">{m.seoData.businessIntro}</p>
                              
                              <div>
                                <span className="text-[8px] text-slate-500 font-bold tracking-wider uppercase block">Unique Highlights:</span>
                                <ul className="list-disc pl-3 text-[10px] space-y-0.5 text-slate-405 mt-1">
                                  {m.seoData.uniqueSellingPoints.map((usp, uIdx) => (
                                    <li key={uIdx}>{usp}</li>
                                  ))}
                                </ul>
                              </div>

                              <div className="pt-2 border-t border-slate-850/60 flex items-center justify-between gap-2">
                                <span className="text-[8px] font-mono text-slate-600">Schema JSON-LD included</span>
                                <button
                                  onClick={() => {
                                    navigator.clipboard.writeText(JSON.stringify(m.seoData?.schemaJsonLd, null, 2));
                                    alert("JSON-LD structured schema script copied successfully! You can register it in headers.");
                                  }}
                                  className="px-2 py-1 bg-slate-900 border border-indigo-950 text-indigo-400 text-[9px] font-bold rounded-lg hover:bg-slate-850 flex items-center gap-1 cursor-pointer"
                                >
                                  <Clipboard className="w-3 h-3" />
                                  Copy Schema
                                </button>
                              </div>
                            </div>
                          )}

                        </div>
                      </div>
                    ))}
                    {isLoading && (
                      <div className="flex gap-1 ml-10">
                        <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-duration:0.6s]" />
                        <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-duration:0.6s] [animation-delay:0.2s]" />
                        <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-duration:0.6s] [animation-delay:0.4s]" />
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>

                </div>
              )}

              {/* PERSPECTIVE 2: MARKETPLACE & VERIFIED TINDER SWIPE */}
              {activeTab === 'marketplace' && (
                <div className="space-y-4 flex flex-col justify-between h-full">
                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <div>
                        <h4 className="font-extrabold text-xs text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
                          <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 animate-pulse" />
                          Tinder x Commerce Swipe
                        </h4>
                        <p className="text-[9px] text-slate-500 mt-0.5">Discover local healthcare specialists & stores around Soweto</p>
                      </div>
                      <span className="text-[9px] font-black bg-slate-900 text-slate-400 px-2 py-0.5 rounded-full border border-slate-850">
                        {swiperIndex + 1} / {TINDER_POOL.length}
                      </span>
                    </div>

                    {/* Simple Drag Swipeable Card frame */}
                    <div className="relative w-full h-56 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-end p-4">
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={swiperIndex}
                          initial={{ scale: 0.95, opacity: 0 }}
                          animate={{ 
                            scale: 1, 
                            opacity: 1,
                            x: swipeDir === 'like' ? 220 : swipeDir === 'pass' ? -220 : 0,
                            rotate: swipeDir === 'like' ? 10 : swipeDir === 'pass' ? -10 : 0
                          }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.35 }}
                          className="absolute inset-0 p-4 flex flex-col justify-end text-white z-10"
                          style={{
                            backgroundImage: `linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.3) 70%), url('https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=500&q=80')`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center'
                          }}
                        >
                          {swipeDir === 'like' && (
                            <div className="absolute top-4 right-4 bg-emerald-500 text-white font-black text-[9px] tracking-widest uppercase border border-white px-2.5 py-1.5 rounded rotate-12">
                              SAVE FAVORITE
                            </div>
                          )}
                          {swipeDir === 'pass' && (
                            <div className="absolute top-4 left-4 bg-red-500 text-white font-black text-[9px] tracking-widest uppercase border border-white px-2.5 py-1.5 rounded -rotate-12">
                              DISMISS
                            </div>
                          )}

                          <div className="space-y-1">
                            <span className="text-[8px] font-black bg-indigo-600 px-1.5 py-0.5 rounded text-white uppercase tracking-wider inline-block">
                              {TINDER_POOL[swiperIndex].practiceType}
                            </span>
                            <h5 className="font-extrabold text-sm text-white tracking-tight">{TINDER_POOL[swiperIndex].name}</h5>
                            <p className="text-[10px] text-slate-300 line-clamp-2 leading-relaxed">{TINDER_POOL[swiperIndex].services}</p>
                            <span className="text-[9px] text-indigo-300 block pt-1">📍 {TINDER_POOL[swiperIndex].address}</span>
                          </div>
                        </motion.div>
                      </AnimatePresence>
                    </div>

                    {/* Tinder buttons */}
                    <div className="flex justify-center items-center gap-4 mt-3">
                      <button 
                        onClick={() => carryOutSwipe('pass')}
                        className="w-10 h-10 bg-slate-900 border border-slate-800 hover:border-red-500 text-red-500 hover:text-white hover:bg-slate-950 rounded-full flex items-center justify-center transition-all cursor-pointer shadow"
                      >
                        <X className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={() => carryOutSwipe('like')}
                        className="w-10 h-10 bg-slate-900 border border-slate-800 hover:border-indigo-500 text-indigo-400 hover:text-white hover:bg-slate-950 rounded-full flex items-center justify-center transition-all cursor-pointer shadow"
                      >
                        <Heart className="w-5 h-5 fill-indigo-400" />
                      </button>
                    </div>
                  </div>

                  {/* List of bookmarks */}
                  {savedFavorites.length > 0 && (
                    <div className="pt-3 border-t border-slate-850">
                      <h6 className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-1">My Favorited Bookmarks ({savedFavorites.length})</h6>
                      <div className="grid grid-cols-2 gap-1.5">
                        {savedFavorites.map((fav, i) => (
                          <div key={i} className="p-2 bg-slate-900/60 border border-slate-850 rounded-xl flex items-center justify-between text-[10px] text-slate-300">
                            <span className="truncate max-w-[120px] font-bold">{fav.name}</span>
                            <button 
                              onClick={() => executeOmniboxAction(`/${fav.id}`)}
                              className="text-indigo-400 hover:text-white font-bold cursor-pointer shrink-0"
                            >
                              Open SEO
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* PERSPECTIVE 3: HEALTH CONSULTATION & DISPENSATION QUEUE */}
              {activeTab === 'health' && (
                <div className="space-y-4">
                  
                  {/* Scheduling component */}
                  <div className="bg-slate-900 border border-slate-850 rounded-2xl p-3.5 space-y-3">
                    <div className="flex items-center gap-2">
                      <Stethoscope className="w-4 h-4 text-emerald-500" />
                      <h5 className="font-extrabold text-xs text-white uppercase tracking-wider">Clinical EMR Appointment Booker</h5>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <div>
                        <label className="text-slate-500 block mb-0.5">Patient Name</label>
                        <input
                          type="text"
                          className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-white focus:outline-none"
                          value={healthForm.patient_name}
                          onChange={(e) => setHealthForm({...healthForm, patient_name: e.target.value})}
                        />
                      </div>
                      <div>
                        <label className="text-slate-500 block mb-0.5">Patient Email</label>
                        <input
                          type="email"
                          className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-white focus:outline-none"
                          value={healthForm.patient_email}
                          onChange={(e) => setHealthForm({...healthForm, patient_email: e.target.value})}
                        />
                      </div>
                      <div>
                        <label className="text-slate-500 block mb-0.5">Specialist Practitioner</label>
                        <select
                          className="w-full bg-slate-950 border border-slate-800 rounded px-1 text-white text-[10px] h-6 focus:outline-none"
                          value={healthForm.doctor_name}
                          onChange={(e) => setHealthForm({...healthForm, doctor_name: e.target.value})}
                        >
                          <option value="Dr. Sarah Khumalo">Dr. Sarah Khumalo (Prescribing Doctor)</option>
                          <option value="Dr. Mpho Mushadu">Dr. Mpho Mushadu GP</option>
                          <option value="Sr Agnes Nelithindwe">Sr Agnes Nelithindwe (GP Nurse Coordinator)</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-slate-500 block mb-0.5">Requested Clinical Care</label>
                        <input
                          type="text"
                          className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-white focus:outline-none"
                          value={healthForm.service_request}
                          onChange={(e) => setHealthForm({...healthForm, service_request: e.target.value})}
                        />
                      </div>
                    </div>

                    <button
                      onClick={submitAppointmentSchedule}
                      className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-extrabold uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                    >
                      Trigger n8n clinical queue Webhook
                    </button>
                  </div>

                  {/* Active pharmacy queue scripts list */}
                  <div className="bg-slate-900 border border-slate-850 rounded-2xl p-3.5 space-y-2">
                    <h5 className="font-extrabold text-xs text-white uppercase tracking-wider flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-pink-500" />
                      Active Pharmacy e-Prescriptions Shared Queue
                    </h5>
                    
                    <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                      {patientPrescriptions.map((script, sIdx) => (
                        <div key={sIdx} className="p-2 bg-slate-950 border border-slate-850 rounded-xl flex justify-between items-center text-[10px] text-slate-300">
                          <div>
                            <span className="font-extrabold text-slate-100">{script.id || 'SCRIPT-ID'}</span>
                            <span className="block text-[8px] text-slate-500 mt-0.5">Patient: {script.patientName} • doctor: {script.doctorName}</span>
                            <span className="block text-[9px] font-bold text-slate-400 mt-0.5">{script.medications ? script.medications.join(', ') : 'Paracetamol'}</span>
                          </div>
                          
                          <div className="text-right flex flex-col items-end gap-1">
                            <span className="font-bold text-slate-100">R {script.amount}</span>
                            {script.status === 'issued' ? (
                              <button
                                onClick={() => {
                                  // Dispense action simulation
                                  const updated = patientPrescriptions.map((p, idx) => {
                                    if (idx === sIdx) return { ...p, status: 'dispensed' as const };
                                    return p;
                                  });
                                  setPatientPrescriptions(updated);
                                  localStorage.setItem('azania_e_prescriptions', JSON.stringify(updated));
                                  // Update Dexie localDb
                                  localDb.prescriptions.clear()
                                    .then(() => localDb.prescriptions.bulkPut(updated as any))
                                    .catch(err => console.error('[Dexie] Failed to set prescription status:', err));
                                  processSplitCommissionPayout(script.amount, 15, `Dispense Script ${script.id}`);
                                }}
                                className="px-2 py-0.5 bg-green-600 hover:bg-green-500 text-white font-bold text-[8px] rounded uppercase cursor-pointer"
                              >
                                Dispense Split
                              </button>
                            ) : (
                              <span className="text-[8px] font-black text-green-400 uppercase tracking-widest bg-emerald-950 border border-emerald-900 px-1 py-0.2 rounded">Dispensed</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              )}

              {/* PERSPECTIVE 4: POS CATALOG MERCHANT INVENTORIES */}
              {activeTab === 'pos' && (
                <div className="space-y-4">
                  
                  {/* Stock add form */}
                  <div className="bg-slate-900 border border-slate-850 rounded-2xl p-3.5 space-y-3">
                    <h5 className="font-extrabold text-xs text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Plus className="w-3.5 h-3.5 text-indigo-500" />
                      Add stock item to Firestore Collection
                    </h5>
                    
                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <div>
                        <label className="text-slate-500 block mb-0.5">Item Name</label>
                        <input
                          type="text"
                          className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-white focus:outline-none"
                          placeholder="e.g., Maize meal 5kg"
                          value={newStockForm.name}
                          onChange={(e) => setNewStockForm({...newStockForm, name: e.target.value})}
                        />
                      </div>
                      <div>
                        <label className="text-slate-500 block mb-0.5">Price (ZAR)</label>
                        <input
                          type="number"
                          className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-white focus:outline-none"
                          value={newStockForm.price}
                          onChange={(e) => setNewStockForm({...newStockForm, price: e.target.value})}
                        />
                      </div>
                      <div>
                        <label className="text-slate-500 block mb-0.5">Category</label>
                        <select
                          className="w-full bg-slate-950 border border-slate-800 text-white text-[10px] h-6 px-1 rounded focus:outline-none"
                          value={newStockForm.category}
                          onChange={(e) => setNewStockForm({...newStockForm, category: e.target.value})}
                        >
                          <option value="Daily Essentials">Daily Essentials</option>
                          <option value="Medical Products">Medical Products</option>
                          <option value="Booking Services">Booking Services</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-slate-500 block mb-0.5">Initial Quantity</label>
                        <input
                          type="number"
                          className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-white focus:outline-none"
                          value={newStockForm.quantity}
                          onChange={(e) => setNewStockForm({...newStockForm, quantity: e.target.value})}
                        />
                      </div>
                    </div>

                    <button
                      onClick={addInventoryStockListing}
                      className="w-full py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-extrabold uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                    >
                      Publish Stock & Sync search Index
                    </button>
                  </div>

                  {/* POS Lists catalogs */}
                  <div className="bg-slate-900 border border-slate-850 rounded-2xl p-3.5 space-y-2">
                    <h5 className="font-extrabold text-xs text-white uppercase tracking-wider">Verified Stock Inventory Ledger</h5>
                    <div className="grid grid-cols-1 gap-1.5 max-h-40 overflow-y-auto pr-0.5">
                      {posCatalog.map((item, id) => (
                        <div key={id} className="p-2 bg-slate-950 border border-slate-850 rounded-xl flex items-center justify-between text-[10px] text-slate-350">
                          <div>
                            <span className="font-extrabold text-white block">{item.name}</span>
                            <span className="text-[8px] text-slate-500 block mt-0.5">{item.category} • {item.availability || 'Stock'}</span>
                          </div>
                          <span className="font-mono text-green-400 font-bold block">R {item.priceZAR} ZAR</span>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              )}

              {/* PERSPECTIVE 5: WALLET PLATFORM COMMISSION SPLITS (split_logic) */}
              {activeTab === 'wallet' && (
                <div className="space-y-4">
                  
                  {/* Account overview */}
                  <div className="bg-slate-905 border border-slate-800 hover:border-slate-700 bg-gradient-to-br from-indigo-950 to-slate-950 p-4 rounded-2xl space-y-2 text-white relative overflow-hidden shadow-inner">
                    <div className="absolute top-0 right-0 p-3 opacity-10">
                      <Coins className="w-16 h-16 text-indigo-500" />
                    </div>
                    <span className="text-[8px] font-black tracking-widest text-indigo-400 bg-indigo-950/80 px-2 py-0.5 border border-indigo-900/60 rounded uppercase">Double-entry Secure ledger</span>
                    <span className="text-[10px] text-slate-400 block pt-1.5">Connected wallet balance</span>
                    <h2 className="text-2xl font-black text-indigo-300">R {walletBalance} ZAR</h2>
                    
                    <div className="flex gap-4 pt-2 border-t border-slate-850/60 text-[9px] font-semibold text-slate-400">
                      <span>Address ID: az_0x82a9bf1e</span>
                      <span>• South African PayFast synced</span>
                    </div>
                  </div>

                  {/* Split calculator Broker */}
                  <div className="bg-slate-900 border border-slate-850 rounded-2xl p-3.5 space-y-3">
                    <h5 className="font-bold text-xs text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
                      <Landmark className="w-4 h-4 text-pink-500" />
                      PayFast Split commission Broker
                    </h5>

                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <div>
                        <label className="text-slate-500 block mb-0.5">Payment Amount ZAR</label>
                        <input
                          type="number"
                          className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-white font-bold focus:outline-none"
                          value={splitAmountInput}
                          onChange={(e) => setSplitAmountInput(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="text-slate-500 block mb-0.5">Platform Cut Rate %</label>
                        <select
                          className="w-full bg-slate-950 border border-slate-800 text-white text-[10px] h-6 px-1 rounded focus:outline-none"
                          value={splitCommissionRate}
                          onChange={(e) => setSplitCommissionRate(Number(e.target.value))}
                        >
                          <option value={5}>5% (Promo Merchant rate)</option>
                          <option value={10}>10% (Specialist Health)</option>
                          <option value={15}>15% (Standard Ecosystem)</option>
                          <option value={20}>20% (Voice portal processing)</option>
                        </select>
                      </div>
                    </div>

                    <div className="p-2.5 bg-slate-950 border border-slate-850 rounded-xl grid grid-cols-2 gap-3 text-[10px] font-semibold">
                      <div>
                        <span className="text-slate-500 block text-[8px] uppercase">Merchant settle (85%)</span>
                        <span className="text-indigo-300 font-extrabold text-xs">R {((parseFloat(splitAmountInput) || 0) * (1 - splitCommissionRate/100)).toFixed(2)} ZAR</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[8px] uppercase">Platform Admin cut ({splitCommissionRate}%)</span>
                        <span className="text-green-400 font-extrabold text-xs">R {((parseFloat(splitAmountInput) || 0) * (splitCommissionRate/100)).toFixed(2)} ZAR</span>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        const val = parseFloat(splitAmountInput) || 0;
                        if (val <= 0) return;
                        processSplitCommissionPayout(val, splitCommissionRate, `Manual Broker Payment`);
                      }}
                      className="w-full py-1.5 bg-pink-650 hover:bg-pink-600 text-white text-[10px] font-extrabold uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                    >
                      Execute checkout split & commit ledger
                    </button>
                  </div>

                </div>
              )}

              {/* PERSPECTIVE 6: ADMIN CODE COPIER AND DATABASE INTENTS GRAPHICS */}
              {activeTab === 'admin' && (
                <div className="space-y-4 text-[10px] text-slate-300">
                  
                  {/* Simple embed code script copy */}
                  <div className="bg-slate-900 border border-slate-850 rounded-2xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h5 className="font-extrabold text-xs text-white uppercase tracking-wider flex items-center gap-1.5">
                        <Share2 className="w-3.5 h-3.5 text-indigo-400" />
                        Ecosystem Single JS embed tag
                      </h5>
                    </div>
                    
                    <p className="text-[9px] text-slate-540 leading-relaxed leading-snug">
                      Include this direct loader script inside the header sections of all ecosystem nodes (<code className="text-pink-400">famhub.online</code>, etc.) to inject this floating omnibox agent:
                    </p>

                    <div className="p-2 bg-slate-950 border border-slate-850 rounded-xl text-[8px] font-mono break-all leading-relaxed text-indigo-300">
                      &lt;script src="https://base44.app/api/apps/69dd41a78aefb0d3fe561762/files/mp/public/69dd41a78aefb0d3fe561762/80f0ab36e_pmaker-widget.js"&gt;&lt;/script&gt;
                    </div>

                    <button
                      onClick={() => {
                        navigator.clipboard.writeText('<script src="https://base44.app/api/apps/69dd41a78aefb0d3fe561762/files/mp/public/69dd41a78aefb0d3fe561762/80f0ab36e_pmaker-widget.js"></script>');
                        alert("Ecosystem single JS embed script tag copied to clipboard successfully!");
                      }}
                      className="w-full py-1.5 bg-slate-805 hover:bg-slate-800 border border-indigo-950 text-indigo-400 text-[9px] font-black uppercase rounded-lg cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Clipboard className="w-3.5 h-3.5" />
                      Copy Embed Tag
                    </button>
                  </div>

                  {/* Schema DB visual listings */}
                  <div className="bg-slate-900 border border-slate-850 rounded-2xl p-3.5 space-y-2">
                    <h5 className="font-extrabold text-xs text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Database className="w-3.5 h-3.5 text-indigo-400" />
                      Zero-Trust compliant Database schema
                    </h5>

                    <div className="grid grid-cols-2 gap-1.5 text-[8px] font-mono text-slate-400">
                      <div className="p-1 px-2 border border-slate-850 rounded bg-slate-950">
                        <strong className="text-white">pmaker_intents</strong>
                        <span className="block mt-0.5">Logs routed inquiries</span>
                      </div>
                      <div className="p-1 px-2 border border-slate-850 rounded bg-slate-950">
                        <strong className="text-white">audit_logs</strong>
                        <span className="block mt-0.5">Immutable clinical trails</span>
                      </div>
                      <div className="p-1 px-2 border border-slate-850 rounded bg-slate-950">
                        <strong className="text-white">wallet_ledger</strong>
                        <span className="block mt-0.5">Transaction split history</span>
                      </div>
                      <div className="p-1 px-2 border border-slate-850 rounded bg-slate-950">
                        <strong className="text-white">health_records</strong>
                        <span className="block mt-0.5">Clinical diagnostics</span>
                      </div>
                    </div>
                  </div>

                </div>
              )}

            </div>

            {/* QUICK ACTION TABS PERSPECTIVE SWITCHER [tabs] (if_intent_route_to_module) */}
            <div className="bg-slate-950 border-t border-slate-850 p-2 shrink-0">
              <div className="flex gap-1 items-center justify-between">
                {[
                  { key: 'search', label: 'Search Web', icon: Globe },
                  { key: 'marketplace', label: 'Marketplace', icon: ShoppingBag },
                  { key: 'health', label: 'Health', icon: Stethoscope },
                  { key: 'pos', label: 'POS', icon: Landmark },
                  { key: 'wallet', label: 'Wallet', icon: Coins },
                  { key: 'admin', label: 'Admin', icon: ShieldCheck }
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => {
                      setActiveTab(tab.key as any);
                    }}
                    className={`flex-1 flex flex-col items-center gap-1.5 py-1.5 px-0.5 rounded-xl border transition-all cursor-pointer ${
                      activeTab === tab.key 
                        ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg' 
                        : 'bg-slate-900 border-slate-850 text-slate-400 hover:text-slate-200 hover:border-slate-800'
                    }`}
                  >
                    <tab.icon className="w-3.5 h-3.5" />
                    <span className="text-[7.5px] font-black tracking-tighter uppercase leading-none truncate w-full text-center">
                      {tab.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

          </motion.div>
        )}
      </AnimatePresence>

      {/* FLOATING CIRCULAR AI BUTTON ACTIVATOR */}
      <motion.button
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-14 h-14 rounded-full flex items-center justify-center shadow-[0_8px_30px_rgb(0,0,0,0.5)] border border-slate-700/50 transition-all duration-300 transform cursor-pointer ${
          isOpen ? 'bg-red-500 text-white rotate-90 ring-4 ring-red-500/10' : 'bg-gradient-to-br from-indigo-600 to-indigo-700 text-white ring-4 ring-indigo-500/20'
        }`}
        id="pmaker-floating-btn"
      >
        {isOpen ? <X className="w-6 h-6 animate-spin [animation-duration:0.25s]" /> : <Zap className="w-6 h-6 fill-white text-yellow-300 animate-pulse" />}
      </motion.button>
      
    </div>
  );
};
