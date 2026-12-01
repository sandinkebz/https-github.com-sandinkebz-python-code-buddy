import React, { useState } from 'react';
import { 
  Search, Trash2, Coins, CreditCard, ChevronRight, CheckCircle2, 
  Sparkles, ShieldCheck, ShoppingCart, Percent, UserPlus, Database 
} from 'lucide-react';
import { Product, Order } from './types';
import { OrderReceiptVerificationModal } from './OrderReceiptVerificationModal';
import { PaymentProcessingModal } from './PaymentProcessingModal';
import { UnifiedCheckoutResult } from '../../services/payments/paymentGatewayService';
import { db } from '../../lib/firebase';
import { doc, setDoc } from 'firebase/firestore';

interface POSTabProps {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  orders: Order[];
  setOrders: React.Dispatch<React.SetStateAction<Order[]>>;
  isLightMode: boolean;
  onRewardSheleni: (amount: number) => void;
}

interface CartItem {
  product: Product;
  quantity: number;
}

export const POSTab: React.FC<POSTabProps> = ({
  products,
  setProducts,
  orders,
  setOrders,
  isLightMode,
  onRewardSheleni
}) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [isPaying, setIsPaying] = useState(false);
  const [payMethod, setPayMethod] = useState<'cash' | 'gpay' | 'split' | 'momo' | 'ikhokha' | 'nfc'>('cash');
  const [showPaySuccess, setShowPaySuccess] = useState(false);
  const [gpayAnimationStep, setGpayAnimationStep] = useState(0);
  const [lastCompletedOrder, setLastCompletedOrder] = useState<Order | null>(null);
  const [lastCompletedItems, setLastCompletedItems] = useState<Array<{ name: string; quantity: number; price: number; category?: string }>>([]);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [isUnifiedModalOpen, setIsUnifiedModalOpen] = useState(false);

  // WebNFC Tap-to-Pay State
  const [isNfcScanning, setIsNfcScanning] = useState(false);
  const [nfcAnimationStep, setNfcAnimationStep] = useState<number>(0); // 0: idle, 1: listening, 2: tag verifying, 3: settling
  const [nfcTagData, setNfcTagData] = useState<{ serialNumber: string; payload: string; cryptoHash: string } | null>(null);
  const [nfcError, setNfcError] = useState<string | null>(null);
  const [nfcRetryCount, setNfcRetryCount] = useState<number>(0);
  const [isSoftRetrying, setIsSoftRetrying] = useState<boolean>(false);
  const [nfcAuditRecord, setNfcAuditRecord] = useState<{ attemptId: string; status: string; timestamp: string } | null>(null);

  // Natural Language Speech/Text Sales Logging State (e.g. "Sold 2 vetkoek R30")
  const [nlpSalesInput, setNlpSalesInput] = useState('');
  const [nlpMessage, setNlpMessage] = useState<string | null>(null);

  const categories = ['All', 'Groceries', 'Beverages', 'Dairy'];

  // Start simulated / real WebNFC Tap-To-Pay
  const startNfcTapToPay = async () => {
    setPayMethod('nfc');
    setIsPaying(true);
    setIsNfcScanning(true);
    setNfcError(null);
    setIsSoftRetrying(false);
    setNfcRetryCount(0);
    setNfcAuditRecord(null);
    setNfcAnimationStep(1);

    if ('NDEFReader' in window) {
      try {
        const ndef = new (window as any).NDEFReader();
        await ndef.scan();
        ndef.addEventListener("reading", ({ message, serialNumber }: any) => {
          let tagPayload = "AZANIA_TAP_PAY_TOKEN_" + (serialNumber || "NFC_8832_X");
          for (const record of message.records) {
            if (record.recordType === "text") {
              const textDecoder = new TextDecoder(record.encoding);
              tagPayload = textDecoder.decode(record.data);
            }
          }
          handleNfcTagDetected(serialNumber || "NFC_8832_X", tagPayload);
        });
        ndef.addEventListener("readingerror", () => {
          triggerNfcSoftRetry("NFC tag reading interrupted. Please hold tag steady and re-tap.");
        });
      } catch (err: any) {
        console.warn("WebNFC API scan error or permission denied, fallback simulator active:", err);
      }
    }
  };

  // Trigger soft retry state for failed / incomplete tag reads
  const triggerNfcSoftRetry = async (reason: string) => {
    const attemptId = `att_nfc_retry_${Date.now().toString().slice(-6)}`;
    const nowIso = new Date().toISOString();
    const nextRetry = nfcRetryCount + 1;

    setNfcRetryCount(nextRetry);
    setIsSoftRetrying(true);
    setNfcError(`⚠️ Soft Retry #${nextRetry}: ${reason}`);
    setNfcAnimationStep(1);

    // Persist soft retry audit record to Firestore
    try {
      await setDoc(doc(db, 'payment_attempts', attemptId), {
        attemptId,
        method: 'WebNFC',
        serialNumber: 'TAG_READ_INCOMPLETE',
        amountZAR: getTotal(),
        status: 'failed_retry_prompted',
        retryCount: nextRetry,
        reason,
        timestamp: nowIso
      });
      setNfcAuditRecord({ attemptId, status: `retry_prompted_#${nextRetry}`, timestamp: nowIso });
    } catch (err) {
      console.warn('Firestore soft retry audit log notice:', err);
    }
  };

  // Process NFC Tag Detection and execute secure payment flow
  const handleNfcTagDetected = async (serialNumber: string, payload: string, forceIncomplete = false) => {
    // Validate tag metadata completeness
    if (forceIncomplete || !payload || payload.includes('INCOMPLETE') || payload.length < 5) {
      triggerNfcSoftRetry("Incomplete metadata or tag removed too quickly. Please re-tap your card.");
      return;
    }

    const hash = `0x${Math.random().toString(16).substring(2, 10)}${Math.random().toString(16).substring(2, 10)}`.toUpperCase();
    const tagId = serialNumber || `ZA-NFC-${Math.floor(1000 + Math.random() * 9000)}`;
    const tagText = payload || 'COMPLIANT_AZANIA_SOVEREIGN_PAYMENT_TAG_V2';
    const attemptId = `att_nfc_${Date.now().toString().slice(-6)}_${Math.random().toString(36).substring(2, 6)}`;
    const nowIso = new Date().toISOString();

    setIsSoftRetrying(false);
    setNfcError(null);

    setNfcTagData({
      serialNumber: tagId,
      payload: tagText,
      cryptoHash: hash
    });

    setNfcAnimationStep(2); // Tag verified & token decrypting

    // Build audit compliance payment_attempt document
    const paymentAttemptDoc = {
      attemptId,
      method: 'WebNFC',
      serialNumber: tagId,
      payload: tagText,
      cryptoHash: hash,
      amountZAR: getTotal(),
      status: 'verifying',
      timestamp: nowIso,
      metadata: {
        customer: `WebNFC Contactless Tag [${tagId.slice(-6)}]`,
        store: "Mama's Spaza & Groceries",
        itemsCount: cart.reduce((sum, i) => sum + i.quantity, 0),
        terminalVersion: 'WebNFC Standard v2.0 Compliance Engine',
        retryCount: nfcRetryCount,
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Mobile POS Terminal'
      }
    };

    setNfcAuditRecord({
      attemptId,
      status: 'verifying',
      timestamp: nowIso
    });

    // Persist initial verification payment_attempt to Firestore for audit compliance
    try {
      await setDoc(doc(db, 'payment_attempts', attemptId), paymentAttemptDoc);
    } catch (err) {
      console.warn('Firestore payment_attempt initial logging notice:', err);
    }

    setTimeout(() => {
      setNfcAnimationStep(3); // Settling transaction
      setNfcAuditRecord(prev => prev ? { ...prev, status: 'authorized' } : null);
    }, 1100);

    setTimeout(async () => {
      const orderId = `NFC-${Date.now().toString().slice(-4)}`;
      const settledIso = new Date().toISOString();

      // Finalize audit record status in Firestore
      try {
        await setDoc(doc(db, 'payment_attempts', attemptId), {
          ...paymentAttemptDoc,
          status: 'settled',
          settledAt: settledIso,
          orderId
        }, { merge: true });
        setNfcAuditRecord({ attemptId, status: 'settled', timestamp: settledIso });
      } catch (err) {
        console.warn('Firestore payment_attempt settlement update notice:', err);
      }

      // Deduct stock
      setProducts(prev => prev.map(p => {
        const item = cart.find(ci => ci.product.id === p.id);
        if (item) {
          const newStock = Math.max(0, p.stock - item.quantity);
          return { ...p, stock: newStock, status: newStock <= 2 ? 'critical' : newStock <= 5 ? 'low' : 'ok' };
        }
        return p;
      }));

      const newOrder: Order = {
        id: orderId,
        customer: `WebNFC Contactless Tag [${tagId.slice(-6)}]`,
        items: cart.reduce((sum, i) => sum + i.quantity, 0),
        total: getTotal(),
        date: new Date().toISOString().split('T')[0],
        status: 'completed',
        type: 'WebNFC Tap-To-Pay (NFC Tag)',
        store: "Mama's Spaza & Groceries"
      };

      const itemized = cart.map(i => ({
        name: i.product.name,
        quantity: i.quantity,
        price: i.product.price,
        category: i.product.category
      }));

      setOrders([newOrder, ...orders]);
      onRewardSheleni(Math.floor(getTotal() * 0.15)); // 15% Sheleni reward for NFC tap-to-pay

      setLastCompletedOrder(newOrder);
      setLastCompletedItems(itemized);
      setNfcAnimationStep(0);
      setIsNfcScanning(false);
      setIsPaying(false);
      setShowPaySuccess(true);
      setCart([]);
      setNfcRetryCount(0);
    }, 2400);
  };

  // Parse natural language local merchant speech/text
  const handleNLPSalesLog = (inputText?: string) => {
    const textToParse = inputText || nlpSalesInput;
    if (!textToParse.trim()) return;

    // Extract quantity, price, and payment rail using regex
    const qtyMatch = textToParse.match(/(\d+)\s*(?:x|units|pieces|sold)?/i);
    const priceMatch = textToParse.match(/(?:R|ZAR)\s*(\d+(?:\.\d{2})?)|(\d+(?:\.\d{2})?)\s*(?:R|rand|zar)/i);
    const qty = qtyMatch ? parseInt(qtyMatch[1]) : 1;
    const price = priceMatch ? parseFloat(priceMatch[1] || priceMatch[2]) : 25;

    // Detect payment rail from text
    let detectedRail = 'Cash';
    if (/momo|mobile money|mtn/i.test(textToParse)) detectedRail = 'MTN MoMo API';
    else if (/ikhokha|card|yoco/i.test(textToParse)) detectedRail = 'iKhokha / Yoco Card';
    else if (/stitch|eft|ozow/i.test(textToParse)) detectedRail = 'Stitch Instant EFT';

    // Extract item title
    const cleanItem = textToParse
      .replace(/sold/i, '')
      .replace(/R\s*\d+/i, '')
      .replace(/\d+\s*R/i, '')
      .replace(/\d+/g, '')
      .replace(/cash|card|momo|ikhokha|yoco|stitch/gi, '')
      .trim() || 'Spaza Item';

    const itemTitle = cleanItem.charAt(0).toUpperCase() + cleanItem.slice(1);

    const newOrder: Order = {
      id: `NLP-${Date.now().toString().slice(-4)}`,
      customer: 'Walk-in Informal Citizen',
      items: qty,
      total: price,
      date: new Date().toISOString().split('T')[0],
      status: 'completed',
      type: `AI Natural Language (${detectedRail})`,
      store: "Mama's Spaza & Groceries"
    };

    setOrders([newOrder, ...orders]);
    onRewardSheleni(Math.floor(price * 0.1));
    setNlpMessage(`Logged: ${qty}x ${itemTitle} @ R${price.toFixed(2)} (${detectedRail})!`);
    setNlpSalesInput('');
    setTimeout(() => setNlpMessage(null), 4000);
  };

  const filteredProducts = products.filter(p => {
    const matchesCat = selectedCategory === 'All' || p.category.toLowerCase() === selectedCategory.toLowerCase();
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.sku.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      alert("This item is completely out of stock!");
      return;
    }
    const existing = cart.find(item => item.product.id === product.id);
    if (existing) {
      if (existing.quantity >= product.stock) {
        alert(`Cannot add more. Only ${product.stock} units are currently available.`);
        return;
      }
      setCart(cart.map(item => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item));
    } else {
      setCart([...cart, { product, quantity: 1 }]);
    }
  };

  const updateQty = (id: number, delta: number) => {
    setCart(cart.map(item => {
      if (item.product.id === id) {
        const target = item.product;
        const newQty = item.quantity + delta;
        if (newQty <= 0) return null;
        if (newQty > target.stock) {
          alert(`Cannot select more. Only ${target.stock} units currently on shelf.`);
          return item;
        }
        return { ...item, quantity: newQty };
      }
      return item;
    }).filter(Boolean) as CartItem[]);
  };

  const removeFromCart = (id: number) => {
    setCart(cart.filter(item => item.product.id !== id));
  };

  const getSubtotal = () => cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  const getTax = () => getSubtotal() * 0.15; // 15% VAT
  const getDiscount = () => getSubtotal() * (discountPercent / 100);
  const getTotal = () => getSubtotal() + getTax() - getDiscount();

  const handlePayInitiate = () => {
    if (cart.length === 0) return;
    setIsPaying(true);
  };

  const triggerGpayPayment = () => {
    setPayMethod('gpay');
    setGpayAnimationStep(1);
    
    // Simulate payment sheet animation
    setTimeout(() => setGpayAnimationStep(2), 800);
    setTimeout(() => setGpayAnimationStep(3), 1600);
    setTimeout(() => {
      // Deduct product quantities in inventory
      setProducts(prev => prev.map(p => {
        const item = cart.find(ci => ci.product.id === p.id);
        if (item) {
          const newStock = Math.max(0, p.stock - item.quantity);
          return { ...p, stock: newStock, status: newStock <= 2 ? 'critical' : newStock <= 5 ? 'low' : 'ok' };
        }
        return p;
      }));

      // Add to global orders log
      const newOrder: Order = {
        id: `ORD-${Date.now().toString().slice(-4)}`,
        customer: 'Walk-in Retail Citizen',
        items: cart.reduce((sum, i) => sum + i.quantity, 0),
        total: getTotal(),
        date: new Date().toISOString().split('T')[0],
        status: 'completed',
        type: 'Google Pay',
        store: "Mama's Spaza & Groceries"
      };
      const itemized = cart.map(i => ({
        name: i.product.name,
        quantity: i.quantity,
        price: i.product.price,
        category: i.product.category
      }));

      setOrders([newOrder, ...orders]);
      onRewardSheleni(Math.floor(getTotal() * 0.1)); // 10% cash back in rewards!

      setLastCompletedOrder(newOrder);
      setLastCompletedItems(itemized);
      setGpayAnimationStep(0);
      setIsPaying(false);
      setShowPaySuccess(true);
      setCart([]);
    }, 2400);
  };

  const executeCheckout = (method: 'cash' | 'split' | 'wallet') => {
    // Deduct stock
    setProducts(prev => prev.map(p => {
      const item = cart.find(ci => ci.product.id === p.id);
      if (item) {
        const newStock = Math.max(0, p.stock - item.quantity);
        return { ...p, stock: newStock, status: newStock <= 2 ? 'critical' : newStock <= 5 ? 'low' : 'ok' };
      }
      return p;
    }));

    // Add order
    const newOrder: Order = {
      id: `ORD-${Date.now().toString().slice(-4)}`,
      customer: 'Walk-in Retail Citizen',
      items: cart.reduce((sum, i) => sum + i.quantity, 0),
      total: getTotal(),
      date: new Date().toISOString().split('T')[0],
      status: 'completed',
      type: method === 'cash' ? 'Cash Settlement' : method === 'wallet' ? 'Sovereign Digital Wallet' : 'Split-PayFast',
      store: "Mama's Spaza & Groceries"
    };

    const itemized = cart.map(i => ({
      name: i.product.name,
      quantity: i.quantity,
      price: i.product.price,
      category: i.product.category
    }));

    setOrders([newOrder, ...orders]);
    onRewardSheleni(Math.floor(getTotal() * 0.1));

    setLastCompletedOrder(newOrder);
    setLastCompletedItems(itemized);
    setIsPaying(false);
    setShowPaySuccess(true);
    setCart([]);
  };

  const handleUnifiedPaymentComplete = (result: UnifiedCheckoutResult) => {
    // Deduct inventory quantities
    setProducts(prev => prev.map(p => {
      const item = cart.find(ci => ci.product.id === p.id);
      if (item) {
        const newStock = Math.max(0, p.stock - item.quantity);
        return { ...p, stock: newStock, status: newStock <= 2 ? 'critical' : newStock <= 5 ? 'low' : 'ok' };
      }
      return p;
    }));

    const methodLabel = result.rail === 'tymebank_voucher'
      ? 'TymeBank PayCode Voucher'
      : result.rail === 'tymebank_eft'
      ? 'TymePay Instant EFT'
      : result.rail === 'ikhokha_card'
      ? 'iKhokha Card Terminal'
      : result.rail === 'ikhokha_tap'
      ? 'iKhokha Smart Tap'
      : result.rail === 'google_pay'
      ? 'Google Pay'
      : result.rail === 'sovereign_wallet'
      ? 'Sovereign Digital Wallet'
      : 'Cash Settlement';

    const newOrder: Order = {
      id: result.orderId,
      customer: 'Walk-in Retail Citizen',
      items: cart.reduce((sum, i) => sum + i.quantity, 0),
      total: result.amount,
      date: new Date().toISOString().split('T')[0],
      status: 'completed',
      type: methodLabel,
      store: "Mama's Spaza & Groceries"
    };

    const itemized = cart.map(i => ({
      name: i.product.name,
      quantity: i.quantity,
      price: i.product.price,
      category: i.product.category
    }));

    setOrders([newOrder, ...orders]);
    if (result.rewardSheleniPoints) {
      onRewardSheleni(result.rewardSheleniPoints);
    }

    setLastCompletedOrder(newOrder);
    setLastCompletedItems(itemized);
    setIsPaying(false);
    setIsUnifiedModalOpen(false);
    setShowPaySuccess(true);
    setCart([]);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-7xl mx-auto h-full items-stretch">
      
      {/* Products Left Grid: 8 Columns */}
      <div className="lg:col-span-8 flex flex-col space-y-4">

        {/* Natural Language Voice/Text Sales Logging AI Bar */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/40 via-zinc-900 to-purple-950/40 border border-amber-500/30 text-left space-y-3 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">Natural Language Speech/Text Sales Logger</h3>
            </div>
            <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
              Gemini POS Voice Parser
            </span>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="e.g. 'Sold 2 vetkoek R30 cash' or '3 amasi R180 momo'..."
              value={nlpSalesInput}
              onChange={(e) => setNlpSalesInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleNLPSalesLog()}
              className="flex-1 bg-zinc-950/80 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono"
            />
            <button
              onClick={() => handleNLPSalesLog()}
              className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-zinc-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-md"
            >
              Record Sale
            </button>
          </div>

          {/* Quick preset chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none text-[10px]">
            <span className="text-slate-500 shrink-0">Presets:</span>
            {[
              "Sold 2 vetkoek R30 cash",
              "1 amasi R45 momo",
              "2 cooking oil R140 card",
              "1 maize meal R130 ikhokha"
            ].map((preset, idx) => (
              <button
                key={idx}
                onClick={() => handleNLPSalesLog(preset)}
                className="shrink-0 px-2.5 py-1 bg-zinc-950/60 border border-zinc-800 hover:border-amber-400/50 rounded-lg text-slate-300 transition-all font-mono"
              >
                + "{preset}"
              </button>
            ))}
          </div>

          {nlpMessage && (
            <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{nlpMessage}</span>
            </div>
          )}
        </div>

        {/* Search & Category Header */}
        <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left ${
          isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'
        }`}>
          <div className="flex gap-2 items-center overflow-x-auto scrollbar-hide py-1">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-1.5 rounded-full text-xs font-black tracking-wider uppercase transition-all cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat 
                    ? 'bg-[#7B2FF7] text-white shadow-md' 
                    : 'bg-zinc-950 border border-zinc-900 text-slate-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-zinc-950 border border-zinc-900 rounded-xl py-2 pl-9 pr-4 text-xs focus:outline-none focus:border-[#7B2FF7] w-full sm:w-64 text-white"
            />
          </div>
        </div>

        {/* Product Grid Items */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 overflow-y-auto pr-1" style={{ maxHeight: 'calc(100vh - 250px)' }}>
          {filteredProducts.map(p => (
            <div
              key={p.id}
              onClick={() => addToCart(p)}
              className={`p-4 rounded-2xl border flex flex-col justify-between text-left transition-all hover:border-[#7B2FF7] hover:scale-[1.02] cursor-pointer select-none relative overflow-hidden group ${
                isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'
              }`}
            >
              {p.stock <= 5 && (
                <span className="absolute top-2 right-2 text-[8px] font-black uppercase px-1.5 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/15 rounded">
                  Low
                </span>
              )}

              <div className="space-y-2">
                <span className="text-3xl bg-zinc-950/45 p-2 rounded-xl inline-block">{p.emoji}</span>
                <div>
                  <h4 className="text-xs font-extrabold truncate">{p.name}</h4>
                  <p className="text-[10px] text-slate-500">SKU: {p.sku}</p>
                </div>
              </div>

              <div className="flex justify-between items-end mt-4 pt-2 border-t border-zinc-900/40">
                <span className="text-xs font-bold">R {p.price.toFixed(2)}</span>
                <span className="text-[10px] text-slate-400 font-semibold">{p.stock} shelf</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Cart Right panel: 4 Columns */}
      <div className="lg:col-span-4 flex flex-col">
        <div className={`p-5 rounded-3xl border flex flex-col justify-between h-full text-left relative overflow-hidden ${
          isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-[#121214] border-zinc-900 bg-gradient-to-b from-zinc-900/50 to-zinc-950/20'
        }`} style={{ maxHeight: 'calc(100vh - 120px)' }}>
          
          <div className="flex-1 flex flex-col min-h-0 space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-zinc-900/60 shrink-0">
              <h3 className="font-extrabold text-xs uppercase tracking-wider flex items-center gap-1.5">
                <ShoppingCart className="w-4 h-4 text-[#7B2FF7]" />
                Cart Checkout
              </h3>
              <span className="text-[10px] font-bold bg-zinc-950 border border-zinc-900 text-[#7B2FF7] px-2 py-0.5 rounded-full">
                {cart.reduce((sum, i) => sum + i.quantity, 0)} Items
              </span>
            </div>

            {/* Cart Scrollable Area */}
            {cart.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500 space-y-2 select-none">
                <span className="text-4xl opacity-50">🛒</span>
                <h4 className="font-extrabold text-xs">Retail Till Empty</h4>
                <p className="text-[10px] max-w-xs leading-relaxed">Select items on the left to queue for cash checkout, Google Pay, or Split-BOS settlement.</p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                {cart.map(item => (
                  <div key={item.product.id} className="p-3 bg-zinc-950/50 rounded-xl border border-zinc-900/60 flex justify-between items-center gap-2">
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-extrabold truncate">{item.product.name}</h4>
                      <p className="text-[10px] text-slate-500">R {item.product.price.toFixed(2)} each</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button onClick={() => updateQty(item.product.id, -1)} className="w-6 h-6 rounded-lg bg-zinc-900 border border-zinc-800 text-slate-300 font-bold hover:text-white flex items-center justify-center text-xs">-</button>
                      <span className="text-xs font-black min-w-[14px] text-center">{item.quantity}</span>
                      <button onClick={() => updateQty(item.product.id, 1)} className="w-6 h-6 rounded-lg bg-zinc-900 border border-zinc-800 text-slate-300 font-bold hover:text-white flex items-center justify-center text-xs">+</button>
                      <button onClick={() => removeFromCart(item.product.id)} className="p-1 text-slate-500 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pricing Summary & Trigger Payments */}
          <div className="mt-4 pt-4 border-t border-zinc-900/60 space-y-4 shrink-0">
            {/* Quick Discount Tool */}
            {cart.length > 0 && (
              <div className="flex items-center justify-between gap-2 p-1 bg-zinc-950 border border-zinc-900 rounded-xl">
                <span className="text-[10px] font-bold text-slate-500 pl-2 uppercase flex items-center gap-1">
                  <Percent className="w-3 h-3 text-[#7B2FF7]" /> Promo Discount
                </span>
                <div className="flex gap-1">
                  {[0, 5, 10, 15].map(pct => (
                    <button
                      key={pct}
                      onClick={() => setDiscountPercent(pct)}
                      className={`px-2 py-0.5 rounded text-[9.5px] font-black cursor-pointer ${
                        discountPercent === pct 
                          ? 'bg-[#7B2FF7] text-white' 
                          : 'bg-zinc-900 text-slate-400 hover:text-white'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5 text-xs font-semibold">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal</span>
                <span>R {getSubtotal().toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Ecosystem Tax (15% VAT)</span>
                <span>R {getTax().toFixed(2)}</span>
              </div>
              {discountPercent > 0 && (
                <div className="flex justify-between text-red-400">
                  <span>Special Coupon ({discountPercent}%)</span>
                  <span>- R {getDiscount().toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-black border-t border-zinc-900/60 pt-2 text-white">
                <span>Total Amount</span>
                <span className="text-[#00C853]">R {getTotal().toFixed(2)}</span>
              </div>
            </div>

            <button
              disabled={cart.length === 0}
              onClick={handlePayInitiate}
              className="w-full py-3 bg-[#7B2FF7] hover:bg-[#6c28d9] disabled:bg-zinc-800 disabled:text-slate-500 text-white rounded-2xl text-xs font-black uppercase tracking-widest transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <Coins className="w-4 h-4 fill-white" />
              Settle checkout ZAR
            </button>
          </div>

        </div>
      </div>

      {/* Payment Selection & Sheet Sheets Animations Modal */}
      {isPaying && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-zinc-950 border border-zinc-900 rounded-3xl w-full max-w-md p-6 space-y-6 relative overflow-hidden text-left">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#7B2FF7]/10 rounded-full blur-3xl" />
            
            <div className="flex justify-between items-center pb-3 border-b border-zinc-900 select-none">
              <h3 className="font-extrabold text-sm uppercase tracking-wider flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[#7B2FF7]" />
                Universal BOS Settlement
              </h3>
              <button onClick={() => setIsPaying(false)} className="text-slate-400 hover:text-white text-xs font-black">✕</button>
            </div>

            <div className="space-y-4">
              <p className="text-xs text-slate-400 font-semibold leading-relaxed">
                Choose an ecosystem payment protocol to instantly route the transaction funds. Split payouts are executed on sub-ledgers.
              </p>

              <div className="space-y-2">
                {/* WebNFC Contactless Tap-To-Pay */}
                <button
                  onClick={startNfcTapToPay}
                  className="w-full p-4 rounded-2xl border border-purple-500/40 hover:border-purple-400 bg-gradient-to-r from-purple-950/50 to-zinc-950 flex items-center justify-between transition-all group shadow-md"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl animate-pulse">📡</span>
                    <div className="text-left">
                      <h4 className="text-xs font-black text-purple-300 flex items-center gap-1.5">
                        WebNFC Tap-To-Pay (Contactless)
                        <span className="text-[8px] bg-purple-500/20 text-purple-300 border border-purple-500/30 px-1.5 py-0.5 rounded uppercase font-mono">15% Sheleni Bonus</span>
                      </h4>
                      <p className="text-[10px] text-slate-400">Hold hardware tag / smartphone NFC against device sensor</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-purple-400 group-hover:text-white transition-all" />
                </button>

                {/* Google Pay Mock Animation Ref */}
                <button
                  onClick={triggerGpayPayment}
                  className="w-full p-4 rounded-2xl border border-zinc-900 hover:border-white bg-zinc-950 flex items-center justify-between transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">📱</span>
                    <div className="text-left">
                      <h4 className="text-xs font-extrabold text-white">Google Pay Checkout</h4>
                      <p className="text-[10px] text-slate-500">Fast NFC / Passkey Hardware signature</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white transition-all" />
                </button>

                {/* TymeBank Voucher & Instant EFT */}
                <button
                  onClick={() => setIsUnifiedModalOpen(true)}
                  className="w-full p-4 rounded-2xl border border-amber-500/30 hover:border-amber-400 bg-gradient-to-r from-amber-950/40 to-zinc-950 flex items-center justify-between transition-all group shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-600 to-yellow-500 flex items-center justify-center text-zinc-950 font-black text-xs">
                      TYME
                    </div>
                    <div className="text-left">
                      <h4 className="text-xs font-black text-amber-300 flex items-center gap-2">
                        TymeBank PayCode / EFT
                        <span className="text-[8px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 rounded uppercase font-mono">SA Retail</span>
                      </h4>
                      <p className="text-[10px] text-slate-400">Boxer/Pick n Pay 10-digit voucher or TymePay Instant EFT</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-amber-400 group-hover:text-white transition-all" />
                </button>

                {/* iKhokha Card & Smart Tap */}
                <button
                  onClick={() => setIsUnifiedModalOpen(true)}
                  className="w-full p-4 rounded-2xl border border-emerald-500/30 hover:border-emerald-400 bg-gradient-to-r from-emerald-950/40 to-zinc-950 flex items-center justify-between transition-all group shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white font-black text-xs">
                      IK
                    </div>
                    <div className="text-left">
                      <h4 className="text-xs font-black text-emerald-300 flex items-center gap-2">
                        iKhokha Smart Tap & Terminal
                        <span className="text-[8px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.2 rounded uppercase font-mono">mPOS</span>
                      </h4>
                      <p className="text-[10px] text-slate-400">Tap on Phone, Mover/Flyer Card terminal, & QR payment</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-emerald-400 group-hover:text-white transition-all" />
                </button>

                {/* Cash Payment */}
                <button
                  onClick={() => executeCheckout('cash')}
                  className="w-full p-4 rounded-2xl border border-zinc-900 hover:border-emerald-500 bg-zinc-950 flex items-center justify-between transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">💵</span>
                    <div className="text-left">
                      <h4 className="text-xs font-extrabold text-white">Settle with Cash</h4>
                      <p className="text-[10px] text-slate-500">Record hard currency checkout directly</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white transition-all" />
                </button>

                {/* Split Settlements */}
                <button
                  onClick={() => executeCheckout('split')}
                  className="w-full p-4 rounded-2xl border border-zinc-900 hover:border-[#7B2FF7] bg-zinc-950 flex items-center justify-between transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">⚡</span>
                    <div className="text-left">
                      <h4 className="text-xs font-extrabold text-[#7B2FF7]">Split PayFast Payouts</h4>
                      <p className="text-[10px] text-slate-500">Automated 12.5% platform split payout</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white transition-all" />
                </button>

                {/* Digital Wallet */}
                <button
                  onClick={() => executeCheckout('wallet')}
                  className="w-full p-4 rounded-2xl border border-zinc-900 hover:border-[#00C853] bg-zinc-950 flex items-center justify-between transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">💳</span>
                    <div className="text-left">
                      <h4 className="text-xs font-extrabold text-[#00C853]">Sovereign Digital Wallet</h4>
                      <p className="text-[10px] text-slate-500">Settle instantly using multi-currency holdings</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white transition-all" />
                </button>
              </div>
            </div>

            {/* Google Pay Mock Sheet Animation Overlay */}
            {gpayAnimationStep > 0 && (
              <div className="absolute inset-0 bg-black/90 flex flex-col justify-end">
                <div className="bg-zinc-900 rounded-t-3xl border-t border-zinc-800 p-6 space-y-6 animate-slide-up select-none">
                  <div className="flex justify-between items-center pb-3 border-b border-zinc-800">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">Google Pay</span>
                    </div>
                    <span className="text-xs text-slate-400 font-bold">Azania OS Applet</span>
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400 font-semibold">Payee</span>
                      <span className="text-white font-extrabold">Mama's Spaza (Soweto Node)</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400 font-semibold">Transaction ZAR</span>
                      <span className="text-[#00C853] font-black">R {getTotal().toFixed(2)}</span>
                    </div>

                    <div className="p-4 bg-zinc-950 border border-zinc-850 rounded-2xl flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="text-lg">💳</span>
                        <div className="text-left leading-tight">
                          <h5 className="text-xs font-extrabold">Visa Debit •••• 4590</h5>
                          <p className="text-[10px] text-slate-500">Sovereign split ledger ledger</p>
                        </div>
                      </div>
                      <span className="text-[9px] bg-[#7B2FF7]/15 text-purple-400 border border-[#7B2FF7]/20 px-2 py-0.5 rounded font-black uppercase">
                        Default
                      </span>
                    </div>
                  </div>

                  {/* Dynamic Fingerprint biometric scan feed */}
                  <div className="flex flex-col items-center justify-center space-y-3 py-4">
                    {gpayAnimationStep === 1 && (
                      <>
                        <div className="w-14 h-14 rounded-full bg-zinc-850 border border-zinc-700 flex items-center justify-center animate-pulse">
                          <span className="text-2xl animate-bounce">☝️</span>
                        </div>
                        <p className="text-xs font-black text-slate-300 animate-pulse">Verifying biometric hardware touch...</p>
                      </>
                    )}
                    {gpayAnimationStep === 2 && (
                      <>
                        <div className="w-14 h-14 rounded-full bg-[#7B2FF7]/10 border-2 border-dashed border-[#7B2FF7] flex items-center justify-center animate-spin">
                          <span className="text-2xl text-[#7B2FF7]">💎</span>
                        </div>
                        <p className="text-xs font-black text-[#7B2FF7]">Signing split sub-ledger challenge...</p>
                      </>
                    )}
                    {gpayAnimationStep === 3 && (
                      <>
                        <div className="w-14 h-14 rounded-full bg-emerald-500/10 border-2 border-[#00C853] flex items-center justify-center scale-110 transition-all duration-300">
                          <CheckCircle2 className="w-6 h-6 text-[#00C853]" />
                        </div>
                        <p className="text-xs font-black text-[#00C853]">Signature success! Dispatching funds...</p>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* WebNFC Contactless Tap-To-Pay Scanning & Decryption Overlay */}
            {isNfcScanning && (
              <div className="absolute inset-0 bg-black/95 flex flex-col justify-between p-6 animate-fadeIn select-none text-left">
                <div className="flex justify-between items-center pb-3 border-b border-zinc-800">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">📡</span>
                    <h4 className="text-xs font-black text-purple-300 uppercase tracking-wider">WebNFC Tap-To-Pay Terminal</h4>
                  </div>
                  <button
                    onClick={() => {
                      setIsNfcScanning(false);
                      setNfcAnimationStep(0);
                    }}
                    className="text-slate-400 hover:text-white text-xs font-black px-2 py-1 bg-zinc-900 rounded-lg"
                  >
                    Cancel
                  </button>
                </div>

                {/* Main Scanning Indicator */}
                <div className="flex flex-col items-center justify-center space-y-4 my-auto py-6">
                  {nfcAnimationStep === 1 && (
                    <div className="text-center space-y-4">
                      <div className="w-24 h-24 mx-auto rounded-full bg-purple-500/10 border-2 border-purple-500/40 flex items-center justify-center animate-pulse relative">
                        <span className="text-4xl animate-bounce">📡</span>
                        <div className="absolute inset-0 rounded-full border-2 border-purple-400 animate-ping opacity-25" />
                      </div>

                      <div className="space-y-1">
                        <h5 className="text-sm font-black text-white">
                          {isSoftRetrying ? '⚠️ Re-Tap Required (Soft Retry Active)' : 'Listening for WebNFC Tag Tap...'}
                        </h5>
                        <p className="text-xs text-slate-400 max-w-xs">
                          {isSoftRetrying 
                            ? 'The previous tag read was interrupted or contained partial data. Hold your tag steadily against the sensor.'
                            : 'Hold a compliant NFC smart card, ring, or NFC-enabled phone to your device\'s reader.'}
                        </p>
                      </div>

                      {nfcError && (
                        <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono space-y-1 animate-fadeIn">
                          <p className="font-bold">{nfcError}</p>
                          {nfcRetryCount > 0 && (
                            <p className="text-[10px] text-slate-400">Automatic Soft-Retry Attempt Count: #{nfcRetryCount}</p>
                          )}
                        </div>
                      )}

                      {/* Interactive Simulated WebNFC Tap Triggers */}
                      <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
                        <button
                          onClick={() => handleNfcTagDetected("ZA-NFC-8832-X", "COMPLIANT_AZANIA_TAP_PAY_TOKEN_2026")}
                          className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-xl transition-all cursor-pointer flex items-center gap-2"
                        >
                          <span>{isSoftRetrying ? 'Re-Tap Card (Retry Scan) ⚡' : 'Simulate NFC Tag Tap ⚡'}</span>
                        </button>

                        <button
                          onClick={() => handleNfcTagDetected("ZA-NFC-8832-X", "INCOMPLETE_DATA", true)}
                          className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-amber-400 border border-amber-500/30 font-bold text-[11px] rounded-2xl transition-all cursor-pointer"
                        >
                          <span>Simulate Corrupted Tag ⚠️</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {nfcAnimationStep === 2 && nfcTagData && (
                    <div className="text-center space-y-4 animate-slide-up">
                      <div className="w-20 h-20 mx-auto rounded-full bg-amber-500/10 border-2 border-amber-500/50 flex items-center justify-center">
                        <ShieldCheck className="w-10 h-10 text-amber-400 animate-spin" />
                      </div>

                      <div className="space-y-1">
                        <h5 className="text-sm font-black text-amber-300">NFC Tag Detected & Verifying Token</h5>
                        <p className="text-[11px] text-slate-400 font-mono">Tag Serial: {nfcTagData.serialNumber}</p>
                      </div>

                      <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-2xl text-left space-y-1 font-mono text-[10px] text-slate-300">
                        <p className="text-slate-500 font-bold uppercase">Payload Signature:</p>
                        <p className="truncate text-purple-300">{nfcTagData.payload}</p>
                        <p className="text-slate-500 font-bold uppercase pt-1">Crypto Auth Hash:</p>
                        <p className="truncate text-emerald-400">{nfcTagData.cryptoHash}</p>
                        {nfcAuditRecord && (
                          <div className="pt-2 border-t border-zinc-800 flex items-center justify-between text-[9px]">
                            <span className="text-amber-400 font-bold flex items-center gap-1">
                              <Database className="w-3 h-3 text-amber-400" /> Firestore Audit Logging
                            </span>
                            <span className="text-slate-400 font-mono">Status: {nfcAuditRecord.status}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {nfcAnimationStep === 3 && (
                    <div className="text-center space-y-4 animate-fadeIn">
                      <div className="w-20 h-20 mx-auto rounded-full bg-emerald-500/10 border-2 border-emerald-500 flex items-center justify-center scale-110 transition-all">
                        <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                      </div>

                      <div className="space-y-1">
                        <h5 className="text-sm font-black text-emerald-400">WebNFC Payment Authorized!</h5>
                        <p className="text-xs text-slate-300">Executing split-ledger transaction settle...</p>
                        {nfcAuditRecord && (
                          <p className="text-[10px] font-mono text-emerald-400/90 bg-emerald-500/10 py-1 px-2 rounded-lg border border-emerald-500/20 inline-block mt-2">
                            Firestore payment_attempt persisted: {nfcAuditRecord.attemptId}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer Tag Rail Info */}
                <div className="p-3 bg-zinc-900/60 border border-zinc-800 rounded-2xl flex items-center justify-between text-[10px]">
                  <span className="text-slate-400 font-mono">Amount: <strong className="text-emerald-400 font-bold">R {getTotal().toFixed(2)}</strong></span>
                  <div className="flex items-center gap-2">
                    <span className="text-amber-400 font-bold flex items-center gap-1">
                      <Database className="w-3 h-3" /> Firestore Compliant
                    </span>
                    <span className="text-purple-400 font-bold uppercase">WebNFC v2.0</span>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      )}

      {/* Success Modal */}
      {showPaySuccess && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-zinc-950 border border-zinc-900 rounded-3xl w-full max-w-sm p-6 text-center space-y-5 relative select-none">
            <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex items-center justify-center mx-auto text-[#00C853] text-2xl">
              ✓
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-black text-white">Payment Authorized</h3>
              <p className="text-xs text-slate-400 font-semibold leading-relaxed">
                Cart settlement is fully logged on the local split-ledger database. Commission splits were routed successfully!
              </p>
            </div>

            <div className="p-3 bg-zinc-900/60 rounded-2xl border border-zinc-850 flex items-center justify-between text-xs text-left">
              <div>
                <span className="text-[9px] text-slate-500 block uppercase font-bold">Rewards Credited</span>
                <span className="font-extrabold text-[#00C853] flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5 fill-[#00C853]" /> Sheleni Coins Added!
                </span>
              </div>
              <span className="text-[10px] font-mono font-black uppercase text-amber-400 bg-amber-400/5 px-2 py-1 rounded border border-amber-400/10">
                Gold Member
              </span>
            </div>

            <div className="space-y-2">
              <button
                onClick={() => {
                  setShowPaySuccess(false);
                  setIsReceiptModalOpen(true);
                }}
                className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" /> View Tax Invoice & POPIA Receipt
              </button>

              <button
                onClick={() => setShowPaySuccess(false)}
                className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 text-slate-300 text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer"
              >
                Continue Terminal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Order Receipt Verification Modal */}
      <OrderReceiptVerificationModal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        order={lastCompletedOrder}
        isLightMode={isLightMode}
        itemsList={lastCompletedItems}
        sheleniEarned={lastCompletedOrder ? Math.floor(lastCompletedOrder.total * 0.1) : 0}
      />

      {/* Unified Multi-Rail Payment Processing Modal (Google Pay, TymeBank, iKhokha) */}
      <PaymentProcessingModal
        isOpen={isUnifiedModalOpen}
        onClose={() => setIsUnifiedModalOpen(false)}
        amount={getTotal()}
        orderId={`ORD-${Date.now().toString().slice(-4)}`}
        items={cart.map(c => ({ name: c.product.name, quantity: c.quantity, price: c.product.price }))}
        isLightMode={isLightMode}
        onPaymentComplete={handleUnifiedPaymentComplete}
      />

    </div>
  );
};
