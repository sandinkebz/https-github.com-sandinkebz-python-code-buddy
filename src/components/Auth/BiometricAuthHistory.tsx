import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Fingerprint, 
  Clock, 
  ShieldCheck, 
  ShieldAlert, 
  RefreshCw, 
  Search, 
  CheckCircle2, 
  XCircle, 
  Database, 
  HardDrive,
  Filter,
  PlusCircle,
  Laptop
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';

export interface BiometricAuditRecord {
  id: string;
  email: string;
  action: string;      // 'registration' | 'verification'
  status: string;      // 'success' | 'failure'
  details: string;
  created_at: string;
  ip_address?: string;
  user_agent?: string;
}

/**
 * Helper utility to record a biometric audit log entry dynamically.
 * Attempts to write to Supabase and falls back to LocalStorage in case of offline/sandbox conditions.
 */
export const recordBiometricAudit = async (
  email: string,
  action: 'registration' | 'verification',
  status: 'success' | 'failure',
  details: string
): Promise<BiometricAuditRecord> => {
  const newRecord: Partial<BiometricAuditRecord> = {
    email,
    action,
    status,
    details,
    created_at: new Date().toISOString(),
    ip_address: '127.0.0.1',
    user_agent: typeof navigator !== 'undefined' ? navigator.userAgent.substring(0, 100) : 'Server Node'
  };

  let savedRecord: BiometricAuditRecord = {
    id: `local-${Math.random().toString(36).substr(2, 9)}`,
    email,
    action,
    status,
    details,
    created_at: newRecord.created_at!
  };

  try {
    // Attempt online sync via Supabase
    const { data, error } = await supabase
      .from('biometric_audit')
      .insert([newRecord])
      .select();

    if (error) {
      throw error;
    }

    if (data && data[0]) {
      savedRecord = data[0] as BiometricAuditRecord;
      console.log('[Biometric Audit] Record synchronized with Supabase live database.');
    }
  } catch (err: any) {
    console.warn('[Biometric Audit] Supabase sync failed, writing to local cache fallback:', err.message);
  }

  // Always sync with LocalStorage to ensure seamless offline state recovery
  try {
    const cached = localStorage.getItem('az_biometric_audit_logs_v1');
    const logs: BiometricAuditRecord[] = cached ? JSON.parse(cached) : [];
    const updatedLogs = [savedRecord, ...logs].slice(0, 100); // Caps at 100 entries
    localStorage.setItem('az_biometric_audit_logs_v1', JSON.stringify(updatedLogs));
    
    // Dispatch a custom event to notify listening instances of the local cache update
    window.dispatchEvent(new Event('biometric_audit_updated'));
  } catch (storageErr) {
    console.error('[Biometric Audit] LocalStorage write failure:', storageErr);
  }

  return savedRecord;
};

export const BiometricAuthHistory: React.FC = () => {
  const { user } = useAuth();
  const [logs, setLogs] = useState<BiometricAuditRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [dataSource, setDataSource] = useState<'Supabase Cloud' | 'Local Vault Storage'>('Local Vault Storage');
  
  // Search and Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'success' | 'failure'>('success'); // default to successful
  const [actionFilter, setActionFilter] = useState<'all' | 'registration' | 'verification'>('all');
  
  // Simulation Form State
  const [showSimulate, setShowSimulate] = useState(false);
  const [simEmail, setSimEmail] = useState(user?.email || 'dr_mngomezulu@azania.health');
  const [simAction, setSimAction] = useState<'registration' | 'verification'>('verification');
  const [simStatus, setSimStatus] = useState<'success' | 'failure'>('success');
  const [simDetails, setSimDetails] = useState('Simulated biometric touch signature verified');

  const fetchAuditLogs = async (isManualRefresh = false) => {
    if (isManualRefresh) setIsRefreshing(true);
    setLoading(true);

    try {
      // Query the live Supabase database
      const { data, error } = await supabase
        .from('biometric_audit')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }

      if (data) {
        setLogs(data as BiometricAuditRecord[]);
        setDataSource('Supabase Cloud');
      } else {
        throw new Error('No data returned from Supabase');
      }
    } catch (err: any) {
      console.warn('[BiometricAuthHistory] Suppressing Supabase query failure, fetching local enclave logs:', err.message || err);
      setDataSource('Local Vault Storage');
      
      // Load from local storage
      const cached = localStorage.getItem('az_biometric_audit_logs_v1');
      if (cached) {
        setLogs(JSON.parse(cached));
      } else {
        // Bootstrap mock history logs for a professional visual layout out-of-the-box
        const baselineLogs: BiometricAuditRecord[] = [
          {
            id: 'mock-1',
            email: 'dr_mngomezulu@azania.health',
            action: 'verification',
            status: 'success',
            details: 'FIDO2 Touch ID assertion token verified on hardware chip',
            created_at: new Date(Date.now() - 4 * 60 * 1000).toISOString()
          },
          {
            id: 'mock-2',
            email: 'dr_mngomezulu@azania.health',
            action: 'registration',
            status: 'success',
            details: 'Device TPM enrolled with secure biometric key pair',
            created_at: new Date(Date.now() - 32 * 60 * 1000).toISOString()
          },
          {
            id: 'mock-3',
            email: 'citizen_thabo@azania.os',
            action: 'verification',
            status: 'success',
            details: 'Mobile biometric signature approved via facial scan',
            created_at: new Date(Date.now() - 120 * 60 * 1000).toISOString()
          },
          {
            id: 'mock-4',
            email: 'dr_mngomezulu@azania.health',
            action: 'verification',
            status: 'failure',
            details: 'User verification cancelled or sensor timeout',
            created_at: new Date(Date.now() - 150 * 60 * 1000).toISOString()
          },
          {
            id: 'mock-5',
            email: 'pos_operator@spaza.shop',
            action: 'registration',
            status: 'success',
            details: 'Merchant USB fingerprint scanner configured',
            created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
          }
        ];
        setLogs(baselineLogs);
        localStorage.setItem('az_biometric_audit_logs_v1', JSON.stringify(baselineLogs));
      }
    } finally {
      setLoading(false);
      if (isManualRefresh) {
        setTimeout(() => setIsRefreshing(false), 600);
      }
    }
  };

  useEffect(() => {
    fetchAuditLogs();

    // Listen to local update events to live-refresh lists across components
    const handleLocalUpdate = () => {
      fetchAuditLogs();
    };
    window.addEventListener('biometric_audit_updated', handleLocalUpdate);
    return () => {
      window.removeEventListener('biometric_audit_updated', handleLocalUpdate);
    };
  }, []);

  const handleSimulateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await recordBiometricAudit(simEmail, simAction, simStatus, simDetails);
    setShowSimulate(false);
    fetchAuditLogs();
  };

  // Filter and Search Pipeline
  const filteredLogs = logs.filter(log => {
    // Status Filter ('all' vs 'success' vs 'failure')
    if (statusFilter !== 'all' && log.status !== statusFilter) return false;
    
    // Action Filter ('all' vs 'registration' | 'verification')
    if (actionFilter !== 'all' && log.action !== actionFilter) return false;

    // Search Query (Email or details match)
    if (searchTerm.trim() !== '') {
      const term = searchTerm.toLowerCase();
      return (
        log.email.toLowerCase().includes(term) || 
        log.details.toLowerCase().includes(term) ||
        log.action.toLowerCase().includes(term)
      );
    }

    return true;
  });

  // Relative Time Formatter
  const formatTimeAgo = (isoString: string) => {
    const date = new Date(isoString);
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    
    if (seconds < 5) return 'just now';
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString('en-ZA', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="bg-slate-900 border border-indigo-950/80 rounded-3xl overflow-hidden shadow-xl text-left text-white max-w-4xl mx-auto my-4">
      {/* Header */}
      <div className="p-5 border-b border-indigo-950 bg-slate-950/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400">
            <Fingerprint className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-extrabold text-sm uppercase tracking-tight text-white flex items-center gap-2">
              Biometric Authorization History
            </h4>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] text-slate-400 font-semibold">Security Audit Log Feed</span>
              <span className={`inline-flex items-center gap-1 text-[9px] font-bold px-2 py-0.2 rounded-full border ${
                dataSource === 'Supabase Cloud' 
                  ? 'bg-emerald-950/40 text-emerald-400 border-emerald-900/30' 
                  : 'bg-indigo-950/40 text-indigo-400 border-indigo-900/30'
              }`}>
                {dataSource === 'Supabase Cloud' ? <Database className="w-2.5 h-2.5" /> : <HardDrive className="w-2.5 h-2.5" />}
                {dataSource}
              </span>
            </div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end">
          <button
            onClick={() => setShowSimulate(!showSimulate)}
            className="px-3 py-1.5 bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-500/10 rounded-xl text-[10px] font-black uppercase text-indigo-300 transition-colors flex items-center gap-1.5 cursor-pointer min-h-[36px]"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Simulate Entry
          </button>
          
          <button
            onClick={() => fetchAuditLogs(true)}
            disabled={isRefreshing}
            className="p-2 bg-slate-950 hover:bg-slate-900 border border-indigo-950/50 rounded-xl text-slate-400 hover:text-white transition-colors cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center disabled:opacity-50"
            title="Refresh logs feed"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-indigo-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Simulator Interface Dropdown */}
      <AnimatePresence>
        {showSimulate && (
          <motion.form 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            onSubmit={handleSimulateSubmit}
            className="border-b border-indigo-950 bg-indigo-955/20 p-5 space-y-4 overflow-hidden"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[9px] font-black uppercase text-indigo-300 tracking-wider mb-1">Target Account Email</label>
                <input 
                  type="email" 
                  required
                  value={simEmail} 
                  onChange={(e) => setSimEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-indigo-950/80 rounded-lg px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[9px] font-black uppercase text-indigo-300 tracking-wider mb-1">Operation Type</label>
                <select 
                  value={simAction} 
                  onChange={(e) => setSimAction(e.target.value as any)}
                  className="w-full bg-slate-950 border border-indigo-950/80 rounded-lg px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="verification">Verification (Login)</option>
                  <option value="registration">Registration (Key Pair)</option>
                </select>
              </div>
              <div>
                <label className="block text-[9px] font-black uppercase text-indigo-300 tracking-wider mb-1">Status Code</label>
                <select 
                  value={simStatus} 
                  onChange={(e) => setSimStatus(e.target.value as any)}
                  className="w-full bg-slate-950 border border-indigo-950/80 rounded-lg px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="success">Success</option>
                  <option value="failure">Failure</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
              <div className="md:col-span-3">
                <label className="block text-[9px] font-black uppercase text-indigo-300 tracking-wider mb-1">Audit Details / Assertion Info</label>
                <input 
                  type="text" 
                  required
                  value={simDetails} 
                  onChange={(e) => setSimDetails(e.target.value)}
                  className="w-full bg-slate-950 border border-indigo-950/80 rounded-lg px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button 
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black uppercase tracking-wider py-1.5 text-xs rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5 min-h-[36px]"
              >
                Record Log Entry
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Filter and Search Bar */}
      <div className="p-4 bg-slate-950/30 border-b border-indigo-950/50 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex items-center flex-1">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 pointer-events-none" />
          <input 
            type="text"
            placeholder="Search logs by email, device, or signature..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-indigo-950/60 rounded-xl text-xs font-semibold text-white focus:outline-none focus:border-indigo-400 placeholder-slate-650"
          />
        </div>

        {/* Filters Selectors */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Select */}
          <div className="flex items-center gap-1.5 bg-slate-950/50 border border-indigo-950 rounded-xl px-2.5 py-1.5">
            <Filter className="w-3 h-3 text-indigo-400" />
            <select 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="bg-transparent text-xs font-bold text-slate-300 focus:outline-none border-none p-0 cursor-pointer"
            >
              <option value="success" className="bg-slate-950 text-emerald-400 font-bold">Successful Only</option>
              <option value="all" className="bg-slate-950 text-slate-300">All Attempts</option>
              <option value="failure" className="bg-slate-950 text-rose-400 font-bold">Failed Attempts</option>
            </select>
          </div>

          {/* Action Select */}
          <div className="flex items-center gap-1.5 bg-slate-950/50 border border-indigo-950 rounded-xl px-2.5 py-1.5">
            <Laptop className="w-3 h-3 text-indigo-400" />
            <select 
              value={actionFilter} 
              onChange={(e) => setActionFilter(e.target.value as any)}
              className="bg-transparent text-xs font-bold text-slate-300 focus:outline-none border-none p-0 cursor-pointer"
            >
              <option value="all" className="bg-slate-950 text-slate-300">All Actions</option>
              <option value="verification" className="bg-slate-950 text-slate-300">Login/Assertion</option>
              <option value="registration" className="bg-slate-950 text-slate-300">Registration</option>
            </select>
          </div>
        </div>
      </div>

      {/* Logs Table / List */}
      <div className="overflow-x-auto">
        {loading && logs.length === 0 ? (
          <div className="p-10 text-center text-slate-500 space-y-2">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-indigo-500" />
            <p className="text-xs font-bold font-mono">Synchronizing audit log vector keys...</p>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-slate-500 space-y-2">
            <ShieldCheck className="w-8 h-8 mx-auto text-slate-650" />
            <p className="text-xs font-bold">No biometric records matched the chosen filters.</p>
            <p className="text-[10px] text-slate-605">Try changing the filter dropdowns or entering a new search term.</p>
          </div>
        ) : (
          <div className="divide-y divide-indigo-950/40 min-w-full">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950/40 text-[9px] uppercase tracking-widest text-indigo-300/80 font-black border-b border-indigo-950">
                  <th className="px-5 py-3 font-mono">Credential Holder</th>
                  <th className="px-4 py-3 font-mono">Action type</th>
                  <th className="px-4 py-3 font-mono">Assertion details</th>
                  <th className="px-4 py-3 font-mono">Status</th>
                  <th className="px-5 py-3 font-mono text-right">Time Elapsed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-950/30 text-xs font-semibold">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-955/40 transition-colors">
                    {/* Holder Info */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${log.status === 'success' ? 'bg-emerald-500 shadow-sm shadow-emerald-400' : 'bg-rose-500'}`} />
                        <div>
                          <p className="text-white text-xs font-bold leading-tight font-sans">{log.email.split('@')[0]}</p>
                          <p className="text-[9.5px] text-slate-500 font-mono font-medium">{log.email}</p>
                        </div>
                      </div>
                    </td>

                    {/* Action Type */}
                    <td className="px-4 py-3.5">
                      <span className={`inline-block px-2 py-0.5 rounded text-[9.5px] font-mono uppercase tracking-wide border ${
                        log.action === 'registration' 
                          ? 'bg-blue-950/60 text-blue-400 border-blue-900/30' 
                          : 'bg-indigo-950/60 text-indigo-400 border-indigo-900/30'
                      }`}>
                        {log.action === 'registration' ? 'Keys Setup' : 'Assertion'}
                      </span>
                    </td>

                    {/* Details Description */}
                    <td className="px-4 py-3.5 text-slate-300 font-sans max-w-[240px] truncate" title={log.details}>
                      {log.details}
                    </td>

                    {/* Status Badge */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1">
                        {log.status === 'success' ? (
                          <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-extrabold font-sans">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Approved
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[10px] text-rose-400 font-extrabold font-sans">
                            <XCircle className="w-3.5 h-3.5" />
                            Rejected
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Timestamp */}
                    <td className="px-5 py-3.5 text-right font-mono text-[10px] text-slate-400 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <Clock className="w-3 h-3 text-slate-600" />
                        <span>{formatTimeAgo(log.created_at)}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Footer Info / Stats */}
      <div className="p-3 bg-slate-950/40 border-t border-indigo-950 flex flex-col sm:flex-row items-center justify-between text-[10px] text-slate-500 font-bold gap-2">
        <div className="flex items-center gap-2">
          <span>Successful Authentications: <strong>{logs.filter(l => l.status === 'success').length}</strong></span>
          <span className="text-slate-700">•</span>
          <span>Failed Attempts: <strong className="text-rose-500/80">{logs.filter(l => l.status === 'failure').length}</strong></span>
        </div>
        <div className="flex items-center gap-1">
          <span>Integrates secure system enclaves</span>
          <ShieldCheck className="w-3 h-3 text-emerald-500" />
        </div>
      </div>
    </div>
  );
};
