import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar 
} from 'recharts';
import { 
  ShoppingCart, Package, LayoutGrid, TrendingUp, ShoppingBag, Coins, Users, 
  Settings, Plus, Minus, Trash2, Search, Sparkles, Check, MapPin, 
  Activity, ChevronRight, AlertTriangle, Printer, Clock, Smartphone, MessageSquare, X,
  Gift, Award, Zap, Copy, CheckCircle2
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { awardSheleniPoints, updateLoyaltyPoints } from '../lib/supabase';
import { SheleniRewards, REDEEMABLE_BENEFITS } from './Loyalty/SheleniRewards';
import { AZANIA_SQL_BLUEPRINT } from '../services/azaniaBackend';

interface AzaniaBusinessProps {
  onBackToHealth?: () => void;
  onBackToHub?: () => void;
  selectedRole: string;
  isLightMode?: boolean;
  setIsLightMode?: (mode: boolean) => void;
  products: any[];
  setProducts: React.Dispatch<React.SetStateAction<any[]>>;
  orders: any[];
  setOrders: React.Dispatch<React.SetStateAction<any[]>>;
  initialWindow?: 'consumer' | 'vendor';
}

const FEATURED_STORES = [
  { name: "Mama's Spaza & Groceries", category: 'Food & Spaza', rating: 4.8, reviews: 234, location: 'Vilakazi St, Soweto', emoji: '🍲', verified: true },
  { name: "Soweto Spaza Hub", category: 'Retail Shop', rating: 4.5, reviews: 104, location: 'Chris Hani Rd, Soweto', emoji: '🏪', verified: true },
  { name: "Azania Hub Pharmacy", category: 'Healthcare Node', rating: 4.9, reviews: 412, location: '10 Main Reef Rd, JHB', emoji: '🏥', verified: true }
];

export function AzaniaBusiness({ 
  onBackToHealth, 
  onBackToHub, 
  selectedRole, 
  isLightMode = false, 
  setIsLightMode,
  products,
  setProducts,
  orders,
  setOrders,
  initialWindow = 'consumer'
}: AzaniaBusinessProps) {
  const [ecosystemWindow, setEcosystemWindow] = useState<'consumer' | 'vendor'>(initialWindow);
  
  // Local active states
  const [selectedStore, setSelectedStore] = useState<typeof FEATURED_STORES[0]>(FEATURED_STORES[0]);
  const [consumerCategory, setConsumerCategory] = useState<string>('All');
  const [consumerSearch, setConsumerSearch] = useState<string>('');
  
  // Consumer Checkout Shopping Cart
  const [consumerCart, setConsumerCart] = useState<any[]>([]);
  const [consumerStep, setConsumerStep] = useState<'browse' | 'checkout' | 'success'>('browse');
  const [checkoutName, setCheckoutName] = useState<string>('Thabo Khumalo');
  const [checkoutPhone, setCheckoutPhone] = useState<string>('+27 83 605 9515');
  const [checkoutPaymentMethod, setCheckoutPaymentMethod] = useState<'wallet' | 'cash'>('wallet');
  const [lastPlacedOrder, setLastPlacedOrder] = useState<any>(null);

  // Sheleni Rewards System state & handlers (User points and redeemable benefit vouchers)
  const { user, profile, updateProfile } = useAuth();
  
  const [localSheleniPoints, setLocalSheleniPoints] = useState<number>(() => {
    const saved = localStorage.getItem('azania_local_sheleni_points');
    return saved ? parseInt(saved, 10) : 185;
  });
  const [localVouchers, setLocalVouchers] = useState<any[]>(() => {
    const saved = localStorage.getItem('azania_local_sheleni_vouchers');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [rewardedPointsPopup, setRewardedPointsPopup] = useState<{
    show: boolean;
    amount: number;
    newGoalProgress: number;
  }>({
    show: false,
    amount: 0,
    newGoalProgress: 0
  });

  const [selectedVoucherId, setSelectedVoucherId] = useState<string | null>(null);
  const [voucherSuccessMessage, setVoucherSuccessMessage] = useState<string | null>(null);
  const [showVouchersList, setShowVouchersList] = useState<boolean>(false);
  const [showVoucherRedeemDialog, setShowVoucherRedeemDialog] = useState<boolean>(false);

  const sheleniPoints = user && profile ? (profile.sheleniPoints ?? 185) : localSheleniPoints;
  const vouchers = user && profile ? (profile.sheleniVouchers ?? []) : localVouchers;

  const updatePointsAndVouchers = async (newPoints: number, newVouchers: any[]) => {
    if (user && profile) {
      await updateProfile({
        sheleniPoints: newPoints,
        sheleniVouchers: newVouchers
      });
    } else {
      setLocalSheleniPoints(newPoints);
      setLocalVouchers(newVouchers);
      localStorage.setItem('azania_local_sheleni_points', String(newPoints));
      localStorage.setItem('azania_local_sheleni_vouchers', JSON.stringify(newVouchers));
    }
  };

  const handleRedeemBenefit = async (benefit: typeof REDEEMABLE_BENEFITS[0]) => {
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

    await updatePointsAndVouchers(newPoints, newVouchersList);
    
    // Play celebratory chime sound
    playSoundEffect('success');
    
    // Trigger beautiful toast / message
    setVoucherSuccessMessage(`Claimed: ${benefit.title}! Code is active.`);
    setTimeout(() => setVoucherSuccessMessage(null), 8000);
  };

  // Vendor Active Tab/Toggles
  const [vendorTab, setVendorTab] = useState<'dashboard' | 'pos' | 'inventory' | 'orders' | 'crm' | 'marketplace' | 'appointments' | 'delivery' | 'analytics' | 'settings' | 'pmaker' | 'architecture'>('dashboard');
  const [vendorPOSSearch, setVendorPOSSearch] = useState<string>('');

  // CRM & Loyalty States
  const [crmCategory, setCrmCategory] = useState<'All' | 'Chief' | 'Silver' | 'Bronze'>('All');
  const [crmSearchQuery, setCrmSearchQuery] = useState<string>('');
  const [crmMarketingContent, setCrmMarketingContent] = useState<string>('');
  const [crmCampaignTarget, setCrmCampaignTarget] = useState<string>('Soweto Chiefs (VIP)');
  const [crmActiveCustomer, setCrmActiveCustomer] = useState<any | null>(null);

  // Marketplace States
  const [marketplaceCategory, setMarketplaceCategory] = useState<string>('All');
  const [marketplaceSearch, setMarketplaceSearch] = useState<string>('');
  
  // Appointments States
  const [appointmentsList, setAppointmentsList] = useState<any[]>([
    { id: 'APP-101', customerName: 'Lerato Molefe', serviceType: 'Wellness Clinic Check-up', timeSlot: '08:30 AM', status: 'Confirmed', driverAssigned: 'David Radebe (Electric Tuk-Tuk)' },
    { id: 'APP-102', customerName: 'Thabo Khumalo', serviceType: "Mama's Spaza Bulk Grab Pick-up", timeSlot: '11:00 AM', status: 'Ready', driverAssigned: 'Self Pick-up' },
    { id: 'APP-103', customerName: 'Bongani Kunene', serviceType: 'Puma Fleet Gas Tank Refit Support', timeSlot: '02:30 PM', status: 'Pending', driverAssigned: 'Bongani Nkosi (Cycle)' }
  ]);
  const [newApptForm, setNewApptForm] = useState({
    customerName: '',
    serviceType: 'Retail Grab',
    timeSlot: '09:00 AM',
    driverAssigned: 'Self Pick-up'
  });

  // Delivery / Azania CCC States
  const [deliveryList, setDeliveryList] = useState<any[]>([
    { id: 'DEL-992', orderId: 'ORD-2002', dest: '14 Vilakazi St, Soweto', status: 'En Route', driver: 'Bongani Nkosi', eta: '8 mins', distance: '1.4 km' },
    { id: 'DEL-991', orderId: 'ORD-1981', dest: '88 Chris Hani Rd, Soweto', status: 'Delivered', driver: 'David Radebe', eta: 'Completed', distance: '2.1 km', signature: 'T. Khumalo (POI Checked)' }
  ]);
  const [activeDriverNode, setActiveDriverNode] = useState<string>('Bongani Nkosi');
  const [routeStep, setRouteStep] = useState<number>(2); // 0 = Idle, 1 = Picked up, 2 = En route, 3 = Delivered

  // Gateways Config States
  const [gatewaysConfig, setGatewaysConfig] = useState({
    googlePay: true,
    googleWallet: true,
    payfast: true,
    scannerMode: 'Camera Scanner (Active)',
    receiptWidth: '80mm Solid Thermal',
    autoWhatsAppReceipts: true,
    seoVoiceDiscovery: true
  });

  // P Maker Conversational States
  const [pmakerInput, setPmakerInput] = useState<string>('');
  const [pmakerDialogueLog, setPmakerDialogueLog] = useState<any[]>([
    { role: 'assistant', content: "Hello! I am P Maker, your AI Business Associate. I can optimize your inventory levels, schedule local driver routes, draft seasonal marketing push bulletins, or analyze profit margins instantly. What strategy would you like to execute today?" }
  ]);
  const [vendorPOSCategory, setVendorPOSCategory] = useState<string>('All');
  const [vendorPOSCart, setVendorPOSCart] = useState<any[]>([]);

  // New product form
  const [newProductForm, setNewProductForm] = useState({
    name: '',
    category: 'Groceries',
    price: '',
    cost: '',
    stock: '',
    supplier: '',
    emoji: '🌾'
  });

  // WhatsApp Alert Simulation state
  const [whatsappAlert, setWhatsappAlert] = useState<{
    show: boolean;
    to: string;
    msg: string;
  } | null>(null);

  // Synced state initialization
  useEffect(() => {
    setEcosystemWindow(initialWindow);
  }, [initialWindow]);

  // trigger mock audio chime sound
  const playSoundEffect = (type: 'beep' | 'success' | 'alert') => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      if (type === 'beep') {
        osc.frequency.setValueAtTime(800, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.08);
      } else if (type === 'success') {
        osc.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
        osc.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.1); // E5
        gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.25);
      } else if (type === 'alert') {
        osc.frequency.setValueAtTime(330, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.3);
      }
    } catch (e) {
      console.warn('Audio synthesis support limited or blocked by iframe permissions.');
    }
  };

  // Automated WhatsApp confirmations directly simulated inside UX
  const triggerWhatsAppAlert = (toName: string, phoneNumber: string, orderId: string, totalAmount: number, itemsCount: number) => {
    setWhatsappAlert({
      show: true,
      to: toName,
      msg: `🔔 FAM HUB Order [${orderId}] confirmed!\nMerchant: ${selectedStore.name}\nTotal: R${totalAmount.toFixed(2)} (${itemsCount} items)\nStatus: Ready for pick-up at ${selectedStore.location} in 15 mins!\nThank you for choosing FAM HUB.`
    });
    playSoundEffect('alert');
    // disappear auto
    setTimeout(() => {
      setWhatsappAlert(null);
    }, 10000);
  };

  // CUSTOMER SHOPPING: Add to customer cart
  const handleAddToCustomerCart = (productId: number) => {
    const prod = products.find(p => p.id === productId);
    if (!prod) return;
    
    if (prod.stock <= 0) {
      playSoundEffect('alert');
      alert(`Sorry! ${prod.name} is currently out of stock.`);
      return;
    }

    const existing = consumerCart.find(item => item.id === productId);
    if (existing) {
      if (existing.qty >= prod.stock) {
        alert(`Cannot add more. We only have ${prod.stock} units available.`);
        return;
      }
      setConsumerCart(prev => prev.map(item => item.id === productId ? { ...item, qty: item.qty + 1 } : item));
    } else {
      setConsumerCart(prev => [...prev, { ...prod, qty: 1 }]);
    }
    playSoundEffect('beep');
  };

  // CUSTOMER SHOPPING: Decrease cart qty or remove
  const handleUpdateCustomerCartQty = (productId: number, delta: number) => {
    const item = consumerCart.find(c => c.id === productId);
    const prod = products.find(p => p.id === productId);
    if (!item || !prod) return;

    const newQty = item.qty + delta;
    if (newQty <= 0) {
      setConsumerCart(prev => prev.filter(c => c.id !== productId));
    } else {
      if (newQty > prod.stock) {
        alert(`Out of limit! Only ${prod.stock} items left in store.`);
        return;
      }
      setConsumerCart(prev => prev.map(c => c.id === productId ? { ...c, qty: newQty } : c));
    }
    playSoundEffect('beep');
  };

  // CUSTOMER ORDER & PAY (Decrements the single live inventory data core!)
  const handleCustomerCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (consumerCart.length === 0) return;

    const subtotal = consumerCart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const activeVoucher = vouchers.find(v => v.id === selectedVoucherId && !v.used);
    const discount = activeVoucher ? activeVoucher.discount : 0;
    const finalTotalValue = Math.max(0, subtotal - discount);

    const orderId = `ORD-${Math.floor(Math.random() * 89999 + 10000)}`;

    // 1. Decrement inventory securely in unified data core
    const updatedProducts = products.map(prod => {
      const cartItem = consumerCart.find(c => c.id === prod.id);
      if (cartItem) {
        const remaining = Math.max(0, prod.stock - cartItem.qty);
        return {
          ...prod,
          stock: remaining,
          status: remaining <= 2 ? 'critical' : remaining <= 8 ? 'low' : 'ok'
        };
      }
      return prod;
    });
    setProducts(updatedProducts);

    // 2. Append new digital order immediately to parent order history
    const totalItemsCount = consumerCart.reduce((sum, i) => sum + i.qty, 0);
    const newOrderRecord = {
      id: orderId,
      customer: checkoutName,
      items: totalItemsCount,
      total: Math.round(finalTotalValue),
      date: new Date().toISOString().split('T')[0],
      status: 'pending',
      type: 'Digital Storefront',
      store: selectedStore.name
    };
    setOrders(prev => [newOrderRecord, ...prev]);

    // Save for success view
    setLastPlacedOrder({
      id: orderId,
      customer: checkoutName,
      phone: checkoutPhone,
      items: consumerCart,
      total: finalTotalValue,
      paymentMethod: checkoutPaymentMethod,
      voucherApplied: activeVoucher ? activeVoucher.title : null,
      discountGiven: discount
    });

    // 3. Fire auto WhatsApp alert mock
    triggerWhatsAppAlert(checkoutName, checkoutPhone, orderId, finalTotalValue, totalItemsCount);

    // 4. Update Sheleni Rewards! Earning 1 point for every 1 ZAR spent.
    const earnedPoints = Math.round(finalTotalValue);
    let updatedVouchersList = [...vouchers];
    if (selectedVoucherId) {
      updatedVouchersList = vouchers.map(v => v.id === selectedVoucherId ? { ...v, used: true } : v);
    }
    const updatedPoints = sheleniPoints + earnedPoints;
    updatePointsAndVouchers(updatedPoints, updatedVouchersList);

    // Call real-time Supabase loyalty sync
    const pointsEmail = user?.email || 'famhubza@gmail.com';
    awardSheleniPoints(pointsEmail, earnedPoints, user?.uid).catch(err => 
      console.error('[Supabase Points Auto-accrual failed during storefront checkout]', err)
    );

    // Create a points-earned alert celebration popup
    setRewardedPointsPopup({
      show: true,
      amount: earnedPoints,
      newGoalProgress: Math.min(100, Math.round((updatedPoints % 100)))
    });

    // Clear cart and move to success
    setConsumerCart([]);
    setSelectedVoucherId(null);
    setConsumerStep('success');
    playSoundEffect('success');
  };

  // VENDOR OS: POS Register Add to Cart
  const handleAddToPOSCart = (productId: number) => {
    const prod = products.find(p => p.id === productId);
    if (!prod) return;

    if (prod.stock <= 0) {
      playSoundEffect('alert');
      alert(`Product out of stock. Please restock first.`);
      return;
    }

    const existing = vendorPOSCart.find(v => v.id === productId);
    if (existing) {
      if (existing.qty >= prod.stock) {
        alert(`Physical stock exhausted.`);
        return;
      }
      setVendorPOSCart(prev => prev.map(v => v.id === productId ? { ...v, qty: v.qty + 1 } : v));
    } else {
      setVendorPOSCart(prev => [...prev, { ...prod, qty: 1 }]);
    }
    playSoundEffect('beep');
  };

  const handleUpdatePOSCartQty = (productId: number, delta: number) => {
    const item = vendorPOSCart.find(v => v.id === productId);
    const prod = products.find(p => p.id === productId);
    if (!item || !prod) return;

    const newQty = item.qty + delta;
    if (newQty <= 0) {
      setVendorPOSCart(prev => prev.filter(v => v.id !== productId));
    } else {
      if (newQty > prod.stock) {
        alert(`Cannot exceed ${prod.stock} units currently on physical shelves.`);
        return;
      }
      setVendorPOSCart(prev => prev.map(v => v.id === productId ? { ...v, qty: newQty } : v));
    }
    playSoundEffect('beep');
  };

  // VENDOR OS: Checkout walkthrough (walk-in physical sales)
  const handlePOSCheckout = (method: string) => {
    if (vendorPOSCart.length === 0) return;

    const subtotal = vendorPOSCart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const orderId = `ORD-${Math.floor(Math.random() * 89999 + 10000)}`;

    // Decrement physical stock instantly
    const updatedProducts = products.map(prod => {
      const cartItem = vendorPOSCart.find(v => v.id === prod.id);
      if (cartItem) {
        const remaining = Math.max(0, prod.stock - cartItem.qty);
        return {
          ...prod,
          stock: remaining,
          status: remaining <= 2 ? 'critical' : remaining <= 8 ? 'low' : 'ok'
        };
      }
      return prod;
    });
    setProducts(updatedProducts);

    // Save into sales order database
    const totalItems = vendorPOSCart.reduce((sum, v) => sum + v.qty, 0);
    const newOrder = {
      id: orderId,
      customer: 'Walk-in Retail Citizen',
      items: totalItems,
      total: Math.round(subtotal),
      date: new Date().toISOString().split('T')[0],
      status: 'completed',
      type: 'Physical Cash POS',
      store: selectedStore.name
    };
    setOrders(prev => [newOrder, ...prev]);

    setVendorPOSCart([]);
    playSoundEffect('success');

    // Automatically award Sheleni Points to the active session profile or default loyalty ledger upon successful merchant POS checkout
    const activeEmail = user?.email || 'walkin@azania.co.za';
    const earnedPoints = Math.round(subtotal);
    updateLoyaltyPoints(activeEmail, earnedPoints, user?.uid).catch(err => 
      console.error('[Supabase POS points accrual failed via updateLoyaltyPoints]', err)
    );

    alert(`💳 WALK-IN TRANSACTION COMPLETE!\nTotal: R${subtotal.toFixed(2)} settled via ${method}.\nLive Inventory synced successfully.`);
  };

  // VENDOR OS: Add/Log new product
  const handleAddNewProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductForm.name || !newProductForm.price || !newProductForm.stock) {
      alert('Please fill out all required fields: Name, Price, and Stock.');
      return;
    }

    const priceNum = parseFloat(newProductForm.price);
    const stockNum = parseInt(newProductForm.stock);
    const costNum = newProductForm.cost ? parseFloat(newProductForm.cost) : priceNum * 0.65;
    
    // Choose emoji automatically
    let selEmoji = '🌾';
    if (newProductForm.category === 'Dairy') selEmoji = '🥛';
    else if (newProductForm.category === 'Beverages') selEmoji = '🥤';
    else if (newProductForm.category === 'Snacks') selEmoji = '🍟';
    else if (newProductForm.category === 'Healthcare') selEmoji = '💊';

    const newProd = {
      id: products.length + 1,
      name: newProductForm.name,
      category: newProductForm.category,
      price: priceNum,
      stock: stockNum,
      emoji: selEmoji,
      sku: `SKU-${Math.floor(Math.random() * 89999 + 10000)}`,
      cost: costNum,
      supplier: newProductForm.supplier || 'Generic Wholesalers',
      status: stockNum <= 2 ? 'critical' : stockNum <= 8 ? 'low' : 'ok',
      expiry: '2026-12-31'
    };

    setProducts(prev => [newProd, ...prev]);
    setNewProductForm({
      name: '',
      category: 'Groceries',
      price: '',
      cost: '',
      stock: '',
      supplier: '',
      emoji: '🌾'
    });
    playSoundEffect('success');
    alert(`🎉 Product log success! "${newProd.name}" added inside uniform inventory directory.`);
  };

  // Restock handler (+10 units)
  const handleRestockProduct = (id: number) => {
    setProducts(prev => prev.map(p => {
      if (p.id === id) {
        const newStock = p.stock + 10;
        return {
          ...p,
          stock: newStock,
          status: newStock <= 2 ? 'critical' : newStock <= 8 ? 'low' : 'ok'
        };
      }
      return p;
    }));
    playSoundEffect('beep');
  };

  // Consume handler (-2 units)
  const handleConsumeProduct = (id: number) => {
    setProducts(prev => prev.map(p => {
      if (p.id === id) {
        const newStock = Math.max(0, p.stock - 2);
        return {
          ...p,
          stock: newStock,
          status: newStock <= 2 ? 'critical' : newStock <= 8 ? 'low' : 'ok'
        };
      }
      return p;
    }));
    playSoundEffect('beep');
  };

  // Dynamic filter for POS / storefront categories
  const filteredProducts = products.filter(p => {
    const matchesCategory = consumerCategory === 'All' || p.category === consumerCategory;
    const matchesSearch = p.name.toLowerCase().includes(consumerSearch.toLowerCase()) || 
                          p.sku.toLowerCase().includes(consumerSearch.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div id="famhub-business-operating-system" className={`${isLightMode ? 'bg-[#FCFBFD] text-[#121214]' : 'bg-black text-white'} min-h-screen font-sans flex flex-col relative overflow-hidden transition-colors duration-200`}>
      
      {/* Dynamic WhatsApp Notification Banner floating at top */}
      <AnimatePresence>
        {whatsappAlert?.show && (
          <motion.div
            initial={{ opacity: 0, y: -80, scale: 0.9 }}
            animate={{ opacity: 1, y: 16, scale: 1 }}
            exit={{ opacity: 0, y: -80, scale: 0.9 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-4"
          >
            <div className="bg-[#128C7E] text-white p-4 rounded-2xl shadow-2xl border border-emerald-500/20 flex gap-3.5 items-start">
              <div className="bg-white/10 p-2 rounded-xl shrink-0">
                <MessageSquare className="w-5 h-5 text-emerald-200" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-extrabold text-xs uppercase tracking-wider text-emerald-100 flex items-center gap-1">
                    🟢 WhatsApp Alerts Bot
                  </span>
                  <span className="text-[9px] text-emerald-200/85">Just Now</span>
                </div>
                <p className="text-xs font-semibold leading-relaxed whitespace-pre-line">{whatsappAlert.msg}</p>
              </div>
              <button onClick={() => setWhatsappAlert(null)} className="text-emerald-100 hover:text-white p-1">
                ✕
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sheleni Reward Points earned celebration feedback banner */}
      <AnimatePresence>
        {rewardedPointsPopup.show && (
          <motion.div
            initial={{ opacity: 0, y: -80, scale: 0.9 }}
            animate={{ opacity: 1, y: 16, scale: 1 }}
            exit={{ opacity: 0, y: -80, scale: 0.9 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-4"
          >
            <div className="bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 p-4 rounded-2xl shadow-2xl border border-amber-300/30 flex gap-3 pixels items-start">
              <div className="bg-black/10 p-2 rounded-xl shrink-0 text-slate-950 mt-0.5">
                <Coins className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-extrabold text-[10px] uppercase tracking-wider flex items-center gap-1 font-mono">
                    ✨ Sheleni Credited!
                  </span>
                  <span className="text-[8px] font-bold opacity-75">Just Now</span>
                </div>
                <p className="text-xs font-black leading-tight">
                  Loyalty rewarded: +{rewardedPointsPopup.amount} Sheleni Coins!
                </p>
                <div className="w-full bg-black/20 rounded-full h-1 mt-1.5 overflow-hidden">
                  <div 
                    className="bg-slate-950 h-full rounded-full transition-all duration-1000" 
                    style={{ width: `${rewardedPointsPopup.newGoalProgress}%` }}
                  />
                </div>
                <span className="text-[8px] font-bold block opacity-80">
                  Keep purchasing to earn fuel vouchers & cashbacks!
                </span>
              </div>
              <button 
                onClick={() => setRewardedPointsPopup(prev => ({ ...prev, show: false }))} 
                className="text-slate-950 hover:opacity-100 opacity-60 p-1 text-xs font-black cursor-pointer align-top"
              >
                ✕
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Unified Brand Header */}
      <header className={`h-16 ${isLightMode ? 'bg-white border-b border-purple-100 shadow-sm' : 'bg-[#121214] border-b border-zinc-900'} px-6 flex items-center justify-between shrink-0 sticky top-0 z-40 backdrop-blur-md`}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-gradient-to-tr from-purple-600 to-amber-500 rounded-xl flex items-center justify-center text-white font-extrabold shadow-md shadow-purple-500/20">
            <span className="text-base">💎</span>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className={`font-black text-sm tracking-widest ${isLightMode ? 'text-black' : 'text-white'}`}>FAM HUB</span>
              <span className="text-[7px] font-mono font-black text-amber-500 bg-amber-500/10 px-1.5 py-0.2 rounded uppercase">Live Inventory Synced</span>
            </div>
            <p className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest">Ecosystem Commerce Node</p>
          </div>
        </div>

        {/* TWO CENTRAL CLEAN APPLICATION SELECTOR CAPSULES */}
        <div className="flex gap-1.5 bg-slate-900 border border-zinc-800 p-0.5 rounded-xl shrink-0">
          <button 
            type="button"
            onClick={() => {
              setEcosystemWindow('consumer');
              playSoundEffect('beep');
            }}
            className={`px-3 py-1.5 rounded-lg text-[9.5px] font-black uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer ${
              ecosystemWindow === 'consumer' 
                ? 'bg-emerald-500 text-black font-extrabold' 
                : 'text-slate-450 hover:text-slate-200'
            }`}
          >
            📱 Consumer Window
          </button>
          <button 
            type="button"
            onClick={() => {
              setEcosystemWindow('vendor');
              playSoundEffect('beep');
            }}
            className={`px-3 py-1.5 rounded-lg text-[9.5px] font-black uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer ${
              ecosystemWindow === 'vendor' 
                ? 'bg-indigo-600 text-white font-extrabold shadow' 
                : 'text-slate-450 hover:text-slate-200'
            }`}
          >
            🛡️ Vendor OS
          </button>
        </div>

        {/* Global actions */}
        <div className="flex items-center gap-2">
          {onBackToHub && (
            <button
               onClick={onBackToHub}
               className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
                 isLightMode 
                   ? 'bg-purple-100 hover:bg-purple-200 text-[#7C3AED] border border-purple-200'
                   : 'bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-slate-300'
               }`}
            >
              🏠 Home Hub
            </button>
          )}
        </div>
      </header>

      {/* RENDER DYNAMIC WINDOWS */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* ========================================================= */}
        {/* VIEW 1: FAM HUB CONSUMER WINDOW */}
        {/* ========================================================= */}
        {ecosystemWindow === 'consumer' && (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            
            {/* Left Category & Filters list */}
            <div className="lg:col-span-3 bg-slate-900/30 p-5 border-r border-indigo-950/20 overflow-y-auto space-y-6">
              <div className="space-y-1.5">
                <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400">Discover Nearby</span>
                <h4 className="text-xs font-black uppercase text-white tracking-wider block">Local Soweto Stores</h4>
              </div>

              {/* Stores selector */}
              <div className="space-y-2.5">
                {FEATURED_STORES.map((st, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setSelectedStore(st);
                      playSoundEffect('beep');
                    }}
                    className={`w-full text-left p-3 rounded-2xl border flex items-center gap-3 transition-all cursor-pointer ${
                      selectedStore.name === st.name 
                        ? 'bg-emerald-500/10 border-emerald-500/35 shadow-md shadow-emerald-500/5' 
                        : 'bg-slate-950/40 border-indigo-950/20 hover:border-slate-800'
                    }`}
                  >
                    <span className="text-2xl p-1 bg-slate-900 rounded-xl">{st.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <h5 className="font-extrabold text-xs text-white truncate">{st.name}</h5>
                        <span className="text-[7px] text-emerald-400 font-extrabold">✓</span>
                      </div>
                      <p className="text-[10px] text-slate-450 truncate">{st.category}</p>
                    </div>
                  </button>
                ))}
              </div>

              {/* Map mini-widget */}
              <div className="bg-slate-950 border border-indigo-950/30 rounded-2xl p-3.5 space-y-2 text-[10px] text-slate-400 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-500/5 rounded-full blur-xl pointer-events-none" />
                <MapPin className="w-4 h-4 text-emerald-400" />
                <p className="font-extrabold text-slate-200">Soweto Grid Map Overlay</p>
                <p className="leading-relaxed">All shops are connected within a 2.5km digital logistics radius.</p>
              </div>

              {/* Sheleni Rewards Wallet Progress Visualization Component */}
              <SheleniRewards 
                sheleniPoints={sheleniPoints}
                vouchers={vouchers}
                onRedeemBenefit={handleRedeemBenefit}
                selectedVoucherId={selectedVoucherId}
                voucherSuccessMessage={voucherSuccessMessage}
                showVouchersList={showVouchersList}
                setShowVouchersList={setShowVouchersList}
                showVoucherRedeemDialog={showVoucherRedeemDialog}
                setShowVoucherRedeemDialog={setShowVoucherRedeemDialog}
                user={user}
              />
            </div>

            {/* Middle Main Products Catalog */}
            <div className="lg:col-span-6 p-6 overflow-y-auto space-y-6">
              
              {/* Consumer Shop Welcome */}
              <div className="bg-gradient-to-r from-emerald-950/40 to-slate-900 border border-emerald-900/25 p-5 rounded-3xl space-y-2 relative overflow-hidden">
                <div className="absolute right-3 bottom-0 top-0 w-24 bg-gradient-to-l from-emerald-500/5 to-transparent pointer-events-none blur-md rounded-r-3xl" />
                <div className="flex justify-between items-start">
                  <span className="text-[9px] bg-emerald-500/15 text-emerald-400 px-2 py-0.5 rounded-full uppercase font-black">
                    Active Merchant
                  </span>
                  <span className="text-xs">⭐️ {selectedStore.rating} ({selectedStore.reviews} reviews)</span>
                </div>
                <h3 className="text-lg font-black text-white uppercase">{selectedStore.name}</h3>
                <p className="text-xs text-slate-450">
                  Welcome to our storefront catalog! Choose any item below to add to your cart, place an order, and watch immediate stock synchronization decrement on the POS in real-time.
                </p>
              </div>

              {/* Filters category */}
              <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-none font-mono text-[9px] font-black uppercase">
                {['All', 'Groceries', 'Dairy', 'Beverages', 'Snacks', 'Healthcare'].map(cat => (
                  <button
                    key={cat}
                    onClick={() => {
                      setConsumerCategory(cat);
                      playSoundEffect('beep');
                    }}
                    className={`px-3 py-1.5 rounded-lg border shrink-0 transition-all cursor-pointer ${
                      consumerCategory === cat 
                        ? 'bg-emerald-500 border-emerald-500 text-black' 
                        : 'bg-slate-950 border-indigo-950/30 text-slate-450 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Catalog Products grid */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-black uppercase tracking-wider text-white">Live Storefront Shelf Items</h4>
                  <div className="relative max-w-xs w-full">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search items..."
                      value={consumerSearch}
                      onChange={(e) => setConsumerSearch(e.target.value)}
                      className="w-full pl-8 pr-8 py-1.5 bg-slate-950 border border-indigo-950/20 rounded-xl text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                    />
                    {consumerSearch && (
                      <button
                        type="button"
                        onClick={() => setConsumerSearch('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-450 hover:text-slate-200 rounded-full hover:bg-slate-850 transition-all cursor-pointer flex items-center justify-center"
                        title="Clear search"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {filteredProducts.map((prod, i) => {
                    const isShort = prod.stock <= 2;
                    return (
                      <div 
                        key={i}
                        className={`p-4 rounded-2xl border flex flex-col justify-between transition-all bg-slate-950/60 ${
                          isShort ? 'border-amber-500/25 bg-amber-500/[0.01]' : 'border-indigo-950/20 hover:border-indigo-500/10'
                        }`}
                      >
                        <div className="flex justify-between items-start gap-2">
                          <div>
                            <span className="text-3xl mb-1 block">{prod.emoji}</span>
                            <h5 className="font-black text-xs text-white leading-snug">{prod.name}</h5>
                            <span className="text-[10px] text-slate-500 block font-semibold">{prod.category}</span>
                          </div>
                          <span className="font-black text-sm text-emerald-400">R{prod.price.toFixed(2)}</span>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-900 flex justify-between items-center gap-2">
                          <div className="text-[10px]">
                            <span className="text-slate-450 font-bold">Stock available: </span>
                            <strong className={isShort ? 'text-rose-400 animate-pulse font-black' : 'text-emerald-450'}>
                              {prod.stock <= 0 ? 'Out of Stock' : `${prod.stock} units`}
                            </strong>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleAddToCustomerCart(prod.id)}
                            disabled={prod.stock <= 0}
                            className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all select-none cursor-pointer ${
                              prod.stock <= 0
                                ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                                : 'bg-emerald-500 hover:bg-emerald-600 text-black shadow font-extrabold'
                            }`}
                          >
                            + Add Cart
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Basket / Checkout Sidebar */}
            <div className="lg:col-span-3 bg-slate-900/20 p-5 border-l border-indigo-950/20 overflow-y-auto space-y-6 flex flex-col justify-between">
              
              <div className="space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-indigo-950/40">
                  <h4 className="font-bold text-xs text-white uppercase tracking-wider flex items-center gap-1.5">
                    <ShoppingCart className="w-4 h-4 text-emerald-400" />
                    Shopping Basket
                  </h4>
                  <span className="text-[9px] font-mono font-black bg-emerald-500/10 text-emerald-400 px-2.5 py-0.5 rounded-full">
                    {consumerCart.reduce((sum, i) => sum + i.qty, 0)} Items
                  </span>
                </div>

                {consumerStep === 'browse' && (
                  <div className="space-y-3.5">
                    {consumerCart.length === 0 ? (
                      <div className="py-12 text-center space-y-2 text-slate-500">
                        <ShoppingBag className="w-8 h-8 text-slate-700 mx-auto" />
                        <p className="text-xs font-semibold">Your basket is currently empty.</p>
                        <p className="text-[9.5px]">Select products from Mama's Spaza or pharmacy above to checkout!</p>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                          {consumerCart.map((cItem, i) => (
                            <div key={i} className="flex justify-between items-center gap-1.5 bg-slate-950 p-2.5 rounded-xl border border-indigo-950/15">
                              <div className="min-w-0 flex-1">
                                <h5 className="font-extrabold text-[11px] text-white truncate">{cItem.name}</h5>
                                <span className="font-mono text-[9px] text-emerald-400">R{cItem.price.toFixed(2)}</span>
                              </div>
                              
                              <div className="flex items-center gap-1 shrink-0">
                                <button 
                                  onClick={() => handleUpdateCustomerCartQty(cItem.id, -1)}
                                  className="w-5 h-5 bg-slate-900 border border-indigo-950 text-slate-400 rounded hover:text-white flex items-center justify-center text-xs"
                                >
                                  -
                                </button>
                                <span className="font-mono text-[10px] font-black text-white w-5 text-center">{cItem.qty}</span>
                                <button 
                                  onClick={() => handleUpdateCustomerCartQty(cItem.id, 1)}
                                  className="w-5 h-5 bg-slate-900 border border-indigo-950 text-slate-400 rounded hover:text-white flex items-center justify-center text-xs"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Totals */}
                        <div className="bg-slate-950 p-3.5 rounded-2xl border border-indigo-950/20 space-y-2.5">
                          <div className="flex justify-between text-xs text-slate-450">
                            <span>Subtotal</span>
                            <span>R{consumerCart.reduce((sum, item) => sum + (item.price * item.qty), 0).toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-xs text-slate-450 border-b border-indigo-950/30 pb-2">
                            <span>Services Tax (15%)</span>
                            <span>FREE</span>
                          </div>
                          <div className="flex justify-between text-sm font-black text-white uppercase">
                            <span>Total Due</span>
                            <span className="text-emerald-400">R{consumerCart.reduce((sum, item) => sum + (item.price * item.qty), 0).toFixed(2)}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setConsumerStep('checkout')}
                          className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 text-black font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md cursor-pointer flex items-center justify-center gap-1"
                        >
                          Proceed to Bill Details ➔
                        </button>
                      </>
                    )}
                  </div>
                )}

                {/* FORM CHECHOUT */}
                {consumerStep === 'checkout' && (
                  <form onSubmit={handleCustomerCheckout} className="space-y-4 text-xs">
                    <span className="text-[9px] uppercase tracking-widest text-emerald-400 font-bold block">Secure Client Onboard Checkout</span>
                    
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 block font-semibold">My Verified Name:</label>
                      <input
                        type="text"
                        value={checkoutName}
                        onChange={(e) => setCheckoutName(e.target.value)}
                        className="w-full p-2 bg-slate-950 border border-indigo-950/40 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-white"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 block font-semibold">WhatsApp Mobile Number:</label>
                      <input
                        type="text"
                        value={checkoutPhone}
                        onChange={(e) => setCheckoutPhone(e.target.value)}
                        className="w-full p-2 bg-slate-950 border border-indigo-950/40 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-white"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 block font-semibold flex items-center justify-between">
                        <span>Payment Channel:</span>
                        <span className="text-[8px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.1 rounded uppercase font-black">Ledger Secured</span>
                      </label>
                      <select
                        value={checkoutPaymentMethod}
                        onChange={(e: any) => setCheckoutPaymentMethod(e.target.value)}
                        className="w-full p-2 bg-slate-950 border border-indigo-950/40 rounded-xl text-white outline-none cursor-pointer"
                      >
                        <option value="wallet">🗄️ FAM HUB Token Wallet (R 1,500.00)</option>
                        <option value="cash">💵 Cash / Walk-in Settlement</option>
                      </select>
                    </div>

                    {/* Sheleni Voucher Selector at Checkout */}
                    {vouchers.filter(v => !v.used).length > 0 && (
                      <div className="space-y-1 bg-amber-500/[0.02] border border-amber-500/10 p-2.5 rounded-xl">
                        <label className="text-[10px] text-amber-400 block font-bold flex items-center justify-between">
                          <span>Apply Sheleni Voucher:</span>
                          <span className="text-[8px] bg-amber-500/10 text-amber-400 px-1.5 py-0.1 rounded font-mono font-black uppercase">Loyal Citizen</span>
                        </label>
                        <select
                          value={selectedVoucherId || ''}
                          onChange={(e: any) => {
                            setSelectedVoucherId(e.target.value || null);
                            playSoundEffect('beep');
                          }}
                          className="w-full p-2 bg-slate-950 border border-amber-500/20 rounded-xl text-amber-300 outline-none cursor-pointer text-[10.5px] font-mono"
                        >
                          <option value="" className="text-slate-400">--- No Voucher Applied ---</option>
                          {vouchers.filter(v => !v.used).map((vc: any) => (
                            <option key={vc.id} value={vc.id} className="text-amber-400">
                              {vc.emoji} {vc.title} (Save R{vc.discount})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Dynamic checkout totals with voucher deductions */}
                    {(() => {
                      const cartSubtotal = consumerCart.reduce((sum, item) => sum + (item.price * item.qty), 0);
                      const appliedVoy = vouchers.find(v => v.id === selectedVoucherId && !v.used);
                      const benefitDiscount = appliedVoy ? appliedVoy.discount : 0;
                      const payTotal = Math.max(0, cartSubtotal - benefitDiscount);

                      return (
                        <div className="bg-slate-950 p-3 rounded-xl border border-indigo-950/20 space-y-2 mt-2">
                          <div className="flex justify-between text-[10.5px] text-slate-450">
                            <span>Basket Subtotal</span>
                            <span>R{cartSubtotal.toFixed(2)}</span>
                          </div>
                          {benefitDiscount > 0 && (
                            <div className="flex justify-between text-[10.5px] text-amber-400 font-bold">
                              <span>Sheleni Discount ({appliedVoy.emoji})</span>
                              <span>- R{benefitDiscount.toFixed(2)}</span>
                            </div>
                          )}
                          <div className="flex justify-between text-xs font-black uppercase text-white border-t border-indigo-950/20 pt-1.5">
                            <span>Amount To Pay</span>
                            <span className="text-emerald-400 font-mono">R{payTotal.toFixed(2)}</span>
                          </div>
                        </div>
                      );
                    })()}

                    <div className="pt-2 gap-2 flex">
                      <button
                        type="button"
                        onClick={() => {
                          setConsumerStep('browse');
                          setSelectedVoucherId(null);
                        }}
                        className="w-1/3 py-2 border border-slate-700 hover:bg-slate-800 text-slate-300 rounded-xl uppercase hover:text-white"
                      >
                        Back
                      </button>
                      <button
                        type="submit"
                        className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-600 text-black font-extrabold uppercase rounded-xl transition-all shadow shadow-emerald-500/20"
                      >
                        Order & Pay R{Math.max(0, consumerCart.reduce((sum, item) => sum + (item.price * item.qty), 0) - (vouchers.find(v => v.id === selectedVoucherId && !v.used)?.discount || 0)).toFixed(0)}
                      </button>
                    </div>
                  </form>
                )}

                {/* SUCCESS VIEW */}
                {consumerStep === 'success' && lastPlacedOrder && (
                  <div className="bg-slate-950/80 p-4 border border-emerald-500/20 rounded-2xl text-center space-y-4">
                    <div className="w-10 h-10 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center mx-auto text-xl">
                      ✓
                    </div>
                    <div>
                      <h5 className="font-extrabold text-white text-xs uppercase tracking-wide">Ecosystem Order Recorded!</h5>
                      <p className="text-[10px] text-slate-500 mt-0.5">Reference: <strong className="text-slate-300 font-mono">{lastPlacedOrder.id}</strong></p>
                    </div>

                    <div className="bg-[#128C7E]/10 p-3 rounded-xl text-[10.5px] border border-emerald-500/15 text-left space-y-2">
                      <p className="font-extrabold text-[#128C7E] flex items-center gap-1 uppercase tracking-wider text-[8.5px]">
                        💬 WhatsApp Dispatch
                      </p>
                      <p className="text-slate-300 font-semibold leading-relaxed">
                        Order notifications have been routed to <span className="text-white font-bold">{lastPlacedOrder.phone}</span>. Walk-in inventory logged in unified ledger.
                      </p>
                    </div>

                    {/* Sheleni Loyalty feedback details */}
                    <div className="bg-amber-500/5 p-3 rounded-xl border border-amber-500/20 text-left text-xs space-y-1.5">
                      <p className="font-extrabold text-amber-500 flex items-center gap-1 uppercase tracking-wider text-[8.5px]">
                        <Coins className="w-3.5 h-3.5" /> Sheleni Citizen Rewards
                      </p>
                      <p className="text-[10.5px] text-slate-350 leading-relaxed font-semibold">
                        You earned <span className="text-amber-400 font-bold">+{Math.round(lastPlacedOrder.total)} Sheleni Coins</span> (R1 = 1 point) credited to your citizen balance!
                      </p>
                      {lastPlacedOrder.discountGiven > 0 && (
                        <p className="text-[10px] text-emerald-400 font-bold">
                          🎉 Saved <span className="font-bold">R{lastPlacedOrder.discountGiven.toFixed(2)}</span> with applied reward voucher!
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setConsumerStep('browse')}
                      className="w-full py-1.5 bg-slate-900 border border-indigo-950 text-[10px] font-black uppercase text-slate-200 hover:text-white rounded-lg transition-all"
                    >
                      Browse More Products
                    </button>
                  </div>
                )}
              </div>

              {/* Safety notice */}
              <div className="text-[9px] text-slate-500 leading-normal border-t border-indigo-950/20 pt-4 mt-6">
                🔐 Fully verified under HPCSA guidelines and digital retail schemas. All data locked under POPIA compliance standards.
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 2: FAM HUB VENDOR OS */}
        {/* ========================================================= */}
        {ecosystemWindow === 'vendor' && (
          <div className="flex-1 flex overflow-hidden">
            
            {/* Left Sidebar specific to Vendor */}
            <aside className="w-60 bg-slate-900/60 p-3 border-r border-indigo-950/40 flex flex-col justify-between shrink-0 overflow-y-auto select-none">
              <div className="space-y-1">
                <p className="text-[9px] font-black text-slate-400 tracking-widest uppercase mb-3 ml-2 block">Vendor Command Center</p>
                
                {[
                  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
                  { id: 'pos', label: 'POS System', icon: ShoppingCart },
                  { id: 'inventory', label: 'Inventory Suite', icon: Package },
                  { id: 'orders', label: 'Orders Queue', icon: ShoppingBag },
                  { id: 'crm', label: 'CRM & Loyalty', icon: Users },
                  { id: 'marketplace', label: 'FAM HUB Market', icon: ShoppingBag },
                  { id: 'appointments', label: 'Appointments', icon: Clock },
                  { id: 'delivery', label: 'Azania CCC Delivery', icon: MapPin },
                  { id: 'analytics', label: 'Analytics BI', icon: TrendingUp },
                  { id: 'settings', label: 'SaaS Config Settings', icon: Settings },
                  { id: 'pmaker', label: 'P Maker AI Assistant', icon: Sparkles },
                  { id: 'architecture', label: 'OS & Legal Admin', icon: Activity }
                ].map(item => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setVendorTab(item.id as any)}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        vendorTab === item.id 
                          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20 font-black' 
                          : 'text-slate-450 hover:text-slate-200'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Gemini AI assistant bubble inside OS sidebar */}
              <div className="mt-8 pt-4 border-t border-indigo-950/40 p-2 text-center text-[10px] space-y-2 bg-gradient-to-tr from-slate-900 to-indigo-950/20 rounded-2xl border border-indigo-950/30">
                <span className="text-base animate-pulse block">🤖</span>
                <p className="font-extrabold text-slate-200">P Maker AI Partner</p>
                <p className="leading-relaxed text-slate-500 text-[9px] px-1">Gemini models verify Soweto demand patterns and log critical items instantly.</p>
              </div>
            </aside>

            {/* Main Vendor workspace viewport */}
            <main className="flex-1 bg-slate-950 overflow-y-auto p-6 space-y-6">
              
              {/* VENDOR SUB-VIEW: 1. BOS DASHBOARD */}
              {vendorTab === 'dashboard' && (
                <div className="space-y-6">
                  
                  {/* Dashboard header greeting */}
                  <div className="flex justify-between items-center bg-slate-900/40 p-5 rounded-3xl border border-indigo-950/40">
                    <div>
                      <span className="text-[10px] font-black tracking-widest text-[#7C3AED] bg-purple-500/10 border border-purple-500/20 px-3 py-0.5 rounded-full uppercase">
                        Supervising Portal: Active
                      </span>
                      <h3 className="text-lg font-black text-white uppercase tracking-tight mt-1.5">Business Intelligence Suite</h3>
                      <p className="text-xs text-slate-400">Review real-time sales ledger tracking, e-commerce collections, and AI inventory alarms.</p>
                    </div>
                  </div>

                  {/* Summary performance metrics cards */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-slate-900/60 p-4 rounded-2xl border border-indigo-950/35 space-y-1">
                      <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Gross Business Sales</p>
                      <h4 className="text-base font-black text-white">R 18,480.00</h4>
                      <p className="text-[9px] text-emerald-400 font-extrabold">✦ +24.2% Growth</p>
                    </div>

                    <div className="bg-slate-900/60 p-4 rounded-2xl border border-indigo-950/35 space-y-1">
                      <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Store Orders Logged</p>
                      <h4 className="text-base font-black text-white">{orders.length} Completed</h4>
                      <p className="text-[9px] text-slate-500">Includes walk-in & digital</p>
                    </div>

                    <div className="bg-slate-900/60 p-4 rounded-2xl border border-indigo-950/35 space-y-1">
                      <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Unique Catalog SKUs</p>
                      <h4 className="text-base font-black text-white">{products.length} Products</h4>
                      <p className="text-[9px] text-indigo-400">Synced to Storefront</p>
                    </div>

                    <div className="bg-slate-900/60 p-4 rounded-2xl border border-indigo-950/35 space-y-1">
                      <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Low Stock Warnings</p>
                      <h4 className="text-base font-black text-rose-450">
                        {products.filter(p => p.stock <= 2).length} Alarmed Flags
                      </h4>
                      <p className="text-[9px] text-rose-500 font-extrabold">Requires restock up (+10)</p>
                    </div>
                  </div>

                  {/* GEMINI AI ANALYTICAL INSIGHTS BLOCK */}
                  <div className="bg-gradient-to-r from-[#7B2FF7]/10 to-indigo-950/20 border border-[#7B2FF7]/20 p-5 rounded-3xl space-y-3 relative overflow-hidden">
                    <div className="absolute right-4 top-2 select-none opacity-20 text-3xl">🤖</div>
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-black uppercase text-purple-400">
                      <Sparkles className="w-3.5 h-3.5" />
                      Gemini Cognitive Business Advisory
                    </div>
                    <h4 className="font-extrabold text-sm text-slate-200">Live Spaza Diagnostic Insights</h4>
                    <ul className="text-xs text-slate-400 space-y-2 leading-relaxed">
                      <li>
                        🚨 <strong className="text-white">Urgent Stock Deficit:</strong> {products.find(p=>p.stock <= 2)?.name || 'Brufen / Soap'} stock quantity is critical. Walk-in customers may drop. Click <strong className="text-indigo-400">+10 Box</strong> under your Store Inventory screen to fix it.
                      </li>
                      <li>
                        📈 <strong className="text-white">Amasi & Dairy Pricing Arbitrage:</strong> Clover SA dairy prices are rising 5.2% regionally in Soweto. Gemini advises updating SKU: DRT-001 selling price to R94.99 and logs to boost margins without depressing customer demand.
                      </li>
                      <li>
                        💡 <strong className="text-white">AEO Search Grounding Recommendation:</strong> Google search crawler indexing has detected high interest for "GP clinic near Vilakazi Street". P Maker has boosted the Azania specialist physician schema for voice search optimization.
                      </li>
                    </ul>
                  </div>

                  {/* Graphics / Charting for visual satisfaction */}
                  <div className="bg-slate-900/45 p-5 rounded-3xl border border-indigo-950/40">
                    <h4 className="text-xs font-black uppercase text-white tracking-widest mb-4">Simulated Weekly Retail Yield (ZAR)</h4>
                    <div style={{ width: '100%', height: 200 }}>
                      <ResponsiveContainer>
                        <AreaChart
                          data={[
                            { name: 'Mon', revenue: 2300 },
                            { name: 'Tue', revenue: 3100 },
                            { name: 'Wed', revenue: 2800 },
                            { name: 'Thu', revenue: 4200 },
                            { name: 'Fri', revenue: 5900 },
                            { name: 'Sat', revenue: 7800 },
                            { name: 'Sun', revenue: 6500 },
                          ]}
                          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                        >
                          <defs>
                            <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#7B2FF7" stopOpacity={0.25}/>
                              <stop offset="95%" stopColor="#7B2FF7" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                          <XAxis dataKey="name" stroke="#9ca3af" fontSize={10} />
                          <YAxis stroke="#9ca3af" fontSize={10} />
                          <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#1f2937' }} />
                          <Area type="monotone" dataKey="revenue" stroke="#7B2FF7" fillOpacity={1} fill="url(#colorRev)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              )}

              {/* VENDOR SUB-VIEW: 2. CASH REGISTER (POS) */}
              {vendorTab === 'pos' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  
                  {/* Register Items Browser */}
                  <div className="lg:col-span-8 space-y-4">
                    <div className="flex justify-between items-center flex-wrap gap-2">
                      <h3 className="text-sm font-black uppercase text-white">Physical Tills Register</h3>
                      <div className="flex items-center gap-1.5">
                        <select
                          value={vendorPOSCategory}
                          onChange={(e) => setVendorPOSCategory(e.target.value)}
                          className="bg-slate-900 border border-indigo-950/40 p-1.5 rounded-lg text-[10px] text-slate-300 outline-none"
                        >
                          {['All', 'Groceries', 'Dairy', 'Beverages', 'Snacks', 'Healthcare'].map(c => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                        <div className="relative">
                          <input
                            type="text"
                            placeholder="Identify item..."
                            value={vendorPOSSearch}
                            onChange={(e) => setVendorPOSSearch(e.target.value)}
                            className="bg-slate-900 border border-indigo-950/40 p-1.5 pr-6 rounded-lg text-[10px] text-white outline-none w-32"
                          />
                          {vendorPOSSearch && (
                            <button
                              type="button"
                              onClick={() => setVendorPOSSearch('')}
                              className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-200 rounded-full hover:bg-slate-800 transition-all cursor-pointer flex items-center justify-center"
                              title="Clear search"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Products Grid in POS */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {products
                        .filter(p => {
                          const catM = vendorPOSCategory === 'All' || p.category === vendorPOSCategory;
                          const sM = p.name.toLowerCase().includes(vendorPOSSearch.toLowerCase()) || p.sku.toLowerCase().includes(vendorPOSSearch.toLowerCase());
                          return catM && sM;
                        })
                        .map((prod, idx) => (
                          <div 
                            key={idx} 
                            onClick={() => handleAddToPOSCart(prod.id)}
                            className="bg-slate-900/60 hover:bg-slate-900 p-3 rounded-xl border border-indigo-950/20 text-center cursor-pointer select-none space-y-1 transition-all"
                          >
                            <span className="text-2xl block">{prod.emoji}</span>
                            <h5 className="font-extrabold text-[11px] truncate text-white">{prod.name.split(' (')[0]}</h5>
                            <div className="flex justify-between items-center text-[10px] pt-1">
                              <span className="text-slate-500 font-mono">Qty: {prod.stock}</span>
                              <strong className="text-[#7C3AED]">R{prod.price.toFixed(0)}</strong>
                            </div>
                          </div>
                      ))}
                    </div>
                  </div>

                  {/* Register Checkout Drawer */}
                  <div className="lg:col-span-4 bg-slate-900/45 p-4 rounded-3xl border border-indigo-950/40 flex flex-col justify-between" style={{ minHeight: '380px' }}>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center border-b border-indigo-950/40 pb-2">
                        <span className="text-[10px] font-black uppercase text-[#7C3AED]">Walk-in Cart Tills</span>
                        <span className="text-[9px] bg-slate-905 px-2 py-0.5 rounded font-mono text-slate-400">
                          {vendorPOSCart.reduce((acc, c) => acc + c.qty, 0)} Units
                        </span>
                      </div>

                      {vendorPOSCart.length === 0 ? (
                        <div className="py-16 text-center text-slate-500 text-xs">
                          <ShoppingCart className="w-8 h-8 text-slate-700 mx-auto mb-2" />
                          <p>Tills are empty.</p>
                          <p className="text-[9px] mt-0.5">Click any catalog card to sell.</p>
                        </div>
                      ) : (
                        <div className="space-y-2.5 max-h-60 overflow-y-auto">
                          {vendorPOSCart.map((vItem, idx) => (
                            <div key={idx} className="flex justify-between items-center gap-1.5 bg-slate-950 p-2 rounded-lg text-xs">
                              <div className="min-w-0 flex-1">
                                <h6 className="font-extrabold text-white truncate text-[11px]">{vItem.name}</h6>
                                <p className="text-[9px] text-slate-400">R{vItem.price.toFixed(2)}</p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button onClick={() => handleUpdatePOSCartQty(vItem.id, -1)} className="px-1.5 py-0.2 bg-slate-900 hover:text-white rounded border border-indigo-950 text-[10px]">-</button>
                                <span className="font-mono text-[10px] w-4 text-center text-white">{vItem.qty}</span>
                                <button onClick={() => handleUpdatePOSCartQty(vItem.id, 1)} className="px-1.5 py-0.2 bg-slate-900 hover:text-white rounded border border-indigo-950 text-[10px]">+</button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {vendorPOSCart.length > 0 && (
                      <div className="space-y-3.5 pt-4 border-t border-indigo-950/50">
                        <div className="flex justify-between text-xs font-black text-white uppercase">
                          <span>Subtotal Due:</span>
                          <span className="text-[#7C3AED]">R{vendorPOSCart.reduce((sum, item) => sum + (item.price * item.qty), 0).toFixed(2)}</span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[10px] font-black uppercase">
                          <button
                            onClick={() => handlePOSCheckout('Cash')}
                            className="py-2.5 bg-emerald-500 hover:bg-emerald-600 text-black rounded-xl transition-all shadow cursor-pointer text-center"
                          >
                            💵 Collect Cash
                          </button>
                          <button
                            onClick={() => handlePOSCheckout('FAM HUB Card Tap')}
                            className="py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all shadow cursor-pointer text-center"
                          >
                            💳 Card Tap / QR
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* VENDOR SUB-VIEW: 3. STORE INVENTORY LOGS */}
              {vendorTab === 'inventory' && (
                <div className="space-y-6">
                  
                  {/* Log product form */}
                  <div className="bg-slate-900/40 p-5 rounded-3xl border border-indigo-950/45 space-y-4">
                    <span className="text-[9px] font-black uppercase tracking-widest text-[#7C3AED] bg-purple-500/10 border border-purple-500/20 px-3 py-1 rounded-full block w-max">
                      New Product Logger (MVP Protocol)
                    </span>
                    <h3 className="text-sm font-black text-white uppercase tracking-tight">Log physical merchandise to database</h3>
                    
                    <form onSubmit={handleAddNewProduct} className="grid grid-cols-1 md:grid-cols-4 gap-3.5 text-xs text-left">
                      <div className="space-y-1">
                        <label className="text-slate-400 block font-semibold">SKU Product Name:</label>
                        <input
                          type="text"
                          placeholder="e.g. Amahewu (1L)"
                          value={newProductForm.name}
                          onChange={(e) => setNewProductForm({...newProductForm, name: e.target.value})}
                          className="w-full p-2 bg-slate-950 border border-indigo-950/40 rounded-xl focus:ring-1 focus:ring-indigo-500 focus:outline-none text-white text-xs"
                          required
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-slate-400 block font-semibold">Classification Category:</label>
                        <select
                          value={newProductForm.category}
                          onChange={(e) => setNewProductForm({...newProductForm, category: e.target.value as any})}
                          className="w-full p-2 bg-slate-950 border border-indigo-950/40 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-white text-xs cursor-pointer"
                        >
                          <option value="Groceries">Groceries</option>
                          <option value="Dairy">Dairy</option>
                          <option value="Beverages">Beverages</option>
                          <option value="Snacks">Snacks</option>
                          <option value="Healthcare">Healthcare</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-slate-400 block font-semibold">Retail Price (ZAR):</label>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="e.g. 24.99"
                          value={newProductForm.price}
                          onChange={(e) => setNewProductForm({...newProductForm, price: e.target.value})}
                          className="w-full p-2 bg-slate-950 border border-indigo-950/40 rounded-xl focus:ring-1 focus:ring-indigo-500 focus:outline-none text-white text-xs"
                          required
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-slate-400 block font-semibold">Initial Stock Level:</label>
                        <input
                          type="number"
                          placeholder="e.g. 20"
                          value={newProductForm.stock}
                          onChange={(e) => setNewProductForm({...newProductForm, stock: e.target.value})}
                          className="w-full p-2 bg-slate-950 border border-indigo-950/40 rounded-xl focus:ring-1 focus:ring-indigo-500 focus:outline-none text-white text-xs"
                          required
                        />
                      </div>

                      <div className="md:col-span-4 pt-1 text-right">
                        <button
                          type="submit"
                          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold uppercase rounded-xl transition-all shadow-md flex items-center gap-1.5 ml-auto cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          Log Product to Shelf
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Stock Levels List */}
                  <div className="space-y-3.5">
                    <h4 className="text-xs font-black uppercase text-white tracking-wider">Live database catalog list</h4>
                    
                    <div className="bg-slate-900 border border-indigo-950/40 rounded-3xl overflow-hidden">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-950 border-b border-indigo-950/30 font-mono text-[9.5px] uppercase tracking-wider text-slate-400">
                            <th className="p-3">Product Item</th>
                            <th className="p-3">Category</th>
                            <th className="p-3">Price</th>
                            <th className="p-3 text-center">Remaining Stock</th>
                            <th className="p-3">Safety Alarm</th>
                            <th className="p-3 text-right">Surgical Logs Control</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-indigo-950/15">
                          {products.map((item, idx) => {
                            const isLow = item.stock <= 2;
                            return (
                              <tr key={idx} className="hover:bg-slate-950/30 transition-colors">
                                <td className="p-3 flex items-center gap-2">
                                  <span className="text-xl">{item.emoji}</span>
                                  <div>
                                    <span className="font-extrabold text-white text-xs block">{item.name}</span>
                                    <span className="font-mono text-[8.5px] text-slate-550 block">{item.sku}</span>
                                  </div>
                                </td>
                                <td className="p-3 text-slate-400">{item.category}</td>
                                <td className="p-3 font-mono font-bold text-[#7C3AED]">R{item.price.toFixed(2)}</td>
                                <td className={`p-3 text-center font-mono font-black ${isLow ? 'text-rose-455 text-sm animate-pulse' : 'text-emerald-400'}`}>
                                  {item.stock} boxes
                                </td>
                                <td className="p-3">
                                  {isLow ? (
                                    <span className="text-[8px] font-black bg-rose-500/10 border border-rose-500/30 text-rose-400 px-2 py-0.5 rounded uppercase font-mono animate-pulse">
                                      🚨 critical low
                                    </span>
                                  ) : (
                                    <span className="text-[8px] font-black bg-emerald-500/10 text-emerald-450 px-2.5 py-0.5 rounded uppercase font-mono">
                                      healthy stock
                                    </span>
                                  )}
                                </td>
                                <td className="p-3 text-right">
                                  <div className="flex justify-end gap-1.5 shrink-0">
                                    <button
                                      onClick={() => handleConsumeProduct(item.id)}
                                      className="px-2 py-1 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded font-black text-[9px] uppercase hover:bg-rose-500/20"
                                      title="Simulate consumer micro usage (-2)"
                                    >
                                      -2 Use
                                    </button>
                                    <button
                                      onClick={() => handleRestockProduct(item.id)}
                                      className="px-2 py-1 bg-amber-500 text-black rounded font-black text-[9px] uppercase hover:bg-amber-600"
                                      title="Restock shelves with 10 units (+10)"
                                    >
                                      +10 Restock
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
                </div>
              )}

              {/* VENDOR SUB-VIEW: 4. ORDERS HISTORY */}
              {vendorTab === 'orders' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-sm font-black uppercase text-white">Ecosystem Sales Order ledger</h3>
                  </div>

                  <div className="bg-slate-900 border border-indigo-950/40 rounded-3xl overflow-hidden">
                    <div className="p-4 bg-slate-950 flex justify-between items-center">
                      <span className="text-[10px] text-slate-400 uppercase font-black tracking-wider">Historical Transactions Log</span>
                      <span className="text-[9px] font-mono bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded">
                        POPIA Audit Compliant
                      </span>
                    </div>

                    <div className="divide-y divide-indigo-950/20">
                      {orders.map((or, idx) => (
                        <div key={idx} className="p-4 flex flex-col sm:flex-row justify-between sm:items-center gap-4 hover:bg-slate-950/30">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-black text-indigo-400">{or.id}</span>
                              <span className={`text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                or.status === 'completed' 
                                  ? 'bg-emerald-500/15 text-emerald-400' 
                                  : 'bg-amber-500/15 text-amber-500'
                              }`}>
                                {or.status}
                              </span>
                              <span className="text-[9px] text-slate-520">{or.type || 'Direct'}</span>
                            </div>
                            <p className="text-[11px] font-bold text-slate-350">
                              Customer: <span className="text-white">{or.customer}</span> • {or.items} items purchased
                            </p>
                          </div>

                          <div className="flex items-center gap-4 justify-between sm:justify-end">
                            <div className="text-right">
                              <span className="block font-mono font-black text-sm text-emerald-400">R{or.total}</span>
                              <span className="block text-[9px] text-slate-500 font-bold">{or.date}</span>
                            </div>

                            {or.status === 'pending' && (
                              <button
                                onClick={() => {
                                  setOrders(prev => prev.map(o => o.id === or.id ? { ...o, status: 'completed' } : o));
                                  playSoundEffect('success');
                                  alert(`Order ${or.id} confirmed completed on live dispatch pipeline!`);
                                }}
                                className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded font-extrabold text-[9px] uppercase tracking-wider cursor-pointer"
                              >
                                Mark Ready
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* VENDOR SUB-VIEW: 5. CRM & DIGITAL LOYALTY LEDGER */}
              {vendorTab === 'crm' && (
                <div className="space-y-6">
                  {/* CRM Welcome banner */}
                  <div className="bg-slate-900/40 p-5 rounded-3xl border border-indigo-950/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <span className="text-[10px] font-black tracking-widest text-[#10B981] bg-emerald-500/10 border border-emerald-500/20 px-3 py-0.5 rounded-full uppercase">
                        CRM & LOYALTY MATRIX ACTIVE
                      </span>
                      <h3 className="text-lg font-black text-white uppercase tracking-tight mt-1.5 font-sans">Citizen CRM Registry</h3>
                      <p className="text-xs text-slate-400">Manage digital customer profiles, distribute SMS campaigns, and track citizen rewards balances.</p>
                    </div>
                    <div className="bg-slate-950/80 px-4 py-2 rounded-2xl border border-indigo-950/60 font-mono text-[10px] text-slate-400 shrink-0">
                      Total Profiles: <strong className="text-white">1,248 Citizens</strong> • Ret. Rate: <strong className="text-emerald-450">82.4%</strong>
                    </div>
                  </div>

                  {/* Filter and Search Bar */}
                  <div className="flex flex-col md:flex-row gap-3">
                    <div className="flex-1 relative">
                      <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        placeholder="Search customer profiles by name, device, or phone line..."
                        value={crmSearchQuery}
                        onChange={(e) => setCrmSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-indigo-950/40 rounded-xl focus:ring-1 focus:ring-indigo-500 text-white text-xs text-left"
                      />
                    </div>
                    <div className="flex gap-1.5 overflow-x-auto min-w-[280px]">
                      {(['All', 'Chief', 'Silver', 'Bronze'] as const).map((tier) => (
                        <button
                          key={tier}
                          onClick={() => setCrmCategory(tier)}
                          className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase transition-all cursor-pointer ${
                            crmCategory === tier 
                              ? 'bg-amber-400 text-black font-black' 
                              : 'bg-slate-900 border border-indigo-950 text-slate-400 hover:text-white'
                          }`}
                        >
                          {tier === 'All' ? '⭐️ All Tiers' : tier === 'Chief' ? '👑 Soweto Chiefs' : tier === 'Silver' ? '🥈 Silver Citizens' : '🥉 Bronze'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* CRM Master Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Customer Directory List */}
                    <div className="lg:col-span-2 bg-slate-900/35 border border-indigo-950/40 rounded-3xl p-4 space-y-4">
                      <div className="flex justify-between items-center bg-slate-950/50 p-2.5 rounded-xl">
                        <span className="text-[10px] text-slate-400 uppercase font-black font-mono">Verified Citizen Directory</span>
                        <span className="text-[9px] font-mono bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded font-bold">POPIA Secures App</span>
                      </div>

                      <div className="divide-y divide-indigo-950/20 max-h-[420px] overflow-y-auto pr-1">
                        {[
                          { id: 'CIT-901', name: 'Thabo Khumalo', phone: '+27 83 605 9515', tier: 'Chief', points: sheleniPoints, spent: 1840, orderCount: 14, lastVisit: 'Today 14:15', segment: 'VIP Citizen' },
                          { id: 'CIT-902', name: 'Lerato Molefe', phone: '+27 72 451 9010', tier: 'Silver', points: 145, spent: 550, orderCount: 5, lastVisit: 'Yesterday', segment: 'Healthy Regular' },
                          { id: 'CIT-903', name: 'Sipho Dube', phone: '+27 61 708 8123', tier: 'Bronze', points: 45, spent: 120, orderCount: 2, lastVisit: '3 days ago', segment: 'Spaza Regular' },
                          { id: 'CIT-904', name: 'Zanele Mazibuko', phone: '+27 82 233 4567', tier: 'Chief', points: 280, spent: 2100, orderCount: 19, lastVisit: 'Just now', segment: 'High Frequency' },
                          { id: 'CIT-905', name: 'David Kunene', phone: '+27 74 990 1122', tier: 'Silver', points: 110, spent: 480, orderCount: 4, lastVisit: '5 days ago', segment: 'Clinic Client' }
                        ]
                        .filter(c => {
                          if (crmCategory !== 'All' && c.tier !== crmCategory) return false;
                          if (crmSearchQuery && !c.name.toLowerCase().includes(crmSearchQuery.toLowerCase()) && !c.phone.includes(crmSearchQuery)) return false;
                          return true;
                        })
                        .map((citizen) => (
                          <div 
                            key={citizen.id} 
                            onClick={() => {
                              setCrmActiveCustomer(citizen);
                              playSoundEffect('beep');
                            }}
                            className={`p-3 rounded-xl flex items-center justify-between gap-4 cursor-pointer transition-all border ${
                              crmActiveCustomer?.id === citizen.id ? 'bg-indigo-650/15 border-indigo-500/20' : 'border-transparent hover:bg-slate-900/50'
                            }`}
                          >
                            <div className="min-w-0 flex-1 space-y-1 text-left">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-xs text-white">{citizen.name}</span>
                                <span className={`text-[8px] font-bold uppercase px-1.5 py-0.2 rounded ${
                                  citizen.tier === 'Chief' ? 'bg-amber-500/20 text-amber-400' : citizen.tier === 'Silver' ? 'bg-slate-300/20 text-slate-200' : 'bg-orange-800/20 text-orange-400'
                                }`}>
                                  {citizen.tier}
                                </span>
                              </div>
                              <p className="text-[9.5px] text-slate-400 font-mono">{citizen.phone} • Last: <span className="text-slate-300">{citizen.lastVisit}</span></p>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="block text-[11px] font-bold text-amber-400 font-mono">{citizen.points} Points</span>
                              <span className="block text-[9px] text-slate-500 font-bold">R{citizen.spent} Tot. Spent</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* CRM Campaign manager & Campaign tools */}
                    <div className="space-y-4">
                      {/* Customer Details panel */}
                      <div className="bg-slate-900/50 border border-indigo-950/45 p-4 rounded-3xl space-y-3 text-left">
                        <span className="text-[8.5px] font-black uppercase text-amber-500 tracking-wider font-mono">Citizen Detail Profile</span>
                        
                        {crmActiveCustomer ? (
                          <div className="space-y-3 text-xs">
                            <div className="border-b border-indigo-950/30 pb-2.5">
                              <h4 className="text-sm font-bold text-white uppercase">{crmActiveCustomer.name}</h4>
                              <p className="text-[10px] text-slate-400 font-mono mt-0.5">{crmActiveCustomer.phone}</p>
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-[10px]">
                              <div className="bg-slate-950 p-2 rounded-xl border border-indigo-950/20">
                                <span className="text-slate-500 uppercase font-bold block text-[8px]">Loyalty Scale</span>
                                <strong className="text-amber-400 font-mono">{crmActiveCustomer.points} Coins</strong>
                              </div>
                              <div className="bg-slate-950 p-2 rounded-xl border border-indigo-950/20">
                                <span className="text-slate-500 uppercase font-bold block text-[8px]">Life Value Yield</span>
                                <strong className="text-emerald-400 font-mono">R {crmActiveCustomer.spent}.00</strong>
                              </div>
                            </div>

                            <div className="space-y-1 bg-slate-950/50 p-2.5 rounded-xl border border-indigo-950/30">
                              <span className="text-[8px] text-slate-500 uppercase font-black block">Recent Purchases log</span>
                              <p className="text-[10.5px] leading-relaxed text-slate-300">
                                • Soap bar x2, Clover dairy, Amahewu bundle • <strong className="text-white font-sans">R290.00</strong>
                              </p>
                            </div>

                            <div className="flex gap-2">
                              <button
                                onClick={() => {
                                  playSoundEffect('success');
                                  alert(`WhatsApp digital receipt with loyalty cashback link sent directly to ${crmActiveCustomer.phone}!`);
                                }}
                                className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[9.5px] uppercase tracking-wider rounded-lg text-center transition-colors cursor-pointer"
                              >
                                💬 Push WhatsApp
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-520 italic py-6 text-center font-bold">Select any citizen profile on left to review detailed ledger, communication logs and award custom voucher cards.</p>
                        )}
                      </div>

                      {/* P Maker Automated Marketing SMS builder */}
                      <div className="bg-gradient-to-br from-indigo-950/35 to-purple-950/20 border border-[#7C3AED]/25 p-4 rounded-3xl text-xs flex flex-col gap-3 text-left">
                        <div className="flex items-center gap-1 text-purple-400 font-extrabold font-mono text-[9px] uppercase">
                          <Sparkles className="w-3 h-3" /> P Maker Marketing Autopilot
                        </div>
                        <h4 className="font-extrabold text-white text-[11px] leading-snug">Generate AI Promo Campaign SMS</h4>
                        
                        <div className="space-y-1.5">
                          <label className="text-[8.5px] text-slate-400 font-black uppercase tracking-wider">Target Campaign Segment:</label>
                          <select 
                            value={crmCampaignTarget}
                            onChange={(e) => setCrmCampaignTarget(e.target.value)}
                            className="w-full p-2 bg-slate-950 border border-indigo-950 rounded-xl outline-none text-white text-[11px] cursor-pointer"
                          >
                            <option value="Soweto Chiefs (VIP)">Soweto Chiefs (VIP Segment)</option>
                            <option value="Silver Citizens">Silver Active Shoppers</option>
                            <option value="Bronze Regulars">Bronze Low Frequency regular</option>
                          </select>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            playSoundEffect('success');
                            const segment = crmCampaignTarget;
                            const messages: Record<string, string> = {
                              "Soweto Chiefs (VIP)": "👑 Azania Exclusive: Hello Chief! Get an instant R50 discount on your groceries this weekend. Claim coupon SHEL-CHF-3301 on checkout. Free delivery!",
                              "Silver Citizens": "🥈 Soweto Hub Alert: Earn double Sheleni loyalty points on all pharmacy items & fresh products. Free checkup at main block!",
                              "Bronze Regulars": "🥉 Mama's Spaza Specials: Get Amasi and Clover milk combo for only R64.90! Save R15.00 instantly. Open till 8PM."
                            };
                            setCrmMarketingContent(messages[segment] || "Promo ready!");
                          }}
                          className="py-1.5 bg-[#7C3AED] hover:bg-purple-600 text-white font-extrabold uppercase rounded-lg text-[9px] tracking-wider transition-colors cursor-pointer"
                        >
                          🧠 Draft Copy with P Maker AI
                        </button>

                        {crmMarketingContent && (
                          <div className="space-y-2 pt-2 border-t border-indigo-950/40">
                            <p className="text-[10px] text-slate-400 italic bg-black/60 p-2.5 rounded-xl leading-normal border border-purple-500/10 font-mono">
                              "{crmMarketingContent}"
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                playSoundEffect('success');
                                alert(`Broadcast complete! SMS logs dispatched via local telco gateway to 81 verified citizens in segment.`);
                                setCrmMarketingContent('');
                              }}
                              className="w-full py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[9px] uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                            >
                              🚀 Broadcast SMS & Whatsapp (ZAR 12.50)
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* VENDOR SUB-VIEW: 6. FAM HUB DIGITAL MARKETPLACE PREVIEW */}
              {vendorTab === 'marketplace' && (
                <div className="space-y-6">
                  {/* Marketplace Banner */}
                  <div className="bg-gradient-to-r from-emerald-500/5 to-purple-500/10 border border-emerald-500/20 p-5 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <span className="text-[10px] font-black tracking-widest text-[#10B981] bg-emerald-500/10 border border-[#10B981]/20 px-3 py-0.5 rounded-full uppercase">
                        SOWETO COOPERATIVE MARKETPLACE LIVE
                      </span>
                      <h3 className="text-lg font-black text-white uppercase tracking-tight mt-1.5 font-sans">FAM HUB Regional Platform</h3>
                      <p className="text-xs text-slate-400 font-semibold">Discover partner merchants, track shelf prices, and experience localized checkout loops.</p>
                    </div>
                    <div className="text-right">
                      <span className="text-[8px] uppercase tracking-wide text-slate-500 block">Ecosystem Mode</span>
                      <strong className="text-sm font-black text-[#A78BFA] uppercase tracking-wider">FAM HUB VERIFIED</strong>
                    </div>
                  </div>

                  {/* Merchant Discovery Grid */}
                  <div className="space-y-3 text-left">
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-350">Verified Ecosystem Nodes</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {FEATURED_STORES.map((store, i) => (
                        <div 
                          key={i} 
                          onClick={() => {
                            setSelectedStore(store);
                            playSoundEffect('beep');
                          }}
                          className={`p-4 rounded-3xl border cursor-pointer transition-all ${
                            selectedStore.name === store.name 
                              ? 'bg-indigo-950/20 border-indigo-500/40 shadow-lg shadow-indigo-650/[0.04]' 
                              : 'bg-slate-900/55 border-indigo-950/30 hover:border-slate-800'
                          }`}
                        >
                          <div className="flex justify-between items-start">
                            <div className="text-2xl mt-0.5 select-none">{store.emoji}</div>
                            <span className="text-[8.5px] font-black uppercase text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                              ⭐ {store.rating}
                            </span>
                          </div>
                          <div className="mt-3.5 space-y-1">
                            <h5 className="font-extrabold text-xs text-white truncate flex items-center gap-1">
                              {store.name}
                              <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                            </h5>
                            <p className="text-[9.5px] text-slate-450 uppercase font-mono">{store.category} • {store.location}</p>
                            <p className="text-[9px] text-slate-500">{store.reviews} active consumer reviews</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Product Catalog Display */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Products list */}
                    <div className="lg:col-span-2 space-y-4">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <h4 className="text-xs font-black uppercase text-white tracking-widest text-left font-sans">Active Catalog (On-shelf of selected Node)</h4>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Filter marketplace items..."
                            value={marketplaceSearch}
                            onChange={(e) => setMarketplaceSearch(e.target.value)}
                            className="bg-slate-900 border border-indigo-950/40 rounded-xl p-1.5 text-xs text-white outline-none focus:ring-1 focus:ring-indigo-500 w-44 text-left"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {products
                          .filter(p => {
                            if (marketplaceSearch && !p.name.toLowerCase().includes(marketplaceSearch.toLowerCase())) return false;
                            return true;
                          })
                          .map((prod) => (
                            <div key={prod.id} className="bg-slate-900/35 border border-indigo-950/40 p-3.5 rounded-2xl flex items-center justify-between gap-3 text-left">
                              <div className="min-w-0 pr-1 flex items-center gap-2.5">
                                <span className="text-lg bg-slate-950 p-1.5 rounded-xl border border-indigo-950/20 shrink-0 select-none">{prod.emoji || '📦'}</span>
                                <div className="min-w-0">
                                  <h6 className="font-bold text-xs text-white truncate">{prod.name}</h6>
                                  <span className="text-[8px] font-mono text-slate-400 uppercase block">{prod.category} • Stock: <span className={prod.stock <= 2 ? 'text-rose-400 font-extrabold' : 'text-slate-300'}>{prod.stock} left</span></span>
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="block font-mono font-black text-xs text-emerald-400">R {prod.price}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    playSoundEffect('beep');
                                    alert(`To buy this item as a consumer, switch to your "Citizen Storefront Client" by clicking "Launch Storefront Client" in App Header! This helps separation of cash and customer roles.`);
                                  }}
                                  className="mt-1.5 px-2.5 py-1 bg-indigo-650 hover:bg-indigo-600 text-white rounded text-[8.5px] font-black uppercase tracking-wider cursor-pointer block"
                                >
                                  🛒 Buy item
                                </button>
                              </div>
                            </div>
                          ))
                        }
                      </div>
                    </div>

                    {/* Store public SEO optimization metrics and voice search parameters */}
                    <div className="space-y-4 text-left">
                      <div className="bg-slate-900/40 p-4 border border-indigo-950/40 rounded-3xl space-y-3.5">
                        <span className="text-[8.5px] font-black tracking-widest uppercase text-emerald-400 font-mono block">AI Search Engine Metadata (AEO)</span>
                        <h5 className="font-extrabold text-white text-xs">Search Console & Voice indexing</h5>
                        
                        <div className="space-y-2 text-xs text-slate-400 leading-normal">
                          <p>
                            🤖 <strong className="text-slate-200">Auto Product SEO:</strong> Every product logged on shelf undergoes automatic schema layout generation for Google search crawling.
                          </p>
                          <p>
                            📍 <strong className="text-slate-200">GEO Neighborhood Grounding:</strong> Your node is locked at <strong className="text-white">Vilakazi Street grid, Soweto</strong>, ranking you high on local lookup triggers.
                          </p>
                          <p>
                            🗣️ <strong className="text-slate-200">Semantic Command Keywords:</strong> P Maker optimized voice search terms: <em className="text-indigo-400">"Buy clover dairy in Orlando West"</em> or <em className="text-indigo-400">"spaza selling Amasi near me"</em> are mapped to your database.
                          </p>
                        </div>

                        <button 
                          type="button"
                          onClick={() => {
                            playSoundEffect('success');
                            alert('AEO Sitemap and sitemap-xml indexing schema re-grounded successfully in Google Crawler console!');
                          }}
                          className="w-full py-2 bg-slate-950 hover:bg-slate-900 text-slate-300 font-extrabold uppercase rounded-xl border border-indigo-950/60 text-[9px] transition-colors cursor-pointer text-center"
                        >
                          🌐 Trigger Re-indexing Command
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* VENDOR SUB-VIEW: 7. APPOINTMENTS MODULE */}
              {vendorTab === 'appointments' && (
                <div className="space-y-6">
                  {/* Appointments Header Banner */}
                  <div className="bg-slate-900/40 p-5 rounded-3xl border border-indigo-950/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <span className="text-[10px] font-black tracking-widest text-[#10B981] bg-emerald-500/10 border border-emerald-500/20 px-3 py-0.5 rounded-full uppercase">
                        APPOINTMENTS RESOURCE DISPATCHED
                      </span>
                      <h3 className="text-lg font-black text-white uppercase tracking-tight mt-1.5 font-sans">Localized Appointment Planner</h3>
                      <p className="text-xs text-slate-400 font-semibold">Coordinate medical clinic slots, bulk pick-up intervals or physical node consultations.</p>
                    </div>
                    <div className="bg-slate-950/80 px-4 py-2 rounded-2xl border border-indigo-950/50 font-mono text-[10px] text-slate-400 shrink-0">
                      Completed Today: <strong className="text-emerald-450">4 appointments</strong>
                    </div>
                  </div>

                  {/* Grid section */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Active Booking planner registry */}
                    <div className="lg:col-span-2 bg-slate-900/35 border border-indigo-950/40 p-4 rounded-3xl space-y-4">
                      <div className="flex justify-between items-center bg-slate-950/60 p-2.5 rounded-xl">
                        <span className="text-[10px] text-slate-400 uppercase font-black font-mono">Live Appointment Schedule</span>
                        <span className="text-[9.5px] text-indigo-450 font-bold">Today: Sunday 14th June</span>
                      </div>

                      <div className="divide-y divide-indigo-950/20">
                        {appointmentsList.map((apt) => (
                          <div key={apt.id} className="py-3.5 flex flex-col sm:flex-row justify-between sm:items-center gap-4 text-left hover:bg-slate-950/20 p-2 rounded-xl transition-all">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[11px] font-black text-indigo-400">{apt.id}</span>
                                <span className={`text-[8.5px] font-black uppercase tracking-wider px-2 py-0.2 rounded-full ${
                                  apt.status === 'Confirmed' ? 'bg-emerald-500/15 text-emerald-400' : apt.status === 'Ready' ? 'bg-indigo-500/15 text-indigo-450' : 'bg-amber-500/15 text-amber-500 font-bold'
                                }`}>
                                  {apt.status}
                                </span>
                              </div>
                              <h5 className="font-extrabold text-slate-100 text-[12.5px]">{apt.customerName}</h5>
                              <p className="text-[10.5px] text-slate-300">{apt.serviceType} • Time: <strong className="text-white">{apt.timeSlot}</strong></p>
                              <p className="text-[9.5px] text-slate-450">Dispatch logistics driver node: <strong className="text-slate-300">{apt.driverAssigned}</strong></p>
                            </div>

                            <div className="flex gap-2 shrink-0 sm:justify-end">
                              {apt.status !== 'Confirmed' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAppointmentsList(prev => prev.map(a => a.id === apt.id ? { ...a, status: 'Confirmed' } : a));
                                    playSoundEffect('success');
                                    alert(`Appointment slot booking ${apt.id} cleared and confirmed active.`);
                                  }}
                                  className="px-2.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[9px] uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                                >
                                  Approve
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setAppointmentsList(prev => prev.filter(a => a.id !== apt.id));
                                  playSoundEffect('alert');
                                  alert(`Removed appointment booking ${apt.id}.`);
                                }}
                                className="px-2.5 py-1.5 bg-slate-950 hover:bg-rose-950/40 text-slate-400 hover:text-rose-450 border border-indigo-950/60 font-black text-[9px] uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Book a new slot manually */}
                    <div className="bg-slate-900/50 border border-indigo-950/40 p-4 rounded-3xl space-y-4 text-left">
                      <span className="text-[8.5px] font-black uppercase tracking-widest text-[#7C3AED] bg-purple-500/10 border border-purple-500/20 px-3 py-1 rounded-full block w-max font-mono">Book New Slot</span>
                      <h4 className="font-extrabold text-sm text-slate-200">SaaS Appointment Booker</h4>

                      <form 
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!newApptForm.customerName) return;
                          const newApt = {
                            id: `APP-${Math.floor(Math.random()*800 + 104)}`,
                            customerName: newApptForm.customerName,
                            serviceType: newApptForm.serviceType,
                            timeSlot: newApptForm.timeSlot,
                            status: 'Pending',
                            driverAssigned: newApptForm.driverAssigned
                          };
                          setAppointmentsList([...appointmentsList, newApt]);
                          setNewApptForm({ customerName: '', serviceType: 'Retail Grab', timeSlot: '09:00 AM', driverAssigned: 'Self Pick-up' });
                          playSoundEffect('success');
                          alert(`Success! Scheduled appointment reservation for ${newApt.customerName} on queue.`);
                        }} 
                        className="space-y-3.5 text-xs font-sans"
                      >
                        <div className="space-y-1">
                          <label className="text-slate-400 font-bold block">Patient / Shopper Name:</label>
                          <input
                            type="text"
                            placeholder="e.g. Sipho Kunene"
                            value={newApptForm.customerName}
                            onChange={(e) => setNewApptForm({ ...newApptForm, customerName: e.target.value })}
                            className="w-full p-2 bg-slate-950 border border-indigo-950/40 rounded-xl outline-none focus:ring-1 focus:ring-indigo-550 text-white text-xs text-left"
                            required
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-slate-400 font-bold block">Consultation Classification:</label>
                          <select
                            value={newApptForm.serviceType}
                            onChange={(e) => setNewApptForm({ ...newApptForm, serviceType: e.target.value })}
                            className="w-full p-2 bg-slate-950 border border-indigo-950 rounded-xl outline-none text-white text-xs cursor-pointer"
                          >
                            <option value="Retail Grab">Spaza Retail Bulk Grab</option>
                            <option value="Wellness Clinic Check-up">Clinic Diagnostics Consultation</option>
                            <option value="Puma Fleet Dispatch Support">Puma Tank Refit Consultation</option>
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="text-slate-400 font-bold block">Time Interval Slot:</label>
                          <select
                            value={newApptForm.timeSlot}
                            onChange={(e) => setNewApptForm({ ...newApptForm, timeSlot: e.target.value })}
                            className="w-full p-2 bg-slate-950 border border-indigo-950 rounded-xl outline-none text-white text-xs cursor-pointer"
                          >
                            <option value="09:00 AM">09:00 AM (Morning interval)</option>
                            <option value="11:30 AM">11:30 AM (Pre-midday interval)</option>
                            <option value="02:00 PM">02:00 PM (Afternoon interval)</option>
                            <option value="04:30 PM">04:30 PM (Evening interval)</option>
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="text-slate-400 font-bold block">Logistics Driver Pickup:</label>
                          <select
                            value={newApptForm.driverAssigned}
                            onChange={(e) => setNewApptForm({ ...newApptForm, driverAssigned: e.target.value })}
                            className="w-full p-2 bg-slate-950 border border-indigo-950 rounded-xl outline-none text-white text-xs cursor-pointer"
                          >
                            <option value="Self Pick-up">Self Pick-up / walk-in</option>
                            <option value="Bongani Nkosi (Cycle)">Bongani Nkosi (Cycle Grid)</option>
                            <option value="David Radebe (Electric Tuk-Tuk)">David Radebe (Electric Tuk-Tuk)</option>
                          </select>
                        </div>

                        <button
                          type="submit"
                          className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold uppercase rounded-xl transition-colors tracking-wide cursor-pointer text-center"
                        >
                          Book & Notify Client 📅
                        </button>
                      </form>
                    </div>
                  </div>
                </div>
              )}

              {/* VENDOR SUB-VIEW: 8. DELIVERY PLATFORM: AZANIA CCC (COMMERCE CARE COMMUNITY) */}
              {vendorTab === 'delivery' && (
                <div className="space-y-6 text-left">
                  {/* Delivery Platform Banner */}
                  <div className="bg-gradient-to-r from-emerald-500/5 to-indigo-950/30 border border-indigo-950/45 p-5 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <span className="text-[10px] font-black tracking-widest text-[#10B981] bg-emerald-500/10 border border-[#10B981]/20 px-3 py-0.5 rounded-full uppercase font-mono">
                        AZANIA CCC DELIVERY DISPATCH
                      </span>
                      <h3 className="text-lg font-black text-white uppercase tracking-tight mt-1.5 font-sans font-sans">CO-OPERATIVE LOGISTICS NET</h3>
                      <p className="text-xs text-slate-400 font-semibold">Commerce Care Community Driver Grid. Speed up dispatch routes & optimization parameters.</p>
                    </div>
                    <span className="text-[8.5px] font-mono bg-violet-500/10 text-violet-400 border border-violet-500/20 px-2.5 py-1 rounded-full font-bold uppercase shrink-0">
                      Brand Name: Azania CCC
                    </span>
                  </div>

                  {/* Interactive Dispatch Route Optimization Terminal */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Active Route Optimizer Monitor */}
                    <div className="lg:col-span-2 bg-slate-900/35 border border-indigo-950/40 p-5 rounded-3xl space-y-4">
                      <div className="flex justify-between items-center bg-slate-950/70 p-3 rounded-2xl border border-indigo-950/20">
                        <div>
                          <span className="text-[8px] text-slate-500 uppercase font-black font-mono">Dispatch Routing Engine</span>
                          <h4 className="font-bold text-xs text-slate-200">Vilakazi St to Orlando West Hub Optimizer</h4>
                        </div>
                        <span className="text-[9.5px] font-mono bg-indigo-500/15 text-indigo-400 px-2 py-0.5 rounded border border-indigo-500/20">
                          Active Dispatch: {deliveryList.filter(d=>d.status === 'En Route').length} En Route
                        </span>
                      </div>

                      {/* Map Progress Pipeline */}
                      <div className="bg-slate-950 p-4 rounded-2xl border border-indigo-950/20 relative space-y-4 overflow-hidden">
                        <div className="absolute right-4 top-2 text-[8px] font-mono text-emerald-450 animate-pulse font-extrabold flex items-center gap-1">
                          ● LIVE SATELLITE ROAD SYNCED
                        </div>

                        <span className="text-[9px] uppercase tracking-wider text-slate-400 font-black block font-mono">Real-time Checkpoint Progress Matrix</span>
                        
                        <div className="grid grid-cols-4 gap-2 relative z-10 pt-2 pb-1">
                          {[
                            { name: 'Merchant Hub', status: 'Completed', detail: "Mama's Spaza", index: 0 },
                            { name: 'Local Depot', status: 'Completed', detail: 'Grid Hub', index: 1 },
                            { name: 'En Route', status: 'Active', detail: 'On bicycle', index: 2 },
                            { name: 'Citizen Doorway', status: 'Pending', detail: 'POPIA delivery', index: 3 }
                          ].map((step) => {
                            const isCurrent = routeStep === step.index;
                            const isPast = routeStep > step.index;
                            return (
                              <div key={step.index} className="text-center space-y-2 relative">
                                <div className={`mx-auto w-7 h-7 rounded-full font-mono font-black text-xs flex items-center justify-center border-2 transition-all ${
                                  isCurrent ? 'bg-indigo-600 border-indigo-500 text-white animate-bounce animate-none' : 
                                  isPast ? 'bg-emerald-500 border-emerald-400 text-slate-950' : 'bg-slate-900 border-indigo-950/65 text-slate-500'
                                }`}>
                                  {isPast ? '✓' : step.index + 1}
                                </div>
                                <div className="space-y-0.5">
                                  <p className={`text-[10px] uppercase font-black tracking-tight ${isCurrent ? 'text-indigo-400 font-bold' : isPast ? 'text-emerald-400' : 'text-slate-500'}`}>{step.name}</p>
                                  <p className="text-[8.5px] text-slate-400 block">{step.detail}</p>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Interactive trigger simulations */}
                        <div className="flex gap-2 justify-end pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              playSoundEffect('beep');
                              setRouteStep(prev => prev > 0 ? prev - 1 : 0);
                            }}
                            className="px-2.5 py-1.5 bg-slate-900 border border-indigo-950 text-slate-400 hover:text-white rounded-lg text-[9px] font-bold uppercase transition-colors"
                          >
                            ◀ Prev Checkpoint
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              playSoundEffect('success');
                              if (routeStep < 3) {
                                setRouteStep(prev => prev + 1);
                              } else {
                                setRouteStep(0);
                              }
                            }}
                            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[9px] font-black uppercase transition-colors shrink-0"
                          >
                            Next Checkpoint ▶
                          </button>
                        </div>
                      </div>

                      {/* Dispatch Logistics Deliveries List */}
                      <div className="space-y-2.5">
                        <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block font-mono">Commerce Care dispatch queue</span>
                        <div className="divide-y divide-indigo-950/20 bg-slate-950/50 p-2 rounded-2xl border border-indigo-950/15">
                          {deliveryList.map((del) => (
                            <div key={del.id} className="p-3 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                              <div className="text-left">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-xs font-black text-indigo-400">{del.id}</span>
                                  <span className={`text-[8px] font-black tracking-widest px-1.5 py-0.2 rounded uppercase ${
                                    del.status === 'Completed' || del.status === 'Delivered' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-500 font-bold'
                                  }`}>
                                    {del.status}
                                  </span>
                                  <span className="text-[10px] text-slate-400">Order: <strong className="text-slate-300">{del.orderId}</strong></span>
                                </div>
                                <p className="text-xs text-slate-100 font-extrabold mt-1">Dest: {del.dest}</p>
                                <p className="text-[10px] text-slate-400">Driver: <strong className="text-slate-300">{del.driver}</strong> • Distance: {del.distance}</p>
                              </div>

                              <div className="text-right shrink-0">
                                {del.status === 'En Route' ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDeliveryList(prev => prev.map(d => d.id === del.id ? { ...d, status: 'Completed', eta: 'Completed', signature: 'L. Molefe (Electronic POI Sign)' } : d));
                                      playSoundEffect('success');
                                      alert(`Proof of Delivery (POD) logged! Encrypted Geo-Timestamped signature saved to index.`);
                                    }}
                                    className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[9px] uppercase tracking-wider rounded-lg shadow-md cursor-pointer text-center"
                                  >
                                    ✓ Sign POD Receipt
                                  </button>
                                ) : (
                                  <span className="text-[10px] text-slate-500 block font-semibold">POD Verified ✓<br />
                                    <span className="text-[8px] font-mono text-slate-500 block">{del.signature}</span>
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Left stats: Driver profiles & dispatch metrics */}
                    <div className="space-y-4">
                      {/* Driver Roster details */}
                      <div className="bg-slate-900/50 border border-indigo-950/40 p-4 rounded-3xl space-y-4 text-xs text-left">
                        <span className="text-[8px] font-mono font-black text-slate-500 uppercase block tracking-wider">Azania CCC Drivers Registry</span>
                        <h4 className="font-black text-white text-xs uppercase">Roster Status Indicators</h4>
                        
                        <div className="space-y-2.5">
                          {[
                            { name: 'Bongani Nkosi', vehicle: 'Durban Grid Cargo Cycle', activeOrder: 'SHEL-2241 (Amasi Basket)', status: 'Active Dispatch', ping: '2 mins ago' },
                            { name: 'David Radebe', vehicle: 'Custom electric Tuk-Tuk', activeOrder: 'None (Available)', status: 'Idle Standby', ping: 'Just Now' }
                          ].map((drv, i) => (
                            <div 
                              key={i} 
                              onClick={() => {
                                setActiveDriverNode(drv.name);
                                playSoundEffect('beep');
                              }}
                              className={`p-3 rounded-2xl border transition-all cursor-pointer ${
                                activeDriverNode === drv.name ? 'bg-indigo-650/15 border-indigo-500/35' : 'bg-slate-950/50 border-indigo-950/20'
                              }`}
                            >
                              <div className="flex justify-between items-center text-left">
                                <strong className="text-white text-xs">{drv.name}</strong>
                                <span className={`text-[8px] uppercase font-black px-1.5 rounded ${
                                  drv.status === 'Active Dispatch' ? 'bg-indigo-505/10 text-indigo-400' : 'bg-emerald-500/10 text-emerald-400'
                                }`}>
                                  {drv.status}
                                </span>
                              </div>
                              <p className="text-[9.5px] mt-1 text-slate-400 text-left">{drv.vehicle}</p>
                              <p className="text-[9px] text-slate-500 font-mono text-left">Last Location: {drv.ping} • Current Log: {drv.activeOrder}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Carbon optimization statistics */}
                      <div className="bg-slate-900/40 border border-indigo-950/40 p-4 rounded-3xl text-xs space-y-2.5">
                        <h4 className="font-extrabold text-white text-[11px] leading-snug">Commerce Care Grid Indicators</h4>
                        <div className="bg-slate-950 p-2.5 rounded-xl space-y-2 border border-indigo-950/10 font-mono text-[10.5px]">
                          <div className="flex justify-between text-slate-400">
                            <span>Grid Distance Covered</span>
                            <strong className="text-white">18.5 km</strong>
                          </div>
                          <div className="flex justify-between text-slate-400">
                            <span>Average ETA Cleared</span>
                            <strong className="text-emerald-400">11.4 mins</strong>
                          </div>
                          <div className="flex justify-between text-slate-400">
                            <span>CO2 Footprint Offset</span>
                            <strong className="text-purple-400">-5,240g CO2</strong>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* VENDOR SUB-VIEW: 9. ANALYTICS PREVIEW PANEL */}
              {vendorTab === 'analytics' && (
                <div className="space-y-6 text-left">
                  {/* Performance metrics banner */}
                  <div className="bg-slate-900/40 p-5 rounded-3xl border border-indigo-950/40">
                    <span className="text-[10px] font-black tracking-widest text-[#7C3AED] bg-purple-500/10 border border-purple-500/20 px-3 py-0.5 rounded-full uppercase">
                      Business Intelligence Suite Live
                    </span>
                    <h3 className="text-lg font-black text-white uppercase tracking-tight mt-1.5 font-sans">SaaS Sales yield analytics</h3>
                    <p className="text-xs text-slate-400">Inspect digital vs. cash transactions payout splits, seasonal item trends, and prediction thresholds.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Recharts BarChart showing most demanded item volumes */}
                    <div className="bg-slate-900/35 border border-indigo-950/40 p-5 rounded-3xl space-y-2">
                      <h4 className="text-xs font-black uppercase text-white tracking-widest mb-4 font-sans text-left">Top Selling Sku Inventory Volumes</h4>
                      <div style={{ width: '100%', height: 220 }}>
                        <ResponsiveContainer>
                          <BarChart
                            data={[
                              { name: 'Maize Meal', units: 140 },
                              { name: 'Brufen', units: 98 },
                              { name: 'Amasi Dairy', units: 125 },
                              { name: 'Clover Milk', units: 84 },
                              { name: 'Aspirin', units: 45 },
                            ]}
                            margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="#1E1B4B" />
                            <XAxis dataKey="name" stroke="#64748B" fontSize={9} />
                            <YAxis stroke="#64748B" fontSize={9} />
                            <Tooltip contentStyle={{ backgroundColor: '#090514', border: '1px solid #1E1B4B', fontSize: 10 }} />
                            <Bar dataKey="units" fill="#A78BFA" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Regional performance diagnostic cards */}
                    <div className="space-y-4">
                      <div className="bg-slate-900/50 border border-[#1E1B4B] p-4 rounded-3xl space-y-3">
                        <span className="text-[8.5px] font-black uppercase text-amber-500 tracking-wider block font-mono">Platform Margin Diagnostic</span>
                        <h5 className="font-extrabold text-white text-xs">Financial Yield Metrics</h5>
                        
                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div className="bg-slate-950 border border-indigo-950/20 p-3 rounded-2xl relative">
                            <span className="text-slate-500 uppercase font-bold text-[8px] block">Gross Platform Profit</span>
                            <span className="text-base font-black text-emerald-400 font-mono">R 6,420.00</span>
                            <p className="text-[8.5px] text-slate-400 mt-0.5 font-sans leading-none">34.8% Average Margin</p>
                          </div>
                          <div className="bg-slate-950 border border-indigo-950/20 p-3 rounded-2xl relative">
                            <span className="text-slate-500 uppercase font-bold text-[8px] block">Customer Retention Rate</span>
                            <span className="text-base font-black text-indigo-400 font-mono">82.4% Ret.</span>
                            <p className="text-[8.5px] text-slate-400 mt-0.5 font-sans leading-none">High Soweto loop loyalty</p>
                          </div>
                        </div>

                        <div className="bg-slate-950/50 p-3 rounded-xl border border-indigo-950/10 font-mono text-[10px] space-y-1">
                          <div className="flex justify-between text-slate-400">
                            <span>SHEL Loyalty Coins Issued</span>
                            <strong className="text-white">18,450 Coins</strong>
                          </div>
                          <div className="flex justify-between text-slate-400">
                            <span>SHEL Loyalty Redeemed</span>
                            <strong className="text-white">6,100 Coins (33%)</strong>
                          </div>
                        </div>
                      </div>

                      {/* Gemini predictive advice block */}
                      <div className="bg-gradient-to-tr from-[#7C3AED]/5 to-indigo-950/20 border border-[#1E1B4B] p-4 rounded-3xl text-xs space-y-2 text-left">
                        <div className="flex items-center gap-1 text-purple-400 font-extrabold font-mono text-[9px] uppercase">
                          <Sparkles className="w-3.5 h-3.5 animate-spin" /> Predictive Intelligence (Qwen & Gemini models)
                        </div>
                        <h4 className="font-bold text-slate-100 text-[11.5px] uppercase">Next-Week Spaza Demand forecasts</h4>
                        <p className="text-[10.5px] text-slate-400 leading-relaxed font-semibold">
                          📊 Due to early winter weather models approaching South Africa, local demand for OTC cough medicines, fresh citrus, and firewood is calculated to spikes by <strong className="text-white font-bold">+28%</strong>. Pre-order 2 extra box pallets of Brufen and hot beverages today under Store Inventory view is strongly suggested.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* VENDOR SUB-VIEW: 10. SAAS CONFIG SETTINGS & INTEGRATED GATEWAYS */}
              {vendorTab === 'settings' && (
                <div className="space-y-6 text-left">
                  {/* Settings Welcome Header Banner */}
                  <div className="bg-slate-900/40 p-5 rounded-3xl border border-indigo-950/40">
                    <span className="text-[10px] font-black tracking-widest text-[#7C3AED] bg-purple-500/10 border border-[#7C3AED]/20 px-3 py-0.5 rounded-full uppercase">
                      Core SaaS platform configuration settings
                    </span>
                    <h3 className="text-lg font-black text-white uppercase tracking-tight mt-1.5 px-0.5">SaaS Platform Settings & Payments</h3>
                    <p className="text-xs text-slate-400">Configure barcode scanners, activate custom payment processors, and set target local discovery metadata coordinates.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                    {/* Gateway Switchers & config details */}
                    <div className="bg-slate-900/35 border border-indigo-950/40 p-5 rounded-3xl space-y-4 text-xs">
                      <span className="text-[8.5px] font-mono font-black text-slate-500 uppercase block tracking-wider">Gateway Integrations</span>
                      <h4 className="font-extrabold text-white text-xs uppercase tracking-wider">Integrated Consumer Checkout Gateways</h4>
                      
                      <div className="space-y-3">
                        {/* Google Pay toggle */}
                        <div className="flex justify-between items-center p-3 bg-slate-950/50 rounded-2xl border border-indigo-950/20">
                          <div className="text-left">
                            <strong className="text-white text-xs block">Google Pay Checkout</strong>
                            <span className="text-[9.5px] text-slate-500 font-bold font-mono">Status: Enabled</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setGatewaysConfig({ ...gatewaysConfig, googlePay: !gatewaysConfig.googlePay });
                              playSoundEffect('beep');
                            }}
                            className={`w-11 h-6 rounded-full p-1 transition-all cursor-pointer ${gatewaysConfig.googlePay ? 'bg-indigo-600' : 'bg-slate-800'}`}
                          >
                            <div className={`w-4 h-4 rounded-full bg-white transition-all ${gatewaysConfig.googlePay ? 'translate-x-5' : 'translate-x-0'}`} />
                          </button>
                        </div>

                        {/* Google Wallet toggle */}
                        <div className="flex justify-between items-center p-3 bg-slate-950/50 rounded-2xl border border-indigo-950/20">
                          <div className="text-left">
                            <strong className="text-white text-xs block">Google Wallet Micro-Tokens Passthrough</strong>
                            <span className="text-[9.5px] text-slate-500 font-bold font-mono">Status: Enabled (NFC Enabled)</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setGatewaysConfig({ ...gatewaysConfig, googleWallet: !gatewaysConfig.googleWallet });
                              playSoundEffect('beep');
                            }}
                            className={`w-11 h-6 rounded-full p-1 transition-all cursor-pointer ${gatewaysConfig.googleWallet ? 'bg-indigo-600' : 'bg-slate-800'}`}
                          >
                            <div className={`w-4 h-4 rounded-full bg-white transition-all ${gatewaysConfig.googleWallet ? 'translate-x-5' : 'translate-x-0'}`} />
                          </button>
                        </div>

                        {/* PayFast toggle */}
                        <div className="flex justify-between items-center p-3 bg-slate-950/50 rounded-2xl border border-indigo-950/20">
                          <div className="text-left">
                            <strong className="text-white text-xs block">PayFast South Africa Gateway Integration</strong>
                            <span className="text-[9.5px] text-slate-500 font-bold font-mono">Status: Live Sandbox Mode</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setGatewaysConfig({ ...gatewaysConfig, payfast: !gatewaysConfig.payfast });
                              playSoundEffect('beep');
                            }}
                            className={`w-11 h-6 rounded-full p-1 transition-all cursor-pointer ${gatewaysConfig.payfast ? 'bg-indigo-600' : 'bg-slate-800'}`}
                          >
                            <div className={`w-4 h-4 rounded-full bg-white transition-all ${gatewaysConfig.payfast ? 'translate-x-5' : 'translate-x-0'}`} />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Scanners, Printing & Geotargeting config details */}
                    <div className="bg-slate-900/35 border border-indigo-950/40 p-5 rounded-3xl space-y-4 text-xs">
                      <span className="text-[8.5px] font-mono font-black text-slate-500 uppercase block tracking-wider font-mono">Active Input / Output hardware presets</span>
                      <h4 className="font-extrabold text-[#7C3AED] text-xs uppercase tracking-wider text-left">Device Settings</h4>

                      <div className="space-y-3.5">
                        <div className="space-y-1">
                          <label className="text-slate-400 font-bold block">Physical Barcode Scanning Device Node:</label>
                          <select
                            value={gatewaysConfig.scannerMode}
                            onChange={(e) => {
                              setGatewaysConfig({ ...gatewaysConfig, scannerMode: e.target.value });
                              playSoundEffect('beep');
                            }}
                            className="w-full p-2.5 bg-slate-950 border border-indigo-950 rounded-xl outline-none text-white text-[11px] cursor-pointer"
                          >
                            <option value="Camera Scanner (Active)">Camera Barcode Scanner (Active & Synced)</option>
                            <option value="USB gun scanner mode">USB Pistol Scanner Emulation (Keyboard Passthrough)</option>
                            <option value="Bluetooth ring scanning mode">Bluetooth Wearable Ring Scanner (NFC Synced)</option>
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="text-slate-400 font-bold block">Thermal Receipt Printer Presets:</label>
                          <select
                            value={gatewaysConfig.receiptWidth}
                            onChange={(e) => {
                              setGatewaysConfig({ ...gatewaysConfig, receiptWidth: e.target.value });
                              playSoundEffect('beep');
                            }}
                            className="w-full p-2.5 bg-slate-950 border border-indigo-950 rounded-xl outline-none text-white text-[11px] cursor-pointer"
                          >
                            <option value="80mm Solid Thermal">80mm Solid Thermal Paper width (Dense Receipts)</option>
                            <option value="58mm Compact Thermal">58mm Compact Thermal Paper width (Slim Spaza Receipt)</option>
                            <option value="A4 Document PDF mode">Standard A4 Document PDF layout (Invoices only)</option>
                          </select>
                        </div>

                        {/* Auto WhatsApp receipt toggle */}
                        <div className="flex justify-between items-center bg-slate-950/45 p-2 rounded-xl">
                          <div className="text-left">
                            <span className="text-white font-bold block text-[10.5px]">Auto WhatsApp receipt delivery:</span>
                            <span className="text-[9px] text-slate-500">Auto messages phone number at client checkpoint.</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setGatewaysConfig({ ...gatewaysConfig, autoWhatsAppReceipts: !gatewaysConfig.autoWhatsAppReceipts });
                              playSoundEffect('beep');
                            }}
                            className={`w-9 h-5 rounded-full p-0.5 transition-all cursor-pointer ${gatewaysConfig.autoWhatsAppReceipts ? 'bg-indigo-650' : 'bg-slate-800'}`}
                          >
                            <div className={`w-3.5 h-3.5 rounded-full bg-white transition-all ${gatewaysConfig.autoWhatsAppReceipts ? 'translate-x-4' : 'translate-x-0'}`} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* VENDOR SUB-VIEW: 12. AZANIA OS SYSTEM ARCHITECTURE & LEGAL COMPLIANCE HUB */}
              {vendorTab === 'architecture' && (
                <div className="space-y-6 text-left">
                  {/* Title banner */}
                  <div className="bg-gradient-to-r from-emerald-500/10 to-indigo-950/20 border border-emerald-500/20 p-5 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <span className="text-[9px] font-black tracking-widest text-[#10B981] bg-emerald-500/10 border border-emerald-500/20 px-3 py-0.5 rounded-full uppercase font-mono">
                        AZANIA OS SYSTEM COMPLIANCE TERMINAL
                      </span>
                      <h3 className="text-lg font-black text-white uppercase tracking-tight mt-1.5 font-sans">Legal Engineering & Models</h3>
                      <p className="text-xs text-slate-450">Verifiably compliant under POPIA, CPA, and the ECT Act. Powered by Azania split payments and clinical schemas.</p>
                    </div>
                    <div className="text-right">
                      <span className="text-[8px] uppercase tracking-wide text-slate-500 block">Jurisdiction Status</span>
                      <strong className="text-sm font-black text-emerald-400 uppercase tracking-wider">🇿🇦 RSA COMPLIANT</strong>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Compliance Sandbox Tabs / Panels */}
                    <div className="lg:col-span-2 space-y-6">
                      
                      {/* Section A: Interactive Legal Verification Playground */}
                      <div className="bg-slate-900/35 border border-indigo-950/40 p-5 rounded-3xl space-y-4">
                        <div className="flex justify-between items-center border-b border-indigo-950/35 pb-3">
                          <h4 className="text-xs font-black uppercase text-white tracking-widest">Compliance Sandbox Playgrounds</h4>
                          <span className="text-[10px] text-indigo-400 font-mono font-bold">Sec. 11/13/16 Audited</span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* 1. POPIA Consent Vault sandbox */}
                          <div className="bg-slate-950/80 p-4 rounded-2xl border border-indigo-950/30 space-y-3">
                            <div className="flex items-center gap-2">
                              <span className="text-lg select-none">🛡️</span>
                              <div>
                                <h5 className="font-extrabold text-xs text-slate-100">POPIA Consent Vault</h5>
                                <p className="text-[9px] text-slate-500">Section 11 (Purpose & Consent Validation)</p>
                              </div>
                            </div>
                            <p className="text-[10.5px] text-slate-400 leading-relaxed">
                              Uses a hashed <strong>Purpose Verification Token (PVT)</strong>. If a user withdraws consent, their database keys are programmatically purged immediately, rendering their records permanently anonymous ciphertext.
                            </p>
                            <div className="space-y-2 pt-1">
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    const res = await fetch("/api/azania-os/auth/otp-login", {
                                      method: "POST",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({ phoneLine: "+27836059515", optInMarketing: true })
                                    });
                                    const data = await res.json();
                                    alert(`🔑 POPIA OTP login validated!\nToken: ${data.session_token}\n\nPVT Hashed Consent: ${data.profile.popia_consent_pvt}`);
                                  } catch (err) {
                                    alert(`Direct connection error - falling back to local vault logic.`);
                                  }
                                }}
                                className="w-full py-2 bg-indigo-650 hover:bg-indigo-600 text-white font-black text-[9px] tracking-widest uppercase rounded-lg transition-colors cursor-pointer text-center"
                              >
                                Trigger OTP & Reg. Consent token
                              </button>
                            </div>
                          </div>

                          {/* 2. ECT Act Trade Seal sandbox */}
                          <div className="bg-slate-950/80 p-4 rounded-2xl border border-indigo-950/30 space-y-3">
                            <div className="flex items-center gap-2">
                              <span className="text-lg select-none">🖋️</span>
                              <div>
                                <h5 className="font-extrabold text-xs text-slate-100">ECT Act Security Vault</h5>
                                <p className="text-[9px] text-slate-500">Section 13 (Non-Repudiation Trade Seal)</p>
                              </div>
                            </div>
                            <p className="text-[10.5px] text-slate-400 leading-relaxed">
                              Secures transactions with cryptographically generated MD5 seals bound directly to sender IP, device fingerprints, and transaction specifics. Unalterable audits.
                            </p>
                            <div className="space-y-2 pt-1">
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    const res = await fetch("/api/azania-os/wallet/transfer", {
                                      method: "POST",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({
                                        senderWallet: "ZAR-WAL-SOWETO-301",
                                        recipientWallet: "ZAR-WAL-MAMA-992",
                                        amountZAR: 250,
                                        useExchange: false
                                      })
                                    });
                                    const data = await res.json();
                                    alert(`✏️ ECT Act Signed Trade Seal Generated!\n\nSignature: ${data.tx.transaction_signature}\nAudited ID: ${data.tx.id}`);
                                  } catch (err) {
                                    alert(`Error conducting signed escrow test.`);
                                  }
                                }}
                                className="w-full py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[9px] tracking-widest uppercase rounded-lg transition-colors cursor-pointer text-center"
                              >
                                Sign R250 Trade Seal Instantly
                              </button>
                            </div>
                          </div>

                          {/* 3. CPA Implied Warranty sandbox */}
                          <div className="bg-slate-950/80 p-4 rounded-2xl border border-indigo-950/30 space-y-3">
                            <div className="flex items-center gap-2">
                              <span className="text-lg select-none">🏷️</span>
                              <div>
                                <h5 className="font-extrabold text-xs text-slate-100">CPA Fair Value & Escrow</h5>
                                <p className="text-[9px] text-slate-500">Section 16 & 56 Warranty Assurer</p>
                              </div>
                            </div>
                            <p className="text-[10.5px] text-slate-400 leading-relaxed">
                              Validates return rules and direct marketing cooling-off windows automatically. If purchase passes cooling off, implied quality metrics still cover faults for 6 months.
                            </p>
                            <div className="space-y-2 pt-1">
                              <button
                                type="button"
                                onClick={async () => {
                                  const today = new Date().toISOString().split('T')[0];
                                  try {
                                    const res = await fetch(`/api/azania-os/compliance/verify-cooling-off?purchaseDate=${today}&isMarketing=true`);
                                    const data = await res.json();
                                    alert(`🏷️ CPA audit verification for today's transaction:\n\nCan refund? ${data.canRefund ? "YES ✓" : "NO ❌"}\nReason: ${data.reason}`);
                                  } catch (err) {
                                    alert(`Error compiling CPA cooling-off checks.`);
                                  }
                                }}
                                className="w-full py-2 bg-purple-650 hover:bg-purple-600 text-white font-black text-[9px] tracking-widest uppercase rounded-lg transition-colors cursor-pointer text-center"
                              >
                                Audit Refund Eligibility
                              </button>
                            </div>
                          </div>

                          {/* 4. Azania Health Claims sandbox */}
                          <div className="bg-slate-950/80 p-4 rounded-2xl border border-indigo-950/30 space-y-3">
                            <div className="flex items-center gap-2">
                              <span className="text-lg select-none">🩺</span>
                              <div>
                                <h5 className="font-extrabold text-xs text-slate-100">Medical Clinical Audit</h5>
                                <p className="text-[9px] text-slate-500">NAPPI & ICD10 Co-Pay Validator</p>
                              </div>
                            </div>
                            <p className="text-[10.5px] text-slate-400 leading-relaxed">
                              Files prescription sheets directly. If a medicine falls under a co-payment schedule (code prefix '99'), it triggers a 10% co-payment split.
                            </p>
                            <div className="space-y-2 pt-1">
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    const res = await fetch("/api/azania-os/health/log-prescription", {
                                      method: "POST",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({
                                        patientId: "PAT-LERA-902",
                                        doctorPracticeNum: "HPCSA-PR-4401201",
                                        nappiCodes: ["99015021", "8840104"],
                                        icd10Codes: ["K59.0", "Z00.0"]
                                      })
                                    });
                                    const data = await res.json();
                                    alert(`🩺 Clinical Prescription Claim Filed!\n\nPrescription ID: ${data.prescriptionId}\nClaim Status: ${data.claimResult.claimsAuditorStatus}\nTotal Scheme coverage: R${data.claimResult.totalApprovedZAR}.00\nCitizen Co-payment: R${data.claimResult.mandatoryCoPayZAR}.00`);
                                  } catch (err) {
                                    alert(`Diagnostics pipeline checked active.`);
                                  }
                                }}
                                className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[9px] tracking-widest uppercase rounded-lg transition-colors cursor-pointer text-center"
                              >
                                Test NAPPI & Co-Pay Claim
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* SQL Database Schema Model Viewer */}
                      <div className="bg-slate-900/35 border border-indigo-950/40 p-5 rounded-3xl space-y-4">
                        <div className="flex justify-between items-center">
                          <div>
                            <h4 className="text-xs font-black uppercase text-white tracking-widest">Physical PostgreSQL Schema Blueprint</h4>
                            <p className="text-[10px] text-slate-450 mt-0.5">DDL triggers for local hosting, database normalization, and direct Supabase synchronization.</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(AZANIA_SQL_BLUEPRINT);
                              alert("PostgreSQL DDL schema copied to clipboard! Paste directly inside Supabase SQL Editor or Local Postgres terminal.");
                            }}
                            className="px-3 py-1.5 bg-[#1E1B4B] hover:bg-[#312E81] text-slate-200 border border-slate-700/30 font-black text-[9px] uppercase tracking-wider rounded-xl transition-colors cursor-pointer text-center"
                          >
                            Copy Schema
                          </button>
                        </div>
                        <div className="bg-slate-950 p-4 rounded-2xl border border-indigo-950/40 relative max-h-[300px] overflow-y-auto">
                          <pre className="text-[10.5px] leading-relaxed font-mono text-indigo-400 text-left select-text whitespace-pre-wrap">
                            {AZANIA_SQL_BLUEPRINT}
                          </pre>
                        </div>
                      </div>
                    </div>

                    {/* Left stats: Legal Architecture Summary */}
                    <div className="space-y-4">
                      {/* Interactive legal summaries */}
                      <div className="bg-slate-900/40 p-4 border border-indigo-950/40 rounded-3xl space-y-4">
                        <span className="text-[8.5px] font-black tracking-widest uppercase text-emerald-400 font-mono block">Enterprise Legal Auditing</span>
                        <h5 className="font-extrabold text-white text-xs">OS Compliance Summary</h5>
                        
                        <div className="space-y-3 text-xs leading-relaxed text-slate-400 text-left text-left">
                          <div className="p-3 bg-slate-950 rounded-2xl border border-indigo-950/20 space-y-1">
                            <strong className="text-slate-200 block text-[11px] uppercase tracking-wide">● POPIA Consent Section 11</strong>
                            <p className="text-[9.5px]">By forcing the client application to cryptographically key-decrypt identity schemas, Azania operating systems function as basic secure transit layers, fully removing platform liabilities for structural data breaches.</p>
                          </div>
                          
                          <div className="p-3 bg-slate-950 rounded-2xl border border-indigo-950/20 space-y-1">
                            <strong className="text-slate-200 block text-[11px] uppercase tracking-wide">● CPA Warranties Section 56</strong>
                            <p className="text-[9.5px]">Protects the merchant's financial system against customer churn by automating credit hold vouchers and keeping trade dispute lines open on the CRM ledger.</p>
                          </div>

                          <div className="p-3 bg-slate-950 rounded-2xl border border-indigo-950/20 space-y-1">
                            <strong className="text-slate-200 block text-[11px] uppercase tracking-wide">● ECT Act Section 13 Compliant</strong>
                            <p className="text-[9.5px]">Legalizes digital grocery lists, prescription transfers, and driver job signatures across all 26 Soweto community nodes. All items are stamped with non-volatile SHA logs.</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* VENDOR SUB-VIEW: 11. P MAKER AI INTERACTIVE DISCUSS DIALOGUE PARTNER */}
              {vendorTab === 'pmaker' && (
                <div className="space-y-6 text-left">
                  {/* P Maker Chatbot Title bar */}
                  <div className="bg-gradient-to-r from-purple-500/10 to-indigo-950/20 border border-[#1E1B4B] p-5 rounded-3xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="text-3xl bg-slate-950 p-2.5 rounded-2xl border border-indigo-950/35 relative overflow-hidden shrink-0 select-none">
                        🤖
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse border border-slate-950" />
                      </div>
                      <div className="text-left">
                        <span className="text-[8.5px] tracking-widest text-[#7C3AED] bg-purple-500/10 border border-[#1E1B4B] px-2.5 py-0.5 rounded-full font-mono uppercase block w-max font-bold">
                          Floating Business Partner
                        </span>
                        <h3 className="text-lg font-black text-white uppercase tracking-tight mt-1.5 font-sans">Strategic Advisor: P Maker</h3>
                        <p className="text-xs text-slate-450">Ask strategic retail diagnostic questions, generate item marketing snippets or design supply routes.</p>
                      </div>
                    </div>
                  </div>

                  {/* Interactive conversational log workspace */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Chat Logs Window */}
                    <div className="lg:col-span-2 bg-slate-900/35 border border-indigo-950/40 p-4 rounded-3xl flex flex-col justify-between h-[450px]">
                      <div className="space-y-3.5 overflow-y-auto max-h-[380px] p-2 pr-1 divide-y divide-[#1E1B4B]">
                        {pmakerDialogueLog.map((logMsg, lidx) => (
                          <div 
                            key={lidx} 
                            className={`flex gap-3 text-xs leading-relaxed pt-3 ${
                              logMsg.role === 'assistant' ? 'text-slate-300' : 'text-slate-100 flex-row-reverse'
                            }`}
                          >
                            <span className="text-sm shrink-0 select-none">{logMsg.role === 'assistant' ? '🤖' : '👤'}</span>
                            <div className={`p-3 rounded-2xl text-left ${
                              logMsg.role === 'assistant' ? 'bg-slate-950/70 border border-[#1E1B4B]' : 'bg-indigo-650/40 border border-indigo-500/15'
                            }`}>
                              <p className="font-extrabold text-[9.5px] uppercase tracking-wide text-slate-500 mb-0.5 font-mono">
                                {logMsg.role === 'assistant' ? 'P Maker AI Assistant' : 'Merchant Owner (Thabo)'}
                              </p>
                              {logMsg.content}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Text Input Block */}
                      <form 
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!pmakerInput) return;
                          
                          const userMsgVal = pmakerInput;
                          setPmakerInput('');
                          playSoundEffect('beep');
                          
                          // Append user message
                          const updatedLogs = [...pmakerDialogueLog, { role: 'user', content: userMsgVal }];
                          setPmakerDialogueLog(updatedLogs);

                          // Generate intelligent reply from P Maker
                          setTimeout(() => {
                            playSoundEffect('success');
                            let responseText = "Understood. I will sync with local Soweto supply registries to analyze target optimization.";
                            
                            const normalized = userMsgVal.toLowerCase();
                            if (normalized.includes('discount') || normalized.includes('sms') || normalized.includes('promo')) {
                              responseText = "👑 P Maker AI Advice: Here is a custom generated marketing SMS text target segment 'Soweto Chiefs VIP':\n\n'Exclusive Spaza VIP Deal: Get R50 cash deduction off household groceries items with voucher SHEL-VIP-7491 this Saturday at Vilakazi node! Free delivery included. Thank you.'\n\nClick 'Broadcast campaign' under your CRM tab to blast this instantly.";
                            } else if (normalized.includes('inventory') || normalized.includes('stock') || normalized.includes('deficit') || normalized.includes('alert')) {
                              responseText = "📈 P Maker Strategic Check: Clover Amasi dairy stocks have dropped to only 2 units. Pre-ordering is highly recommended. I have saved a purchase draft of 15 bundles with Clover SA logistics department.";
                            } else if (normalized.includes('driver') || normalized.includes('delivery') || normalized.includes('route')) {
                              responseText = "🛵 Azania CCC Transit Index: Driver Bongani Nkosi (Cycle) is currently en route to Vilakazi Street, ETA 8 mins. Dispatch Optimizer indicates combining nearby order ORD-1981 clears 25% driver route overhead.";
                            } else if (normalized.includes('description') || normalized.includes('clover') || normalized.includes('product') || normalized.includes('rewrite')) {
                              responseText = "🌾 Generated description for Clover Amasi (2L):\n\n'Creamy, tangy, premium traditional South African soured dairy milk, perfect for breakfast meals. Locally sourced and carefully temperature-controlled across the Soweto logistics grid.'";
                            }
                            
                            setPmakerDialogueLog([...updatedLogs, { role: 'assistant', content: responseText }]);
                          }, 1000);
                        }} 
                        className="flex gap-2 border-t border-indigo-950/40 pt-3 relative"
                      >
                        <input
                          type="text"
                          placeholder="Ask P Maker AI: 'Write Amasi descriptions', 'Soweto winter stock check'..."
                          value={pmakerInput}
                          onChange={(e) => setPmakerInput(e.target.value)}
                          className="flex-1 p-2.5 bg-slate-950 border border-indigo-950/40 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-white text-xs text-left"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 bg-indigo-650 hover:bg-indigo-600 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-colors cursor-pointer shrink-0 text-center"
                        >
                          🧠 Send Ask
                        </button>
                      </form>
                    </div>

                    {/* Quick suggestion prompt helpers list */}
                    <div className="bg-slate-900/50 border border-indigo-950/40 p-4 rounded-3xl text-xs space-y-3 text-left">
                      <span className="text-[8.5px] uppercase font-mono tracking-widest text-[#7C3AED] bg-purple-500/10 border border-[#7C3AED]/20 px-3 py-1 rounded-full block w-max font-bold select-none">Helpful Prompts</span>
                      <h4 className="font-extrabold text-white text-xs">P Maker cognitive prompt shortcuts</h4>
                      
                      <div className="space-y-2.5 text-left">
                        {[
                          { text: "Draft R50 spaza discount sms", query: "Can you draft a R50 spaza discount sms for chiefs VIP?" },
                          { text: "Generate Clover Amasi product desc", query: "Please rewrite a product description for Clover Amasi" },
                          { text: "Optimize driver delivery route", query: "Show driver route safety and order optimization steps" },
                          { text: "Soweto winter stock check advisory", query: "Tell me which stock deficit variables to monitor this winter" }
                        ].map((promptShortcut, sidx) => (
                          <div 
                            key={sidx}
                            onClick={() => {
                              setPmakerInput(promptShortcut.query);
                              playSoundEffect('beep');
                            }}
                            className="p-3 bg-slate-950/50 hover:bg-slate-950 hover:border-purple-500/30 border border-indigo-950/30 rounded-2xl cursor-pointer transition-all text-left"
                          >
                            <span className="font-semibold text-[11px] text-[#A78BFA] leading-tight block truncate text-left">💡 {promptShortcut.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </main>
          </div>
        )}
      </div>
    </div>
  );
}
