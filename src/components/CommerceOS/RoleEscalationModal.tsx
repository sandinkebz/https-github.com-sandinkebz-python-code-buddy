import React, { useState } from 'react';
import { 
  ShieldAlert, Send, CheckCircle2, ArrowRight, Sparkles, 
  User, Mail, Building, FileText, AlertCircle, X, ExternalLink, Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { RoleType } from './types';
import { roleEscalationService, RoleEscalationRequest } from '../../services/roleEscalationService';

interface RoleEscalationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRole: RoleType;
  isLightMode: boolean;
  onSuccess?: (request: RoleEscalationRequest) => void;
  onRequestAdminReviewOpen?: () => void;
}

export const RoleEscalationModal: React.FC<RoleEscalationModalProps> = ({
  isOpen,
  onClose,
  currentRole,
  isLightMode,
  onSuccess,
  onRequestAdminReviewOpen,
}) => {
  const [userName, setUserName] = useState(
    currentRole === 'customer' ? 'Amatha Nkosi' : currentRole === 'cashier' ? 'Nomsa Khumalo' : 'Sipho Dlamini'
  );
  const [userEmail, setUserEmail] = useState(
    currentRole === 'customer' ? 'amatha.nkosi@gmail.com' : currentRole === 'cashier' ? 'nomsa.khumalo@azania.com' : 'sipho.dlamini@azania-logistics.co.za'
  );
  const [department, setDepartment] = useState('Soweto Retail Hub - Store Operations');
  const [requestedRole, setRequestedRole] = useState<RoleType>('manager');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState<RoleEscalationRequest | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const roleDescriptions: Record<RoleType, { title: string; desc: string }> = {
    admin: { title: 'Super Admin', desc: 'Full ecosystem privilege, POPIA compliance logs, system settings, and user role overrides.' },
    merchant: { title: 'Owner / Merchant', desc: 'Store catalogs, inventory, PayFast & Sheleni ledger settlements, merchant SEO bio.' },
    merchant_owner: { title: 'Merchant Owner', desc: 'Full business ownership, inventory management, staff delegation, and settlement.' },
    merchant_staff: { title: 'Merchant Staff', desc: 'POS register, barcode scanning, order packaging, and stock count.' },
    manager: { title: 'Store Manager', desc: 'Shift supervision, inventory adjustments, purchase orders, refunds, and POS terminal overrides.' },
    inventory: { title: 'Stock Manager', desc: 'Supplier POs, wholesale intake, barcode scanning, and stock level tracking.' },
    cashier: { title: 'POS Cashier', desc: 'Daily point-of-sale operations, barcode scanning, and receipt printing.' },
    driver: { title: 'CCC Logistics Driver', desc: 'Township logistics deliveries, dispatch route tracking, and proof-of-delivery.' },
    customer: { title: 'Ecosystem Citizen', desc: 'Standard customer access for FAM HUB shopping, bookings, and digital wallet.' },
    public_visitor: { title: 'Public Visitor', desc: 'Public storefront exploration, catalog search, and retail browsing.' },
    famhub_admin: { title: 'FAM Hub Super Admin', desc: 'Network governance, merchant approvals, dispute settlement, and sovereign ledger.' },
  };

  const handleQuickReason = (text: string) => {
    setReason(text);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setErrorMsg('Please enter a business justification for this escalation request.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const result = await roleEscalationService.submitRequest({
        userName,
        userEmail,
        currentRole,
        requestedRole,
        reason,
        department,
      });

      if (result.success) {
        setSubmittedRequest(result.request);
        if (onSuccess) {
          onSuccess(result.request);
        }
      } else {
        setErrorMsg('Failed to submit role escalation request. Please try again.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred while submitting.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedRequest(null);
    setReason('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className={`relative w-full max-w-2xl rounded-3xl border shadow-2xl overflow-hidden my-8 ${
          isLightMode 
            ? 'bg-white border-slate-200 text-slate-900' 
            : 'bg-zinc-950 border-zinc-800 text-slate-100'
        }`}
      >
        {/* Header with gradient banner */}
        <div className="bg-gradient-to-r from-purple-700 via-indigo-700 to-emerald-600 p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-full bg-black/20 hover:bg-black/40 text-white/80 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-white/20 border border-white/30">
              POPIA • Privileged Identity
            </span>
            <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-200">
              <Zap className="w-3 h-3 fill-current" />
              Firebase Functions Automated Alert
            </span>
          </div>

          <h2 className="text-xl font-black tracking-tight flex items-center gap-2.5">
            <ShieldAlert className="w-6 h-6 text-amber-300" />
            <span>Request Privileged Role Escalation</span>
          </h2>
          <p className="text-xs text-white/80 mt-1 max-w-lg">
            Submit a formal request for elevated privileges. A Firebase Cloud Function trigger immediately dispatches an urgent email notification to administrators for review.
          </p>
        </div>

        {/* Content Body */}
        <div className="p-6">
          {submittedRequest ? (
            /* Success confirmation screen */
            <div className="text-center py-6 space-y-5">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div>
                <h3 className="text-lg font-black tracking-tight">
                  Escalation Request Dispatched to Administrators!
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Request Reference: <span className="font-mono font-bold text-[#7B2FF7]">{submittedRequest.requestId}</span>
                </p>
              </div>

              {/* Notification Details Banner */}
              <div className={`p-4 rounded-2xl border text-left text-xs space-y-2 ${
                isLightMode ? 'bg-purple-50/70 border-purple-200' : 'bg-purple-950/30 border-purple-800/40'
              }`}>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-purple-400 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5" />
                    Firebase Function Trigger Status
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase">
                    Delivered
                  </span>
                </div>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  Cloud Function <code className="text-purple-300 font-mono">onRoleEscalationCreated</code> was triggered for document <code className="text-purple-300 font-mono">role_escalation_requests/{submittedRequest.requestId}</code>. An administrative email was dispatched to <strong className="text-white">sandinkebz@gmail.com</strong>.
                </p>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-purple-500/20 text-[11px]">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Current Role</span>
                    <span className="font-bold uppercase text-slate-300">{submittedRequest.currentRole}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Target Requested Role</span>
                    <span className="font-extrabold uppercase text-[#7B2FF7]">⚡ {submittedRequest.requestedRole}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  onClick={handleReset}
                  className="px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  Close
                </button>
                {onRequestAdminReviewOpen && (
                  <button
                    onClick={() => {
                      handleReset();
                      onRequestAdminReviewOpen();
                    }}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black text-xs transition-all shadow-md flex items-center gap-2 cursor-pointer"
                  >
                    <span>Open Admin Review Cockpit</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Input Form */
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* User Meta Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                    <User className="w-3 h-3 text-purple-400" />
                    Applicant Name
                  </label>
                  <input
                    type="text"
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    required
                    className={`w-full px-3 py-2 rounded-xl text-xs font-bold border focus:outline-none focus:border-[#7B2FF7] ${
                      isLightMode ? 'bg-slate-50 border-slate-200' : 'bg-zinc-900 border-zinc-800 text-white'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                    <Mail className="w-3 h-3 text-emerald-400" />
                    Applicant Email
                  </label>
                  <input
                    type="email"
                    value={userEmail}
                    onChange={(e) => setUserEmail(e.target.value)}
                    required
                    className={`w-full px-3 py-2 rounded-xl text-xs font-bold border focus:outline-none focus:border-[#7B2FF7] ${
                      isLightMode ? 'bg-slate-50 border-slate-200' : 'bg-zinc-900 border-zinc-800 text-white'
                    }`}
                  />
                </div>
              </div>

              {/* Department / Branch */}
              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                  <Building className="w-3 h-3 text-blue-400" />
                  Department / Store Branch
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. Soweto Retail Hub - Floor 1"
                  className={`w-full px-3 py-2 rounded-xl text-xs font-bold border focus:outline-none focus:border-[#7B2FF7] ${
                    isLightMode ? 'bg-slate-50 border-slate-200' : 'bg-zinc-900 border-zinc-800 text-white'
                  }`}
                />
              </div>

              {/* Current Role vs Requested Role */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-3 rounded-2xl bg-zinc-900/40 border border-zinc-800">
                <div>
                  <span className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                    Current Assigned Role
                  </span>
                  <div className="px-3 py-2 rounded-xl bg-zinc-800/80 border border-zinc-700 text-xs font-black uppercase text-slate-300">
                    {currentRole}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-purple-400 mb-1">
                    Target Requested Role
                  </label>
                  <select
                    value={requestedRole}
                    onChange={(e) => setRequestedRole(e.target.value as RoleType)}
                    className="w-full px-3 py-2 rounded-xl bg-purple-950/50 border border-purple-500/40 text-xs font-black uppercase text-purple-200 focus:outline-none cursor-pointer"
                  >
                    <option value="admin">⚡ Super Admin</option>
                    <option value="merchant">🛍️ Owner / Merchant</option>
                    <option value="manager">🛡️ Store Manager</option>
                    <option value="inventory">📦 Stock Manager</option>
                    <option value="driver">🚚 CCC Logistics Driver</option>
                    <option value="cashier">🏷️ POS Cashier</option>
                  </select>
                </div>

                <div className="col-span-full">
                  <p className="text-[11px] text-slate-400 italic">
                    Capability: {roleDescriptions[requestedRole]?.desc}
                  </p>
                </div>
              </div>

              {/* Justification Textarea */}
              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <FileText className="w-3 h-3 text-amber-400" />
                    Business Justification & Operational Reason
                  </span>
                  <span className="text-[10px] text-slate-500 font-normal">Included in admin email</span>
                </label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                  placeholder="Explain why your responsibilities require this role escalation (e.g. shift promotion, supervisor inventory approvals, clinic director credential)..."
                  className={`w-full px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:border-[#7B2FF7] ${
                    isLightMode ? 'bg-slate-50 border-slate-200' : 'bg-zinc-900 border-zinc-800 text-white'
                  }`}
                />

                {/* Quick reason suggestions */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <span className="text-[10px] text-slate-500 mr-1 self-center">Quick templates:</span>
                  <button
                    type="button"
                    onClick={() => handleQuickReason("Promoted to Shift Supervisor: need authorization to handle cash float overrides and supplier goods intake.")}
                    className="px-2 py-0.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[10px] text-slate-300 transition-colors"
                  >
                    Shift Supervisor
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickReason("Store Owner Registration: Need access to configure merchant payout bank accounts and marketplace listings.")}
                    className="px-2 py-0.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[10px] text-slate-300 transition-colors"
                  >
                    Merchant Owner
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickReason("Clinical Director Onboarding: Appointed to oversee doctor e-prescriptions and medical claims review.")}
                    className="px-2 py-0.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[10px] text-slate-300 transition-colors"
                  >
                    Clinical Director
                  </button>
                </div>
              </div>

              {/* Automated Firebase Cloud Function Notice */}
              <div className={`p-3.5 rounded-2xl border text-xs flex items-start gap-3 ${
                isLightMode ? 'bg-amber-50/70 border-amber-200 text-amber-900' : 'bg-amber-950/20 border-amber-800/40 text-amber-200'
              }`}>
                <Sparkles className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                <div>
                  <h5 className="font-extrabold text-[11px] uppercase tracking-wider">Automated Firebase Function Trigger</h5>
                  <p className="text-[10.5px] opacity-80 mt-0.5">
                    Upon submission, Cloud Function <code className="font-mono font-bold">onRoleEscalationCreated</code> will immediately compose and dispatch an alert email to <strong className="underline">sandinkebz@gmail.com</strong> with direct review buttons.
                  </p>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black text-xs transition-all shadow-lg shadow-purple-600/30 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Triggering Firebase Function...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit & Trigger Email Alert</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
};
