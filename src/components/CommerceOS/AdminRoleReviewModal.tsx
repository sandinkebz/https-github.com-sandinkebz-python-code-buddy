import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, Check, X, Mail, AlertTriangle, Clock, RefreshCw, 
  Send, Eye, Code, ArrowRight, UserCheck, CheckCircle2, XCircle,
  ExternalLink, Sparkles, Terminal, Copy
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { RoleType } from './types';
import { 
  roleEscalationService, 
  RoleEscalationRequest, 
  EmailInboxItem 
} from '../../services/roleEscalationService';

interface AdminRoleReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  isLightMode: boolean;
  onRoleApproved?: (newRole: RoleType) => void;
}

export const AdminRoleReviewModal: React.FC<AdminRoleReviewModalProps> = ({
  isOpen,
  onClose,
  isLightMode,
  onRoleApproved,
}) => {
  const [activeTab, setActiveTab] = useState<'pending' | 'all' | 'emails' | 'function_code'>('pending');
  const [requests, setRequests] = useState<RoleEscalationRequest[]>([]);
  const [emails, setEmails] = useState<EmailInboxItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState<EmailInboxItem | null>(null);
  const [reviewNotes, setReviewNotes] = useState<{ [key: string]: string }>({});
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);
  const [testEmailLoading, setTestEmailLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [reqData, emailData] = await Promise.all([
        roleEscalationService.fetchRequests(),
        roleEscalationService.fetchEmailInbox(),
      ]);
      setRequests(reqData);
      setEmails(emailData);
    } catch (err) {
      console.error('Error loading role escalation review data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const pendingRequests = requests.filter((r) => r.status === 'pending');
  const filteredRequests = activeTab === 'pending' ? pendingRequests : requests;

  const handleReview = async (requestId: string, status: 'approved' | 'rejected', targetRole: RoleType | string) => {
    setProcessingId(requestId);
    try {
      const notes = reviewNotes[requestId] || (status === 'approved' ? 'Approved by Super Administrator' : 'Declined per security protocol');
      const res = await roleEscalationService.reviewRequest({
        requestId,
        status,
        reviewedBy: 'sandinkebz@gmail.com (Super Admin)',
        reviewNotes: notes,
      });

      if (res.success) {
        setActionSuccessMsg(`Request #${requestId} successfully marked as ${status.toUpperCase()}.`);
        if (status === 'approved' && onRoleApproved) {
          onRoleApproved(targetRole as RoleType);
        }
        await loadData();
        setTimeout(() => setActionSuccessMsg(null), 4000);
      }
    } catch (err) {
      console.error('Review error:', err);
    } finally {
      setProcessingId(null);
    }
  };

  const handleTestTrigger = async () => {
    setTestEmailLoading(true);
    try {
      const res = await roleEscalationService.testTrigger('sandinkebz@gmail.com', 'manager');
      if (res.success) {
        setActionSuccessMsg('Firebase Function test email dispatched successfully to sandinkebz@gmail.com!');
        await loadData();
        setActiveTab('emails');
        setTimeout(() => setActionSuccessMsg(null), 5000);
      }
    } catch (err) {
      console.error('Test trigger error:', err);
    } finally {
      setTestEmailLoading(false);
    }
  };

  const copyCloudFunctionSnippet = () => {
    const code = `// Deploy Firebase Cloud Functions:
cd functions && npm run build
firebase deploy --only functions:onRoleEscalationCreated`;
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className={`relative w-full max-w-4xl rounded-3xl border shadow-2xl overflow-hidden my-6 max-h-[90vh] flex flex-col ${
          isLightMode ? 'bg-white border-slate-200 text-slate-900' : 'bg-zinc-950 border-zinc-800 text-slate-100'
        }`}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-zinc-900 via-purple-950 to-zinc-900 p-6 border-b border-zinc-800 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center text-purple-400">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black tracking-tight text-white">
                    Administrator Review Cockpit
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    POPIA • RBAC
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Authorize privileged role escalations and audit Firebase Cloud Function email triggers
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleTestTrigger}
                disabled={testEmailLoading}
                className="px-3 py-1.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 text-purple-300 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                title="Send a sample email to sandinkebz@gmail.com"
              >
                {testEmailLoading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                )}
                <span>Test Email Trigger</span>
              </button>

              <button
                onClick={loadData}
                className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-slate-300 transition-colors cursor-pointer"
                title="Refresh requests"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </button>

              <button
                onClick={onClose}
                className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 mt-5 border-t border-zinc-800/80 pt-4">
            <button
              onClick={() => setActiveTab('pending')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'pending'
                  ? 'bg-[#7B2FF7] text-white shadow-md shadow-purple-600/30'
                  : 'bg-zinc-900/60 text-slate-400 hover:text-white'
              }`}
            >
              <span>Pending Review</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                pendingRequests.length > 0 ? 'bg-amber-400 text-black' : 'bg-zinc-800 text-slate-400'
              }`}>
                {pendingRequests.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('all')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-[#7B2FF7] text-white shadow-md shadow-purple-600/30'
                  : 'bg-zinc-900/60 text-slate-400 hover:text-white'
              }`}
            >
              <span>All Requests</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-zinc-800 text-slate-400">
                {requests.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('emails')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'emails'
                  ? 'bg-[#7B2FF7] text-white shadow-md shadow-purple-600/30'
                  : 'bg-zinc-900/60 text-slate-400 hover:text-white'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email Trigger Outbox</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400">
                {emails.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('function_code')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'function_code'
                  ? 'bg-[#7B2FF7] text-white shadow-md shadow-purple-600/30'
                  : 'bg-zinc-900/60 text-slate-400 hover:text-white'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              <span>Cloud Function Code</span>
            </button>
          </div>
        </div>

        {/* Feedback Alert Toast */}
        {actionSuccessMsg && (
          <div className="bg-emerald-500/10 border-b border-emerald-500/20 px-6 py-2.5 text-xs text-emerald-400 font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{actionSuccessMsg}</span>
          </div>
        )}

        {/* Body Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {/* TAB 1 & 2: Requests View */}
          {(activeTab === 'pending' || activeTab === 'all') && (
            <div>
              {filteredRequests.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-zinc-800 rounded-3xl">
                  <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3 opacity-60" />
                  <h4 className="text-sm font-bold text-slate-300">No Escalation Requests Found</h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    {activeTab === 'pending'
                      ? 'All user escalation requests have been reviewed and adjudicated.'
                      : 'No escalation records currently registered in the database.'}
                  </p>
                  <button
                    onClick={handleTestTrigger}
                    className="mt-4 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Create Sample Escalation with Email Alert</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredRequests.map((req) => (
                    <div
                      key={req.requestId}
                      className={`p-5 rounded-2xl border transition-all ${
                        req.status === 'pending'
                          ? 'border-purple-500/40 bg-zinc-900/60'
                          : req.status === 'approved'
                          ? 'border-emerald-500/20 bg-zinc-900/30'
                          : 'border-red-500/20 bg-zinc-900/20'
                      }`}
                    >
                      {/* Top Header info */}
                      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-purple-400">
                              {req.requestId}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                req.status === 'pending'
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                  : req.status === 'approved'
                                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                  : 'bg-red-500/20 text-red-400 border border-red-500/30'
                              }`}
                            >
                              {req.status}
                            </span>
                          </div>
                          <h4 className="text-base font-extrabold text-white mt-1">
                            {req.userName}
                          </h4>
                          <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                            <span>{req.userEmail}</span>
                            {req.department && (
                              <>
                                <span>•</span>
                                <span className="text-slate-500">{req.department}</span>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Role Transition Badges */}
                        <div className="flex items-center gap-2 p-2 rounded-xl bg-black/40 border border-zinc-800">
                          <span className="px-2.5 py-1 rounded-lg bg-zinc-800 text-[11px] font-black uppercase text-slate-300">
                            {req.currentRole}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-purple-400" />
                          <span className="px-2.5 py-1 rounded-lg bg-purple-950 text-[11px] font-black uppercase text-purple-300 border border-purple-500/40 flex items-center gap-1">
                            ⚡ {req.requestedRole}
                          </span>
                        </div>
                      </div>

                      {/* Reason Box */}
                      <div className="p-3 rounded-xl bg-zinc-950/60 border border-zinc-800 text-xs text-slate-300 mb-3.5">
                        <span className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                          Applicant Business Justification:
                        </span>
                        <p className="italic">"{req.reason}"</p>
                      </div>

                      {/* Firebase Functions Email Notification Trigger Badge */}
                      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-purple-950/30 border border-purple-900/50 text-[11px] text-purple-300 mb-4">
                        <div className="flex items-center gap-2">
                          <Mail className="w-3.5 h-3.5 text-purple-400" />
                          <span>
                            Trigger: <strong className="text-white font-mono">onRoleEscalationCreated</strong>
                          </span>
                          <span className="text-slate-400">• Alert sent to: <strong className="text-white">sandinkebz@gmail.com</strong></span>
                        </div>
                        <button
                          onClick={() => {
                            const found = emails.find((e) => e.requestId === req.requestId);
                            if (found) {
                              setSelectedEmail(found);
                            } else {
                              setActiveTab('emails');
                            }
                          }}
                          className="text-[10.5px] text-purple-300 underline font-bold hover:text-white flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>View Delivered Email Markup</span>
                        </button>
                      </div>

                      {/* Review Actions for Pending Requests */}
                      {req.status === 'pending' && (
                        <div className="pt-3 border-t border-zinc-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                          <input
                            type="text"
                            placeholder="Optional administrator review note / condition..."
                            value={reviewNotes[req.requestId] || ''}
                            onChange={(e) =>
                              setReviewNotes({ ...reviewNotes, [req.requestId]: e.target.value })
                            }
                            className="flex-1 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-purple-500"
                          />
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => handleReview(req.requestId, 'rejected', req.requestedRole)}
                              disabled={processingId === req.requestId}
                              className="px-3.5 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                            <button
                              onClick={() => handleReview(req.requestId, 'approved', req.requestedRole)}
                              disabled={processingId === req.requestId}
                              className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black transition-all shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Approve Escalation</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Review details if already adjudicated */}
                      {req.status !== 'pending' && req.reviewedBy && (
                        <div className="pt-2 text-[11px] text-slate-400 flex items-center gap-2">
                          <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Adjudicated by {req.reviewedBy}</span>
                          {req.reviewNotes && (
                            <span className="italic text-slate-500">"{req.reviewNotes}"</span>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Dispatched Email Outbox */}
          {activeTab === 'emails' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-extrabold text-white">
                    Dispatched Email Notification Outbox
                  </h4>
                  <p className="text-xs text-slate-400">
                    Emails triggered by Firebase Functions to administrators when users request role escalations
                  </p>
                </div>
                <button
                  onClick={handleTestTrigger}
                  disabled={testEmailLoading}
                  className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3 h-3" />
                  <span>Send Test Email</span>
                </button>
              </div>

              {emails.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-zinc-800 rounded-3xl">
                  <Mail className="w-10 h-10 text-slate-500 mx-auto mb-2" />
                  <p className="text-xs text-slate-400">No emails dispatched yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {emails.map((mail) => (
                    <div
                      key={mail.id}
                      onClick={() => setSelectedEmail(mail)}
                      className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 hover:border-purple-500/50 transition-all cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase">
                            Delivered
                          </span>
                          <span className="text-xs font-bold text-white">
                            To: {mail.to}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            {new Date(mail.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                        <h5 className="text-xs font-extrabold text-purple-300">
                          {mail.subject}
                        </h5>
                        <p className="text-[11px] text-slate-400 line-clamp-1">
                          Ref: {mail.requestId} • Cloud Function: onRoleEscalationCreated
                        </p>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <span className="text-xs text-purple-400 font-bold flex items-center gap-1">
                          <span>Preview HTML Email</span>
                          <Eye className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: Cloud Functions Code & Deployment Instructions */}
          {activeTab === 'function_code' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-purple-400" />
                    <span>Firebase Cloud Function: onRoleEscalationCreated</span>
                  </h4>
                  <p className="text-xs text-slate-400">
                    Source file location: <code className="text-purple-300 font-mono">functions/src/index.ts</code>
                  </p>
                </div>
                <button
                  onClick={copyCloudFunctionSnippet}
                  className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copiedCode ? 'Copied!' : 'Copy Deploy Script'}</span>
                </button>
              </div>

              {/* Architecture Explanation */}
              <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 text-xs space-y-2 text-slate-300">
                <h5 className="font-black text-white text-xs uppercase tracking-wider text-purple-400">
                  How This Trigger Works in Production:
                </h5>
                <ol className="list-decimal pl-5 space-y-1.5 text-[11.5px] leading-relaxed">
                  <li>
                    <strong>Document Event:</strong> When a user submits a role escalation in the UI, a document is saved to <code className="text-purple-300 font-mono">/role_escalation_requests/{`{requestId}`}</code>.
                  </li>
                  <li>
                    <strong>Cloud Functions v2 Trigger:</strong> <code className="text-purple-300 font-mono">onDocumentCreated("role_escalation_requests/{`{requestId}`}")</code> automatically fires within milliseconds.
                  </li>
                  <li>
                    <strong>Administrator Discovery:</strong> The function identifies active system administrators (defaulting to <strong className="text-white">sandinkebz@gmail.com</strong>).
                  </li>
                  <li>
                    <strong>Email Delivery:</strong> Composes a styled HTML email using <strong className="text-white">Nodemailer</strong> with direct review links, user justification, and POPIA security tags.
                  </li>
                  <li>
                    <strong>Audit Trail:</strong> Updates the Firestore document with <code className="text-purple-300 font-mono">notificationSent: true</code> and writes an immutable entry into <code className="text-purple-300 font-mono">security_audits</code>.
                  </li>
                </ol>
              </div>

              {/* Terminal instructions */}
              <div className="p-4 rounded-2xl bg-black border border-zinc-800 font-mono text-xs text-slate-300 space-y-2">
                <span className="text-[10px] uppercase font-bold text-slate-500">Firebase CLI Deployment:</span>
                <pre className="text-emerald-400 overflow-x-auto">
{`# 1. Install functions dependencies:
cd functions && npm install

# 2. Compile TypeScript:
npm run build

# 3. Deploy functions trigger to your Firebase project:
firebase deploy --only functions:onRoleEscalationCreated`}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Modal footer */}
        <div className="p-4 bg-zinc-900/60 border-t border-zinc-800 flex items-center justify-between text-xs text-slate-400 shrink-0">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>POPIA Privileged Access Governance Enforced</span>
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </motion.div>

      {/* HTML Email Preview Modal Sub-dialog */}
      <AnimatePresence>
        {selectedEmail && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-zinc-950 border border-zinc-800 rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl"
            >
              <div className="p-4 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-purple-400" />
                    <span>Delivered Administrator Email Preview</span>
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    To: {selectedEmail.to} • {selectedEmail.subject}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedEmail(null)}
                  className="p-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-slate-300 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Rendered HTML Container */}
              <div className="p-4 overflow-y-auto flex-1 bg-zinc-900">
                <div 
                  className="rounded-2xl overflow-hidden shadow-lg"
                  dangerouslySetInnerHTML={{ __html: selectedEmail.html }}
                />
              </div>

              <div className="p-3 bg-zinc-950 border-t border-zinc-800 flex items-center justify-between text-xs">
                <span className="text-[10px] text-slate-500 font-mono">
                  Message ID: {selectedEmail.messageId}
                </span>
                <button
                  onClick={() => setSelectedEmail(null)}
                  className="px-4 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs cursor-pointer"
                >
                  Close Preview
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
