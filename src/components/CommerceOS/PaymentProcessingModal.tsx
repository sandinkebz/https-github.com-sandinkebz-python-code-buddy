import React, { useState } from 'react';
import { 
  X, CheckCircle2, AlertCircle, RefreshCw, QrCode, Smartphone, 
  CreditCard, ShieldCheck, ArrowRight, Copy, Check, ExternalLink,
  Receipt, Sparkles, Building2, ChevronRight, Zap, Coins
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  PaymentRail, 
  UnifiedCheckoutRequest, 
  UnifiedCheckoutResult, 
  PaymentGatewayService 
} from '../../services/payments/paymentGatewayService';
import { TymeBankPaymentResponse } from '../../services/payments/tymeBankService';
import { IKhokhaPaymentResponse } from '../../services/payments/iKhokhaService';

interface PaymentProcessingModalProps {
  isOpen: boolean;
  onClose: () => void;
  amount: number;
  orderId?: string;
  items: Array<{ name: string; quantity: number; price: number }>;
  customerName?: string;
  customerPhone?: string;
  isLightMode?: boolean;
  onPaymentComplete: (result: UnifiedCheckoutResult) => void;
}

export const PaymentProcessingModal: React.FC<PaymentProcessingModalProps> = ({
  isOpen,
  onClose,
  amount,
  orderId = `ORD-${Date.now().toString().slice(-4)}`,
  items,
  customerName = 'Walk-in Retail Citizen',
  customerPhone,
  isLightMode = false,
  onPaymentComplete
}) => {
  const [selectedRail, setSelectedRail] = useState<PaymentRail>('google_pay');
  const [tymeSubtype, setTymeSubtype] = useState<'voucher' | 'eft'>('voucher');
  const [ikhokhaSubtype, setIkhokhaSubtype] = useState<'tap' | 'card'>('tap');
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [step, setStep] = useState<'select' | 'authorizing' | 'success' | 'error'>('select');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [checkoutResult, setCheckoutResult] = useState<UnifiedCheckoutResult | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  if (!isOpen) return null;

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleStartPayment = async () => {
    setIsProcessing(true);
    setErrorMessage(null);
    setStep('authorizing');

    try {
      let finalRail: PaymentRail = selectedRail;
      if (selectedRail.startsWith('tymebank')) {
        finalRail = tymeSubtype === 'voucher' ? 'tymebank_voucher' : 'tymebank_eft';
      } else if (selectedRail.startsWith('ikhokha')) {
        finalRail = ikhokhaSubtype === 'tap' ? 'ikhokha_tap' : 'ikhokha_card';
      }

      const req: UnifiedCheckoutRequest = {
        orderId,
        amount,
        customerName,
        customerPhone,
        items,
        rail: finalRail
      };

      const result = await PaymentGatewayService.processCheckout(req);

      if (result.success) {
        setCheckoutResult(result);
        setStep('success');
        onPaymentComplete(result);
      } else {
        throw new Error(result.message || 'Payment processing failed');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Transaction could not be completed.');
      setStep('error');
    } finally {
      setIsProcessing(false);
    }
  };

  const resetFlow = () => {
    setStep('select');
    setCheckoutResult(null);
    setErrorMessage(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div 
        className={`w-full max-w-lg rounded-3xl overflow-hidden border shadow-2xl flex flex-col transition-all duration-300 max-h-[92vh] ${
          isLightMode 
            ? 'bg-white border-zinc-200 text-zinc-900' 
            : 'bg-zinc-950 border-zinc-800 text-white'
        }`}
      >
        {/* Modal Header */}
        <div className={`p-5 flex items-center justify-between border-b ${
          isLightMode ? 'border-zinc-200 bg-zinc-50' : 'border-zinc-850 bg-zinc-900/60'
        }`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-emerald-500 flex items-center justify-center text-zinc-950 shadow-md">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black tracking-wide uppercase">
                {step === 'success' ? 'Payment Confirmed' : 'Unified Payment Rail'}
              </h3>
              <p className={`text-[11px] font-mono ${isLightMode ? 'text-zinc-500' : 'text-slate-400'}`}>
                Ref: {orderId} • {items.reduce((s, i) => s + i.quantity, 0)} Items
              </p>
            </div>
          </div>

          <button 
            onClick={onClose}
            className={`p-2 rounded-xl transition-all ${
              isLightMode ? 'hover:bg-zinc-200 text-zinc-500' : 'hover:bg-zinc-800 text-slate-400'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Order Summary Pill */}
          <div className={`p-4 rounded-2xl border flex items-center justify-between ${
            isLightMode 
              ? 'bg-amber-50/60 border-amber-200/80 text-zinc-900' 
              : 'bg-gradient-to-r from-amber-500/10 via-zinc-900 to-emerald-500/10 border-amber-500/20 text-white'
          }`}>
            <div>
              <span className={`text-[10px] font-mono uppercase tracking-wider ${isLightMode ? 'text-amber-800' : 'text-amber-400'}`}>
                Amount to Settle
              </span>
              <h2 className="text-2xl font-black tracking-tight text-emerald-500">
                R {amount.toFixed(2)} <span className="text-xs font-mono text-slate-400 font-normal">ZAR</span>
              </h2>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                <Sparkles className="w-3 h-3" /> +{Math.floor(amount * 0.1)} Sheleni
              </span>
              <p className={`text-[10px] font-mono mt-1 ${isLightMode ? 'text-zinc-500' : 'text-slate-400'}`}>
                POPIA & ECT S13 Compliant
              </p>
            </div>
          </div>

          {/* STEP 1: SELECT PAYMENT METHOD */}
          {step === 'select' && (
            <div className="space-y-4">
              <label className={`text-xs font-bold uppercase tracking-wider block ${
                isLightMode ? 'text-zinc-600' : 'text-slate-400'
              }`}>
                Choose Payment Rail
              </label>

              {/* Provider 1: Google Pay */}
              <div 
                onClick={() => setSelectedRail('google_pay')}
                className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                  selectedRail === 'google_pay'
                    ? 'border-blue-500 bg-blue-500/10 ring-1 ring-blue-500/50'
                    : isLightMode 
                      ? 'border-zinc-200 bg-zinc-50 hover:border-zinc-300' 
                      : 'border-zinc-850 bg-zinc-900/40 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center text-zinc-900 shadow-sm border border-zinc-200">
                      <span className="font-black text-sm">GPay</span>
                    </div>
                    <div>
                      <h4 className="text-xs font-extrabold flex items-center gap-2">
                        Google Pay
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 font-mono font-normal">
                          Fast Biometric
                        </span>
                      </h4>
                      <p className={`text-[11px] ${isLightMode ? 'text-zinc-500' : 'text-slate-400'}`}>
                        NFC Contactless or Saved Visa/Mastercard Hardware Passkey
                      </p>
                    </div>
                  </div>
                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                    selectedRail === 'google_pay' ? 'border-blue-500 bg-blue-500 text-white' : 'border-zinc-600'
                  }`}>
                    {selectedRail === 'google_pay' && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>
              </div>

              {/* Provider 2: TymeBank (Voucher / PayCode & Instant EFT) */}
              <div 
                onClick={() => setSelectedRail('tymebank_voucher')}
                className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                  selectedRail.startsWith('tymebank')
                    ? 'border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/50'
                    : isLightMode 
                      ? 'border-zinc-200 bg-zinc-50 hover:border-zinc-300' 
                      : 'border-zinc-850 bg-zinc-900/40 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-600 to-yellow-500 flex items-center justify-center text-zinc-950 font-black text-xs shadow-sm">
                      TYME
                    </div>
                    <div>
                      <h4 className="text-xs font-extrabold flex items-center gap-2">
                        TymeBank
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 font-mono font-normal">
                          SA Retail & Digital
                        </span>
                      </h4>
                      <p className={`text-[11px] ${isLightMode ? 'text-zinc-500' : 'text-slate-400'}`}>
                        PayCode 10-digit voucher or TymePay Instant EFT
                      </p>
                    </div>
                  </div>
                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                    selectedRail.startsWith('tymebank') ? 'border-amber-500 bg-amber-500 text-zinc-950' : 'border-zinc-600'
                  }`}>
                    {selectedRail.startsWith('tymebank') && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>

                {selectedRail.startsWith('tymebank') && (
                  <div className="pt-2 border-t border-amber-500/20 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setTymeSubtype('voucher'); }}
                      className={`py-2 px-3 rounded-xl text-[11px] font-bold border transition-all ${
                        tymeSubtype === 'voucher'
                          ? 'bg-amber-500 text-zinc-950 border-amber-400 shadow'
                          : isLightMode ? 'bg-zinc-100 text-zinc-700 border-zinc-200' : 'bg-zinc-950 text-slate-300 border-zinc-800'
                      }`}
                    >
                      🎟️ 10-Digit Voucher (Boxer/PnP)
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setTymeSubtype('eft'); }}
                      className={`py-2 px-3 rounded-xl text-[11px] font-bold border transition-all ${
                        tymeSubtype === 'eft'
                          ? 'bg-amber-500 text-zinc-950 border-amber-400 shadow'
                          : isLightMode ? 'bg-zinc-100 text-zinc-700 border-zinc-200' : 'bg-zinc-950 text-slate-300 border-zinc-800'
                      }`}
                    >
                      ⚡ TymePay Instant EFT
                    </button>
                  </div>
                )}
              </div>

              {/* Provider 3: iKhokha (Smart Tap / mPOS Card Machine) */}
              <div 
                onClick={() => setSelectedRail('ikhokha_tap')}
                className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                  selectedRail.startsWith('ikhokha')
                    ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/50'
                    : isLightMode 
                      ? 'border-zinc-200 bg-zinc-50 hover:border-zinc-300' 
                      : 'border-zinc-850 bg-zinc-900/40 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-500 flex items-center justify-center text-white font-black text-xs shadow-sm">
                      IK
                    </div>
                    <div>
                      <h4 className="text-xs font-extrabold flex items-center gap-2">
                        iKhokha
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono font-normal">
                          Smart Tap & mPOS
                        </span>
                      </h4>
                      <p className={`text-[11px] ${isLightMode ? 'text-zinc-500' : 'text-slate-400'}`}>
                        Tap on Phone, Mover/Flyer Card Terminal, & Payment Link
                      </p>
                    </div>
                  </div>
                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                    selectedRail.startsWith('ikhokha') ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-zinc-600'
                  }`}>
                    {selectedRail.startsWith('ikhokha') && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>

                {selectedRail.startsWith('ikhokha') && (
                  <div className="pt-2 border-t border-emerald-500/20 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setIkhokhaSubtype('tap'); }}
                      className={`py-2 px-3 rounded-xl text-[11px] font-bold border transition-all ${
                        ikhokhaSubtype === 'tap'
                          ? 'bg-emerald-500 text-white border-emerald-400 shadow'
                          : isLightMode ? 'bg-zinc-100 text-zinc-700 border-zinc-200' : 'bg-zinc-950 text-slate-300 border-zinc-800'
                      }`}
                    >
                      📲 Smart Tap on Phone
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setIkhokhaSubtype('card'); }}
                      className={`py-2 px-3 rounded-xl text-[11px] font-bold border transition-all ${
                        ikhokhaSubtype === 'card'
                          ? 'bg-emerald-500 text-white border-emerald-400 shadow'
                          : isLightMode ? 'bg-zinc-100 text-zinc-700 border-zinc-200' : 'bg-zinc-950 text-slate-300 border-zinc-800'
                      }`}
                    >
                      💳 iKhokha Card Machine
                    </button>
                  </div>
                )}
              </div>

              {/* Other Options: Cash & Sovereign Wallet */}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedRail('cash')}
                  className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 transition-all ${
                    selectedRail === 'cash'
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : isLightMode ? 'border-zinc-200 bg-zinc-50' : 'border-zinc-850 bg-zinc-900/30'
                  }`}
                >
                  <span className="text-xl">💵</span>
                  <div>
                    <h5 className="text-[11px] font-extrabold">Cash Tender</h5>
                    <p className="text-[9px] text-slate-400">Direct till settlement</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedRail('sovereign_wallet')}
                  className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 transition-all ${
                    selectedRail === 'sovereign_wallet'
                      ? 'border-purple-500 bg-purple-500/10'
                      : isLightMode ? 'border-zinc-200 bg-zinc-50' : 'border-zinc-850 bg-zinc-900/30'
                  }`}
                >
                  <Coins className="w-5 h-5 text-purple-400" />
                  <div>
                    <h5 className="text-[11px] font-extrabold text-purple-400">Sovereign Wallet</h5>
                    <p className="text-[9px] text-slate-400">Sheleni & Digital Rand</p>
                  </div>
                </button>
              </div>

              {/* Action Button */}
              <button
                onClick={handleStartPayment}
                disabled={isProcessing}
                className="w-full mt-4 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-emerald-500 to-teal-500 hover:opacity-95 text-zinc-950 font-black text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>Authorize & Pay R {amount.toFixed(2)}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* STEP 2: AUTHORIZING / SCANNING */}
          {step === 'authorizing' && (
            <div className="py-8 flex flex-col items-center justify-center text-center space-y-4">
              <div className="w-20 h-20 rounded-full border-4 border-amber-500/30 border-t-amber-500 flex items-center justify-center animate-spin">
                <RefreshCw className="w-8 h-8 text-amber-500 animate-spin" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-black uppercase tracking-wide">
                  Connecting to {selectedRail.includes('tymebank') ? 'TymeBank' : selectedRail.includes('ikhokha') ? 'iKhokha' : selectedRail === 'google_pay' ? 'Google Pay' : 'Payment Rail'}
                </h4>
                <p className={`text-xs ${isLightMode ? 'text-zinc-500' : 'text-slate-400'}`}>
                  Dispatching secure cryptographic token and generating payment payload...
                </p>
              </div>
            </div>
          )}

          {/* STEP 3: SUCCESS & VOUCHER / RECEIPT PRESENTATION */}
          {step === 'success' && checkoutResult && (
            <div className="space-y-5 animate-slide-up">
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center text-white shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-emerald-400 uppercase">Transaction Authorized</h4>
                  <p className="text-[11px] text-slate-300 font-mono">
                    Receipt: {checkoutResult.receiptNumber} • Status: {checkoutResult.status}
                  </p>
                </div>
              </div>

              {/* TymeBank Voucher Presentation */}
              {checkoutResult.tymebankDetails?.voucherCode && (
                <div className={`p-4 rounded-2xl border space-y-3 ${
                  isLightMode ? 'bg-amber-50 border-amber-300' : 'bg-amber-950/30 border-amber-500/40'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider">
                      TymeBank 10-Digit PayCode Voucher
                    </span>
                    <span className="text-[9px] font-mono text-slate-400">Valid for 48 Hours</span>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-950 border border-amber-500/30">
                    <span className="text-lg font-black font-mono tracking-widest text-amber-300">
                      {checkoutResult.tymebankDetails.voucherCode}
                    </span>
                    <button
                      onClick={() => handleCopy(checkoutResult.tymebankDetails?.voucherCode || '')}
                      className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-bold flex items-center gap-1 text-white"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-400">
                    Present this voucher at any <strong className="text-white">Boxer Superstores</strong>, <strong className="text-white">Pick n Pay</strong> till, or <strong className="text-white">TymeBank Kiosk</strong>.
                  </p>

                  {checkoutResult.tymebankDetails.qrPayload && (
                    <div className="flex justify-center p-3 bg-white rounded-xl w-36 mx-auto shadow-inner">
                      <QRCodeSVG value={checkoutResult.tymebankDetails.qrPayload} size={120} />
                    </div>
                  )}
                </div>
              )}

              {/* iKhokha Smart Tap / Card Machine Presentation */}
              {checkoutResult.ikhokhaDetails && (
                <div className={`p-4 rounded-2xl border space-y-3 ${
                  isLightMode ? 'bg-emerald-50 border-emerald-300' : 'bg-emerald-950/30 border-emerald-500/40'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-emerald-400 tracking-wider">
                      iKhokha Terminal Link
                    </span>
                    <span className="text-[9px] font-mono text-emerald-400">
                      Auth: {checkoutResult.ikhokhaDetails.authCode || 'ONLINE'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300">
                    {checkoutResult.ikhokhaDetails.terminalPrompt || 'Transaction settled on iKhokha payment rail.'}
                  </p>

                  {checkoutResult.ikhokhaDetails.qrPayload && (
                    <div className="flex justify-center p-3 bg-white rounded-xl w-36 mx-auto shadow-inner">
                      <QRCodeSVG value={checkoutResult.ikhokhaDetails.qrPayload} size={120} />
                    </div>
                  )}

                  {checkoutResult.ikhokhaDetails.checkoutUrl && (
                    <a
                      href={checkoutResult.ikhokhaDetails.checkoutUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs"
                    >
                      <span>Open iKhokha Payment Portal</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}

              {/* Sheleni Reward Pill */}
              {checkoutResult.rewardSheleniPoints && checkoutResult.rewardSheleniPoints > 0 && (
                <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-purple-300">
                    <Coins className="w-4 h-4 text-purple-400" />
                    <span>Loyalty Rewards Credited</span>
                  </div>
                  <span className="font-black text-purple-400">
                    +{checkoutResult.rewardSheleniPoints} Sheleni Coins
                  </span>
                </div>
              )}

              <button
                onClick={onClose}
                className="w-full py-3 px-4 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs uppercase tracking-wider transition-all"
              >
                Close & Return to POS
              </button>
            </div>
          )}

          {/* STEP 4: ERROR & RETRY */}
          {step === 'error' && (
            <div className="py-6 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto text-red-400">
                <AlertCircle className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-black text-red-400 uppercase">Payment Incomplete</h4>
                <p className="text-xs text-slate-400">{errorMessage || 'An error occurred during payment dispatch.'}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={resetFlow}
                  className="flex-1 py-3 px-4 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs"
                >
                  Change Rail
                </button>
                <button
                  onClick={handleStartPayment}
                  className="flex-1 py-3 px-4 rounded-2xl bg-amber-500 hover:bg-amber-600 text-zinc-950 font-black text-xs"
                >
                  Retry Payment
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className={`p-4 text-center border-t text-[10px] font-mono ${
          isLightMode ? 'border-zinc-200 bg-zinc-50 text-zinc-500' : 'border-zinc-850 bg-zinc-900/60 text-slate-500'
        }`}>
          Azania DG x FAM Hub • TymeBank • iKhokha • Google Pay Multi-Rail Gateway
        </div>
      </div>
    </div>
  );
};
