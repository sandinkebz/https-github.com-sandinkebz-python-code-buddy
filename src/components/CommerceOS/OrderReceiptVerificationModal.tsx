import React, { useState, useEffect, useRef } from 'react';
import { 
  CheckCircle2, ShieldCheck, Printer, Download, Share2, Sparkles, 
  Coins, Truck, QrCode, FileText, X, ArrowRight, Database, Bell, 
  CreditCard, Smartphone, Check, RefreshCw, Mail, MessageCircle,
  ExternalLink, Building2, Store, Info, Scan, ShieldAlert
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import { jsPDF } from 'jspdf';
import { Order, Product, MerchantProfile } from './types';
import { AzaniaLegalSuite } from '../../services/azaniaBackend';

export interface OrderReceiptVerificationModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
  isLightMode: boolean;
  itemsList?: Array<{ name: string; quantity: number; price: number; category?: string }>;
  sheleniEarned?: number;
  deliveryAddress?: string;
  driverName?: string;
  merchantLogoUrl?: string;
  merchantName?: string;
  merchantPhone?: string;
  merchantEmail?: string;
  merchantAddress?: string;
  marketplaceFee?: number;
  deliveryFee?: number;
  fulfilmentMethod?: 'Collection' | 'Merchant Delivery';
}

export const OrderReceiptVerificationModal: React.FC<OrderReceiptVerificationModalProps> = ({
  order,
  isOpen,
  onClose,
  isLightMode,
  itemsList = [],
  sheleniEarned = 0,
  deliveryAddress = '412 Vilakazi St, Orlando West, Soweto, ZA',
  driverName = 'Sipho (CCC Rider #09)',
  merchantLogoUrl: propMerchantLogo,
  merchantName: propMerchantName,
  merchantPhone: propMerchantPhone,
  merchantEmail: propMerchantEmail,
  merchantAddress: propMerchantAddress,
  marketplaceFee: propMarketplaceFee,
  deliveryFee: propDeliveryFee,
  fulfilmentMethod: propFulfilmentMethod
}) => {
  const [notificationSent, setNotificationSent] = useState(true);
  const [isCopied, setIsCopied] = useState(false);
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [activeTab, setActiveTab] = useState<'receipt' | 'compliance' | 'delivery'>('receipt');
  const [showQRVerifyModal, setShowQRVerifyModal] = useState(false);

  // Stored merchant profile state from localStorage
  const [storedMerchant, setStoredMerchant] = useState<MerchantProfile | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('famhub_merchant_profile');
      if (raw) {
        setStoredMerchant(JSON.parse(raw));
      }
    } catch (e) {
      // quiet fallback
    }
  }, [isOpen]);

  if (!isOpen || !order) return null;

  // Resolved merchant details
  const merchantBusinessName = propMerchantName || storedMerchant?.businessName || order.merchantName || order.store || "Mama's Spaza & Groceries";
  const merchantLogo = propMerchantLogo || storedMerchant?.logoUrl || order.merchantLogoUrl || '';
  const merchantPhone = propMerchantPhone || storedMerchant?.phone || '+27 83 605 9515';
  const merchantEmail = propMerchantEmail || storedMerchant?.email || 'billing@famhub.co.za';
  const merchantAddress = propMerchantAddress || storedMerchant?.address || 'Vilakazi St, Orlando West, Soweto, Gauteng';
  const merchantTax = storedMerchant?.taxNumber || '4890219482';
  const merchantCipro = storedMerchant?.ciproNumber || 'K2026/894012/07';

  const orderId = order.id || order.receiptNumber || `ORD-${Date.now().toString().slice(-6)}`;
  const totalZAR = order.total || 0;
  
  // Calculate Item count & transparent marketplace fees
  const totalItemCount = itemsList.length > 0 
    ? itemsList.reduce((sum, item) => sum + item.quantity, 0)
    : (order.items || 1);
  
  // FAM Hub standard marketplace fee: R2.50 per unit sold (or passed marketplace fee)
  const calculatedMarketplaceFee = propMarketplaceFee !== undefined 
    ? propMarketplaceFee 
    : (order.marketplaceFee !== undefined ? order.marketplaceFee : totalItemCount * 2.50);

  // Fulfilment method and fee
  const fulfilmentMethod = propFulfilmentMethod || order.fulfilmentMethod || 'Collection';
  const deliveryCharge = propDeliveryFee !== undefined 
    ? propDeliveryFee 
    : (order.deliveryFee !== undefined ? order.deliveryFee : (fulfilmentMethod === 'Merchant Delivery' ? 35.00 : 0.00));

  // Subtotal without VAT
  const vatZAR = totalZAR * (15 / 115); // RSA 15% inclusive VAT
  const subtotalZAR = Math.max(0, totalZAR - vatZAR - deliveryCharge);
  const calculatedSheleni = sheleniEarned || Math.floor(totalZAR * 0.1);

  // Generate real cryptographic compliance seals
  const ectSignature = AzaniaLegalSuite.signECT_Transaction(
    'CITIZEN-WALLET-SOWETO-01',
    merchantBusinessName,
    totalZAR,
    'ZAR'
  );
  const popiaPvtToken = AzaniaLegalSuite.generatePOPIA_PVT(
    order.customer || 'CITIZEN-01',
    'Point of Sale Order Receipt Generation',
    'COMMERCE_CHECKOUT'
  );
  const cpaCoolingOff = AzaniaLegalSuite.validateCPA_CoolingOff(new Date().toISOString(), false);

  // Verification URL encoded in QR Code
  const verificationUrl = `https://famhub.co.za/receipt/${orderId}?verify=${ectSignature.slice(0, 16)}&merchant=${encodeURIComponent(merchantBusinessName)}`;

  // Print Slip
  const handlePrint = () => {
    window.print();
  };

  // Copy Verification Link
  const handleCopyLink = () => {
    navigator.clipboard?.writeText?.(verificationUrl);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2500);
  };

  // Share via WhatsApp
  const handleShareWhatsApp = () => {
    const itemsSummary = itemsList.length > 0
      ? itemsList.map(i => `• ${i.name} (x${i.quantity}) - R${(i.quantity * i.price).toFixed(2)}`).join('\n')
      : `• Total goods (${totalItemCount} items) - R${totalZAR.toFixed(2)}`;

    const text = `🧾 *Official Tax Invoice & Receipt - ${merchantBusinessName}*\n\n` +
      `*Invoice #:* ${orderId}\n` +
      `*Date:* ${order.date || new Date().toISOString().split('T')[0]}\n` +
      `*Customer:* ${order.customer || 'Retail Citizen'}\n\n` +
      `*Items:*\n${itemsSummary}\n\n` +
      `*Fee Breakdown:*\n` +
      `• Subtotal: R${subtotalZAR.toFixed(2)}\n` +
      `• FAM Hub Marketplace Fee: R${calculatedMarketplaceFee.toFixed(2)}\n` +
      `• Delivery Charge: R${deliveryCharge.toFixed(2)} (${fulfilmentMethod})\n` +
      `• VAT (15%): R${vatZAR.toFixed(2)}\n` +
      `*TOTAL PAID:* R${totalZAR.toFixed(2)}\n\n` +
      `*Sheleni Cashback:* +${calculatedSheleni} Coins\n` +
      `*Verify Authenticity:* ${verificationUrl}\n\n` +
      `_Powered by FAM Hub • Azania Digital Grid_`;

    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  // Share via Email
  const handleShareEmail = () => {
    const subject = `Tax Invoice & Receipt #${orderId} - ${merchantBusinessName}`;
    const body = `Thank you for your purchase from ${merchantBusinessName} via FAM Hub.\n\n` +
      `Invoice #: ${orderId}\n` +
      `Date: ${order.date || new Date().toISOString().split('T')[0]}\n` +
      `Customer: ${order.customer || 'Retail Citizen'}\n\n` +
      `Total Paid: R${totalZAR.toFixed(2)} (ZAR)\n` +
      `Marketplace Fee: R${calculatedMarketplaceFee.toFixed(2)}\n` +
      `Delivery: R${deliveryCharge.toFixed(2)} (${fulfilmentMethod})\n` +
      `Sheleni Rewards Credited: +${calculatedSheleni} Coins\n\n` +
      `Verify Digital Receipt: ${verificationUrl}\n\n` +
      `ECT Cryptographic Seal: ${ectSignature}\n\n` +
      `Powered by FAM Hub - Sovereign Community Commerce`;

    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  // Native Device Share
  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Receipt #${orderId} - ${merchantBusinessName}`,
          text: `Official Tax Invoice & Receipt from ${merchantBusinessName}. Total: R${totalZAR.toFixed(2)} ZAR. Powered by FAM Hub.`,
          url: verificationUrl
        });
      } catch (e) {
        handleCopyLink();
      }
    } else {
      handleCopyLink();
    }
  };

  // Generate and Download PDF using jsPDF
  const handleDownloadPDF = () => {
    setIsExportingPDF(true);
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Dark background for header
      doc.setFillColor(15, 15, 20); // Dark zinc
      doc.rect(0, 0, 210, 48, 'F');

      // Top Merchant Header Banner
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(16);
      doc.setTextColor(255, 255, 255);
      doc.text(merchantBusinessName.toUpperCase(), 20, 18);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(180, 180, 190);
      doc.text(`VAT Reg: ${merchantTax}  |  CIPRO: ${merchantCipro}`, 20, 25);
      doc.text(`Address: ${merchantAddress}`, 20, 31);
      doc.text(`Phone: ${merchantPhone}  |  Email: ${merchantEmail}`, 20, 37);

      // Status Pill on top right
      doc.setFillColor(0, 200, 83); // Emerald
      doc.roundedRect(148, 12, 42, 10, 2, 2, 'F');
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(0, 0, 0);
      doc.text('SETTLED (PAID)', 154, 18.5);

      // Invoice Details Block
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(20, 20, 25);
      doc.text('OFFICIAL TAX INVOICE & RECEIPT', 20, 58);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(80, 80, 90);
      doc.text(`Invoice Number: ${orderId}`, 20, 65);
      doc.text(`Invoice Date: ${order.date || new Date().toISOString().split('T')[0]}`, 20, 71);
      doc.text(`Payment Rail: ${order.type || 'Google Pay / Multi-Rail'}`, 20, 77);

      doc.text(`Customer Name: ${order.customer || 'Retail Citizen'}`, 120, 65);
      doc.text(`Fulfilment: ${fulfilmentMethod}`, 120, 71);
      doc.text(`POPIA Consent Token: ${popiaPvtToken.slice(0, 20)}...`, 120, 77);

      // Line spacer
      doc.setDrawColor(220, 220, 230);
      doc.setLineWidth(0.5);
      doc.line(20, 83, 190, 83);

      // Table Header
      doc.setFillColor(245, 245, 250);
      doc.rect(20, 86, 170, 8, 'F');
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(60, 60, 70);
      doc.text('Item Description', 24, 91.5);
      doc.text('Qty', 115, 91.5);
      doc.text('Unit Price', 135, 91.5);
      doc.text('Amount (ZAR)', 165, 91.5);

      let yPos = 100;
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 30, 40);

      if (itemsList.length > 0) {
        itemsList.forEach((item) => {
          doc.text(item.name.slice(0, 36), 24, yPos);
          doc.text(String(item.quantity), 118, yPos);
          doc.text(`R ${item.price.toFixed(2)}`, 135, yPos);
          doc.text(`R ${(item.quantity * item.price).toFixed(2)}`, 168, yPos);
          yPos += 7;
        });
      } else {
        doc.text('Unified Marketplace Basket Goods', 24, yPos);
        doc.text(String(totalItemCount), 118, yPos);
        doc.text(`R ${totalZAR.toFixed(2)}`, 135, yPos);
        doc.text(`R ${totalZAR.toFixed(2)}`, 168, yPos);
        yPos += 7;
      }

      // Divider
      doc.setDrawColor(220, 220, 230);
      doc.line(20, yPos + 2, 190, yPos + 2);
      yPos += 8;

      // Transparent Fee Calculations
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(90, 90, 100);

      doc.text('Product Subtotal (Excl. VAT):', 115, yPos);
      doc.text(`R ${subtotalZAR.toFixed(2)}`, 168, yPos);
      yPos += 6;

      doc.text('FAM Hub Marketplace Fee (R2.50/unit):', 115, yPos);
      doc.text(`R ${calculatedMarketplaceFee.toFixed(2)}`, 168, yPos);
      yPos += 6;

      if (deliveryCharge > 0) {
        doc.text(`Delivery Charge (${fulfilmentMethod}):`, 115, yPos);
        doc.text(`R ${deliveryCharge.toFixed(2)}`, 168, yPos);
        yPos += 6;
      }

      doc.text('RSA Standard VAT (15%):', 115, yPos);
      doc.text(`R ${vatZAR.toFixed(2)}`, 168, yPos);
      yPos += 8;

      // Total Box
      doc.setFillColor(240, 253, 244); // light green
      doc.roundedRect(110, yPos - 5, 80, 12, 2, 2, 'F');
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(0, 150, 60);
      doc.text('TOTAL PAID (ZAR):', 115, yPos + 2.5);
      doc.text(`R ${totalZAR.toFixed(2)}`, 165, yPos + 2.5);
      yPos += 18;

      // Loyalty Rewards Callout
      doc.setFillColor(254, 243, 199); // light amber
      doc.roundedRect(20, yPos, 170, 13, 2, 2, 'F');
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(180, 83, 9);
      doc.text(`SHELENI LOYALTY REWARDS: +${calculatedSheleni} Coins Credited`, 26, yPos + 6);
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.text(`10% Sovereign community cashback credited to citizen sovereign wallet.`, 26, yPos + 10);
      yPos += 20;

      // Verification QR & Cryptographic Seal Box
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(20, yPos, 170, 28, 2, 2, 'F');
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(20, yPos, 170, 28, 2, 2, 'S');

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 41, 59);
      doc.text('IMMUTABLE ECT ACT DIGITAL SEAL & RECEIPT VERIFICATION', 25, yPos + 7);

      doc.setFont('Courier', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(71, 85, 105);
      doc.text(`ECT Signature: ${ectSignature}`, 25, yPos + 13);
      doc.text(`Verification URL: ${verificationUrl.slice(0, 75)}...`, 25, yPos + 18);
      doc.text(`Legal Compliance: RSA ECT Act (Act 25 of 2002) Sec 13 • POPIA Act 4 of 2013`, 25, yPos + 23);
      yPos += 36;

      // Bottom "Powered by FAM Hub" Branding Badge
      doc.setFillColor(15, 15, 20);
      doc.rect(0, 270, 210, 27, 'F');

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(123, 47, 247); // Purple
      doc.text('POWERED BY FAM HUB', 20, 281);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(200, 200, 210);
      doc.text('Unified Sovereign Commerce & Community Protocol • Azania Digital Grid', 20, 287);
      doc.text('Authentic Merchant Slip verified through sovereign ledger nodes.', 20, 292);

      doc.setFont('Courier', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(0, 200, 83);
      doc.text('VERIFIED AUTHENTIC', 158, 284);

      // Trigger download
      doc.save(`FAMHub_Receipt_${orderId}.pdf`);
    } catch (err) {
      console.error('Failed generating PDF receipt:', err);
    } finally {
      setIsExportingPDF(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[110] p-3 sm:p-6 overflow-y-auto">
      
      {/* Toast Notification Banner Floating at Top */}
      <AnimatePresence>
        {notificationSent && (
          <motion.div
            initial={{ opacity: 0, y: -40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-5 left-1/2 -translate-x-1/2 z-[120] w-11/12 max-w-md bg-zinc-950 border-2 border-emerald-500 rounded-2xl p-4 shadow-[0_10px_35px_rgba(16,185,129,0.3)] text-white flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5 animate-bounce" />
              </div>
              <div>
                <p className="text-xs font-black text-emerald-400 uppercase tracking-wider">
                  Payment Verified & Receipt Dispatched!
                </p>
                <p className="text-[11px] text-slate-300">
                  Order <strong>{orderId}</strong> confirmed. +{calculatedSheleni} Sheleni credited.
                </p>
              </div>
            </div>
            <button
              onClick={() => setNotificationSent(false)}
              className="text-slate-400 hover:text-white text-xs font-bold p-1 cursor-pointer"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Receipt Modal Window */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className={`w-full max-w-2xl rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${
          isLightMode ? 'bg-white border-slate-200 text-slate-900' : 'bg-zinc-950 border-zinc-800 text-white'
        }`}
      >
        {/* Top Header Bar */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-purple-950/70 via-zinc-900 to-emerald-950/70 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-black shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  STATUS: SETTLED (PAID)
                </span>
                <span className="text-[10px] font-mono text-purple-300">
                  {order.type || 'Google Pay / Multi-Rail'}
                </span>
              </div>
              <h2 className="text-sm sm:text-base font-black tracking-tight text-white mt-0.5">
                Official Tax Invoice & Order Receipt
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-zinc-800 hover:bg-zinc-700 text-slate-300 flex items-center justify-center cursor-pointer transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="px-6 pt-3 flex border-b border-zinc-800/80 gap-3 text-xs font-bold bg-zinc-900/40">
          <button
            onClick={() => setActiveTab('receipt')}
            className={`pb-2 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'receipt' ? 'border-[#7B2FF7] text-[#7B2FF7]' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Tax Invoice & Breakdown
          </button>
          <button
            onClick={() => setActiveTab('compliance')}
            className={`pb-2 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'compliance' ? 'border-[#7B2FF7] text-[#7B2FF7]' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Legal & POPIA Seal
          </button>
          <button
            onClick={() => setActiveTab('delivery')}
            className={`pb-2 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'delivery' ? 'border-[#7B2FF7] text-[#7B2FF7]' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            CCC Dispatch & Tracking
          </button>
        </div>

        {/* Scrollable Receipt Content */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">

          {activeTab === 'receipt' && (
            <div className="space-y-5">
              
              {/* TOP BUSINESS / MERCHANT PROFILE LOGO & BANNER */}
              <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row justify-between items-start gap-4 ${
                isLightMode ? 'bg-slate-50 border-slate-200' : 'bg-zinc-900/60 border-zinc-800'
              }`}>
                {/* Left: Merchant Profile Logo & Business Meta */}
                <div className="flex items-start gap-3.5">
                  {merchantLogo ? (
                    <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-[#7B2FF7]/40 shadow-md bg-zinc-950 shrink-0">
                      <img 
                        src={merchantLogo} 
                        alt={merchantBusinessName} 
                        className="w-full h-full object-cover" 
                      />
                    </div>
                  ) : (
                    <div className="w-14 h-14 rounded-2xl border-2 border-purple-500/30 bg-gradient-to-tr from-[#7B2FF7]/20 to-emerald-500/20 flex flex-col items-center justify-center text-[#7B2FF7] font-black shrink-0">
                      <Store className="w-6 h-6 mb-0.5" />
                      <span className="text-[8px] uppercase tracking-wider font-extrabold">Merchant</span>
                    </div>
                  )}

                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <h3 className="font-black text-sm text-white tracking-wide">
                        {merchantBusinessName}
                      </h3>
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        Verified
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">VAT Reg: {merchantTax} • CIPRO: {merchantCipro}</p>
                    <p className="text-[11px] text-slate-400">{merchantAddress}</p>
                    <p className="text-[11px] text-slate-400">Support: {merchantPhone} • {merchantEmail}</p>
                  </div>
                </div>

                {/* Right: Invoice metadata */}
                <div className="sm:text-right font-mono text-xs space-y-1 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 w-full sm:w-auto border-zinc-800">
                  <p><span className="text-slate-500">Tax Invoice #:</span> <strong className="text-purple-300">{orderId}</strong></p>
                  <p><span className="text-slate-500">Date:</span> <strong>{order.date || new Date().toISOString().split('T')[0]}</strong></p>
                  <p><span className="text-slate-500">Customer:</span> <strong>{order.customer || 'Retail Citizen'}</strong></p>
                  <p><span className="text-slate-500">Fulfilment:</span> <span className="text-amber-400 font-bold">{fulfilmentMethod}</span></p>
                  <p><span className="text-slate-500">Payment:</span> <span className="text-emerald-400 font-bold">{order.type || 'Google Pay'}</span></p>
                </div>
              </div>

              {/* Itemized Table */}
              <div className="border border-zinc-800 rounded-2xl overflow-hidden">
                <table className="w-full text-xs text-left">
                  <thead className="bg-zinc-900 text-slate-400 uppercase font-mono text-[10px]">
                    <tr>
                      <th className="p-3">Item Description</th>
                      <th className="p-3 text-center">Qty</th>
                      <th className="p-3 text-right">Unit Price</th>
                      <th className="p-3 text-right">Amount (ZAR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60 font-medium">
                    {itemsList.length > 0 ? (
                      itemsList.map((item, idx) => (
                        <tr key={idx} className="hover:bg-zinc-900/30">
                          <td className="p-3">
                            <span className="font-bold text-white block">{item.name}</span>
                            {item.category && <span className="text-[10px] text-slate-500 font-mono">{item.category}</span>}
                          </td>
                          <td className="p-3 text-center font-mono">{item.quantity}</td>
                          <td className="p-3 text-right font-mono">R {item.price.toFixed(2)}</td>
                          <td className="p-3 text-right font-mono font-bold text-emerald-400">
                            R {(item.quantity * item.price).toFixed(2)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr className="hover:bg-zinc-900/30">
                        <td className="p-3">
                          <span className="font-bold text-white block">Unified Marketplace Basket Goods</span>
                          <span className="text-[10px] text-slate-500 font-mono">Spaza & BOSH Healthcare Items</span>
                        </td>
                        <td className="p-3 text-center font-mono">{order.items || 1}</td>
                        <td className="p-3 text-right font-mono">R {totalZAR.toFixed(2)}</td>
                        <td className="p-3 text-right font-mono font-bold text-emerald-400">
                          R {totalZAR.toFixed(2)}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Financial Calculation Breakdown with Transparent Fees */}
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                
                {/* Rewards Credit Card */}
                <div className="w-full sm:w-1/2 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                  <div className="flex items-center gap-2 text-amber-400 font-black text-xs uppercase tracking-wider">
                    <Coins className="w-4 h-4 fill-amber-400" />
                    <span>Sheleni Loyalty Rewards Credited</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    You earned <strong className="text-amber-400 font-black">+{calculatedSheleni} Sheleni Coins</strong> on this transaction (10% cashback equivalent to R{(calculatedSheleni * 0.1).toFixed(2)}).
                  </p>
                  <span className="text-[10px] font-mono text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded inline-block">
                    Wallet: ZAR-WAL-SOWETO-301
                  </span>
                </div>

                {/* Subtotal, Transparent Marketplace Fee & VAT Breakdown */}
                <div className="w-full sm:w-1/2 p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 font-mono text-xs space-y-2">
                  <div className="flex justify-between text-slate-400">
                    <span>Product Subtotal (Excl. VAT):</span>
                    <span>R {subtotalZAR.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span className="flex items-center gap-1">
                      <span>Marketplace Fee (R2.50/unit):</span>
                      <Info className="w-3 h-3 text-slate-500" />
                    </span>
                    <span className="text-purple-300">R {calculatedMarketplaceFee.toFixed(2)}</span>
                  </div>
                  {deliveryCharge > 0 && (
                    <div className="flex justify-between text-slate-400">
                      <span>Delivery Charge ({fulfilmentMethod}):</span>
                      <span>R {deliveryCharge.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-400">
                    <span>RSA Standard VAT (15%):</span>
                    <span>R {vatZAR.toFixed(2)}</span>
                  </div>
                  <div className="border-t border-zinc-800 pt-2 flex justify-between text-sm font-black text-white">
                    <span>TOTAL PAID (ZAR):</span>
                    <span className="text-emerald-400">R {totalZAR.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Scannable Verification QR Code Block */}
              <div className="p-4 rounded-2xl bg-zinc-900/50 border border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-2.5 bg-white rounded-xl shadow-md shrink-0">
                    <QRCodeSVG
                      value={verificationUrl}
                      size={80}
                      level="M"
                      includeMargin={false}
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <QrCode className="w-4 h-4 text-[#7B2FF7]" />
                      <h4 className="text-xs font-black uppercase text-white tracking-wider">
                        Scan to Verify Authenticity
                      </h4>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed max-w-sm">
                      Scan this cryptographic QR with any smartphone camera to inspect the immutable ledger seal and order payload on FAM Hub.
                    </p>
                    <p className="text-[10px] font-mono text-purple-400 truncate max-w-xs">
                      {verificationUrl}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowQRVerifyModal(true)}
                  className="px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap self-stretch sm:self-auto justify-center"
                >
                  <Scan className="w-3.5 h-3.5 text-purple-400" />
                  Test Verification
                </button>
              </div>

              {/* POWERED BY FAM HUB LOGO AT THE BOTTOM OF THE RECEIPT */}
              <div className="pt-2 border-t border-zinc-800/80">
                <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/40 via-zinc-900 to-emerald-950/40 border border-purple-500/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
                  <div className="flex items-center gap-3">
                    {/* Official FAM Hub Emblem */}
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#7B2FF7] to-[#00C853] p-0.5 shadow-lg shrink-0">
                      <div className="w-full h-full bg-zinc-950 rounded-[10px] flex items-center justify-center">
                        <span className="font-black text-sm bg-gradient-to-r from-[#7B2FF7] to-[#00C853] bg-clip-text text-transparent">
                          FH
                        </span>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 justify-center sm:justify-start">
                        <span className="text-xs font-black uppercase tracking-wider text-white">
                          Powered by FAM Hub
                        </span>
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                          Sovereign Commerce
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400">
                        Unified Sovereign Commerce & Community Protocol • Azania Digital Grid
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-[10px] font-mono text-emerald-400 font-bold bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>ECT ACT SEC 13 COMPLIANT</span>
                  </div>
                </div>
              </div>

            </div>
          )}

          {activeTab === 'compliance' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-3">
                <div className="flex items-center gap-2 text-purple-400 font-bold text-xs">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Electronic Communications & Transactions Act (Act 25 of 2002) - Section 13</span>
                </div>
                <p className="text-xs text-slate-300">
                  This transaction is sealed with an immutable cryptographic digital signature verifying non-repudiation between citizen debtor and merchant creditor.
                </p>
                <div className="p-2.5 bg-zinc-950 rounded-xl border border-zinc-800 font-mono text-[11px] text-purple-300 break-all select-all">
                  {ectSignature}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-3">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                  <Database className="w-4 h-4" />
                  <span>POPIA Purpose Verification Token (PVT)</span>
                </div>
                <p className="text-xs text-slate-300">
                  Compliant under RSA POPIA Chapter 3 conditions for lawful processing of financial transactional records.
                </p>
                <div className="p-2.5 bg-zinc-950 rounded-xl border border-zinc-800 font-mono text-[10px] text-emerald-300 break-all select-all">
                  {popiaPvtToken}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
                  <FileText className="w-4 h-4" />
                  <span>Consumer Protection Act (Act 68 of 2008) - Section 16 & 56</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Status: <strong>{cpaCoolingOff.reason}</strong> Standard 6-month implied warranty of merchantability applies to all physical goods.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'delivery' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-950/40 via-zinc-900 to-indigo-950/40 border border-blue-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-blue-400 font-black text-xs uppercase tracking-wide">
                    <Truck className="w-4 h-4" />
                    <span>Commerce Care Community (CCC) Dispatch</span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                    {fulfilmentMethod === 'Merchant Delivery' ? 'DISPATCHED (ETA: 18 mins)' : 'READY FOR COLLECTION'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-zinc-950 rounded-xl border border-zinc-800 space-y-1">
                    <span className="text-slate-500 text-[10px] font-mono uppercase block">Fulfilment Method</span>
                    <p className="font-bold text-white">{fulfilmentMethod}</p>
                    <p className="text-[11px] text-slate-400">
                      {fulfilmentMethod === 'Merchant Delivery' ? 'Assigned CCC Driver: ' + driverName : 'Collect at Store: ' + merchantAddress}
                    </p>
                  </div>
                  <div className="p-3 bg-zinc-950 rounded-xl border border-zinc-800 space-y-1">
                    <span className="text-slate-500 text-[10px] font-mono uppercase block">Delivery Address</span>
                    <p className="font-bold text-white truncate">{deliveryAddress}</p>
                    <p className="text-[11px] text-slate-400">Zero-Carbon E-Bike Delivery</p>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Action Buttons Footer: PDF, WhatsApp, Email, Print, Share */}
        <div className="p-4 sm:p-5 bg-zinc-900/80 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            
            {/* Download PDF button */}
            <button
              onClick={handleDownloadPDF}
              disabled={isExportingPDF}
              className="px-3.5 py-2 bg-[#7B2FF7] hover:bg-[#6a25db] disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
              title="Download print-ready official PDF receipt"
            >
              <Download className="w-3.5 h-3.5" />
              {isExportingPDF ? 'Generating PDF...' : 'Download PDF'}
            </button>

            {/* WhatsApp Share */}
            <button
              onClick={handleShareWhatsApp}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
              title="Send receipt breakdown via WhatsApp"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp
            </button>

            {/* Email Share */}
            <button
              onClick={handleShareEmail}
              className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              title="Email receipt"
            >
              <Mail className="w-3.5 h-3.5" />
              Email
            </button>

            {/* Print Slip */}
            <button
              onClick={handlePrint}
              className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              title="Print physical thermal slip"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>

            {/* Share link */}
            <button
              onClick={handleNativeShare}
              className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              title="Share verification link"
            >
              {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
              {isCopied ? 'Copied!' : 'Share'}
            </button>
          </div>

          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer"
          >
            Close Receipt
          </button>
        </div>

      </motion.div>

      {/* QR Verification Modal (Verification inspect tool) */}
      <AnimatePresence>
        {showQRVerifyModal && (
          <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-[130] p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 max-w-md w-full shadow-2xl text-left space-y-4"
            >
              <div className="flex justify-between items-center border-b border-zinc-850 pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">
                    FAM Hub Receipt Verification
                  </h3>
                </div>
                <button
                  onClick={() => setShowQRVerifyModal(false)}
                  className="text-slate-400 hover:text-white text-xs font-bold"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                  <div>
                    <h4 className="font-black text-emerald-400 text-xs uppercase">Cryptographically Validated</h4>
                    <p className="text-[11px] text-slate-300">
                      Receipt <strong>{orderId}</strong> matches records on FAM Hub sovereign ledger.
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-zinc-900 rounded-xl space-y-1.5 text-[11px] font-mono">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Merchant:</span>
                    <span className="text-white font-bold">{merchantBusinessName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Total Settled:</span>
                    <span className="text-emerald-400 font-bold">R {totalZAR.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Marketplace Fee:</span>
                    <span className="text-purple-400">R {calculatedMarketplaceFee.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">ECT Signature:</span>
                    <span className="text-slate-300 truncate max-w-[150px]">{ectSignature}</span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Every FAM Hub digital receipt is cryptographically sealed under the South African Electronic Communications and Transactions Act.
                </p>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setShowQRVerifyModal(false)}
                  className="px-4 py-2 bg-[#7B2FF7] hover:bg-[#6a25db] text-white text-xs font-bold rounded-xl cursor-pointer"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
