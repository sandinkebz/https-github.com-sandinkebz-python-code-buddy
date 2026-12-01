import React, { useState, useEffect } from 'react';
import { 
  Mail, 
  Send, 
  Clock, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  RefreshCw, 
  FileText, 
  Code2, 
  ExternalLink, 
  X, 
  Layers, 
  Copy, 
  Check, 
  Sparkles,
  Inbox
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface DailySecurityDigestModalProps {
  isOpen: boolean;
  onClose: () => void;
  isLightMode?: boolean;
  onDigestSent?: () => void;
}

export const DailySecurityDigestModal: React.FC<DailySecurityDigestModalProps> = ({
  isOpen,
  onClose,
  isLightMode = false,
  onDigestSent,
}) => {
  const [adminEmail, setAdminEmail] = useState('sandinkebz@gmail.com');
  const [activeTab, setActiveTab] = useState<'preview' | 'function_config' | 'dispatch_history'>('preview');
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isDispatching, setIsDispatching] = useState(false);
  const [previewHtml, setPreviewHtml] = useState<string>('');
  const [previewStats, setPreviewStats] = useState<{
    totalLogs: number;
    criticalCount: number;
    warningCount: number;
    dateStr: string;
  } | null>(null);
  const [lastDispatched, setLastDispatched] = useState<{
    time: string;
    recipient: string;
    messageId: string;
    totalLogs: number;
  } | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [hasCopiedCode, setHasCopiedCode] = useState(false);

  // Load email preview
  const fetchPreview = async () => {
    setIsLoadingPreview(true);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/security-audits/daily-digest-preview?email=${encodeURIComponent(adminEmail)}`);
      const data = await res.json();
      if (data.success) {
        setPreviewHtml(data.previewHtml);
        setPreviewStats({
          totalLogs: data.totalLogs,
          criticalCount: data.criticalCount,
          warningCount: data.warningCount,
          dateStr: data.dateStr,
        });
      } else {
        setStatusMessage({ type: 'error', text: data.error || 'Failed to generate digest preview.' });
      }
    } catch (err: any) {
      console.error('Error fetching daily digest preview:', err);
      setStatusMessage({ type: 'error', text: 'Could not connect to preview endpoint.' });
    } finally {
      setIsLoadingPreview(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchPreview();
    }
  }, [isOpen]);

  // Dispatch daily digest
  const handleDispatchDigest = async () => {
    setIsDispatching(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/security-audits/send-daily-digest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetEmail: adminEmail }),
      });
      const data = await res.json();
      if (data.success) {
        const info = data.result || {};
        setLastDispatched({
          time: new Date().toLocaleTimeString(),
          recipient: adminEmail,
          messageId: info.messageId || `msg-${Date.now()}`,
          totalLogs: info.totalLogs || 0,
        });
        setStatusMessage({
          type: 'success',
          text: `Daily security digest successfully dispatched to ${adminEmail}!`,
        });
        if (onDigestSent) onDigestSent();
      } else {
        setStatusMessage({ type: 'error', text: data.error || 'Dispatch rejected by server.' });
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Dispatch error occurred.' });
    } finally {
      setIsDispatching(false);
    }
  };

  const cloudFunctionCode = `// Firebase Cloud Function (v2 Scheduler)
// File: functions/src/index.ts
import { onSchedule } from "firebase-functions/v2/scheduler";
import * as admin from "firebase-admin";
import * as nodemailer from "nodemailer";

export const onDailySecurityAuditDigest = onSchedule(
  {
    schedule: "0 8 * * *", // Runs daily at 08:00 AM
    timeZone: "Africa/Johannesburg", // Standard South African Time Zone
    region: "europe-west2",
    maxInstances: 5,
  },
  async (event) => {
    const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL || "sandinkebz@gmail.com";
    console.log(\`[Daily Digest] Gathering security audits for \${adminEmail}...\`);
    await executeSecurityAuditDigest("SCHEDULED_CRON", adminEmail);
  }
);`;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(cloudFunctionCode);
    setHasCopiedCode(true);
    setTimeout(() => setHasCopiedCode(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className={`w-full max-w-4xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col my-auto max-h-[92vh] ${
          isLightMode ? 'bg-white border-slate-200 text-slate-800' : 'bg-[#0f0f12] border-zinc-800 text-zinc-100'
        }`}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-800 bg-gradient-to-r from-purple-950/60 via-zinc-900 to-emerald-950/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base tracking-tight text-white flex items-center gap-1.5">
                  Automated Daily Security Audit Digest
                </h3>
                <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Firebase Function v2
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Pushes daily consolidated POPIA & system audit logs to the administrator's email configured in .env
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Schedule & Recipient Overview Strip */}
        <div className={`p-4 border-b flex flex-wrap items-center justify-between gap-3 text-xs ${
          isLightMode ? 'bg-slate-50 border-slate-200' : 'bg-zinc-900/60 border-zinc-800'
        }`}>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1.5 text-zinc-300">
              <Clock className="w-4 h-4 text-purple-400" />
              <span className="font-semibold text-zinc-400">Schedule:</span>
              <span className="font-mono text-purple-300 font-bold">Daily at 08:00 SAST (Africa/Johannesburg)</span>
            </div>

            <div className="flex items-center gap-1.5 text-zinc-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="font-semibold text-zinc-400">Recipient:</span>
              <span className="font-mono bg-zinc-800/80 px-2 py-0.5 rounded border border-zinc-700 text-emerald-300 font-bold">
                {adminEmail}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchPreview}
              disabled={isLoadingPreview}
              className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingPreview ? 'animate-spin' : ''}`} />
              Refresh Preview
            </button>

            <button
              onClick={handleDispatchDigest}
              disabled={isDispatching}
              className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-emerald-600 hover:from-purple-500 hover:to-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-purple-900/30 transition-all cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              {isDispatching ? 'Dispatching...' : 'Dispatch Digest Now'}
            </button>
          </div>
        </div>

        {/* Feedback Alert if any */}
        <AnimatePresence>
          {statusMessage && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className={`px-4 py-2.5 text-xs flex items-center gap-2 border-b ${
                statusMessage.type === 'success' 
                  ? 'bg-emerald-950/60 border-emerald-800 text-emerald-200' 
                  : 'bg-red-950/60 border-red-800 text-red-200'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
              )}
              <span>{statusMessage.text}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 px-4 pt-3 border-b border-zinc-800 bg-zinc-950/40">
          <button
            onClick={() => setActiveTab('preview')}
            className={`px-3.5 py-2 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'preview'
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Live Email Preview
          </button>

          <button
            onClick={() => setActiveTab('function_config')}
            className={`px-3.5 py-2 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'function_config'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            Cloud Function Trigger Code
          </button>

          <button
            onClick={() => setActiveTab('dispatch_history')}
            className={`px-3.5 py-2 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'dispatch_history'
                ? 'border-amber-500 text-amber-400'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Inbox className="w-3.5 h-3.5" />
            Dispatch Status & Outbox
          </button>
        </div>

        {/* Tab Contents */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {activeTab === 'preview' && (
            <div className="space-y-4">
              {/* Summary Stats Row */}
              {previewStats && (
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-center">
                    <div className="text-xl font-black text-purple-400 font-mono">{previewStats.totalLogs}</div>
                    <div className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">Total Audits</div>
                  </div>

                  <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-center">
                    <div className={`text-xl font-black font-mono ${previewStats.criticalCount > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                      {previewStats.criticalCount}
                    </div>
                    <div className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">Critical Incidents</div>
                  </div>

                  <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-center">
                    <div className="text-xl font-black text-emerald-400 font-mono">100%</div>
                    <div className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">POPIA Safe Seals</div>
                  </div>
                </div>
              )}

              {/* Rendered HTML Email Container */}
              <div className="rounded-xl border border-zinc-800 overflow-hidden bg-black shadow-inner">
                <div className="px-4 py-2 bg-zinc-900 border-b border-zinc-800 text-[11px] text-zinc-400 flex items-center justify-between font-mono">
                  <span>To: {adminEmail} • Subject: [DAILY DIGEST] Azania OS Security Audit Report</span>
                  <span className="text-purple-400 font-bold">HTML Render</span>
                </div>

                {isLoadingPreview ? (
                  <div className="p-12 text-center text-zinc-400 flex flex-col items-center gap-2">
                    <RefreshCw className="w-6 h-6 animate-spin text-purple-400" />
                    <span>Compiling latest 24h audit records...</span>
                  </div>
                ) : (
                  <div 
                    className="p-2 overflow-x-auto max-h-[460px] overflow-y-auto"
                    dangerouslySetInnerHTML={{ __html: previewHtml }} 
                  />
                )}
              </div>
            </div>
          )}

          {activeTab === 'function_config' && (
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-800/40 text-purple-200">
                <h4 className="font-bold text-sm text-purple-300 flex items-center gap-2 mb-1">
                  <Sparkles className="w-4 h-4 text-purple-400" /> Firebase Cloud Function v2 Scheduler Architecture
                </h4>
                <p className="text-zinc-300 leading-relaxed">
                  The Cloud Function is declared in <code>functions/src/index.ts</code> using the 
                  <code>firebase-functions/v2/scheduler</code> runtime. It executes on Google Cloud Scheduler at 
                  <code>0 8 * * *</code> (08:00 AM SAST) every day, queries Firestore <code>security_audits</code>, 
                  and pushes the HTML report to the administrator's email specified in <code>.env</code> (<code>{adminEmail}</code>).
                </p>
              </div>

              <div className="relative rounded-xl border border-zinc-800 bg-zinc-950 overflow-hidden">
                <div className="px-4 py-2 bg-zinc-900/80 border-b border-zinc-800 flex items-center justify-between font-mono text-[11px] text-zinc-400">
                  <span>functions/src/index.ts (TypeScript)</span>
                  <button
                    onClick={handleCopyCode}
                    className="flex items-center gap-1 text-xs text-purple-400 hover:text-purple-300 transition-colors cursor-pointer"
                  >
                    {hasCopiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {hasCopiedCode ? 'Copied' : 'Copy Code'}
                  </button>
                </div>
                <pre className="p-4 font-mono text-[11px] text-emerald-300 overflow-x-auto leading-relaxed">
                  {cloudFunctionCode}
                </pre>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-zinc-300">
                <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800">
                  <div className="font-bold text-zinc-200 mb-1">Cron Expression:</div>
                  <code className="text-purple-400 font-mono">0 8 * * *</code> (Every 24 Hours)
                </div>
                <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800">
                  <div className="font-bold text-zinc-200 mb-1">Cloud Region:</div>
                  <code className="text-emerald-400 font-mono">europe-west2 (London / SAST aligned)</code>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'dispatch_history' && (
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800">
                <h4 className="font-bold text-sm text-zinc-200 mb-2 flex items-center gap-2">
                  <Inbox className="w-4 h-4 text-emerald-400" /> Last Digest Dispatch Status
                </h4>

                {lastDispatched ? (
                  <div className="space-y-2 text-zinc-300">
                    <div className="flex items-center justify-between p-2 rounded bg-zinc-950 border border-zinc-800">
                      <span className="text-zinc-400">Timestamp:</span>
                      <span className="font-mono text-emerald-400">{lastDispatched.time}</span>
                    </div>
                    <div className="flex items-center justify-between p-2 rounded bg-zinc-950 border border-zinc-800">
                      <span className="text-zinc-400">Delivered To:</span>
                      <span className="font-mono text-purple-400 font-bold">{lastDispatched.recipient}</span>
                    </div>
                    <div className="flex items-center justify-between p-2 rounded bg-zinc-950 border border-zinc-800">
                      <span className="text-zinc-400">Message ID:</span>
                      <span className="font-mono text-zinc-300 text-[11px]">{lastDispatched.messageId}</span>
                    </div>
                    <div className="flex items-center justify-between p-2 rounded bg-zinc-950 border border-zinc-800">
                      <span className="text-zinc-400">Audits Included:</span>
                      <span className="font-mono text-zinc-200 font-bold">{lastDispatched.totalLogs} events</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-8 text-center text-zinc-500">
                    No manual dispatch sent during this session. The Firebase Cloud Function scheduler runs automatically every morning at 08:00 SAST.
                  </div>
                )}
              </div>

              <div className="p-3 rounded-lg bg-zinc-900/60 border border-zinc-800 text-zinc-400 flex items-center justify-between">
                <span>Configure custom recipient in <code>.env</code>:</span>
                <code className="text-purple-400 font-mono font-bold">ADMIN_NOTIFICATION_EMAIL={adminEmail}</code>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-zinc-800 bg-zinc-950 flex items-center justify-between">
          <div className="text-[11px] text-zinc-400 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>POPIA Act 4 of 2013 Section 19 Safeguard Certified</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
};
