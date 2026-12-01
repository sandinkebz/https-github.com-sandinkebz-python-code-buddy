import React, { useState } from 'react';
import { 
  QrCode, Wallet, ShoppingCart, UserCheck, ShieldCheck, 
  ArrowUpRight, ArrowDownLeft, X, CheckCircle2, Copy, Sparkles, RefreshCw
} from 'lucide-react';
import { TabType } from '../CommerceOS/types';
import { QrScanner } from '../Scanner/QrScanner';

export interface QuickTaskBarProps {
  setActiveTab: (tab: TabType) => void;
  isLightMode?: boolean;
  onRewardSheleni?: (amount: number) => void;
  currentRole?: string;
}

export const QuickTaskBar: React.FC<QuickTaskBarProps> = ({
  setActiveTab,
  isLightMode = false,
  onRewardSheleni,
  currentRole = 'merchant'
}) => {
  const [activeModal, setActiveModal] = useState<'none' | 'scan_pay' | 'receive' | 'register_kyc'>('none');
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [kycSuccess, setKycSuccess] = useState(false);
  const [kycForm, setKycForm] = useState({ fullName: '', idOrPassport: '', phone: '', address: 'Soweto, Gauteng' });

  const receiveAddress = 'azania1qp92mx4k8vw8l7823nfj3ks0v9k';

  const handleCopyReceive = () => {
    navigator.clipboard.writeText(receiveAddress);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2500);
  };

  const handleRegisterCitizen = (e: React.FormEvent) => {
    e.preventDefault();
    if (!kycForm.fullName || !kycForm.phone) return;
    setKycSuccess(true);
    if (onRewardSheleni) {
      onRewardSheleni(50); // Welcome bonus for KYC citizen registration
    }
    setTimeout(() => {
      setKycSuccess(false);
      setActiveModal('none');
      setActiveTab('crm');
    }, 1500);
  };

  // 5 Essential 3-Click Common Tasks
  const tasks = [
    {
      id: 'scan_pay',
      label: 'Scan & Pay',
      sublabel: 'QR / NFC Tap',
      icon: QrCode,
      color: 'from-purple-600 to-indigo-600',
      action: () => setActiveModal('scan_pay'),
    },
    {
      id: 'receive',
      label: 'Receive',
      sublabel: 'Sheleni Coins',
      icon: ArrowDownLeft,
      color: 'from-amber-500 to-orange-500',
      action: () => setActiveModal('receive'),
    },
    {
      id: 'pos_checkout',
      label: 'Fast POS',
      sublabel: '1-Tap Register',
      icon: ShoppingCart,
      color: 'from-emerald-600 to-teal-600',
      action: () => setActiveTab('pos'),
    },
    {
      id: 'citizen_kyc',
      label: 'Citizen KYC',
      sublabel: 'POPIA Verified',
      icon: UserCheck,
      color: 'from-blue-600 to-cyan-600',
      action: () => setActiveModal('register_kyc'),
    },
    {
      id: 'control_tower',
      label: 'Audit Tower',
      sublabel: 'P Maker Logs',
      icon: ShieldCheck,
      color: 'from-zinc-700 to-slate-800',
      action: () => setActiveTab('security_audit'),
    },
  ];

  return (
    <>
      {/* Horizontal Mobile-Optimized Quick Action Strip */}
      <section
        aria-label="3-Click Common Tasks Action Bar"
        className={`w-full py-2.5 px-3 sm:px-4 rounded-2xl border transition-all ${
          isLightMode
            ? 'bg-white border-slate-200/80 shadow-xs'
            : 'bg-zinc-950/80 border-zinc-850/80 shadow-md backdrop-blur-md'
        }`}
      >
        <div className="flex items-center justify-between mb-2 px-1">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              3-Click Common Tasks
            </h4>
          </div>
          <span className="text-[9px] font-mono font-bold text-[#7B2FF7] bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/20">
            FAST MOBILE ENGINE
          </span>
        </div>

        <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
          {tasks.map((task) => {
            const Icon = task.icon;
            return (
              <button
                key={task.id}
                onClick={task.action}
                aria-label={task.label}
                className={`group flex flex-col items-center justify-center p-2 rounded-xl transition-all cursor-pointer border ${
                  isLightMode
                    ? 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800 hover:shadow-xs'
                    : 'bg-zinc-900/60 hover:bg-zinc-850 border-zinc-800 text-slate-200 hover:border-zinc-700'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg bg-gradient-to-br ${task.color} text-white flex items-center justify-center mb-1 group-hover:scale-105 transition-transform shadow-xs`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-extrabold tracking-tight truncate w-full text-center">
                  {task.label}
                </span>
                <span className="text-[8px] text-slate-400 font-medium truncate w-full text-center hidden xs:inline">
                  {task.sublabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* SCAN & PAY MODAL */}
      {activeModal === 'scan_pay' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
          <div
            className={`w-full max-w-md rounded-3xl p-5 border shadow-2xl relative space-y-4 ${
              isLightMode ? 'bg-white border-slate-200 text-slate-900' : 'bg-zinc-950 border-zinc-800 text-white'
            }`}
          >
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center">
                  <QrCode className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-purple-400">Scan & Pay</h3>
                  <p className="text-[10px] text-slate-400">Azania Instant QR & Sheleni Barcode</p>
                </div>
              </div>
              <button
                onClick={() => setActiveModal('none')}
                className="w-7 h-7 rounded-full bg-zinc-800 hover:bg-zinc-700 text-slate-300 flex items-center justify-center text-xs"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <QrScanner
              prescriptions={[]}
              onScanSuccess={(code) => {
                alert(`Payment recipient recognized: ${code}`);
                setActiveModal('none');
                setActiveTab('wallet');
              }}
              onViewDetails={() => {
                setActiveModal('none');
                setActiveTab('wallet');
              }}
            />
          </div>
        </div>
      )}

      {/* RECEIVE SHELENI MODAL */}
      {activeModal === 'receive' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
          <div
            className={`w-full max-w-sm rounded-3xl p-6 border shadow-2xl space-y-4 text-center ${
              isLightMode ? 'bg-white border-slate-200 text-slate-900' : 'bg-zinc-950 border-zinc-800 text-white'
            }`}
          >
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3 text-left">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold">
                  🪙
                </div>
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-amber-400">Receive Sheleni</h3>
                  <p className="text-[10px] text-slate-400">Cooperative Sovereign Currency</p>
                </div>
              </div>
              <button
                onClick={() => setActiveModal('none')}
                className="w-7 h-7 rounded-full bg-zinc-800 hover:bg-zinc-700 text-slate-300 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* QR Mock code */}
            <div className="p-4 bg-white rounded-2xl inline-block shadow-inner">
              <div className="w-44 h-44 bg-zinc-950 rounded-xl flex flex-col items-center justify-center text-amber-400 p-2 text-center">
                <Sparkles className="w-10 h-10 mb-2 animate-pulse" />
                <span className="font-mono text-[9px] text-slate-300 break-all px-1">
                  {receiveAddress}
                </span>
                <span className="text-[10px] font-black text-amber-400 mt-2">TAP TO PAY READY</span>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] text-slate-400 font-medium">
                Share your Sovereign Azania address or tap your NFC mobile wallet.
              </p>
              <button
                onClick={handleCopyReceive}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                {copiedAddress ? <CheckCircle2 className="w-4 h-4 text-slate-950" /> : <Copy className="w-4 h-4" />}
                <span>{copiedAddress ? 'Address Copied!' : 'Copy Sovereign Address'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CITIZEN KYC MODAL */}
      {activeModal === 'register_kyc' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
          <div
            className={`w-full max-w-md rounded-3xl p-6 border shadow-2xl space-y-4 ${
              isLightMode ? 'bg-white border-slate-200 text-slate-900' : 'bg-zinc-950 border-zinc-800 text-white'
            }`}
          >
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-blue-400">Citizen Registration</h3>
                  <p className="text-[10px] text-slate-400">POPIA Section 19 Lawful Consent</p>
                </div>
              </div>
              <button
                onClick={() => setActiveModal('none')}
                className="w-7 h-7 rounded-full bg-zinc-800 hover:bg-zinc-700 text-slate-300 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {kycSuccess ? (
              <div className="p-6 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto animate-bounce" />
                <h4 className="font-black text-sm text-emerald-400">Citizen Registered!</h4>
                <p className="text-xs text-slate-400">Credited +50 Sheleni Welcome Coins to Sovereign Vault.</p>
              </div>
            ) : (
              <form onSubmit={handleRegisterCitizen} className="space-y-3 text-left">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 block mb-1">Full Legal Name</label>
                  <input
                    type="text"
                    required
                    value={kycForm.fullName}
                    onChange={(e) => setKycForm({ ...kycForm, fullName: e.target.value })}
                    placeholder="e.g. Lerato Ndlovu"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 block mb-1">Phone Number</label>
                    <input
                      type="tel"
                      required
                      value={kycForm.phone}
                      onChange={(e) => setKycForm({ ...kycForm, phone: e.target.value })}
                      placeholder="+27 82 123 4567"
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 block mb-1">ID / Passport</label>
                    <input
                      type="text"
                      value={kycForm.idOrPassport}
                      onChange={(e) => setKycForm({ ...kycForm, idOrPassport: e.target.value })}
                      placeholder="9502120000084"
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[10px] text-blue-200">
                  🔒 Explicit POPIA consent captured for cooperative loyalty accounting and zero-knowledge identity issuance.
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs shadow-md transition-all cursor-pointer"
                >
                  Verify & Enroll Citizen (+50 Sheleni)
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
};
