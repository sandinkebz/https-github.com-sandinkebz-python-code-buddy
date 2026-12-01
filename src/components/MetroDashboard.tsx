import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Square, Shield, ShieldCheck, CheckCircle2, AlertCircle, Coins, Zap, Search, 
  MessageSquare, User, Briefcase, Settings, Plus, Star, Heart, X, Sparkles, 
  ShoppingCart, RefreshCw, Send, Check, FileText, ChevronRight, Stethoscope, 
  Activity, ClipboardList, BookOpen, Clock, AlertTriangle, Key, ArrowRight,
  MapPin, ShoppingBag, Truck, AppWindow, Play, UserCheck, ShieldAlert
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { QRCodeSVG } from 'qrcode.react';

// Type declarations
interface Prescription {
  id: string;
  patientName: string;
  doctorName: string;
  clinicName?: string;
  medications: string[];
  status: 'issued' | 'dispensed' | 'cancelled';
  date: string;
  amount: number;
  category?: string;
}

interface MetroDashboardProps {
  selectedRole: 'patient' | 'doctor' | 'pharmacy' | 'admin';
  setSelectedRole: (role: 'patient' | 'doctor' | 'pharmacy' | 'admin') => void;
  isLightMode: boolean;
  setIsLightMode: (b: boolean) => void;
  activeTab: string;
  setActiveTab: (tab: any) => void;
  mode: 'hub' | 'business' | 'health';
  setMode: (m: any) => void;
  prescriptions: Prescription[];
  setPrescriptions: React.Dispatch<React.SetStateAction<Prescription[]>>;
  globalProducts: any[];
  setGlobalProducts: any;
  globalOrders: any[];
  setGlobalOrders: any;
  userEmail: string;
  mobileBackTrigger?: number;
  onOpenScreen?: (screenId: string) => void;
  onCloseScreen?: () => void;
}

// Simulated South African businesses inside Swiper deck
const DISCOVERY_SHOPS = [
  {
    id: 'shop-soweto',
    name: 'Soweto eMD Spaza Pharmacy',
    category: 'Pharmacies',
    rating: 4.8,
    reviews: 142,
    distance: '1.2 km',
    slogan: 'Community chronic care & local dispensing',
    emoji: '💊',
    bannerColor: 'from-blue-600 to-indigo-700',
    products: [
      { id: 'p1', name: 'Aspirin Pain Reliever (10pk)', price: 45.00, category: 'Fever & Pain', emoji: '💊' },
      { id: 'p2', name: 'Panado Paracetamol Tabs', price: 29.99, category: 'Fever & Pain', emoji: '🩹' },
      { id: 'p3', name: 'Multivitamin Wellness Gummies', price: 120.00, category: 'OTC Pharmacy', emoji: '🧸' },
      { id: 'p4', name: 'Allergex Allergy Relief Creams', price: 65.00, category: 'OTC Pharmacy', emoji: '🧪' }
    ]
  },
  {
    id: 'shop-impilo',
    name: 'Impilo Biotech GP Clinic & Dispensary',
    category: 'Clinics',
    rating: 4.9,
    reviews: 310,
    distance: '3.4 km',
    slogan: 'Same-day consultation & premium generics',
    emoji: '🏥',
    bannerColor: 'from-purple-600 to-indigo-800',
    products: [
      { id: 'pp1', name: 'Blood Pressure Monitor Cuff', price: 349.00, category: 'Chronic Care', emoji: '🩺' },
      { id: 'pp2', name: 'Asthma Steroid Inhaler (Albuterol)', price: 189.00, category: 'Chronic Care', emoji: '💨' },
      { id: 'pp3', name: 'Surgical Facemasks (Pack of 50)', price: 79.99, category: 'OTC Pharmacy', emoji: '😷' }
    ]
  },
  {
    id: 'shop-senaoane',
    name: 'Senaoane Organic Spaza',
    category: 'Organic Spazas',
    rating: 4.6,
    reviews: 95,
    distance: '0.8 km',
    slogan: 'Fresh local dairy, Amasi & traditional meals',
    emoji: '🥬',
    bannerColor: 'from-emerald-600 to-teal-700',
    products: [
      { id: 'sp1', name: 'Amasi Nourishing Cultured Milk (5L)', price: 89.99, category: 'Fresh Dairy', emoji: '🥛' },
      { id: 'sp2', name: 'Stone Ground Maize Meal (10kg)', price: 129.99, category: 'Daily Essentials', emoji: '🌽' },
      { id: 'sp3', name: 'Local Wild Honey Jar (500g)', price: 95.00, category: 'Daily Essentials', emoji: '🍯' }
    ]
  },
  {
    id: 'shop-wellness',
    name: 'Khayelitsha Naturopath & Wellness Corner',
    category: 'Specialists',
    rating: 4.7,
    reviews: 83,
    distance: '2.5 km',
    slogan: 'Herbal remedies and nutritional advice',
    emoji: '🌿',
    bannerColor: 'from-amber-600 to-yellow-600',
    products: [
      { id: 'w1', name: 'Traditional Rooibos Tea Elixir', price: 55.00, category: 'Daily Essentials', emoji: '☕' },
      { id: 'w2', name: 'Organic CBD Capsules (30pk)', price: 299.00, category: 'Chronic Care', emoji: '💊' },
      { id: 'w3', name: 'Aloe Ferox Soothing Serum', price: 110.00, category: 'OTC Pharmacy', emoji: '🧴' }
    ]
  }
];

export function MetroDashboard({
  selectedRole,
  setSelectedRole,
  isLightMode,
  setIsLightMode,
  activeTab,
  setActiveTab,
  mode,
  setMode,
  prescriptions,
  setPrescriptions,
  globalProducts,
  setGlobalProducts,
  globalOrders,
  setGlobalOrders,
  userEmail,
  mobileBackTrigger,
  onOpenScreen,
  onCloseScreen
}: MetroDashboardProps) {

  // Universal state for active clicked overlay
  const [activeOverlay, setActiveOverlay] = useState<string | null>(null);

  // Quick Action feedback alerts
  const [quickFeedback, setQuickFeedback] = useState<{message: string; type: 'success' | 'info'} | null>(null);

  // Scanning simulation state
  const [scanProgress, setScanProgress] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState('');
  const [scannedScriptId, setScannedScriptId] = useState('');

  // Tinder Swiper discovery states
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [tinderDeck, setTinderDeck] = useState(DISCOVERY_SHOPS);
  const [cardIndex, setCardIndex] = useState(0);
  const [swipeDirection, setSwipeDirection] = useState<'left' | 'right' | null>(null);
  
  // mrD style Catalog states
  const [selectedShop, setSelectedShop] = useState<typeof DISCOVERY_SHOPS[0] | null>(null);
  const [storeSearch, setStoreSearch] = useState('');
  const [storeCategory, setStoreCategory] = useState('All');

  // Sync opening and closing screen actions with the global navigation stack
  useEffect(() => {
    if (activeOverlay) {
      onOpenScreen?.(activeOverlay);
    } else if (selectedShop) {
      onOpenScreen?.(`shop-${selectedShop.id}`);
    } else {
      onCloseScreen?.();
    }
  }, [activeOverlay, selectedShop]);

  // Sync hardware or header back gestures to pop state variables in order
  useEffect(() => {
    if (mobileBackTrigger && mobileBackTrigger > 0) {
      if (activeOverlay) {
        setActiveOverlay(null);
      } else if (selectedShop) {
        setSelectedShop(null);
      }
    }
  }, [mobileBackTrigger]);
  const [cart, setCart] = useState<{ id: string; name: string; price: number; quantity: number; emoji: string }[]>([]);

  // 3-Click Locked UX Step tracker
  // We explicitly log each step's click count to demonstrate visual validation constraints.
  const [payoutStep, setPayoutStep] = useState<number>(0); 
  const [isProcessingTransaction, setIsProcessingTransaction] = useState(false);
  
  // Doctor manual Consult simulation drawer state
  const [docPatient, setDocPatient] = useState('John Doe');
  const [docDiagnosis, setDocDiagnosis] = useState('Mild respiratory infection');
  const [docMeds, setDocMeds] = useState<string[]>(['Amoxicillin 500mg', 'Panado Tablets']);
  const [isDocPrescribing, setIsDocPrescribing] = useState(false);

  // Pharmacy dispense workflow steps
  const [pharmaSelectedScript, setPharmaSelectedScript] = useState<string>('');
  const [pharmaDispenseStep, setPharmaDispenseStep] = useState(0);

  // Trigger temporary toast feedback
  const triggerFeedback = (message: string, type: 'success' | 'info' = 'success') => {
    setQuickFeedback({ message, type });
    setTimeout(() => setQuickFeedback(null), 3000);
  };

  // 1-Click Pay simulation: max 3 clicks
  const [payRecipient, setPayRecipient] = useState('');
  const [payAmount, setPayAmount] = useState('150');
  const [payStatus, setPayStatus] = useState<'idle' | 'confirming' | 'completed'>('idle');

  // Unified QR Code generator modal data
  const [qrModalScript, setQrModalScript] = useState<Prescription | null>(null);

  // Handle Swipe right or Swipe Button
  const handleLikeShop = (shop: typeof DISCOVERY_SHOPS[0]) => {
    setSwipeDirection('right');
    triggerFeedback(`Matched with ${shop.name}! Catalog Loading.`, 'success');
    setTimeout(() => {
      setSelectedShop(shop);
      setCart([]);
      setSwipeDirection(null);
    }, 400);
  };

  const handleSkipShop = () => {
    setSwipeDirection('left');
    setTimeout(() => {
      setCardIndex((prev) => (prev + 1) % tinderDeck.length);
      setSwipeDirection(null);
    }, 400);
  };

  // Add product to cart (mrD module)
  const addToCart = (product: { id: string; name: string; price: number; emoji: string }) => {
    setCart(prev => {
      const exists = prev.find(item => item.id === product.id);
      if (exists) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    triggerFeedback(`Added "${product.name}" to cart (Click 1/3)`, 'info');
  };

  // Settle cart checking: strictly 3 clicks max
  const handleCartCheckout = async () => {
    if (cart.length === 0) return;
    setIsProcessingTransaction(true);
    setPayoutStep(1); // Click 1: Cart open and check info
    
    // Animate transition
    setTimeout(() => {
      setPayoutStep(2); // Click 2: Settle split authorization
      setIsProcessingTransaction(false);
    }, 1200);
  };

  const finalizePurchase = () => {
    setIsProcessingTransaction(true);
    // Click 3: Complete & execute split token ledger payout
    setTimeout(() => {
      const newOrders = [
        {
          id: `ORD-${Math.floor(Math.random() * 89999 + 10000)}`,
          customer: 'Verified Swiper Citizen',
          items: cart.length,
          total: cart.reduce((sum, i) => sum + i.price * i.quantity, 0),
          date: new Date().toISOString().split('T')[0],
          status: 'completed',
          type: 'Azania Token Wallet payment',
          store: selectedShop?.name || 'Local Spaza'
        },
        ...globalOrders
      ];
      setGlobalOrders(newOrders);
      
      const totalCost = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
      const commission = (totalCost * 0.15).toFixed(2);
      const cut = (totalCost * 0.85).toFixed(2);

      triggerFeedback(`Settle Completed! R${totalCost.toFixed(2)} transferred. Split: 85% to ${selectedShop?.name}, 15% Platform Split.`, 'success');
      
      // Reset values
      setCart([]);
      setPayoutStep(0);
      setSelectedShop(null);
      setIsProcessingTransaction(false);
    }, 1500);
  };

  // Initiate QR scanner simulation
  const triggerScanSimulation = () => {
    setIsScanning(true);
    setScanProgress(0);
    setScanMessage('Powering safe visual recognition beam...');
    
    // Animate progress with glow effect
    const interval = setInterval(() => {
      setScanProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            setIsScanning(false);
            const pendingScript = prescriptions.find(p => p.status === 'issued') || prescriptions[0];
            if (pendingScript) {
              setScannedScriptId(pendingScript.id);
              triggerFeedback(`Found prescription barcode: ${pendingScript.id}!`, 'success');
              // Let us switch tab or open prescription
              setQrModalScript(pendingScript);
            } else {
              setScanMessage('Failed. No pending prescriptions available in EMR queue.');
              setTimeout(() => setIsScanning(false), 2000);
            }
          }, 800);
          return 100;
        }
        
        if (prev === 20) setScanMessage('Reading security holographic watermark... (ISO-27001)');
        if (prev === 60) setScanMessage('Comparing localized POPIA electronic hash... (Verified)');
        if (prev === 85) setScanMessage('Locking digital e-script payload...');
        return prev + 5;
      });
    }, 150);
  };

  // Doctors generation script: Max 3 clicks
  const executeDoctorPrescription = () => {
    if (!docPatient) return;
    setIsDocPrescribing(true);

    setTimeout(() => {
      const newPrescription: Prescription = {
        id: `AZS-${Math.floor(Math.random() * 89999 + 10000)}`,
        patientName: docPatient,
        doctorName: 'Dr. Z N Mngomezulu',
        clinicName: 'Soweto Medical Center',
        medications: docMeds,
        status: 'issued',
        date: new Date().toLocaleDateString('en-ZA'),
        amount: parseFloat((Math.random() * 150 + 45).toFixed(2)),
        category: 'Chronic'
      };

      setPrescriptions([newPrescription, ...prescriptions]);
      triggerFeedback(`e-Script ${newPrescription.id} generated for ${docPatient}!`, 'success');
      
      // Reset state
      setIsDocPrescribing(false);
      setActiveOverlay(null);
    }, 1500);
  };

  // QR PDF trigger helper
  const handleDownloadPDF = (p: Prescription) => {
    try {
      const doc = new jsPDF();
      doc.setFont("helvetica", "bold");
      doc.text("AZANIA HEALTH EMED RECORD SYSTEM", 20, 20);
      doc.setFont("helvetica", "normal");
      doc.text(`Prescription Token Serial: ${p.id}`, 20, 30);
      doc.text(`Patient: ${p.patientName}`, 20, 40);
      doc.text(`Clinician: ${p.doctorName}`, 20, 50);
      doc.text(`Settle Value: R${p.amount}`, 20, 60);
      doc.text(`Authorized Date: ${p.date}`, 20, 70);
      doc.text(`Authorized Medication:`, 20, 85);
      doc.text(p.medications.join(", "), 30, 95);
      doc.text(`Certified: POPIA Regulatory Secure - National Health Code (SA)`, 20, 115);
      
      doc.save(`Azania_Script_${p.id}.pdf`);
      triggerFeedback("Secure regulatory PDF script generated!", "success");
    } catch (e) {
      alert("PDF direct generation skipped: browser security limits.");
    }
  };

  // Helper filters for Tinder discovery category row
  const categories = ['All', 'Clinics', 'Pharmacies', 'Organic Spazas', 'Specialists'];
  const filteredShops = tinderDeck.filter(s => selectedCategory === 'All' || s.category === selectedCategory);

  return (
    <div className="space-y-8 select-none">
      
      {/* QUICK METRO FEEDBACK FLOATER */}
      <AnimatePresence>
        {quickFeedback && (
          <motion.div 
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-4 right-4 z-50 px-5 py-3.5 rounded-2xl shadow-xl flex items-center gap-3 border text-xs font-black min-w-[280px] ${
              quickFeedback.type === 'success' 
                ? 'bg-emerald-500 border-emerald-400 text-white shadow-emerald-500/10'
                : 'bg-indigo-600 border-indigo-500 text-white shadow-indigo-600/10'
            }`}
          >
            <Sparkles className="w-4 h-4 fill-white shrink-0 animate-spin" />
            <span>{quickFeedback.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* QUICK ACTION HEADER STRIP (Circle action buttons requested by user) */}
      <div className="bg-gradient-to-r from-purple-800 to-indigo-900 border border-purple-500/25 p-5 rounded-3xl text-left text-white shadow-md relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/[0.02] pointer-events-none" />
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-black uppercase text-amber-300 bg-amber-400/15 border border-amber-400/20 px-2.5 py-0.5 rounded-full tracking-widest leading-none">
                {selectedRole.toUpperCase()} INTERFACE CORE
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight mt-1">Azania Unified Command Grid</h1>
            <p className="text-[11px] text-slate-350 mt-0.5">Windows 8 Fluid live tile dashboard. Fully locked UI/UX with a strict 3-click action constraint.</p>
          </div>

          {/* Quick Circular Action Buttons Row */}
          <div className="flex items-center gap-4 bg-slate-900/60 p-2.5 rounded-2xl border border-white/5 shadow-inner">
            <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 pl-1.5 hidden lg:inline">Quick Action:</span>
            
            {/* Action 1: QR Scan */}
            <button 
              onClick={() => {
                setActiveOverlay('quick-scan');
                triggerScanSimulation();
              }}
              className="p-3 bg-purple-600 hover:bg-purple-700 active:scale-95 text-white rounded-full transition-all cursor-pointer relative group flex justify-center items-center shadow-lg hover:shadow-purple-500/30"
              title="Initiate script visual barcode scan"
            >
              <Zap className="w-4 h-4" />
              <span className="absolute -top-1 -right-1 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
              </span>
            </button>

            {/* Action 2: Quick split micro-transaction payout */}
            <button 
              onClick={() => {
                setPayStatus('idle');
                setPayAmount('150');
                setActiveOverlay('quick-payout');
              }}
              className="p-3 bg-pink-600 hover:bg-pink-700 active:scale-95 text-white rounded-full transition-all cursor-pointer relative group flex justify-center items-center shadow-lg hover:shadow-pink-500/30"
              title="Fast pay doctor consult claim"
            >
              <Coins className="w-4 h-4" />
            </button>

            {/* Action 3: Transfer local token */}
            <button 
              onClick={() => {
                triggerFeedback("Ledger synchronizing with South African SARB CBDC node... (Secured)", "info");
              }}
              className="p-3 bg-teal-600 hover:bg-teal-750 active:scale-95 text-white rounded-full transition-all cursor-pointer relative group flex justify-center items-center shadow-lg hover:shadow-teal-500/30"
              title="Settle ledger balance"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* WINDOWS 8 INSPIRED ACTIVE LIVE TILES GRID */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-5">
        
        {/* CITIZEN ROLES TILES */}
        {selectedRole === 'patient' && (
          <>
            {/* Tile 1: Scan Prescription (Wide Rectangular) */}
            <motion.div 
              whileHover={{ scale: 1.02, y: -2 }}
              onClick={() => {
                setActiveOverlay('quick-scan');
                triggerScanSimulation();
              }}
              className="col-span-2 bg-[#0078d7] hover:bg-[#006cc1] p-5 rounded-2xl text-left text-white cursor-pointer relative shadow-md overflow-hidden flex flex-col justify-between h-36 border border-white/10"
            >
              <div className="flex justify-between items-start">
                <div className="p-2.5 bg-white/15 rounded-xl">
                  <Zap className="w-6 h-6 animate-pulse" />
                </div>
                <span className="text-[10px] font-black uppercase bg-white/15 px-2.0 py-0.5 rounded tracking-wide">Live Barcode</span>
              </div>
              <div>
                <p className="text-sm font-black uppercase tracking-wider">Fast Scan e-Script</p>
                <p className="text-[11px] text-slate-100 opacity-80 mt-0.5">Visual verification with automatic dispenser queue dispatch</p>
              </div>
            </motion.div>

            {/* Tile 2: Airbnb Swiper (Wide Rectangular) */}
            <motion.div 
              whileHover={{ scale: 1.02, y: -2 }}
              onClick={() => {
                setActiveOverlay('explore-tinder');
              }}
              className="col-span-2 bg-[#7b2ff7] hover:bg-[#6824d8] p-5 rounded-2xl text-left text-white cursor-pointer relative shadow-md overflow-hidden flex flex-col justify-between h-36 border border-white/10"
            >
              <div className="flex justify-between items-start">
                <div className="p-2.5 bg-white/15 rounded-xl">
                  <ShoppingBag className="w-6 h-6" />
                </div>
                <span className="text-[10px] font-black uppercase bg-white/15 px-2.0 py-0.5 rounded tracking-wide">Airbnb & Tinder Swiper</span>
              </div>
              <div>
                <p className="text-sm font-black uppercase tracking-wider">Discover Businesses</p>
                <p className="text-[11px] text-slate-100 opacity-80 mt-0.5">Explore local stores with Tinder swipe, mrD food style products grid</p>
              </div>
            </motion.div>

            {/* Tile 3: My Portal Wallet (Square) */}
            <motion.div 
              whileHover={{ scale: 1.02, y: -2 }}
              onClick={() => setActiveOverlay('wallet-hub')}
              className="col-span-1 bg-[#107c41] hover:bg-[#0d6333] p-5 rounded-2xl text-left text-white cursor-pointer relative shadow-md overflow-hidden flex flex-col justify-between h-36 border border-white/10"
            >
              <div className="p-2.5 bg-white/15 rounded-xl w-fit">
                <Coins className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-wider">My Ledger Wallet</p>
                <p className="text-[10px] text-emerald-100 opacity-85 block mt-0.5 font-bold">R150.00 Centered</p>
              </div>
            </motion.div>

            {/* Tile 4: Ask P-Maker Friend (Square) */}
            <motion.div 
              whileHover={{ scale: 1.02, y: -2 }}
              onClick={() => setActiveTab('chatbot')}
              className="col-span-1 bg-[#d83b01] hover:bg-[#b83201] p-5 rounded-2xl text-left text-white cursor-pointer relative shadow-md overflow-hidden flex flex-col justify-between h-36 border border-white/10"
            >
              <div className="p-2.5 bg-white/15 rounded-xl w-fit">
                <MessageSquare className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-wider">Ask P-Maker AI</p>
                <p className="text-[10px] text-orange-100 opacity-85 block mt-0.5">Gemini Diagnostic</p>
              </div>
            </motion.div>

            {/* Tile 5: My Active Scripts List (Square) */}
            <motion.div 
              whileHover={{ scale: 1.02, y: -2 }}
              onClick={() => setActiveOverlay('my-prescriptions')}
              className="col-span-1 bg-[#ae113c] hover:bg-[#8e0d31] p-5 rounded-2xl text-left text-white cursor-pointer relative shadow-md overflow-hidden flex flex-col justify-between h-36 border border-white/10"
            >
              <div className="p-2.5 bg-white/15 rounded-xl w-fit flex items-center justify-between">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-wider">Active Scripts</p>
                <span className="bg-white/20 text-white font-extrabold text-[9.5px] px-2 py-0.5 rounded mt-0.5 inline-block">
                  {prescriptions.filter(p => p.status === 'issued').length} Active Issued
                </span>
              </div>
            </motion.div>

            {/* Tile 6: Secure Compliance Verification (Square) */}
            <motion.div 
              whileHover={{ scale: 1.02, y: -2 }}
              onClick={() => setActiveOverlay('security-trust')}
              className="col-span-1 bg-[#5122d1] hover:bg-[#411baf] p-5 rounded-2xl text-left text-white cursor-pointer relative shadow-md overflow-hidden flex flex-col justify-between h-36 border border-white/10"
            >
              <div className="p-2.5 bg-white/15 rounded-xl w-fit">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-wider">Security & Trust</p>
                <p className="text-[10px] text-white opacity-85 mt-0.5 font-semibold">POPIA Regulatory</p>
              </div>
            </motion.div>
          </>
        )}

        {/* DOCTOR ROLES TILES */}
        {selectedRole === 'doctor' && (
          <>
            {/* Tile 1: Consult & Prescribe (Wide Rectangular) */}
            <motion.div 
              whileHover={{ scale: 1.02, y: -2 }}
              onClick={() => setActiveOverlay('doctor-consult')}
              className="col-span-2 bg-[#ae113c] hover:bg-[#8e0d31] p-5 rounded-2xl text-left text-white cursor-pointer relative shadow-md overflow-hidden flex flex-col justify-between h-36 border border-white/10"
            >
              <div className="flex justify-between items-start">
                <div className="p-2.5 bg-white/15 rounded-xl">
                  <Stethoscope className="w-6 h-6 animate-pulse" />
                </div>
                <span className="text-[10px] font-black uppercase bg-white/15 px-2.5 py-0.5 rounded tracking-wide">Clinical GP</span>
              </div>
              <div>
                <p className="text-sm font-black uppercase tracking-wider">GP Clinical Consultation</p>
                <p className="text-[11px] text-slate-100 opacity-80 mt-0.5">Authorise diagnostics, generate instant secure prescription split payouts</p>
              </div>
            </motion.div>

            {/* Tile 2: Search EMR Patients Cards (Wide Rectangular) */}
            <motion.div 
              whileHover={{ scale: 1.02, y: -2 }}
              onClick={() => triggerFeedback("Holographic EMR search synchronized successfully. 3 patients mapped.", "info")}
              className="col-span-2 bg-[#0078d7] hover:bg-[#006cc1] p-5 rounded-2xl text-left text-white cursor-pointer relative shadow-md overflow-hidden flex flex-col justify-between h-36 border border-white/10"
            >
              <div className="flex justify-between items-start">
                <div className="p-2.5 bg-white/15 rounded-xl">
                  <ClipboardList className="w-6 h-6" />
                </div>
                <span className="text-[10px] font-black uppercase bg-white/15 px-2.5 py-0.5 rounded tracking-wide">3 Registered list</span>
              </div>
              <div>
                <p className="text-sm font-black uppercase tracking-wider">Verify EMR Patient Files</p>
                <p className="text-[11px] text-slate-100 opacity-80 mt-0.5">Synchronized ISO-27001 diagnostics logs</p>
              </div>
            </motion.div>

            {/* Tile 3: My Platform Wallet (Square) */}
            <motion.div 
              whileHover={{ scale: 1.02, y: -2 }}
              onClick={() => setActiveOverlay('wallet-hub')}
              className="col-span-1 bg-[#107c41] hover:bg-[#0d6333] p-5 rounded-2xl text-left text-white cursor-pointer relative shadow-md overflow-hidden flex flex-col justify-between h-36 border border-white/10"
            >
              <div className="p-2.5 bg-white/15 rounded-xl w-fit">
                <Coins className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-wider">Practice Ledger</p>
                <p className="text-[10px] text-emerald-100 opacity-85 block mt-0.5 font-bold">R150.00 Centered</p>
              </div>
            </motion.div>

            {/* Tile 4: Calendar Appointments (Square) */}
            <motion.div 
              whileHover={{ scale: 1.02, y: -2 }}
              onClick={() => triggerFeedback("Opening interactive bookings calendar...", "info")}
              className="col-span-1 bg-[#d83b01] hover:bg-[#b83201] p-5 rounded-2xl text-left text-white cursor-pointer relative shadow-md overflow-hidden flex flex-col justify-between h-36 border border-white/10"
            >
              <div className="p-2.5 bg-white/15 rounded-xl w-fit">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-wider">GP Bookings</p>
                <span className="bg-white/20 text-white font-extrabold text-[9.5px] px-2 py-0.5 rounded mt-0.5 inline-block">
                  2 Pending Today
                </span>
              </div>
            </motion.div>
          </>
        )}

        {/* PHARMACY ROLES TILES */}
        {selectedRole === 'pharmacy' && (
          <>
            {/* Tile 1: Settle & Dispense e-Prescriptions (Wide Rectangular) */}
            <motion.div 
              whileHover={{ scale: 1.02, y: -2 }}
              onClick={() => {
                setActiveOverlay('pharmacy-dispense');
                setPharmaDispenseStep(0);
              }}
              className="col-span-2 bg-[#107c41] hover:bg-[#0d6333] p-5 rounded-2xl text-left text-white cursor-pointer relative shadow-md overflow-hidden flex flex-col justify-between h-36 border border-white/10"
            >
              <div className="flex justify-between items-start">
                <div className="p-2.5 bg-white/15 rounded-xl">
                  <Plus className="w-6 h-6" />
                </div>
                <span className="text-[10px] font-black uppercase bg-white/15 px-2.5 py-0.5 rounded tracking-wide">EMR Queue</span>
              </div>
              <div>
                <p className="text-sm font-black uppercase tracking-wider">Dispense e-Script</p>
                <p className="text-[11px] text-slate-100 opacity-80 mt-0.5">Process incoming patient medical codes with instantaneous payout splits</p>
              </div>
            </motion.div>

            {/* Tile 2: Product & Stock Inventory Storefront (Wide Rectangular) */}
            <motion.div 
              whileHover={{ scale: 1.02, y: -2 }}
              onClick={() => triggerFeedback("Synchronized stock levels. 6 core products online.", "info")}
              className="col-span-2 bg-[#d83b01] hover:bg-[#b83201] p-5 rounded-2xl text-left text-white cursor-pointer relative shadow-md overflow-hidden flex flex-col justify-between h-36 border border-white/10"
            >
              <div className="flex justify-between items-start">
                <div className="p-2.5 bg-white/15 rounded-xl">
                  <ClipboardList className="w-6 h-6" />
                </div>
                <span className="text-[10px] font-black uppercase bg-white/15 px-2.5 py-0.5 rounded tracking-wide">6 Items</span>
              </div>
              <div>
                <p className="text-sm font-black uppercase tracking-wider">Manage Store Stock</p>
                <p className="text-[11px] text-slate-100 opacity-80 mt-0.5">Verify quantities, pricing, and suppliers on mrD style customer catalog</p>
              </div>
            </motion.div>

            {/* Tile 3: My Wallet Ledger (Square) */}
            <motion.div 
              whileHover={{ scale: 1.02, y: -2 }}
              onClick={() => setActiveOverlay('wallet-hub')}
              className="col-span-1 bg-[#0078d7] hover:bg-[#006cc1] p-5 rounded-2xl text-left text-white cursor-pointer relative shadow-md overflow-hidden flex flex-col justify-between h-36 border border-white/10"
            >
              <div className="p-2.5 bg-white/15 rounded-xl w-fit">
                <Coins className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-wider">Vendor Coins</p>
                <p className="text-[10px] text-blue-100 opacity-85 block mt-0.5 font-bold">R150.00 Centered</p>
              </div>
            </motion.div>

            {/* Tile 4: Active Customer Orders (Square) */}
            <motion.div 
              whileHover={{ scale: 1.02, y: -2 }}
              onClick={() => triggerFeedback("2 active online orders waiting delivery dispatch.", "info")}
              className="col-span-1 bg-[#5122d1] hover:bg-[#411baf] p-5 rounded-2xl text-left text-white cursor-pointer relative shadow-md overflow-hidden flex flex-col justify-between h-36 border border-white/10"
            >
              <div className="p-2.5 bg-white/15 rounded-xl w-fit">
                <Truck className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-wider">Orders Settle</p>
                <span className="bg-white/20 text-white font-extrabold text-[9.5px] px-2 py-0.5 rounded mt-0.5 inline-block">
                  {globalOrders.length} Completed
                </span>
              </div>
            </motion.div>
          </>
        )}

        {/* ADMIN ROLES TILES */}
        {selectedRole === 'admin' && (
          <>
            {/* Tile 1: Control Room Auditing & Security Logs (Wide) */}
            <motion.div 
              whileHover={{ scale: 1.02, y: -2 }}
              onClick={() => setActiveTab('database')}
              className="col-span-2 bg-[#0078d7] hover:bg-[#006cc1] p-5 rounded-2xl text-left text-white cursor-pointer relative shadow-md overflow-hidden flex flex-col justify-between h-36 border border-white/10"
            >
              <div className="flex justify-between items-start">
                <div className="p-2.5 bg-white/15 rounded-xl">
                  <ShieldCheck className="w-6 h-6 animate-pulse" />
                </div>
                <span className="text-[10px] font-black uppercase bg-white/15 px-2.5 py-0.5 rounded tracking-wide">ISO-27001 Admin</span>
              </div>
              <div>
                <p className="text-sm font-black uppercase tracking-wider">Security Auditor Room</p>
                <p className="text-[11px] text-slate-100 opacity-80 mt-0.5">Track system POPIA access denials, Deno.js AI sandboxes, logs sync</p>
              </div>
            </motion.div>

            {/* Tile 2: Multi-Platform Sync Hub (Wide) */}
            <motion.div 
              whileHover={{ scale: 1.02, y: -2 }}
              onClick={() => triggerFeedback("All micro-platform nodes synchronized successfully. Latency: 4ms.", "success")}
              className="col-span-2 bg-[#5122d1] hover:bg-[#411baf] p-5 rounded-2xl text-left text-white cursor-pointer relative shadow-md overflow-hidden flex flex-col justify-between h-36 border border-white/10"
            >
              <div className="flex justify-between items-start">
                <div className="p-2.5 bg-white/15 rounded-xl">
                  <RefreshCw className="w-6 h-6" />
                </div>
                <span className="text-[10px] font-black uppercase bg-white/15 px-2.5 py-0.5 rounded tracking-wide">n8n Online</span>
              </div>
              <div>
                <p className="text-sm font-black uppercase tracking-wider">Ecosystem Node Links</p>
                <p className="text-[11px] text-purple-100 opacity-80 mt-0.5">Real-time webhooks emit on low stock flags directly to Google Sheets</p>
              </div>
            </motion.div>
          </>
        )}
      </div>

      {/* CLICKS / REDUCED ACTIONS AND COLLAPSIBLE MENU AREA OVERLAYS */}
      <AnimatePresence>
        {activeOverlay && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            {/* Slide up panel design requested with smooth entries */}
            <motion.div 
              initial={{ y: 150, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 200, opacity: 0, scale: 0.95 }}
              transition={{ type: 'spring', damping: 25, stiffness: 180 }}
              className="bg-white text-slate-900 rounded-3xl w-full max-w-2xl border border-slate-200 shadow-2xl relative overflow-hidden flex flex-col"
              style={{ maxHeight: '90vh' }}
            >
              
              {/* Header */}
              <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-indigo-600 animate-ping" />
                  <h3 className="font-extrabold text-slate-900 uppercase tracking-tight text-xs">
                    {activeOverlay === 'quick-scan' && "Holographic Barcode e-Script Scanner Panel"}
                    {activeOverlay === 'quick-payout' && "Execute Split Commission Authorisation (Click 1/2)"}
                    {activeOverlay === 'explore-tinder' && "Swiper Discovery Engine — Airbnb Filter"}
                    {activeOverlay === 'wallet-hub' && "Azania Token Ledger Vault"}
                    {activeOverlay === 'my-prescriptions' && "Active Authorized Patient Scripts List"}
                    {activeOverlay === 'security-trust' && "Zero-Trust POPIA Framework Verification"}
                    {activeOverlay === 'doctor-consult' && "Issue Secure Digital Script Code — Clinician Workstation"}
                    {activeOverlay === 'pharmacy-dispense' && "Verify & Settle Dispense Order Claims Queue"}
                  </h3>
                </div>
                <button 
                  onClick={() => {
                    setActiveOverlay(null);
                    setScanProgress(0);
                    setIsScanning(false);
                  }}
                  className="p-1 px-2.5 bg-slate-200 hover:bg-slate-300 rounded-lg text-slate-500 font-extrabold text-xs transition-all cursor-pointer flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" /> Close Menu
                </button>
              </div>

              {/* OVERLAY RENDER DEVIATIONS */}
              <div className="p-6 overflow-y-auto flex-1 text-left space-y-6">

                {/* OVERLAY: QUICK RECIPIENT QR SCANNER WITH SCAN ENTRY SLIDE-UP ANIMATION & PROGRESS BAR */}
                {activeOverlay === 'quick-scan' && (
                  <div className="space-y-6 text-center py-4">
                    <p className="text-xs text-slate-600 max-w-md mx-auto">
                      Simulating premium high-speed scanning. Initiating visual diagnostics layer. Zero-Trust verification executes inside sandbox.
                    </p>

                    {/* Simulating visually appealing scanning window frame */}
                    <div className="w-full max-w-sm mx-auto aspect-video rounded-2xl bg-zinc-950 border border-indigo-500/20 relative flex flex-col justify-center items-center overflow-hidden p-6 shadow-inner">
                      
                      {/* Laser scanner lines */}
                      {isScanning && (
                        <motion.div 
                          animate={{ y: [0, 160, 0] }}
                          transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                          className="absolute left-0 right-0 h-0.5 bg-cyan-400 opacity-60 shadow-[0_0_15px_#22d3ee] z-10"
                        />
                      )}

                      <div className="text-white text-center space-y-2 relative z-20">
                        {isScanning ? (
                          <>
                            <Sparkles className="w-10 h-10 text-[#0078d7] mx-auto animate-spin" />
                            <p className="text-xs font-mono font-bold tracking-wide animate-pulse">{scanMessage}</p>
                          </>
                        ) : scannedScriptId ? (
                          <>
                            <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-full w-fit mx-auto border border-emerald-500/20">
                              <CheckCircle2 className="w-10 h-10 animate-scale" />
                            </div>
                            <p className="text-xs font-black text-emerald-400">Prescription Linked: {scannedScriptId}</p>
                          </>
                        ) : (
                          <>
                            <Search className="w-10 h-10 text-slate-500 mx-auto" />
                            <p className="text-xs text-slate-300">Scanner beam idle</p>
                          </>
                        )}
                      </div>

                      {/* Scanning glow status absolute overlay frame */}
                      <div className="absolute top-2 left-2 p-1.5 bg-black/40 rounded-lg text-[8.5px] font-mono text-cyan-400 font-bold border border-cyan-500/10 uppercase tracking-widest flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" /> Laser Beam Safe
                      </div>
                    </div>

                    {/* Progress with unique glow effect requested */}
                    {isScanning && (
                      <div className="max-w-xs mx-auto space-y-1.5">
                        <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 uppercase">
                          <span>Settle verification progress</span>
                          <span>{scanProgress}%</span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200 p-0.5">
                          {/* Glowing scanning progress bar requested */}
                          <motion.div 
                            style={{ width: `${scanProgress}%` }}
                            className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 rounded-full relative shadow-[0_0_12px_#3b82f6] transition-all duration-150"
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex justify-center gap-2">
                      <button 
                        onClick={triggerScanSimulation}
                        disabled={isScanning}
                        className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-50 transition-all"
                      >
                        {isScanning ? "Scanning..." : "Start Scanning (1-Click)"}
                      </button>
                      
                      {scannedScriptId && (
                        <button 
                          onClick={() => {
                            const p = prescriptions.find(x => x.id === scannedScriptId);
                            if (p) {
                              setQrModalScript(p);
                              setActiveOverlay(null);
                            }
                          }}
                          className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs rounded-xl shadow-md cursor-pointer transition-all flex items-center gap-1.5"
                        >
                          <Check className="w-4 h-4" /> View e-Script Info
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* OVERLAY: QUICK SPLIT MICRO-TRANSACTION PAYMENT */}
                {activeOverlay === 'quick-payout' && (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-500">
                      Instantly settle doctor consultations. Under HPCSA regulations, 15% platform split commissions are routed immediately to the security vault, while 85% routes direct to Doctor's practice account.
                    </p>

                    <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-4 text-xs font-semibold">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Recipient GP Clinician Node</label>
                        <select 
                          value={payRecipient} 
                          onChange={(e) => setPayRecipient(e.target.value)}
                          className="bg-white border border-slate-200 p-2 text-xs rounded-xl"
                        >
                          <option value="">-- Choose verified doctor node --</option>
                          <option value="Dr. Z N Mngomezulu (Practice #28991)">Dr. Z N Mngomezulu (GP Clinic Primary Node)</option>
                          <option value="Soweto Community Hospital Dispensers (Practice #11002)">Soweto Community Hospital Dispensers</option>
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                          <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Authorized Settle Amount (ZAR)</label>
                          <input 
                            type="number" 
                            value={payAmount} 
                            onChange={(e) => setPayAmount(e.target.value)}
                            className="bg-white border border-slate-200 p-2 rounded-xl text-xs" 
                          />
                        </div>
                        <div className="flex flex-col justify-end">
                          <p className="text-[10px] leading-snug text-indigo-600 font-extrabold">Secure split enabled: R{(parseFloat(payAmount || '0') * 0.85).toFixed(2)} to GP, R{(parseFloat(payAmount || '0') * 0.15).toFixed(2)} commission token.</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end pt-2 border-t border-slate-100 gap-2">
                      <button 
                        onClick={() => {
                          if (!payRecipient) {
                            alert("Please select recipient doctor practice.");
                            return;
                          }
                          setPayStatus('confirming');
                          // Autocall payment split: click 2/2
                          setTimeout(() => {
                            setPayStatus('completed');
                            triggerFeedback(`R${payAmount} split payment dispatched successfully to GP.`, "success");
                            setActiveOverlay(null);
                          }, 1500);
                        }}
                        disabled={payStatus !== 'idle'}
                        className="px-5 py-2.5 bg-pink-600 hover:bg-pink-700 text-white font-extrabold text-xs rounded-xl shadow-md cursor-pointer transition-all flex items-center gap-1.5"
                      >
                        {payStatus === 'idle' && (
                          <>
                            <Coins className="w-4 h-4" /> Authorise Payment Direct (2 Clicks)
                          </>
                        )}
                        {payStatus === 'confirming' && "Verifying ledger token..."}
                        {payStatus === 'completed' && "Settled ✅"}
                      </button>
                    </div>
                  </div>
                )}

                {/* OVERLAY: AIRBNB VIEW CATEGORY + TINDER SWIPER CARD DISCOVERY BAR ENGINE */}
                {activeOverlay === 'explore-tinder' && (
                  <div className="space-y-6">
                    
                    {/* AIRBNB STYLE MINIMALIST CATEGORY BAR */}
                    <div className="border border-indigo-500/10 rounded-2xl bg-indigo-50/50 p-2 shrink-0">
                      <p className="text-[9.5px] font-black uppercase text-indigo-600 tracking-wider mb-2 ml-2">Airbnb Category Filter</p>
                      
                      <div className="flex gap-1.5 overflow-x-auto justify-start select-none pb-1 scrollbar-none">
                        {categories.map((cat) => (
                          <button 
                            key={cat}
                            onClick={() => {
                              setSelectedCategory(cat);
                              setCardIndex(0);
                            }}
                            className={`px-3 py-2 rounded-xl text-[10.5px] font-extrabold uppercase shrink-0 transition-all flex items-center gap-1.5 cursor-pointer ${
                              selectedCategory === cat 
                                ? 'bg-indigo-600 text-white shadow-md' 
                                : 'bg-white border border-slate-205 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {cat === 'All' && "🌍 Show All"}
                            {cat === 'Clinics' && <Stethoscope className="w-3.5 h-3.5 text-blue-500" />}
                            {cat === 'Pharmacies' && <Plus className="w-3.5 h-3.5 text-emerald-500" />}
                            {cat === 'Organic Spazas' && <ShoppingBag className="w-3.5 h-3.5 text-amber-500" />}
                            {cat === 'Specialists' && <Activity className="w-3.5 h-3.5 text-purple-500" />}
                            <span>{cat}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* SELECT SHOP / STOREFRONT DETAIL CHANGER */}
                    {!selectedShop ? (
                      <div className="space-y-6 text-center py-4">
                        <div className="relative w-full max-w-sm mx-auto h-[290px] flex items-center justify-center">
                          <AnimatePresence mode="popLayout">
                            {filteredShops.length === 0 ? (
                              <motion.div 
                                initial={{ scale: 0.95, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                className="bg-slate-50 border border-slate-100 rounded-3xl p-8 text-center"
                              >
                                <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
                                <h4 className="font-extrabold text-sm text-slate-800 mt-2">No Verified Stores Matched</h4>
                                <p className="text-xs text-slate-500">Try changing your Airbnb category selection.</p>
                              </motion.div>
                            ) : (
                              filteredShops.slice(cardIndex, cardIndex + 1).map((shop) => (
                                <motion.div 
                                  key={shop.id}
                                  initial={{ scale: 0.95, opacity: 0, x: 0 }}
                                  animate={{ 
                                    scale: 1, 
                                    opacity: 1, 
                                    x: swipeDirection === 'left' ? -350 : swipeDirection === 'right' ? 350 : 0,
                                    rotate: swipeDirection === 'left' ? -15 : swipeDirection === 'right' ? 15 : 0
                                  }}
                                  exit={{ opacity: 0, scale: 0.9 }}
                                  transition={{ type: 'spring', damping: 20, stiffness: 120 }}
                                  className="absolute w-full h-full bg-[#1e293b] text-white rounded-3xl shadow-xl border border-slate-700/20 overflow-hidden flex flex-col justify-between"
                                >
                                  {/* Decorative banner */}
                                  <div className={`h-28 bg-gradient-to-tr ${shop.bannerColor} p-4 flex flex-col justify-between text-left`}>
                                    <div className="flex justify-between items-start">
                                      <span className="text-[9.5px] font-black uppercase bg-white/20 text-white px-2 py-0.5 rounded tracking-widest">
                                        {shop.category}
                                      </span>
                                      <div className="flex items-center gap-1 bg-black/30 px-1.5 py-0.5 rounded text-[10px] font-bold">
                                        <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                                        <span>{shop.rating}</span>
                                      </div>
                                    </div>
                                    <div className="text-3xl">{shop.emoji}</div>
                                  </div>

                                  {/* Card Body */}
                                  <div className="p-5 text-left flex-1 flex flex-col justify-between">
                                    <div className="space-y-1.5">
                                      <h4 className="font-extrabold text-sm text-white tracking-tight leading-tight uppercase">{shop.name}</h4>
                                      <p className="text-[11px] text-slate-350 leading-snug">{shop.slogan}</p>
                                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-bold">
                                        <MapPin className="w-3.5 h-3.5 text-indigo-400" />
                                        <span>{shop.distance} away • Soweto Node</span>
                                      </div>
                                    </div>

                                    {/* Action swipe matches button row */}
                                    <div className="flex justify-center items-center gap-4 pt-4 border-t border-slate-700/30">
                                      {/* Skip Button */}
                                      <button 
                                        onClick={handleSkipShop}
                                        className="w-12 h-12 rounded-full border border-rose-500/40 hover:bg-rose-500/10 active:scale-90 text-rose-500 flex justify-center items-center transition-all cursor-pointer shadow-md"
                                      >
                                        <X className="w-5 h-5 font-black" />
                                      </button>
                                      
                                      {/* Like / Open products catalog */}
                                      <button 
                                        onClick={() => handleLikeShop(shop)}
                                        className="w-14 h-14 rounded-full bg-gradient-to-r from-[#7b2ff7] to-indigo-600 hover:from-[#6c28d9] hover:to-indigo-700 active:scale-90 text-white flex justify-center items-center transition-all cursor-pointer shadow-lg shadow-indigo-600/20"
                                      >
                                        <Heart className="w-6 h-6 fill-white" />
                                      </button>
                                    </div>
                                  </div>
                                </motion.div>
                              ))
                            )}
                          </AnimatePresence>
                        </div>
                        <p className="text-[10px] text-slate-400 leading-relaxed italic max-w-sm mx-auto">
                          Swipe Right ❤️ or Click the heart to open the MrD South African product catalog instantly! Next matches recycle dynamically.
                        </p>
                      </div>
                    ) : (
                      
                      // MR D STYLE STOREFRONT PRODUCT CATALOG & CATEGORIES CHIPS
                      <div className="space-y-5">
                        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                          <button 
                            onClick={() => setSelectedShop(null)}
                            className="p-1 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-[10px] uppercase rounded-lg transition-all flex items-center gap-1"
                          >
                            ← Back to Swiper
                          </button>
                          <div className="text-right">
                            <h4 className="font-extrabold text-[#d83b01] text-xs uppercase leading-tight">{selectedShop.name}</h4>
                            <p className="text-[9.5px] font-bold text-slate-400">mrD Delivery Mode • Free delivery over R150</p>
                          </div>
                        </div>

                        {/* Search and Category chips inside mrD */}
                        <div className="flex flex-col sm:flex-row gap-2">
                          <div className="relative flex-1">
                            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                            <input 
                              type="text" 
                              placeholder="Search shop catalog (e.g. Aspirin)..." 
                              value={storeSearch}
                              onChange={(e) => setStoreSearch(e.target.value)}
                              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 text-xs rounded-xl focus:outline-none"
                            />
                          </div>

                          <div className="flex gap-1 overflow-x-auto justify-start select-none py-0.5">
                            {['All', 'Fever & Pain', 'Chronic Care', 'Daily Essentials', 'OTC Pharmacy', 'Fresh Dairy'].map((cat) => (
                              <button 
                                key={cat}
                                onClick={() => setStoreCategory(cat)}
                                className={`px-2.5 py-1 rounded-lg text-[9.5px] font-bold shrink-0 transition-colors uppercase ${
                                  storeCategory === cat 
                                    ? 'bg-[#d83b01] text-white' 
                                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                                }`}
                              >
                                {cat}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Store Catalog product list */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-56 overflow-y-auto pr-1">
                          {selectedShop.products
                            .filter(p => storeSearch === '' || p.name.toLowerCase().includes(storeSearch.toLowerCase()))
                            .filter(p => storeCategory === 'All' || p.category === storeCategory)
                            .map((p) => (
                              <div key={p.id} className="p-3 bg-slate-100/60 rounded-2xl border border-slate-150 flex items-center justify-between gap-3 hover:bg-indigo-50/20 transition-all">
                                <div className="flex items-center gap-2 text-left">
                                  <span className="text-xl p-1 bg-white rounded-lg shadow-sm">{p.emoji}</span>
                                  <div>
                                    <p className="text-[11px] font-black leading-tight text-slate-900">{p.name}</p>
                                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block">{p.category}</span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-black text-slate-800">R{p.price}</span>
                                  <button 
                                    onClick={() => addToCart(p)}
                                    className="p-1 px-2.0 bg-[#d83b01] hover:bg-[#b83201] text-white rounded-lg font-black text-xs cursor-pointer flex items-center justify-center shadow"
                                    title="Add to delivery order (Click 1)"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                        </div>

                        {/* Collapsible shopping cart on-screen with strict click sequence validation */}
                        {cart.length > 0 && (
                          <div className="border border-amber-500/20 rounded-2xl bg-amber-50/50 p-4 space-y-3">
                            <div className="flex justify-between items-center bg-transparent border-b border-amber-500/10 pb-2">
                              <h5 className="text-[10px] font-black uppercase text-amber-800 flex items-center gap-1.5">
                                <ShoppingCart className="w-3.5 h-3.5" />
                                Interactive Delivery Cart
                              </h5>
                              <span className="text-xs font-black text-amber-900">Total: R{cart.reduce((s, i) => s + i.price * i.quantity, 0).toFixed(2)}</span>
                            </div>

                            <div className="space-y-1.5 max-h-24 overflow-y-auto">
                              {cart.map(item => (
                                <div key={item.id} className="flex justify-between text-[11px] font-bold text-amber-950">
                                  <span>{item.emoji} {item.name} (x{item.quantity})</span>
                                  <span>R{(item.price * item.quantity).toFixed(2)}</span>
                                </div>
                              ))}
                            </div>

                            {/* Click UX 2/3 and 3/3 authorization track */}
                            {payoutStep === 0 ? (
                              <button 
                                onClick={handleCartCheckout}
                                className="w-full py-2 bg-slate-900 text-white rounded-xl text-xs font-extrabold uppercase hover:bg-slate-800 cursor-pointer shadow-md flex items-center justify-center gap-1.5 animate-pulse"
                              >
                                {isProcessingTransaction ? "Authorizing split..." : "Verify & checkout cart (Click 2/3)"}
                              </button>
                            ) : (
                              <div className="bg-white/80 p-3 rounded-xl border border-amber-550/20 space-y-2 relative">
                                <p className="text-[10.5px] font-black text-slate-800">Final Click: Accept token payout authorisation?</p>
                                <p className="text-[9px] text-slate-455">Funds will be divided 85% to vendor, 15% supervisor commission immediately on local microledger.</p>
                                
                                <button 
                                  onClick={finalizePurchase}
                                  className="w-full py-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 active:scale-95 text-white rounded-xl text-xs font-black uppercase shadow-md flex items-center justify-center gap-1.5"
                                >
                                  {isProcessingTransaction ? "Saddling Ledger payout..." : "Authorise & Settle payment (Click 3/3)"}
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* OVERLAY: TRANSACTIONS WALLET LEDGER HUB */}
                {activeOverlay === 'wallet-hub' && (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-650">
                      Welcome to your verified micro-payout ledger cabinet. All balances represent secured South African Sheleni and ZAR micro-tokens.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Balance box */}
                      <div className="p-5 rounded-2xl bg-emerald-500 text-white space-y-4 shadow-md text-left relative overflow-hidden">
                        <div className="absolute right-2 bottom-2 text-white/5 font-black text-6xl">ZAR</div>
                        <span className="text-[9.5px] font-black uppercase text-emerald-100 bg-white/15 px-2 py-0.5 rounded">Active Balance</span>
                        <div>
                          <h4 className="text-3xl font-extrabold tracking-tight">R 150.00</h4>
                          <p className="text-[10px] text-emerald-100 mt-0.5">Linked to safe split PayFast webhook channel</p>
                        </div>
                      </div>

                      {/* Info logs */}
                      <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-[10.5px] leading-relaxed text-slate-600">
                        <h5 className="font-extrabold uppercase text-slate-800 mb-2 border-b pb-1">Ledger properties</h5>
                        <p><strong>Wallet ID:</strong> AZ-LEDGER-{userEmail ? userEmail.substring(0,4).toUpperCase(): 'SECU'}</p>
                        <p><strong>Crypto-Split:</strong> Verified active nodes</p>
                        <p><strong>System State:</strong> Compliant POPIA (SA)</p>
                      </div>
                    </div>

                    <div className="border border-slate-150 rounded-2xl p-4 bg-slate-50/50 space-y-2">
                      <h5 className="text-[10px] font-black uppercase text-slate-700">Recent Settle Claims</h5>
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center text-[10.5px] font-bold text-slate-500">
                          <span>GP consultation split processed</span>
                          <span className="text-emerald-600 font-extrabold font-mono">- R75.00</span>
                        </div>
                        <div className="flex justify-between items-center text-[10.5px] font-bold text-slate-500">
                          <span>Soweto pharmacy Amasi order</span>
                          <span className="text-emerald-600 font-extrabold font-mono">- R89.99</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* OVERLAY: ACTIVE PRESCRIPTIONS DETAILED LIST FOR CIVILIANS */}
                {activeOverlay === 'my-prescriptions' && (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-500">
                      Below is your official authorized national patient e-prescriptions list queue. Show QR Code to local pharmacies or tap direct to verify.
                    </p>

                    <div className="space-y-3">
                      {prescriptions.map((p) => (
                        <div key={p.id} className="p-4 bg-slate-100/50 hover:bg-slate-100 rounded-2xl border border-slate-200 flex justify-between items-center gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-black text-indigo-700">{p.id}</span>
                              <span className={`text-[8.5px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${
                                p.status === 'dispensed' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                              }`}>
                                {p.status}
                              </span>
                            </div>
                            <p className="text-xs font-extrabold text-slate-900">{p.medications.join(', ')}</p>
                            <p className="text-[10px] text-slate-400 font-bold">Issued by {p.doctorName} on {p.date}</p>
                          </div>
                          
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs font-black text-slate-850">R{p.amount}</span>
                            <button 
                              onClick={() => setQrModalScript(p)}
                              className="p-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg"
                              title="Show dispense QR code"
                            >
                              <QRCodeSVG value={p.id} size={16} />
                            </button>
                            <button 
                              onClick={() => handleDownloadPDF(p)}
                              className="p-1 px-2.0 bg-slate-900 hover:bg-slate-800 text-white rounded font-extrabold text-[8.5px] uppercase"
                            >
                              PDF
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* OVERLAY: CLINICAL CONSULT GP PRESCRIPTION WIZARD - DOCTORS */}
                {activeOverlay === 'doctor-consult' && (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-550 mb-3">
                      Authorized clinician workspace under HPCSA POPIA regulation node. Settle prescriptions in maximum 2 clicks.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border border-slate-150 p-4 bg-slate-50/50 rounded-2xl text-xs font-semibold">
                      <div className="space-y-2.5">
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] text-slate-400 block font-bold uppercase">Select Patient</label>
                          <select 
                            value={docPatient} 
                            onChange={(e) => setDocPatient(e.target.value)} 
                            className="bg-white border text-xs p-1.5 rounded-lg focus:outline-none"
                          >
                            <option value="John Doe">Agnes Nelithindwe (GP Patient)</option>
                            <option value="Sipho Zulu">Sipho Zulu (Outpatient)</option>
                            <option value="Emily Wilson">Emily Wilson (Chronic)</option>
                          </select>
                        </div>

                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] text-slate-400 block font-bold uppercase">Clinical Diagnosis</label>
                          <textarea 
                            value={docDiagnosis} 
                            onChange={(e) => setDocDiagnosis(e.target.value)} 
                            className="bg-white border text-xs p-1.5 rounded-lg focus:outline-none focus:border-indigo-500 font-semibold text-slate-800"
                            rows={3}
                          />
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] text-slate-400 block font-bold uppercase">Medications issued</label>
                          <div className="flex gap-1.5">
                            <input 
                              type="text" 
                              id="new-med-input" 
                              placeholder="e.g. Brufen 400mg" 
                              className="bg-white border text-xs p-1.5 rounded-lg flex-1 focus:outline-none" 
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  const text = (e.target as any).value;
                                  if (text) {
                                    setDocMeds([...docMeds, text]);
                                    (e.target as any).value = '';
                                  }
                                }
                              }}
                            />
                            <button 
                              onClick={() => {
                                const input = document.getElementById('new-med-input') as HTMLInputElement;
                                if (input && input.value) {
                                  setDocMeds([...docMeds, input.value]);
                                  input.value = '';
                                }
                              }}
                              className="px-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg"
                            >
                              Add
                            </button>
                          </div>
                        </div>

                        <div className="max-h-24 overflow-y-auto space-y-1">
                          {docMeds.map((med, idx) => (
                            <div key={idx} className="p-1 px-2.0 bg-white rounded-lg border border-slate-150 flex justify-between items-center">
                              <span>{med}</span>
                              <button onClick={() => setDocMeds(docMeds.filter((_, i) => i !== idx))} className="text-rose-500 hover:text-rose-700">✖️</button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end pt-2 border-t border-slate-100 gap-2">
                      <button 
                        onClick={executeDoctorPrescription}
                        disabled={isDocPrescribing}
                        className="px-5 py-2.5 bg-[#ae113c] hover:bg-[#8e0d31] text-white font-extrabold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-50 transition-all"
                      >
                        {isDocPrescribing ? "Synthesizing Escript code..." : "Generate & Post digital script (Click 2)"}
                      </button>
                    </div>
                  </div>
                )}

                {/* OVERLAY: PHARMACY DISPENSE e-PRESCRIPTION CLAIM ENGINE */}
                {activeOverlay === 'pharmacy-dispense' && (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-550 mb-3">
                      Verify visual electronic prescription serial from direct clinicalGP queue inside secondary EMR sandbox.
                    </p>

                    <div className="p-4 rounded-2xl bg-slate-50 border space-y-4 text-xs font-semibold">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Choose prescription serial to verify (Click 1/2)</label>
                        <select 
                          value={pharmaSelectedScript} 
                          onChange={(e) => {
                            setPharmaSelectedScript(e.target.value);
                            setPharmaDispenseStep(1);
                          }}
                          className="bg-white border border-slate-200 p-2 text-xs rounded-xl"
                        >
                          <option value="">-- Choose issued script queue --</option>
                          {prescriptions.filter(p => p.status === 'issued').map(p => (
                            <option key={p.id} value={p.id}>{p.id} - {p.patientName} (R{p.amount})</option>
                          ))}
                        </select>
                      </div>

                      {pharmaDispenseStep >= 1 && pharmaSelectedScript && (
                        <div className="p-3 bg-white border border-slate-150 rounded-xl space-y-2 text-left leading-relaxed">
                          <p className="text-[11px] font-black text-slate-800 uppercase tracking-tight">Prescription Serial Decrypted payload:</p>
                          <p><strong>Patient Name:</strong> {prescriptions.find(p => p.id === pharmaSelectedScript)?.patientName}</p>
                          <p><strong>Medications:</strong> {prescriptions.find(p => p.id === pharmaSelectedScript)?.medications.join(', ')}</p>
                          <p><strong>Total Value Claim:</strong> R{prescriptions.find(p => p.id === pharmaSelectedScript)?.amount}</p>
                        </div>
                      )}
                    </div>

                    {pharmaDispenseStep >= 1 && pharmaSelectedScript && (
                      <div className="flex justify-end pt-2 border-t border-slate-100 gap-2">
                        <button 
                          onClick={() => {
                            // Settle and dispense script: click 2/2
                            const scriptId = pharmaSelectedScript;
                            const updated = prescriptions.map(p => {
                              if (p.id === scriptId) {
                                return {
                                  ...p,
                                  status: 'dispensed' as const,
                                  dispensedAt: new Date().toISOString()
                                };
                              }
                              return p;
                            });
                            setPrescriptions(updated);
                            
                            const script = prescriptions.find(p => p.id === scriptId);
                            if (script) {
                              const total = script.amount;
                              const comm = (total * 0.15).toFixed(2);
                              const splitCut = (total * 0.85).toFixed(2);
                              
                              triggerFeedback(`Claims Settle Completed! Payout transmitted successfully.`, 'success');
                              alert(`Ledger transaction executed! Total Value: R${total}. Split cut R${splitCut} paid to merchant, R${comm} platform fee. Sync succeeded.`);
                            }
                            setActiveOverlay(null);
                          }}
                          className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs rounded-xl shadow-md cursor-pointer transition-all"
                        >
                          Confirm Dispensation & Settle payout (Click 2/2)
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* OVERLAY: ZERO TRUST REGULATORY SECURITY & TRUTH */}
                {activeOverlay === 'security-trust' && (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-550 leading-relaxed">
                      Ecosystem regulatory compliance architecture operates under South African POPIA (Protection of Personal Information Act), HIPAA EMR security protocol safeguards, and ISO-27001 data isolation policies.
                    </p>

                    <div className="grid grid-cols-2 gap-3 text-xs leading-tight">
                      <div className="p-3 bg-indigo-50 border border-indigo-150 rounded-xl space-y-1 text-left">
                        <span className="text-[9px] text-[#5122d1] font-black uppercase">POPIA Secure</span>
                        <h5 className="font-extrabold text-slate-800">Citizen Isolation</h5>
                        <p className="text-[10px] text-slate-500">Every visual asset is compiled with direct on-screen token masking.</p>
                      </div>

                      <div className="p-3 bg-emerald-50 border border-emerald-150 rounded-xl space-y-1 text-left">
                        <span className="text-[9px] text-emerald-600 font-black uppercase">AES-256 Settle</span>
                        <h5 className="font-extrabold text-slate-800 font-sans">Encryption Node</h5>
                        <p className="text-[10px] text-slate-500">Local microledger keys enforce instant split payouts securely.</p>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SINGLE-PRESCRIPTION DYNAMIC QR MODAL POPUP */}
      <AnimatePresence>
        {qrModalScript && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 30 }}
              className="bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 max-w-sm w-full space-y-4 text-center text-slate-900 overflow-hidden relative"
            >
              <div className="flex justify-between items-center border-b pb-2">
                <span className="text-[9.5px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">e-Script Authorization code</span>
                <button onClick={() => setQrModalScript(null)} className="text-slate-400 hover:text-slate-650 font-bold">✖️</button>
              </div>

              <div className="space-y-1">
                <h4 className="font-extrabold text-sm text-slate-850 truncate">{qrModalScript.patientName}</h4>
                <p className="text-[10.5px] text-slate-500 font-bold">Token ID: <span className="font-mono text-indigo-700">{qrModalScript.id}</span></p>
                <p className="text-xs font-black text-[#ae113c]">{qrModalScript.medications.join(', ')}</p>
              </div>

              {/* Holographic QR Code Box */}
              <div className="p-4 bg-slate-50 border rounded-2xl w-fit mx-auto shadow-inner relative group">
                <QRCodeSVG value={qrModalScript.id} size={150} fgColor="#0f172a" />
                <div className="absolute top-0 left-0 right-0 h-1 bg-cyan-400/50 animate-bounce" />
              </div>

              <div className="space-y-2">
                <button 
                  onClick={() => {
                    // Quick simulation dispenser dispense script in 1 click! (Click 3/3)
                    const tempId = qrModalScript.id;
                    const updated = prescriptions.map(p => {
                      if (p.id === tempId) {
                        return {
                          ...p,
                          status: 'dispensed' as const,
                          dispensedAt: new Date().toISOString()
                        };
                      }
                      return p;
                    });
                    setPrescriptions(updated);
                    setQrModalScript(null);
                    triggerFeedback(`Prescription ${tempId} is now successfully Dispensed & Settled!`, 'success');
                  }}
                  className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs rounded-xl shadow transition-colors flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" /> Dispense & Settle (Click 3/3)
                </button>
                <button 
                  onClick={() => handleDownloadPDF(qrModalScript)}
                  className="w-full py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-extrabold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5"
                >
                  <FileText className="w-4 h-4" /> Download PDF copy
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
