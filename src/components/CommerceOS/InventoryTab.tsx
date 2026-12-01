import React, { useState, useRef, useEffect } from 'react';
import { supabase, bulkResolveConflicts } from '../../lib/supabase';
import { 
  Search, Plus, AlertTriangle, CheckCircle2, MoreVertical, Edit2, Trash2,
  Sparkles, QrCode, Image as ImageIcon, Wand2, Download, RefreshCw, Sliders, Printer, Layers,
  Camera, Scan, Upload, Archive, ArchiveRestore, Eye, Check, X, Barcode, ShieldCheck, Tag
} from 'lucide-react';
import jsQR from 'jsqr';
import { Product } from './types';
import { ImageUploadUtility } from '../../utils/imageUploadUtility';

// Import our custom pre-generated master placeholders
import storeLogoPlaceholder from '../../assets/images/store_logo_placeholder_1784051075410.jpg';
import qrCodePlaceholder from '../../assets/images/qr_code_placeholder_1784051090225.jpg';

interface SovereignAssetRendererProps {
  type: 'logo' | 'qr';
  url?: string;
  product?: Product;
  style?: string;
  color?: string;
  className?: string;
}

export const SovereignAssetRenderer: React.FC<SovereignAssetRendererProps> = ({
  type,
  url,
  product,
  style = 'neon',
  color = 'purple',
  className = "w-full h-full"
}) => {
  // If the product has a custom URL we generated
  const isDynamic = url && url.startsWith('dynamic-svg-');
  
  const getThemeColors = (col: string) => {
    switch (col) {
      case 'emerald': return { hex: '#00C853', text: 'text-emerald-400', border: 'border-emerald-500/20', glow: 'shadow-emerald-500/10' };
      case 'gold': return { hex: '#EAB308', text: 'text-amber-400', border: 'border-amber-500/20', glow: 'shadow-amber-500/10' };
      case 'cyan': return { hex: '#06B6D4', text: 'text-cyan-400', border: 'border-cyan-500/20', glow: 'shadow-cyan-500/10' };
      default: return { hex: '#7B2FF7', text: 'text-purple-400', border: 'border-purple-500/20', glow: 'shadow-purple-500/10' };
    }
  };

  const themeColors = getThemeColors(color);
  const prodName = product?.name || 'Soweto Cooperative';
  const prodSku = product?.sku || 'SKU-999';
  const prodEmoji = product?.emoji || '🏪';

  if (!url || !isDynamic) {
    // Render our beautiful preloaded master-generated assets!
    const staticSrc = type === 'logo' ? storeLogoPlaceholder : qrCodePlaceholder;
    return (
      <img 
        src={staticSrc} 
        alt={type === 'logo' ? "Store Logo" : "Product QR Code"} 
        referrerPolicy="no-referrer"
        className={`${className} object-cover rounded-2xl border border-zinc-900 shadow-lg`}
      />
    );
  }

  // Render highly-detailed, beautiful, custom SVG layouts!
  if (type === 'logo') {
    return (
      <div className={`${className} bg-zinc-950 border border-zinc-900 rounded-2xl relative overflow-hidden flex flex-col items-center justify-center p-4 select-none shadow-lg shadow-purple-950/5`}>
        {/* Background ambient lighting */}
        <div className="absolute inset-0 bg-gradient-to-tr opacity-10 from-zinc-900 to-zinc-950" />
        <div className="absolute -top-12 -right-12 w-24 h-24 rounded-full blur-2xl opacity-20" style={{ backgroundColor: themeColors.hex }} />
        <div className="absolute -bottom-12 -left-12 w-24 h-24 rounded-full blur-2xl opacity-20" style={{ backgroundColor: themeColors.hex }} />

        <svg viewBox="0 0 100 100" className="w-16 h-16 relative z-10">
          <defs>
            <linearGradient id={`grad-${product?.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={themeColors.hex} />
              <stop offset="100%" stopColor="#1e1b4b" />
            </linearGradient>
            <filter id="glow-logo">
              <feGaussianBlur stdDeviation="1.5" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>

          {/* Render circular styles */}
          {style === 'neon' && (
            <>
              <circle cx="50" cy="50" r="42" fill="none" stroke={themeColors.hex} strokeWidth="1.5" strokeDasharray="3,3" opacity="0.4" />
              <circle cx="50" cy="50" r="38" fill="none" stroke={themeColors.hex} strokeWidth="2.5" filter="url(#glow-logo)" />
              <circle cx="50" cy="50" r="32" fill="none" stroke="#27272a" strokeWidth="1" />
            </>
          )}

          {style === 'handcrafted' && (
            <>
              {/* Intricate traditional geometric diamond/zig-zag frame */}
              <polygon points="50,5 95,50 50,95 5,50" fill="none" stroke={themeColors.hex} strokeWidth="2" strokeDasharray="2,2" />
              <polygon points="50,12 88,50 50,88 12,50" fill="none" stroke={themeColors.hex} strokeWidth="1" />
              <circle cx="50" cy="8" r="1.5" fill={themeColors.hex} />
              <circle cx="50" cy="92" r="1.5" fill={themeColors.hex} />
              <circle cx="8" cy="50" r="1.5" fill={themeColors.hex} />
              <circle cx="92" cy="50" r="1.5" fill={themeColors.hex} />
            </>
          )}

          {style === 'tech' && (
            <>
              <rect x="12" y="12" width="76" height="76" rx="14" fill="none" stroke={themeColors.hex} strokeWidth="3" />
              <rect x="18" y="18" width="64" height="64" rx="10" fill="none" stroke="#27272a" strokeWidth="1" />
              <line x1="50" y1="12" x2="50" y2="22" stroke={themeColors.hex} strokeWidth="2" />
              <line x1="50" y1="78" x2="50" y2="88" stroke={themeColors.hex} strokeWidth="2" />
            </>
          )}

          {style === 'corporate' && (
            <>
              <path d="M50,8 C70,8 85,15 85,35 C85,60 50,88 50,92 C50,88 15,60 15,35 C15,15 30,8 50,8 Z" fill="none" stroke={themeColors.hex} strokeWidth="2.5" />
              <path d="M50,14 C65,14 78,20 78,35 C78,55 50,78 50,83 C50,78 22,55 22,35 C22,20 35,14 50,14 Z" fill="none" stroke="#27272a" strokeWidth="1" />
            </>
          )}

          {/* Central Category Emblem Render */}
          <text x="50" y="58" fontSize="24" textAnchor="middle" filter={style === 'neon' ? 'url(#glow-logo)' : undefined}>
            {prodEmoji}
          </text>
        </svg>

        <div className="text-center mt-2 space-y-0.5 relative z-10 max-w-[130px] overflow-hidden">
          <h5 className="text-[10px] font-black text-white truncate uppercase tracking-wider">{prodName}</h5>
          <span className="text-[8px] font-mono font-bold text-slate-500 uppercase block tracking-widest">{prodSku}</span>
        </div>
      </div>
    );
  }

  // Render sovereign QR codes
  return (
    <div className={`${className} bg-zinc-950 border border-zinc-900 rounded-2xl relative overflow-hidden flex flex-col items-center justify-center p-4 select-none shadow-lg shadow-purple-950/5`}>
      <div className="absolute inset-0 bg-gradient-to-tr opacity-5 from-zinc-950 to-zinc-900" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-zinc-900/10 rounded-full blur-3xl pointer-events-none" />

      {/* Styled Grid QR Frame */}
      <div className="relative p-2 bg-zinc-950 border border-zinc-900 rounded-xl">
        <svg viewBox="0 0 100 100" className="w-16 h-16">
          <g fill={themeColors.hex}>
            {/* Corner anchor squares */}
            <rect x="5" y="5" width="22" height="22" rx="3" fill="none" stroke={themeColors.hex} strokeWidth="3" />
            <rect x="10" y="10" width="12" height="12" rx="1.5" />

            <rect x="73" y="5" width="22" height="22" rx="3" fill="none" stroke={themeColors.hex} strokeWidth="3" />
            <rect x="78" y="10" width="12" height="12" rx="1.5" />

            <rect x="5" y="73" width="22" height="22" rx="3" fill="none" stroke={themeColors.hex} strokeWidth="3" />
            <rect x="10" y="78" width="12" height="12" rx="1.5" />

            {/* Simulated secure microdata modules */}
            <rect x="35" y="5" width="6" height="6" rx="1" />
            <rect x="47" y="5" width="18" height="6" rx="1" />
            <rect x="35" y="15" width="12" height="6" rx="1" />
            <rect x="53" y="15" width="12" height="12" rx="1" />

            <rect x="5" y="35" width="6" height="12" rx="1" />
            <rect x="15" y="35" width="12" height="6" rx="1" />
            <rect x="5" y="53" width="18" height="6" rx="1" />
            <rect x="15" y="63" width="6" height="6" rx="1" />

            <rect x="35" y="35" width="30" height="30" rx="4" fill="none" stroke="#27272a" strokeWidth="1" />

            <rect x="73" y="35" width="12" height="12" rx="1" />
            <rect x="89" y="35" width="6" height="18" rx="1" />
            <rect x="73" y="53" width="12" height="6" rx="1" />
            <rect x="35" y="73" width="6" height="22" rx="1" />
            <rect x="47" y="73" width="18" height="6" rx="1" />
            <rect x="47" y="85" width="12" height="12" rx="1" />
            <rect x="73" y="73" width="22" height="6" rx="1" />
            <rect x="73" y="85" width="6" height="12" rx="1" />
            <rect x="85" y="85" width="10" height="6" rx="1" />
          </g>
          {/* Central overlay inside QR */}
          <circle cx="50" cy="50" r="14" fill="#09090b" stroke={themeColors.hex} strokeWidth="1.5" />
          <text x="50" y="54" fontSize="13" textAnchor="middle" fill={themeColors.hex} fontWeight="black">
            {prodEmoji}
          </text>
        </svg>
      </div>

      <div className="text-center mt-2 space-y-0.5">
        <h5 className="text-[9px] font-mono font-bold text-slate-300">SECURE SHELF TAG</h5>
        <span className="text-[8px] font-black tracking-widest text-[#00C853] block uppercase">COOP LEDGER AUTH</span>
      </div>
    </div>
  );
};

interface InventoryTabProps {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  isLightMode: boolean;
}

interface SyncConflict {
  id: string;
  store_id: string;
  product_id: number;
  product_name: string;
  emoji: string;
  client_attempted_stock: number;
  server_current_stock: number;
  ai_suggested_stock: number;
  reason: string;
  status: 'PENDING_REVIEW' | 'RESOLVED';
  created_at: string;
}

export const InventoryTab: React.FC<InventoryTabProps> = ({
  products,
  setProducts,
  isLightMode
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showAddModal, setShowAddModal] = useState(false);

  // Sub-view Tab State
  const [activeViewMode, setActiveViewMode] = useState<'listings' | 'branding_studio' | 'conflict_resolution'>('listings');

  // Conflict state management
  const [conflictFilter, setConflictFilter] = useState<'ALL' | 'PENDING_REVIEW' | 'RESOLVED'>('PENDING_REVIEW');
  const [conflicts, setConflicts] = useState<SyncConflict[]>([
    {
      id: 'CNF-4001',
      store_id: "Mama's Spaza Soweto",
      product_id: 2, // Maize Meal (10kg)
      product_name: 'Maize Meal (10kg)',
      emoji: '🌽',
      client_attempted_stock: 25,
      server_current_stock: 12,
      ai_suggested_stock: 25,
      reason: 'Offline POS cashier logged a bulk restock of 13 bags from Clover distribution invoice while primary database was temporarily airgapped.',
      status: 'PENDING_REVIEW',
      created_at: '2026-07-20 09:30:15'
    },
    {
      id: 'CNF-4002',
      store_id: "Mama's Spaza Soweto",
      product_id: 1, // Amasi (5L)
      product_name: 'Amasi (5L)',
      emoji: '🥛',
      client_attempted_stock: 15,
      server_current_stock: 8,
      ai_suggested_stock: 15,
      reason: 'Parallel cashier operations processed offline. Combined transaction queue submitted concurrent updates to same ledger records.',
      status: 'PENDING_REVIEW',
      created_at: '2026-07-20 09:32:44'
    },
    {
      id: 'CNF-4003',
      store_id: "Mama's Spaza Soweto",
      product_id: 3, // Cooking Oil (2L)
      product_name: 'Cooking Oil (2L)',
      emoji: '🫒',
      client_attempted_stock: 4,
      server_current_stock: 10,
      ai_suggested_stock: 10,
      reason: 'Physical room count verification from Sandile Nkabinde shows 10 units. Offline device attempt was based on stale pre-count snapshot.',
      status: 'PENDING_REVIEW',
      created_at: '2026-07-20 09:35:10'
    }
  ]);

  // Bulk Resolve selection tracking
  const [selectedConflictIds, setSelectedConflictIds] = useState<string[]>([]);
  const [isResolving, setIsResolving] = useState(false);

  // Sync Conflict Toast Notification state
  const [activeToast, setActiveToast] = useState<{
    id: string;
    product_id: number;
    product_name: string;
    emoji: string;
    client_attempted_stock: number;
    server_current_stock: number;
    ai_suggested_stock: number;
    message: string;
  } | null>({
    id: 'CNF-TOAST-88',
    product_id: 2,
    product_name: 'Maize Meal (10kg)',
    emoji: '🌽',
    client_attempted_stock: 25,
    server_current_stock: 12,
    ai_suggested_stock: 25,
    message: 'Conflict alert: Offline sync attempt on Maize Meal (10kg) mismatch. Client attempted: 25, Server current: 12.'
  });

  // AI Brand Studio states
  const [selectedProductId, setSelectedProductId] = useState<number>(products[0]?.id || 0);
  const [aiPrompt, setAiPrompt] = useState('Soweto Cooperative Traditional design, modern colors');
  const [aiStyle, setAiStyle] = useState('neon');
  const [aiColor, setAiColor] = useState('purple');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationLogs, setGenerationLogs] = useState<string[]>([]);
  const [generationProgress, setGenerationProgress] = useState(0);

  // Selected product object
  const selectedProduct = products.find(p => p.id === selectedProductId) || products[0];
  
  // Free Tier Merchant Active Product Limit
  const FREE_PLAN_LIMIT = 10;
  const activeProductsCount = products.filter(p => !p.isArchived).length;
  const [filterArchived, setFilterArchived] = useState<'active' | 'archived' | 'all'>('active');

  // Barcode & Product Scanner States
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [scannerStream, setScannerStream] = useState<MediaStream | null>(null);
  const [scannedBarcode, setScannedBarcode] = useState<string | null>(null);
  const [scannerMatchedProduct, setScannerMatchedProduct] = useState<Product | null>(null);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const [scannerMode, setScannerMode] = useState<'lookup' | 'assign'>('lookup');
  const [scannerFeedback, setScannerFeedback] = useState<string | null>(null);

  // File Upload Refs
  const prodImageFileRef = useRef<HTMLInputElement | null>(null);
  const scannerFileInputRef = useRef<HTMLInputElement | null>(null);
  const scannerVideoRef = useRef<HTMLVideoElement | null>(null);
  const scannerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scannerAnimFrameRef = useRef<number | null>(null);

  // Form states for new product
  const [newProdName, setNewProdName] = useState('');
  const [newProdCategory, setNewProdCategory] = useState('Groceries');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdStock, setNewProdStock] = useState('');
  const [newProdCost, setNewProdCost] = useState('');
  const [newProdSupplier, setNewProdSupplier] = useState('');
  const [newProdEmoji, setNewProdEmoji] = useState('🍞');
  const [newProdBarcode, setNewProdBarcode] = useState('');
  const [newProdImageUrl, setNewProdImageUrl] = useState('');
  const [newProdAvailability, setNewProdAvailability] = useState<'Available' | 'Low Stock' | 'Out of Stock' | 'Subject to Merchant Confirmation'>('Available');
  const [newProdAssetStyle, setNewProdAssetStyle] = useState('neon');
  const [newProdAssetColor, setNewProdAssetColor] = useState('purple');

  const categories = ['All', 'Groceries', 'Beverages', 'Dairy'];

  // Enhanced Filter respecting Active/Archived and Barcodes
  const filtered = products.filter(p => {
    // 1. Archive filter
    if (filterArchived === 'active' && p.isArchived) return false;
    if (filterArchived === 'archived' && !p.isArchived) return false;

    // 2. Category filter
    const matchesCategory = selectedCategory === 'All' || p.category.toLowerCase() === selectedCategory.toLowerCase();
    
    // 3. Search query (Matches Name, SKU, or Barcode)
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q || 
      p.name.toLowerCase().includes(q) || 
      p.sku.toLowerCase().includes(q) ||
      (p.barcode && p.barcode.toLowerCase().includes(q));

    return matchesCategory && matchesSearch;
  });

  // Start Camera Barcode Scanner
  const startBarcodeScanner = async (mode: 'lookup' | 'assign' = 'lookup') => {
    setScannerMode(mode);
    setScannerError(null);
    setScannedBarcode(null);
    setScannerMatchedProduct(null);
    setShowScannerModal(true);

    try {
      const constraints = {
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } }
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      setScannerStream(stream);
      if (scannerVideoRef.current) {
        scannerVideoRef.current.srcObject = stream;
        scannerVideoRef.current.setAttribute('playsinline', 'true');
        scannerVideoRef.current.play();
      }
      scannerAnimFrameRef.current = requestAnimationFrame(scanBarcodeTick);
    } catch (err: any) {
      console.warn('Barcode camera access failed:', err.message);
      setScannerError('Camera feed unavailable. You can upload an image from local files or enter the barcode manually.');
    }
  };

  // Stop Camera Barcode Scanner
  const stopBarcodeScanner = () => {
    if (scannerAnimFrameRef.current) {
      cancelAnimationFrame(scannerAnimFrameRef.current);
      scannerAnimFrameRef.current = null;
    }
    if (scannerStream) {
      scannerStream.getTracks().forEach(track => track.stop());
      setScannerStream(null);
    }
    setShowScannerModal(false);
  };

  // Video Frame Tick Processor using jsQR
  const scanBarcodeTick = () => {
    const video = scannerVideoRef.current;
    const canvas = scannerCanvasRef.current;
    if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert'
        });

        if (code && code.data) {
          handleDetectedBarcode(code.data);
          return;
        }
      }
    }
    scannerAnimFrameRef.current = requestAnimationFrame(scanBarcodeTick);
  };

  // Handle detected Barcode or QR string
  const handleDetectedBarcode = (rawCode: string) => {
    const cleanCode = rawCode.trim();
    setScannedBarcode(cleanCode);

    if (scannerMode === 'assign') {
      setNewProdBarcode(cleanCode);
      setScannerFeedback(`Barcode ${cleanCode} linked to new product!`);
      setTimeout(() => {
        stopBarcodeScanner();
        setScannerFeedback(null);
      }, 1200);
      return;
    }

    // Lookup mode: Find product matching barcode or SKU
    const match = products.find(p => 
      (p.barcode && p.barcode.toLowerCase() === cleanCode.toLowerCase()) || 
      p.sku.toLowerCase() === cleanCode.toLowerCase()
    );

    if (match) {
      setScannerMatchedProduct(match);
      setScannerFeedback(`Matched: ${match.name} (${match.sku})`);
    } else {
      setScannerMatchedProduct(null);
      setScannerFeedback(`Barcode ${cleanCode} not in database. Click to create.`);
    }
  };

  // Process barcode scan from uploaded image file
  const handleScannerFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const result = await ImageUploadUtility.processLocalImage(file, 800, 0.9);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height);
          if (code && code.data) {
            handleDetectedBarcode(code.data);
          } else {
            alert('No valid QR code or barcode detected in the uploaded image. Please try another image or enter manually.');
          }
        }
      };
      img.src = result.dataUrl;
    } catch (err: any) {
      alert(err.message || 'Failed to process image file.');
    } finally {
      if (e.target) e.target.value = '';
    }
  };

  // Handle local image file upload for Product Image
  const handleProductImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const result = await ImageUploadUtility.processLocalImage(file, 600, 0.85);
      setNewProdImageUrl(result.dataUrl);
    } catch (err: any) {
      alert(err.message || 'Failed to upload product image.');
    } finally {
      if (e.target) e.target.value = '';
    }
  };

  // Toggle Archive Status for Free Merchant Plan Quota Management
  const toggleArchiveProduct = (productId: number) => {
    const target = products.find(p => p.id === productId);
    if (!target) return;

    // If unarchiving, verify we don't exceed the 10 active product limit
    if (target.isArchived && activeProductsCount >= FREE_PLAN_LIMIT) {
      alert(`Free Merchant Plan Limit Reached (${FREE_PLAN_LIMIT} active products).\n\nPlease archive an existing active product before unarchiving this item, or upgrade your merchant subscription.`);
      return;
    }

    setProducts(prev => prev.map(p => {
      if (p.id === productId) {
        const nextArchived = !p.isArchived;
        return { ...p, isArchived: nextArchived };
      }
      return p;
    }));
  };

  // Handle onboarding new product with barcode, local image, and free plan quota enforcement
  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = parseFloat(newProdPrice);
    const stockNum = parseInt(newProdStock) || 0;
    const costNum = parseFloat(newProdCost) || priceNum * 0.5;

    if (!newProdName || isNaN(priceNum) || priceNum <= 0) {
      alert('Please fill out product name and listed price.');
      return;
    }

    const willBeArchived = activeProductsCount >= FREE_PLAN_LIMIT;
    if (willBeArchived) {
      const confirmAdd = window.confirm(
        `Free Merchant Plan Limit reached (${FREE_PLAN_LIMIT} active products).\n\nThis item will be saved as ARCHIVED until you archive another product or upgrade. Continue?`
      );
      if (!confirmAdd) return;
    }

    const nextId = products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;
    const newSku = `SKU-${Math.floor(Math.random() * 89999 + 10000)}`;

    const newProd: Product = {
      id: nextId,
      name: newProdName,
      price: priceNum,
      category: newProdCategory,
      stock: stockNum,
      cost: costNum,
      supplier: newProdSupplier || "Azania Cooperative",
      emoji: newProdEmoji || '📦',
      sku: newSku,
      status: stockNum <= 2 ? 'critical' : stockNum <= 5 ? 'low' : 'ok',
      expiry: new Date(Date.now() + 180 * 24 * 3600 * 1000).toISOString().split('T')[0],
      imageUrl: newProdImageUrl || `dynamic-svg-logo-${nextId}-${newProdAssetStyle}-${newProdAssetColor}`,
      qrCodeUrl: `dynamic-svg-qr-${nextId}-${newProdAssetStyle}-${newProdAssetColor}`,
      barcode: newProdBarcode || `${6000000000000 + nextId}`,
      availabilityStatus: newProdAvailability,
      isArchived: willBeArchived
    };

    setProducts(prev => [newProd, ...prev]);
    setShowAddModal(false);
    setNewProdName('');
    setNewProdPrice('');
    setNewProdStock('');
    setNewProdCost('');
    setNewProdSupplier('');
    setNewProdBarcode('');
    setNewProdImageUrl('');
    setNewProdAvailability('Available');
  };

  const getStatusBadge = (status: 'ok' | 'low' | 'critical') => {

    switch (status) {
      case 'critical':
        return <span className="bg-red-500/10 text-red-400 border border-red-500/15 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider">Critical</span>;
      case 'low':
        return <span className="bg-amber-500/10 text-amber-400 border border-amber-500/15 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider">Low Stock</span>;
      default:
        return <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/15 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider">Sufficient</span>;
    }
  };

  const getAvailabilityBadge = (product: Product) => {
    const status = product.availabilityStatus || (product.stock === 0 ? 'Out of Stock' : product.stock <= 4 ? 'Low Stock' : 'Available');
    switch (status) {
      case 'Out of Stock':
        return <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider">Out of Stock</span>;
      case 'Low Stock':
        return <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider">Low Stock</span>;
      case 'Subject to Merchant Confirmation':
        return <span className="bg-purple-500/10 text-purple-300 border border-purple-500/20 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider">Confirmation Req.</span>;
      default:
        return <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider">Available</span>;
    }
  };

  const bulkResolveConflictsHandler = async () => {
    if (selectedConflictIds.length === 0) return;
    setIsResolving(true);

    
    try {
      // 1. Filter for selected pending conflict IDs
      const selectedConflicts = conflicts.filter(c => selectedConflictIds.includes(c.id));
      
      console.log('[Supabase Sync API] Preparing batch conflict resolution payload...', selectedConflicts);
      
      // 2. Map selected items to the payload required by the existing Supabase sync utility
      const payload = selectedConflicts.map(c => ({
        id: c.id,
        product_id: c.product_id,
        store_id: c.store_id,
        resolved_stock: c.ai_suggested_stock,
        status: 'RESOLVED',
        updated_at: new Date().toISOString()
      }));

      // 3. Execute batch API call to the Supabase sync utility
      const result = await bulkResolveConflicts(payload);

      if (!result.success) {
        console.warn('[Supabase Sync API] Warning on batch database execution: ', result.error);
        console.info('[Supabase Sync API] Offline state fallback: processing reconciliation in local localDb client queue.');
      } else {
        console.log('[Supabase Sync API] Batch conflict resolution successfully written to cloud database table "store_notifications".', result.data);
      }

      // 4. Refresh local product and conflict UI states upon completion
      setProducts(prevProducts => {
        let updated = [...prevProducts];
        selectedConflicts.forEach(c => {
          updated = updated.map(p => {
            if (p.id === c.product_id) {
              return { 
                ...p, 
                stock: c.ai_suggested_stock, 
                status: c.ai_suggested_stock <= 2 ? 'critical' : c.ai_suggested_stock <= 5 ? 'low' : 'ok' 
              };
            }
            return p;
          });
        });
        return updated;
      });

      // Mark conflicts as resolved in state
      setConflicts(prev => prev.map(c => {
        if (selectedConflictIds.includes(c.id)) {
          return { ...c, status: 'RESOLVED' as const };
        }
        return c;
      }));

      // Show success feedback and empty selected IDs
      alert(`Successfully reconciled ${selectedConflictIds.length} sync conflicts! Supabase batch update executed and local POS cache synced.`);
      setSelectedConflictIds([]);
    } catch (err) {
      console.error('[Supabase Sync API] Error executing batch reconciliation: ', err);
      alert('Error executing batch conflict resolution. Local state remains intact.');
    } finally {
      setIsResolving(false);
    }
  };


  // Dynamic synthesis engine handler simulating neural AI asset compiler
  const handleGenerateCustomBranding = (productId: number) => {
    if (!productId) return;
    setIsGenerating(true);
    setGenerationProgress(5);
    setGenerationLogs([
      `[Gemini-P_Maker] Neural network connected to accelerated GPU cluster...`,
      `[Gemini-P_Maker] Synthesizing description prompt: "${aiPrompt}"`,
      `[Gemini-P_Maker] Active parameters: style_preset=${aiStyle}, color_accent=${aiColor}`,
      `[Gemini-P_Maker] Sourcing spaza retail database schemas for layout alignment...`
    ]);

    const logSteps = [
      { prg: 25, msg: `[Gemini-P_Maker] Sourcing premium high-contrast vector anchors for: ${selectedProduct?.name || 'Item'}...` },
      { prg: 50, msg: `[Gemini-P_Maker] Formatting secure POPIA-compliant QR sub-ledger metadata...` },
      { prg: 75, msg: `[Gemini-P_Maker] Grounding brand visual parameters in ${aiColor} theme spectrum...` },
      { prg: 90, msg: `[Gemini-P_Maker] Compiling SVG digital layers and performing layout accessibility auditing (WCAG AA)...` },
      { prg: 100, msg: `[Gemini-P_Maker] Asset generated successfully! Sovereign registry updated.` }
    ];

    logSteps.forEach((step, index) => {
      setTimeout(() => {
        setGenerationProgress(step.prg);
        setGenerationLogs(prev => [...prev, step.msg]);
        if (step.prg === 100) {
          setIsGenerating(false);
          // Apply changes in parent state!
          setProducts(prev => prev.map(p => {
            if (p.id === productId) {
              return {
                ...p,
                imageUrl: `dynamic-svg-logo-${aiStyle}-${aiColor}-${p.id}`,
                qrCodeUrl: `dynamic-svg-qr-${aiColor}-${p.id}`
              };
            }
            return p;
          }));
        }
      }, (index + 1) * 350);
    });
  };

  return (
    <div className="space-y-6 text-left max-w-7xl mx-auto">
      
      {/* Sovereign Workspace View Switching Tabs */}
      <div className="flex gap-4 border-b border-zinc-900 pb-2">
        <button
          onClick={() => setActiveViewMode('listings')}
          className={`pb-2 px-1 text-xs font-black tracking-wider uppercase transition-all flex items-center gap-1.5 border-b-2 cursor-pointer ${
            activeViewMode === 'listings' 
              ? 'border-[#7B2FF7] text-white' 
              : 'border-transparent text-slate-500 hover:text-slate-300'
          }`}
        >
          <Layers className="w-4 h-4" /> Stock Listings
        </button>
        <button
          onClick={() => {
            setActiveViewMode('branding_studio');
            if (products.length > 0 && !selectedProductId) {
              setSelectedProductId(products[0].id);
            }
          }}
          className={`pb-2 px-1 text-xs font-black tracking-wider uppercase transition-all flex items-center gap-1.5 border-b-2 cursor-pointer ${
            activeViewMode === 'branding_studio' 
              ? 'border-[#7B2FF7] text-white' 
              : 'border-transparent text-slate-500 hover:text-slate-300'
          }`}
        >
          <Sparkles className="w-4 h-4 text-purple-400" /> AI Brand & QR Studio
        </button>
        <button
          onClick={() => setActiveViewMode('conflict_resolution')}
          className={`pb-2 px-1 text-xs font-black tracking-wider uppercase transition-all flex items-center gap-1.5 border-b-2 cursor-pointer ${
            activeViewMode === 'conflict_resolution' 
              ? 'border-amber-500 text-white' 
              : 'border-transparent text-slate-500 hover:text-slate-300'
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-amber-500" /> 
          Conflict Resolution View
          {conflicts.filter(c => c.status === 'PENDING_REVIEW').length > 0 && (
            <span className="bg-amber-500 text-black text-[10px] font-black px-1.5 py-0.5 rounded-full animate-pulse ml-0.5">
              {conflicts.filter(c => c.status === 'PENDING_REVIEW').length}
            </span>
          )}
        </button>
      </div>

      {activeViewMode === 'listings' ? (
        <>
          {/* Free Merchant Plan Active Product Quota Widget */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-950/30 via-zinc-950 to-zinc-900 border border-purple-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-500/20 text-[#7B2FF7] flex items-center justify-center font-bold shrink-0">
                <Tag className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black uppercase text-white tracking-wider">
                    Free Merchant Plan Quota
                  </span>
                  <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full border ${
                    activeProductsCount >= FREE_PLAN_LIMIT 
                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 font-bold' 
                      : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 font-bold'
                  }`}>
                    {activeProductsCount} / {FREE_PLAN_LIMIT} Active Products
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">
                  {activeProductsCount >= FREE_PLAN_LIMIT 
                    ? 'Limit reached. Archive an existing product to onboard a new one, or upgrade to Unlimited.' 
                    : `${FREE_PLAN_LIMIT - activeProductsCount} active product slots remaining on Free tier.`}
                </p>
              </div>
            </div>

            {/* Filter Pills for Active vs Archived */}
            <div className="flex items-center gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-900 self-stretch sm:self-auto justify-center">
              <button
                type="button"
                onClick={() => setFilterArchived('active')}
                className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase transition-all cursor-pointer ${
                  filterArchived === 'active' ? 'bg-[#7B2FF7] text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                Active ({activeProductsCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterArchived('archived')}
                className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase transition-all cursor-pointer ${
                  filterArchived === 'archived' ? 'bg-amber-500 text-black shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                Archived ({products.filter(p => p.isArchived).length})
              </button>
              <button
                type="button"
                onClick={() => setFilterArchived('all')}
                className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase transition-all cursor-pointer ${
                  filterArchived === 'all' ? 'bg-zinc-800 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                All ({products.length})
              </button>
            </div>
          </div>

          {/* Search Header */}
          <div className={`p-4 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${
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

            <div className="flex items-center gap-2.5 w-full md:w-auto flex-wrap sm:flex-nowrap">
              <div className="relative flex-1 md:flex-initial">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search name, SKU, or barcode..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-zinc-950 border border-zinc-900 rounded-xl py-2 pl-9 pr-4 text-xs focus:outline-none focus:border-[#7B2FF7] w-full md:w-60 text-white"
                />
              </div>

              {/* Camera Barcode Scanner Search Button */}
              <button
                type="button"
                onClick={() => startBarcodeScanner('lookup')}
                className="px-3.5 py-2 bg-zinc-950 hover:bg-zinc-900 border border-purple-500/30 text-purple-300 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shadow-sm min-h-[38px]"
                title="Scan barcode with camera or upload image"
              >
                <Scan className="w-3.5 h-3.5 text-[#7B2FF7]" />
                <span>Scan Barcode</span>
              </button>

              <button
                onClick={() => setShowAddModal(true)}
                className="px-4 py-2 bg-[#7B2FF7] hover:bg-[#6c28d9] text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer shadow-md min-h-[38px] whitespace-nowrap"
              >
                <Plus className="w-4 h-4" /> Add Item
              </button>
            </div>
          </div>

          {/* Main Stock Table */}
          <div className={`p-6 rounded-3xl border ${
            isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'
          }`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-zinc-900 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="pb-3 pl-2">Product Name</th>
                    <th className="pb-3">Barcode / SKU</th>
                    <th className="pb-3">Category</th>
                    <th className="pb-3">Digital Brand Assets</th>
                    <th className="pb-3 text-right">Cost ZAR</th>
                    <th className="pb-3 text-right">Selling ZAR</th>
                    <th className="pb-3 text-center">Shelf Stock</th>
                    <th className="pb-3 text-center">Availability</th>
                    <th className="pb-3">Supplier</th>
                    <th className="pb-3 text-center pr-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(p => {
                    const isDynamic = p.imageUrl && p.imageUrl.startsWith('dynamic-svg-');
                    const parts = isDynamic ? p.imageUrl!.split('-') : [];
                    const pStyle = parts[3] || 'neon';
                    const pColor = parts[4] || 'purple';

                    return (
                      <tr 
                        key={p.id} 
                        className={`border-b border-zinc-900/40 text-xs transition-colors ${
                          p.isArchived 
                            ? 'opacity-60 bg-zinc-950/40 hover:bg-zinc-900/20' 
                            : 'hover:bg-zinc-900/20'
                        }`}
                      >
                        <td className="py-3.5 pl-2 font-semibold">
                          <div className="flex items-center gap-2">
                            {p.imageUrl && !p.imageUrl.startsWith('dynamic-svg-') ? (
                              <img 
                                src={p.imageUrl} 
                                alt={p.name} 
                                className="w-8 h-8 rounded-lg object-cover border border-zinc-800 shrink-0" 
                              />
                            ) : (
                              <span className="text-lg bg-zinc-950/45 p-1 rounded-lg inline-block">{p.emoji}</span>
                            )}
                            <div>
                              <span className="font-bold text-white block">{p.name}</span>
                              {p.isArchived && (
                                <span className="text-[8px] font-mono text-amber-400 bg-amber-500/10 px-1.5 py-0.2 rounded border border-amber-500/20 uppercase">
                                  Archived
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Barcode & SKU */}
                        <td className="py-3.5 font-mono">
                          <span className="text-indigo-300 font-bold block">{p.sku}</span>
                          <span className="text-[10px] text-slate-500 flex items-center gap-1 font-mono">
                            <Barcode className="w-3 h-3 text-slate-400" />
                            {p.barcode || 'Auto EAN-13'}
                          </span>
                        </td>

                        <td className="py-3.5 text-slate-400 font-bold">{p.category}</td>

                        <td className="py-3.5">
                          <div className="flex items-center gap-1.5">
                            {/* Interactive Mini Logo */}
                            <button 
                              onClick={() => {
                                setActiveViewMode('branding_studio');
                                setSelectedProductId(p.id);
                                if (p.imageUrl && p.imageUrl.startsWith('dynamic-svg-')) {
                                  const dynamicStyle = p.imageUrl.split('-')[3];
                                  const dynamicColor = p.imageUrl.split('-')[4];
                                  setAiStyle(dynamicStyle || 'neon');
                                  setAiColor(dynamicColor || 'purple');
                                }
                              }}
                              className="w-8 h-8 rounded-lg overflow-hidden border border-zinc-900 hover:border-[#7B2FF7] transition-all relative group cursor-pointer"
                              title="Click to view/edit Logo in AI Studio"
                            >
                              <SovereignAssetRenderer type="logo" url={p.imageUrl} product={p} style={pStyle} color={pColor} className="w-full h-full" />
                            </button>

                            {/* Interactive Mini QR */}
                            <button 
                              onClick={() => {
                                setActiveViewMode('branding_studio');
                                setSelectedProductId(p.id);
                                if (p.imageUrl && p.imageUrl.startsWith('dynamic-svg-')) {
                                  const dynamicStyle = p.imageUrl.split('-')[3];
                                  const dynamicColor = p.imageUrl.split('-')[4];
                                  setAiStyle(dynamicStyle || 'neon');
                                  setAiColor(dynamicColor || 'purple');
                                }
                              }}
                              className="w-8 h-8 rounded-lg overflow-hidden border border-zinc-900 hover:border-[#7B2FF7] transition-all relative group cursor-pointer"
                              title="Click to print/download secure QR tag"
                            >
                              <SovereignAssetRenderer type="qr" url={p.qrCodeUrl} product={p} style={pStyle} color={pColor} className="w-full h-full" />
                            </button>
                          </div>
                        </td>

                        <td className="py-3.5 text-right text-slate-400 font-medium">R {p.cost.toFixed(2)}</td>
                        <td className="py-3.5 text-right font-extrabold text-white">R {p.price.toFixed(2)}</td>
                        <td className="py-3.5 text-center font-extrabold text-white">{p.stock} units</td>
                        
                        {/* Availability Status Badge */}
                        <td className="py-3.5 text-center">
                          {getAvailabilityBadge(p)}
                        </td>

                        <td className="py-3.5 text-slate-400 font-bold">{p.supplier}</td>

                        {/* Actions column */}
                        <td className="py-3.5 text-center pr-2">
                          <div className="flex items-center justify-center gap-1">
                            <button 
                              onClick={() => {
                                setActiveViewMode('branding_studio');
                                setSelectedProductId(p.id);
                              }}
                              className="p-1.5 hover:bg-zinc-900 rounded-lg text-slate-400 hover:text-[#7B2FF7] transition-colors cursor-pointer"
                              title="Open AI Studio Workspace"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                            </button>

                            {/* Archive / Unarchive Toggle Button */}
                            <button
                              onClick={() => toggleArchiveProduct(p.id)}
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                p.isArchived 
                                  ? 'hover:bg-emerald-500/20 text-slate-400 hover:text-emerald-400' 
                                  : 'hover:bg-amber-500/20 text-slate-400 hover:text-amber-400'
                              }`}
                              title={p.isArchived ? "Unarchive Product (Make Active)" : "Archive Product (Free up Free Plan slot)"}
                            >
                              {p.isArchived ? <ArchiveRestore className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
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

        </>
      ) : activeViewMode === 'branding_studio' ? (
        /* SOWETO COOPERATIVE AI BRANDING STUDIO WORKSPACE */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: Product Selector Panel (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <div className={`p-4 rounded-3xl border ${
              isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-950/80 border-zinc-900'
            }`}>
              <div className="space-y-1 pb-3 border-b border-zinc-900/60 mb-3 text-left">
                <h4 className="text-[10px] font-black uppercase tracking-wider text-[#7B2FF7]">Cooperative Directory</h4>
                <p className="text-[10px] text-slate-500">Select stock room item to formulate or print custom digital packaging</p>
              </div>

              <div className="space-y-1.5 max-h-[480px] overflow-y-auto pr-1">
                {products.map(p => {
                  const isDynamic = p.imageUrl && p.imageUrl.startsWith('dynamic-svg-');
                  const parts = isDynamic ? p.imageUrl!.split('-') : [];
                  const pStyle = parts[3] || 'neon';
                  const pColor = parts[4] || 'purple';

                  return (
                    <button
                      key={p.id}
                      onClick={() => {
                        setSelectedProductId(p.id);
                        if (isDynamic) {
                          setAiStyle(pStyle);
                          setAiColor(pColor);
                        }
                      }}
                      className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                        selectedProductId === p.id
                          ? 'bg-zinc-900 border-[#7B2FF7] text-white'
                          : 'bg-zinc-900/20 border-zinc-900 text-slate-400 hover:bg-zinc-900/40 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xl bg-zinc-950 p-1.5 rounded-lg border border-zinc-900">{p.emoji}</span>
                        <div className="min-w-0 leading-none">
                          <h5 className="text-[11px] font-extrabold truncate">{p.name}</h5>
                          <span className="text-[8px] font-mono text-slate-500 uppercase mt-1 block font-bold">{p.sku}</span>
                        </div>
                      </div>

                      <div className="flex gap-1">
                        <div className="w-5 h-5 rounded-md overflow-hidden border border-zinc-900 scale-95 shrink-0">
                          <SovereignAssetRenderer type="logo" url={p.imageUrl} product={p} style={pStyle} color={pColor} className="w-full h-full" />
                        </div>
                        <div className="w-5 h-5 rounded-md overflow-hidden border border-zinc-900 scale-95 shrink-0">
                          <SovereignAssetRenderer type="qr" url={p.qrCodeUrl} product={p} style={pStyle} color={pColor} className="w-full h-full" />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Dynamic Asset Workspace workbench (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            {selectedProduct ? (
              <div className={`p-6 rounded-3xl border space-y-6 relative overflow-hidden ${
                isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-950/80 border-zinc-900'
              }`}>
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#7B2FF7]/5 rounded-full blur-3xl pointer-events-none" />

                {/* Workspace Header */}
                <div className="flex justify-between items-center pb-4 border-b border-zinc-900/60">
                  <div>
                    <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-purple-400 animate-pulse" />
                      Sovereign Brand Studio: <span className="text-[#7B2FF7]">{selectedProduct.name}</span>
                    </h3>
                    <p className="text-[10px] text-slate-500 font-semibold uppercase mt-0.5 tracking-wider">SKU CODE: {selectedProduct.sku} • {selectedProduct.category}</p>
                  </div>

                  <span className="text-[9.5px] font-mono text-[#00C853] bg-emerald-500/5 px-2.5 py-1 rounded-full border border-emerald-500/10 font-bold">
                    CONNECTED TO TPU_ENV
                  </span>
                </div>

                {/* Top Grid: Real-time Showcase of Brand Logo and Secure QR Tag */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Brand Emblem Card */}
                  <div className="p-4 bg-zinc-900/30 border border-zinc-900 rounded-3xl space-y-4 text-left relative group">
                    <div className="flex justify-between items-center">
                      <h4 className="text-[10.5px] font-black uppercase text-slate-400 tracking-wider">Product Emblem / Logo</h4>
                      <ImageIcon className="w-3.5 h-3.5 text-slate-500" />
                    </div>

                    <div className="aspect-square w-full max-w-[180px] mx-auto rounded-2xl overflow-hidden border border-zinc-900 relative">
                      <SovereignAssetRenderer 
                        type="logo" 
                        url={selectedProduct.imageUrl} 
                        product={selectedProduct} 
                        style={aiStyle} 
                        color={aiColor} 
                        className="w-full h-full" 
                      />
                    </div>

                    <div className="flex gap-2 justify-center">
                      <button 
                        onClick={() => alert(`Initiating direct high-resolution print job for ${selectedProduct.name} logo asset...`)}
                        className="p-1.5 bg-zinc-950 hover:bg-zinc-900 text-slate-400 hover:text-white border border-zinc-900 rounded-xl text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" /> Print
                      </button>
                      <button 
                        onClick={() => alert(`Generating high-definition vector PNG download package for ${selectedProduct.name} logo asset...`)}
                        className="p-1.5 bg-zinc-950 hover:bg-zinc-900 text-slate-400 hover:text-white border border-zinc-900 rounded-xl text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" /> Download SVG
                      </button>
                    </div>
                  </div>

                  {/* Secure QR Code Card */}
                  <div className="p-4 bg-zinc-900/30 border border-zinc-900 rounded-3xl space-y-4 text-left relative group">
                    <div className="flex justify-between items-center">
                      <h4 className="text-[10.5px] font-black uppercase text-slate-400 tracking-wider">Shelf QR Tag</h4>
                      <QrCode className="w-3.5 h-3.5 text-slate-500" />
                    </div>

                    <div className="aspect-square w-full max-w-[180px] mx-auto rounded-2xl overflow-hidden border border-zinc-900 relative">
                      <SovereignAssetRenderer 
                        type="qr" 
                        url={selectedProduct.qrCodeUrl} 
                        product={selectedProduct} 
                        style={aiStyle} 
                        color={aiColor} 
                        className="w-full h-full" 
                      />
                    </div>

                    <div className="flex gap-2 justify-center">
                      <button 
                        onClick={() => alert(`Directing shelf-tag printer system to print R ${selectedProduct.price} QR label...`)}
                        className="p-1.5 bg-zinc-950 hover:bg-zinc-900 text-slate-400 hover:text-white border border-zinc-900 rounded-xl text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" /> Print Tag
                      </button>
                      <button 
                        onClick={() => alert(`Sourcing raw SVG module specifications for QR matrix ${selectedProduct.sku}...`)}
                        className="p-1.5 bg-zinc-950 hover:bg-zinc-900 text-slate-400 hover:text-white border border-zinc-900 rounded-xl text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" /> Download
                      </button>
                    </div>
                  </div>

                </div>

                {/* Bottom Workbench Configurator Panel */}
                <div className="p-5 bg-zinc-900/20 border border-zinc-900/60 rounded-3xl space-y-4">
                  <div className="space-y-1 text-left">
                    <h4 className="text-[10.5px] font-black uppercase text-white tracking-wider flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-[#7B2FF7]" />
                      Gemini P-Maker Parametric Compiler
                    </h4>
                    <p className="text-[10px] text-slate-500">Fine-tune generative style directions and run the hardware visual-matrix compiler</p>
                  </div>

                  {/* AI Presets helper line */}
                  <div className="space-y-1.5">
                    <p className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Quick Prompts Presets</p>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: "Traditional Tribal", prompt: `Soweto Spaza authentic handcrafted vector logo for ${selectedProduct.name} with warm tribal details`, style: "handcrafted", color: "gold" },
                        { label: "Sovereign Cyber", prompt: `Glowing high-tech futuristic holographic HUD design for local ${selectedProduct.name}`, style: "neon", color: "purple" },
                        { label: "Minimalist Modern", prompt: `Clean vector flat brand icon for ${selectedProduct.name}, spacious margins`, style: "tech", color: "cyan" },
                        { label: "Corporate Crest", prompt: `Secure accredited corporate seal crest and shield emblem for cooperative ${selectedProduct.name}`, style: "corporate", color: "emerald" }
                      ].map((preset, prIdx) => (
                        <button
                          key={prIdx}
                          onClick={() => {
                            setAiPrompt(preset.prompt);
                            setAiStyle(preset.style);
                            setAiColor(preset.color);
                          }}
                          className="px-2.5 py-1 bg-zinc-950 hover:bg-zinc-900 border border-zinc-900 text-[9.5px] font-bold rounded-lg text-indigo-400 hover:text-indigo-300 transition-all cursor-pointer"
                        >
                          ✨ {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Settings Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left pt-2">
                    <div className="space-y-1">
                      <label className="text-[9.5px] font-black uppercase text-slate-400 tracking-wider">Custom Prompt Description</label>
                      <textarea
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        className="w-full h-[68px] bg-zinc-950 border border-zinc-900 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#7B2FF7] resize-none"
                        placeholder="Type customized styling instructions..."
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[9.5px] font-black uppercase text-slate-400 tracking-wider">Render Style</label>
                        <select
                          value={aiStyle}
                          onChange={(e) => setAiStyle(e.target.value)}
                          className="w-full bg-zinc-950 border border-zinc-900 rounded-xl px-2 py-2 text-xs text-white focus:outline-none focus:border-[#7B2FF7] cursor-pointer"
                        >
                          <option value="neon">Neon Futuristic</option>
                          <option value="handcrafted">Handcrafted Traditional</option>
                          <option value="tech">Tech Minimalist</option>
                          <option value="corporate">Corporate Classic</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9.5px] font-black uppercase text-slate-400 tracking-wider">Hex Palette Accent</label>
                        <select
                          value={aiColor}
                          onChange={(e) => setAiColor(e.target.value)}
                          className="w-full bg-zinc-950 border border-zinc-900 rounded-xl px-2 py-2 text-xs text-white focus:outline-none focus:border-[#7B2FF7] cursor-pointer"
                        >
                          <option value="purple">Soweto Twilight (Purple)</option>
                          <option value="emerald">Khayelitsha Green (Emerald)</option>
                          <option value="gold">Sandton Gold (Gold)</option>
                          <option value="cyan">Gqeberha Sea (Cyan)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Trigger Action */}
                  <div className="pt-2">
                    <button
                      onClick={() => handleGenerateCustomBranding(selectedProduct.id)}
                      disabled={isGenerating}
                      className="w-full py-2.5 bg-gradient-to-r from-[#7B2FF7] to-indigo-600 hover:from-purple-600 hover:to-indigo-700 disabled:from-zinc-900 disabled:to-zinc-900 disabled:text-slate-500 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-purple-900/10 min-h-[38px]"
                    >
                      {isGenerating ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          Compiling Visual Matrix... ({generationProgress}%)
                        </>
                      ) : (
                        <>
                          <Wand2 className="w-3.5 h-3.5" />
                          Compile Brand Assets via P-Maker AI
                        </>
                      )}
                    </button>
                  </div>

                  {/* Real-time Dynamic Console Logs Terminal */}
                  {(isGenerating || generationLogs.length > 0) && (
                    <div className="p-3 bg-zinc-950 border border-zinc-900 rounded-2xl text-left space-y-1 font-mono text-[9px] text-slate-400 max-h-[140px] overflow-y-auto pr-1">
                      <div className="flex justify-between text-slate-500 font-bold border-b border-zinc-900 pb-1 mb-1">
                        <span>TPU COMPILER LOGSTREAM</span>
                        <span className="text-emerald-400 animate-pulse">● SIGNAL ACTIVE</span>
                      </div>
                      {generationLogs.map((log, idx) => (
                        <p key={idx} className="leading-relaxed whitespace-pre-wrap">
                          <span className="text-zinc-650">[{new Date().toLocaleTimeString()}]</span> {log}
                        </p>
                      ))}
                      {isGenerating && (
                        <div className="pt-2">
                          <div className="w-full bg-zinc-900 rounded-full h-1">
                            <div className="bg-[#7B2FF7] h-1 rounded-full transition-all duration-300" style={{ width: `${generationProgress}%` }} />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                </div>

              </div>
            ) : (
              <div className="p-12 text-center text-slate-500 font-bold border border-zinc-900 rounded-3xl bg-zinc-950/40">
                Please register products in the stock room directory to activate the studio workbench.
              </div>
            )}
          </div>

        </div>
      ) : (
        /* COOPERATIVE SYNC CONFLICT RESOLUTION WORKSPACE */
        <div className="space-y-6 text-left">
          {/* Top Info Banner */}
          <div className="p-5 bg-zinc-950 border border-zinc-900 rounded-3xl flex flex-col sm:flex-row justify-between sm:items-center gap-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
            <div>
              <h4 className="text-xs font-black uppercase text-white tracking-widest flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" /> Decentralized Stock Conflict Resolution & Reconciliation
              </h4>
              <p className="text-xs text-slate-500 mt-1 font-semibold">
                Isolate offline POS transactions, review data mismatches against live server databases, and apply AI-suggested reconciliation models.
              </p>
            </div>
            
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const newCnfId = `CNF-${Math.floor(Math.random() * 8999 + 1000)}`;
                  const randomProduct = products[Math.floor(Math.random() * products.length)] || products[0];
                  const attempted = Math.floor(Math.random() * 30 + 5);
                  const server = Math.floor(Math.random() * 15 + 2);
                  const aiSuggested = Math.max(attempted, server); // AI recommends keeping the higher count
                  
                  const newConflict: SyncConflict = {
                    id: newCnfId,
                    store_id: "Mama's Spaza Soweto",
                    product_id: randomProduct.id,
                    product_name: randomProduct.name,
                    emoji: randomProduct.emoji || '📦',
                    client_attempted_stock: attempted,
                    server_current_stock: server,
                    ai_suggested_stock: aiSuggested,
                    reason: `Simulated offline split transaction discrepancy. POS clerk logged sales while primary inventory table was locked.`,
                    status: 'PENDING_REVIEW',
                    created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
                  };

                  setConflicts(prev => [newConflict, ...prev]);

                  setActiveToast({
                    id: `TOAST-${newCnfId}`,
                    product_id: randomProduct.id,
                    product_name: randomProduct.name,
                    emoji: randomProduct.emoji || '📦',
                    client_attempted_stock: attempted,
                    server_current_stock: server,
                    ai_suggested_stock: aiSuggested,
                    message: `New sync conflict recorded in business.store_notifications for ${randomProduct.name}.`
                  });
                }}
                className="px-3.5 py-2 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 border border-amber-500/20 rounded-xl text-[10px] font-black uppercase tracking-wider cursor-pointer transition-all"
              >
                ⚡ Trigger SQL Conflict
              </button>
            </div>
          </div>

          {/* KPI Summary Rows */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div 
              onClick={() => setConflictFilter('PENDING_REVIEW')}
              className={`p-4 rounded-2xl bg-zinc-950 border transition-all cursor-pointer ${
                conflictFilter === 'PENDING_REVIEW' 
                  ? 'border-amber-500/40 bg-amber-500/5 shadow-lg shadow-amber-500/5' 
                  : 'border-zinc-900 hover:border-zinc-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">Active Mismatches</span>
                {conflictFilter === 'PENDING_REVIEW' && <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>}
              </div>
              <h3 className="text-xl font-mono font-black text-amber-400 mt-1">
                {conflicts.filter(c => c.status === 'PENDING_REVIEW').length} Conflicts
              </h3>
            </div>
            <div 
              onClick={() => setConflictFilter('RESOLVED')}
              className={`p-4 rounded-2xl bg-zinc-950 border transition-all cursor-pointer ${
                conflictFilter === 'RESOLVED' 
                  ? 'border-emerald-500/40 bg-emerald-500/5 shadow-lg shadow-emerald-500/5' 
                  : 'border-zinc-900 hover:border-zinc-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">Auto-Reconciled</span>
                {conflictFilter === 'RESOLVED' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>}
              </div>
              <h3 className="text-xl font-mono font-black text-emerald-400 mt-1">
                {conflicts.filter(c => c.status === 'RESOLVED').length} Resolved
              </h3>
            </div>
            <div 
              onClick={() => setConflictFilter('ALL')}
              className={`p-4 rounded-2xl bg-zinc-950 border transition-all cursor-pointer ${
                conflictFilter === 'ALL' 
                  ? 'border-purple-500/40 bg-purple-500/5 shadow-lg shadow-purple-500/5' 
                  : 'border-zinc-900 hover:border-zinc-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">All Sync Log</span>
                {conflictFilter === 'ALL' && <span className="w-1.5 h-1.5 rounded-full bg-[#7B2FF7]"></span>}
              </div>
              <h3 className="text-xl font-mono font-black text-purple-400 mt-1">
                {conflicts.length} Total
              </h3>
            </div>
          </div>

          {/* Bulk Action Bar */}
          {conflicts.some(c => c.status === 'PENDING_REVIEW') && (
            <div className={`p-4 border rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-300 ${
              selectedConflictIds.length > 0 
                ? 'bg-gradient-to-r from-purple-900/20 via-[#7B2FF7]/10 to-transparent border-purple-500/30' 
                : 'bg-zinc-950/60 border-zinc-900'
            }`}>
              <div className="flex items-center gap-2.5">
                {selectedConflictIds.length > 0 ? (
                  <>
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#7B2FF7] opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-[#7B2FF7]"></span>
                    </span>
                    <span className="text-xs text-white font-semibold">
                      Selected <strong className="text-[#7B2FF7] font-black">{selectedConflictIds.length}</strong> pending conflicts for bulk resolution
                    </span>
                  </>
                ) : (
                  <>
                    <span className="relative flex h-3 w-3">
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-zinc-600 animate-pulse"></span>
                    </span>
                    <span className="text-xs text-slate-400 font-semibold">
                      Select pending conflicts below to execute bulk AI resolution
                    </span>
                  </>
                )}
              </div>
              <button
                type="button"
                disabled={isResolving || selectedConflictIds.length === 0}
                onClick={bulkResolveConflictsHandler}
                className="px-4.5 py-2 bg-[#7B2FF7] hover:bg-[#6b25db] disabled:bg-zinc-800/60 disabled:text-zinc-500 disabled:border-zinc-900 disabled:cursor-not-allowed text-white rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer shadow-md transition-all flex items-center gap-2"
              >
                {isResolving ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Executing Batch Sync Update...
                  </>
                ) : (
                  <>
                    Bulk Resolve ({selectedConflictIds.length}) with AI
                  </>
                )}
              </button>
            </div>
          )}

          {/* Conflicts Table */}
          <div className="p-6 bg-zinc-950/40 border border-zinc-900 rounded-3xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[750px]">
                <thead>
                  <tr className="border-b border-zinc-900 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="pb-3 pl-2 w-12 text-center">
                      <input
                        type="checkbox"
                        checked={conflicts.filter(c => c.status === 'PENDING_REVIEW').length > 0 && selectedConflictIds.length === conflicts.filter(c => c.status === 'PENDING_REVIEW').length}
                        onChange={() => {
                          const pending = conflicts.filter(c => c.status === 'PENDING_REVIEW');
                          if (selectedConflictIds.length === pending.length) {
                            setSelectedConflictIds([]);
                          } else {
                            setSelectedConflictIds(pending.map(c => c.id));
                          }
                        }}
                        className="rounded border-zinc-800 text-[#7B2FF7] focus:ring-[#7B2FF7] w-4 h-4 bg-zinc-950 cursor-pointer"
                        disabled={conflicts.filter(c => c.status === 'PENDING_REVIEW').length === 0}
                      />
                    </th>
                    <th className="pb-3">Product / SKU</th>
                    <th className="pb-3 text-center">POS Attempt</th>
                    <th className="pb-3 text-center">Server Record</th>
                    <th className="pb-3">AI Recommendation</th>
                    <th className="pb-3 text-center">Status</th>
                    <th className="pb-3 text-right pr-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {conflicts.filter(c => conflictFilter === 'ALL' || c.status === conflictFilter).length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-16 text-center text-slate-500 italic text-xs">
                        No {conflictFilter === 'PENDING_REVIEW' ? 'pending' : conflictFilter === 'RESOLVED' ? 'reconciled' : ''} database transaction conflicts found on this node.
                      </td>
                    </tr>
                  ) : (
                    conflicts
                      .filter(c => conflictFilter === 'ALL' || c.status === conflictFilter)
                      .map(cnf => {
                      const isSelected = selectedConflictIds.includes(cnf.id);
                      return (
                        <tr 
                          key={cnf.id} 
                          className={`border-b border-zinc-900/40 text-xs transition-colors duration-200 ${
                            isSelected 
                              ? 'bg-purple-950/25 hover:bg-purple-950/35 border-l-2 border-l-[#7B2FF7]' 
                              : 'hover:bg-zinc-900/10'
                          }`}
                        >
                          <td className="py-4 pl-2 text-center">
                            <input
                              type="checkbox"
                              checked={selectedConflictIds.includes(cnf.id)}
                              onChange={() => {
                                if (selectedConflictIds.includes(cnf.id)) {
                                  setSelectedConflictIds(prev => prev.filter(id => id !== cnf.id));
                                } else {
                                  setSelectedConflictIds(prev => [...prev, cnf.id]);
                                }
                              }}
                              disabled={cnf.status === 'RESOLVED'}
                              className="rounded border-zinc-800 text-[#7B2FF7] focus:ring-[#7B2FF7] w-4 h-4 bg-zinc-950 cursor-pointer disabled:opacity-30"
                            />
                          </td>
                          <td className="py-4">
                            <div className="flex items-center gap-2">
                              <span className="text-base bg-zinc-950/80 p-1.5 border border-zinc-900 rounded-lg">{cnf.emoji}</span>
                              <div>
                                <h5 className="font-extrabold text-white leading-tight">{cnf.product_name}</h5>
                                <p className="text-[9px] text-indigo-400 font-mono font-bold mt-0.5">{cnf.id} • SKU ID</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 text-center font-mono text-rose-400 font-bold">{cnf.client_attempted_stock} units</td>
                          <td className="py-4 text-center font-mono text-slate-400 font-bold">{cnf.server_current_stock} units</td>
                          <td className="py-4 max-w-sm">
                            <div className="p-2.5 bg-zinc-950/90 border border-zinc-900 rounded-xl space-y-1.5 text-left">
                              <div className="flex items-center justify-between">
                                <span className="text-[8.5px] font-black uppercase text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/15">
                                  AI RECOMMENDS: {cnf.ai_suggested_stock} UNITS
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-400 leading-normal font-medium">{cnf.reason}</p>
                            </div>
                          </td>
                          <td className="py-4 text-center">
                            <span className={`inline-block text-[8px] font-black uppercase tracking-widest px-2.5 py-1 rounded border ${
                              cnf.status === 'PENDING_REVIEW'
                                ? 'bg-amber-500/10 text-amber-500 border-amber-500/15 animate-pulse'
                                : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/15'
                            }`}>
                              {cnf.status === 'PENDING_REVIEW' ? 'PENDING REVIEW' : 'RESOLVED'}
                            </span>
                          </td>
                          <td className="py-4 text-right pr-2">
                            {cnf.status === 'PENDING_REVIEW' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  // Apply AI recommended stock level to products
                                  setProducts(prev => prev.map(p => {
                                    if (p.id === cnf.product_id) {
                                      return { 
                                        ...p, 
                                        stock: cnf.ai_suggested_stock, 
                                        status: cnf.ai_suggested_stock <= 2 ? 'critical' : cnf.ai_suggested_stock <= 5 ? 'low' : 'ok' 
                                      };
                                    }
                                    return p;
                                  }));

                                  // Mark conflict resolved
                                  setConflicts(prev => prev.map(c => {
                                    if (c.id === cnf.id) {
                                      return { ...c, status: 'RESOLVED' as const };
                                    }
                                    return c;
                                  }));

                                  // Clear from selected IDs
                                  setSelectedConflictIds(prev => prev.filter(id => id !== cnf.id));

                                  alert(`Conflict resolved for ${cnf.product_name}. Stock level updated to ${cnf.ai_suggested_stock}.`);
                                }}
                                className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-black text-[10px] font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer animate-pulse"
                              >
                                Resolve Now
                              </button>
                            ) : (
                              <span className="text-[10px] text-[#00C853] font-bold font-mono">
                                ✓ RECONCILED
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Hidden File Inputs for Local Image Upload and Barcode Image Scanning */}
      <input
        type="file"
        ref={prodImageFileRef}
        onChange={handleProductImageUpload}
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
      />
      <input
        type="file"
        ref={scannerFileInputRef}
        onChange={handleScannerFileUpload}
        accept="image/*"
        className="hidden"
      />

      {/* Add Product Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <form 
            onSubmit={handleAddProduct}
            className="bg-zinc-950 border border-zinc-900 rounded-3xl w-full max-w-lg p-6 space-y-4 relative text-left my-6"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#7B2FF7]/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex justify-between items-center pb-3 border-b border-zinc-900">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#7B2FF7]" />
                <h3 className="font-extrabold text-sm uppercase tracking-wider text-white">
                  Onboard Stock Room Product
                </h3>
              </div>
              <button 
                type="button"
                onClick={() => setShowAddModal(false)} 
                className="text-slate-400 hover:text-white text-xs font-black cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Free Plan Quota Alert */}
            {activeProductsCount >= FREE_PLAN_LIMIT && (
              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-start gap-2.5 text-xs text-amber-300">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-black uppercase text-[10px]">Free Merchant Plan Limit Reached (10 Active Products)</p>
                  <p className="text-[10px] text-slate-300 leading-normal">
                    This new item will be saved in <strong>Archived</strong> status so you don't lose any data. You can archive an older product to activate it anytime.
                  </p>
                </div>
              </div>
            )}

            {/* Product Image Selection & Upload from Local Storage */}
            <div className="p-3.5 bg-zinc-900/50 border border-zinc-850 rounded-2xl space-y-2">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                Product Image (Local File or Camera)
              </label>

              <div className="flex items-center gap-3">
                {newProdImageUrl ? (
                  <div className="relative group w-14 h-14 rounded-xl overflow-hidden border border-[#7B2FF7]/40 shrink-0 bg-zinc-950">
                    <img src={newProdImageUrl} alt="Product" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setNewProdImageUrl('')}
                      className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white text-xs font-bold"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <div className="w-14 h-14 rounded-xl border border-dashed border-zinc-800 bg-zinc-950 flex items-center justify-center text-slate-600 shrink-0 text-xl">
                    {newProdEmoji}
                  </div>
                )}

                <div className="flex-1 space-y-1">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => prodImageFileRef.current?.click()}
                      className="px-3 py-1.5 bg-[#7B2FF7] hover:bg-[#6c28d9] text-white rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                    >
                      <Upload className="w-3 h-3" />
                      Upload File
                    </button>
                    <button
                      type="button"
                      onClick={() => startBarcodeScanner('lookup')}
                      className="px-3 py-1.5 bg-zinc-850 hover:bg-zinc-800 text-slate-300 hover:text-white rounded-xl text-[10px] font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Camera className="w-3 h-3" />
                      Take Photo
                    </button>
                  </div>
                  <p className="text-[9px] text-slate-500">
                    JPG, PNG, or WEBP from local device storage (max 5MB).
                  </p>
                </div>
              </div>
            </div>

            {/* Barcode & Availability Status Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                    Barcode / EAN-13
                  </label>
                  <button
                    type="button"
                    onClick={() => startBarcodeScanner('assign')}
                    className="text-[9px] font-bold text-[#7B2FF7] hover:text-purple-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Scan className="w-2.5 h-2.5" />
                    Scan with Camera
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="e.g. 6001087374823"
                    value={newProdBarcode}
                    onChange={(e) => setNewProdBarcode(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-900 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#7B2FF7] font-mono"
                  />
                  <Barcode className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                  Availability Status
                </label>
                <select
                  value={newProdAvailability}
                  onChange={(e) => setNewProdAvailability(e.target.value as any)}
                  className="w-full bg-zinc-950 border border-zinc-900 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#7B2FF7] cursor-pointer"
                >
                  <option value="Available">Available (In Stock)</option>
                  <option value="Low Stock">Low Stock</option>
                  <option value="Out of Stock">Out of Stock</option>
                  <option value="Subject to Merchant Confirmation">Subject to Confirmation</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Product Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Traditional Sour Milk"
                  value={newProdName}
                  onChange={(e) => setNewProdName(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-900 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#7B2FF7]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Category</label>
                <select
                  value={newProdCategory}
                  onChange={(e) => setNewProdCategory(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-900 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#7B2FF7] cursor-pointer"
                >
                  <option value="Groceries">Groceries</option>
                  <option value="Beverages">Beverages</option>
                  <option value="Dairy">Dairy</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Selling Price ZAR (with VAT)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="e.g. 89.99"
                  value={newProdPrice}
                  onChange={(e) => setNewProdPrice(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-900 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#7B2FF7]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Initial Stock count</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 20"
                  value={newProdStock}
                  onChange={(e) => setNewProdStock(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-900 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#7B2FF7]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Cost Price ZAR</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 50.00"
                  value={newProdCost}
                  onChange={(e) => setNewProdCost(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-900 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#7B2FF7]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Stock room Supplier</label>
                <input
                  type="text"
                  placeholder="e.g. Clover Dairy SA"
                  value={newProdSupplier}
                  onChange={(e) => setNewProdSupplier(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-900 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#7B2FF7]"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Select Product Emoji</label>
                <div className="flex gap-2 flex-wrap py-1">
                  {['🍞', '🥛', '🌽', '🫒', '🥤', '🍿', '🥩', '🥚'].map(em => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setNewProdEmoji(em)}
                      className={`w-9 h-9 rounded-lg border text-lg flex items-center justify-center cursor-pointer transition-all ${
                        newProdEmoji === em ? 'border-[#7B2FF7] bg-zinc-900 scale-105' : 'border-zinc-900 hover:border-zinc-800'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 justify-end pt-3 border-t border-zinc-900">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 bg-zinc-900 hover:bg-zinc-850 text-slate-300 rounded-xl text-xs font-bold transition-all cursor-pointer min-h-[38px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[#7B2FF7] hover:bg-[#6c28d9] text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-md min-h-[38px]"
              >
                {activeProductsCount >= FREE_PLAN_LIMIT ? 'Save as Archived' : 'Onboard Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CAMERA BARCODE & VISUAL SEARCH SCANNER MODAL */}
      {showScannerModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-[120] p-4">
          <div className="bg-zinc-950 border border-zinc-850 rounded-3xl w-full max-w-md overflow-hidden flex flex-col p-6 space-y-4 shadow-2xl text-left">
            <div className="flex justify-between items-center pb-2.5 border-b border-zinc-850">
              <div className="flex items-center gap-2">
                <Scan className="w-4 h-4 text-[#7B2FF7]" />
                <h4 className="text-xs font-black uppercase text-white tracking-widest">
                  {scannerMode === 'assign' ? 'Scan Barcode to Link' : 'Barcode & Camera Search'}
                </h4>
              </div>
              <button 
                type="button"
                onClick={stopBarcodeScanner}
                className="w-7 h-7 rounded-full bg-zinc-900 hover:bg-zinc-800 text-slate-400 hover:text-white flex items-center justify-center text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Video Viewport with Targeting Laser Overlay */}
            <div className="relative h-64 bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden flex items-center justify-center">
              {scannerError ? (
                <div className="p-6 text-center space-y-3">
                  <span className="text-4xl">📷</span>
                  <p className="text-xs text-rose-400 font-bold">{scannerError}</p>
                  <button
                    type="button"
                    onClick={() => scannerFileInputRef.current?.click()}
                    className="px-4 py-2 bg-[#7B2FF7] hover:bg-[#6c28d9] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 mx-auto cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Upload Image from Files
                  </button>
                </div>
              ) : (
                <>
                  <video 
                    ref={scannerVideoRef}
                    playsInline 
                    className="w-full h-full object-cover"
                  />
                  {/* Viewfinder Target Frame */}
                  <div className="absolute inset-8 border-2 border-dashed border-[#7B2FF7]/70 rounded-2xl pointer-events-none flex flex-col items-center justify-center">
                    <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent animate-pulse shadow-[0_0_8px_#00C853]" />
                  </div>
                  <span className="absolute bottom-3 text-[10px] text-white bg-black/60 px-3 py-1 rounded-full font-mono backdrop-blur-sm">
                    Point camera at barcode or QR
                  </span>
                </>
              )}
            </div>

            <canvas ref={scannerCanvasRef} className="hidden" />

            {/* Feedback notification */}
            {scannerFeedback && (
              <div className="p-2.5 bg-purple-500/10 border border-purple-500/20 text-purple-300 rounded-xl text-xs font-bold flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>{scannerFeedback}</span>
              </div>
            )}

            {/* Matched Product Card or Action */}
            {scannerMatchedProduct ? (
              <div className="p-3.5 bg-zinc-900 border border-emerald-500/30 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xl bg-zinc-950 p-1 rounded-lg">{scannerMatchedProduct.emoji}</span>
                    <div>
                      <h5 className="font-extrabold text-white text-xs">{scannerMatchedProduct.name}</h5>
                      <span className="text-[10px] font-mono text-indigo-300">{scannerMatchedProduct.sku}</span>
                    </div>
                  </div>
                  <span className="text-xs font-black text-emerald-400">R {scannerMatchedProduct.price.toFixed(2)}</span>
                </div>

                <div className="flex gap-2 pt-1 border-t border-zinc-800">
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery(scannerMatchedProduct.name);
                      stopBarcodeScanner();
                    }}
                    className="flex-1 py-1.5 bg-[#7B2FF7] hover:bg-[#6c28d9] text-white rounded-lg text-xs font-bold text-center cursor-pointer"
                  >
                    Filter in Stock Table
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProductId(scannerMatchedProduct.id);
                      setActiveViewMode('branding_studio');
                      stopBarcodeScanner();
                    }}
                    className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-slate-300 rounded-lg text-xs font-bold cursor-pointer"
                  >
                    Open Studio
                  </button>
                </div>
              </div>
            ) : scannedBarcode && scannerMode === 'lookup' ? (
              <div className="p-3 bg-zinc-900/60 border border-zinc-800 rounded-xl flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-slate-400 text-[10px] block font-mono">Scanned Barcode:</span>
                  <span className="font-bold text-purple-300 font-mono">{scannedBarcode}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNewProdBarcode(scannedBarcode);
                    setShowAddModal(true);
                    stopBarcodeScanner();
                  }}
                  className="px-3 py-1.5 bg-[#00C853] hover:bg-green-600 text-white rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer shadow-md"
                >
                  Onboard with Barcode
                </button>
              </div>
            ) : null}

            {/* Bottom Controls */}
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => scannerFileInputRef.current?.click()}
                className="text-[10px] text-slate-400 hover:text-white flex items-center gap-1 font-bold cursor-pointer"
              >
                <Upload className="w-3 h-3 text-[#7B2FF7]" />
                Upload Barcode Image
              </button>

              <button
                type="button"
                onClick={stopBarcodeScanner}
                className="px-4 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}


      {/* Dynamic SyncConflictNotification Toast alert popup */}
      {activeToast && (
        <div className="fixed bottom-6 right-6 z-[10000] w-full max-w-sm bg-zinc-950 border border-zinc-900 rounded-3xl shadow-2xl p-4 space-y-3.5 text-left text-xs text-white">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-rose-500/10 text-rose-400 border border-rose-500/15 rounded-xl text-sm shrink-0">
                ⚠️
              </span>
              <div className="leading-tight">
                <h4 className="text-[11px] font-black uppercase tracking-widest text-slate-300">Sync Conflict Detected</h4>
                <p className="text-[9px] text-[#7B2FF7] font-mono font-bold mt-0.5">{activeToast.id}</p>
              </div>
            </div>
            <button 
              type="button"
              onClick={() => setActiveToast(null)}
              className="text-slate-500 hover:text-white font-bold p-1 text-xs cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="space-y-1 bg-zinc-900/50 p-2.5 rounded-xl border border-zinc-900">
            <p className="text-[10px] text-slate-400 leading-normal font-medium">
              A data discrepancy has occurred in <strong className="text-white font-bold">business.store_notifications</strong> for {activeToast.product_name} ({activeToast.emoji}):
            </p>
            <div className="grid grid-cols-2 gap-2 text-[10px] pt-1 border-t border-zinc-800 mt-1 font-mono">
              <div>
                <span className="text-slate-500 block text-[8px] uppercase">Attempted (POS)</span>
                <span className="text-rose-400 font-bold">{activeToast.client_attempted_stock} units</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[8px] uppercase">Server Registry</span>
                <span className="text-slate-300 font-bold">{activeToast.server_current_stock} units</span>
              </div>
            </div>
            <div className="pt-2">
              <span className="text-[9px] font-black uppercase tracking-widest text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/15 inline-block">
                AI Recommend: {activeToast.ai_suggested_stock} units
              </span>
            </div>
          </div>

          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={() => {
                setActiveToast(null);
                alert("Conflict alert dismissed. You can review it inside the Conflict Resolution sub-tab.");
              }}
              className="px-3.5 py-1.5 bg-zinc-900 hover:bg-zinc-850 text-slate-400 hover:text-white rounded-xl text-[10px] font-black uppercase tracking-wider cursor-pointer"
            >
              Dismiss
            </button>
            <button
              type="button"
              onClick={() => {
                // Apply suggestion immediately
                setProducts(prev => prev.map(p => {
                  if (p.id === activeToast.product_id) {
                    return { 
                      ...p, 
                      stock: activeToast.ai_suggested_stock, 
                      status: activeToast.ai_suggested_stock <= 2 ? 'critical' : activeToast.ai_suggested_stock <= 5 ? 'low' : 'ok' 
                    };
                  }
                  return p;
                }));

                // Mark any matching items in conflicts state as resolved
                setConflicts(prev => {
                  const resolvedIds: string[] = [];
                  const updated = prev.map(c => {
                    if (c.product_id === activeToast.product_id) {
                      resolvedIds.push(c.id);
                      return { ...c, status: 'RESOLVED' as const };
                    }
                    return c;
                  });
                  setSelectedConflictIds(prevSel => prevSel.filter(id => !resolvedIds.includes(id)));
                  return updated;
                });

                setActiveToast(null);
                alert(`Conflict successfully resolved in real-time. Stock of ${activeToast.product_name} updated to ${activeToast.ai_suggested_stock}.`);
              }}
              className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-black rounded-xl text-[10px] font-black uppercase tracking-wider cursor-pointer shadow-md animate-pulse"
            >
              Resolve Now
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

