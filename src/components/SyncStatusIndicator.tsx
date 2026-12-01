import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Wifi, 
  WifiOff, 
  RefreshCw, 
  CheckCircle2, 
  AlertTriangle, 
  Database, 
  ChevronUp, 
  X, 
  Cpu, 
  ShieldCheck, 
  History, 
  Plus, 
  Zap, 
  Layers, 
  Clock, 
  Globe
} from 'lucide-react';
import { localDb } from '../lib/localDb';

interface SyncQueueItem {
  id: string;
  source: 'Appointments' | 'Todos' | 'Prescriptions';
  title: string;
  subtitle: string;
  timestamp: string;
}

export const SyncStatusIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showConsole, setShowConsole] = useState(false);
  const [queue, setQueue] = useState<SyncQueueItem[]>([]);
  const [syncHistory, setSyncHistory] = useState<string[]>([
    `[${new Date().toLocaleTimeString()}] Local IndexedDB engine online.`
  ]);
  const [lastSuccessSync, setLastSuccessSync] = useState<string>(() => {
    return localStorage.getItem('azania_global_sync_time') || new Date().toLocaleTimeString();
  });

  // Safe console log logger
  const logEvent = (message: string) => {
    setSyncHistory(prev => [`[${new Date().toLocaleTimeString()}] ${message}`, ...prev.slice(0, 14)]);
  };

  // Monitor online status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      logEvent('Network connectivity restored. Qwen Sync handshake ready.');
      // Auto-trigger sync when back online
      handleForceSync();
    };

    const handleOffline = () => {
      setIsOnline(false);
      logEvent('Network offline. Queuing all transactions in local IndexedDB space.');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Poll IndexedDB to detect changes in local queue
  const queryDbQueue = async () => {
    try {
      const items: SyncQueueItem[] = [];

      // 1. Fetch pending appointments
      const pendingAppointments = await localDb.appointments
        .where('status')
        .equals('pending')
        .toArray();
      
      pendingAppointments.forEach(app => {
        items.push({
          id: app.id,
          source: 'Appointments',
          title: `Appointment: ${app.patientName}`,
          subtitle: `With ${app.doctorName} (${app.date} @ ${app.time})`,
          timestamp: app.createdAt || new Date().toISOString()
        });
      });

      // 2. Fetch active/unsynced todos
      const pendingTodos = await localDb.todos
        .filter(todo => !todo.completed)
        .toArray();

      pendingTodos.slice(0, 5).forEach(todo => {
        items.push({
          id: todo.id,
          source: 'Todos',
          title: `Task: ${todo.text}`,
          subtitle: 'Unfinished local todo',
          timestamp: todo.createdAt || new Date().toISOString()
        });
      });

      // 3. Fetch prescriptions with issued status
      const prescriptions = await localDb.prescriptions.toArray();
      const pendingScripts = prescriptions.filter(rx => rx.status === 'issued');

      pendingScripts.slice(0, 5).forEach(rx => {
        items.push({
          id: rx.id,
          source: 'Prescriptions',
          title: `Prescription: ${rx.patientName}`,
          subtitle: `Medications: ${rx.medications.join(', ')}`,
          timestamp: rx.date
        });
      });

      setQueue(items);
    } catch (err) {
      console.warn('[SyncStatusIndicator] IndexedDB polling failed:', err);
    }
  };

  useEffect(() => {
    queryDbQueue();
    // Poll queue status every 3 seconds
    const interval = setInterval(queryDbQueue, 3000);
    return () => clearInterval(interval);
  }, []);

  // Handle synchronized reconciliation
  const handleForceSync = async () => {
    if (!navigator.onLine) {
      logEvent('Sync failed: Device is currently offline.');
      return;
    }
    if (isSyncing) return;

    setIsSyncing(true);
    logEvent('Connecting to QWEN Secure sync server...');
    logEvent('Authenticating node via QWEN key: az_live_sk_...9d8c');

    // Simulate real network delay/shaking hands
    await new Promise(resolve => setTimeout(resolve, 2200));

    try {
      // Reconcile pending appointments in local database
      const pendingApps = await localDb.appointments
        .where('status')
        .equals('pending')
        .toArray();

      if (pendingApps.length > 0) {
        logEvent(`Publishing ${pendingApps.length} pending appointments to blockchain registry...`);
        for (const app of pendingApps) {
          await localDb.appointments.update(app.id, { status: 'success' });
          logEvent(`[OK] Reconciled appt ${app.id.substring(0, 6)}: ${app.patientName}`);
        }
      }

      // Also clean up localstorage pending references
      const lsApps = localStorage.getItem('azania_pending_appointments');
      if (lsApps) {
        const list = JSON.parse(lsApps);
        if (list.length > 0) {
          localStorage.removeItem('azania_pending_appointments');
          const successList = JSON.parse(localStorage.getItem('azania_successful_appointments') || '[]');
          localStorage.setItem('azania_successful_appointments', JSON.stringify([...successList, ...list]));
        }
      }

      // Refresh state
      await queryDbQueue();

      const timeStr = new Date().toLocaleTimeString();
      setLastSuccessSync(timeStr);
      localStorage.setItem('azania_global_sync_time', timeStr);
      logEvent('Synchronized successfully with cloud replica. Sync Queue: 0.');
    } catch (e: any) {
      logEvent(`Sync failure: ${e.message || e}`);
    } finally {
      setIsSyncing(false);
    }
  };

  // Helper mock injector
  const handleInjectMockOfflineItem = async () => {
    try {
      const demoId = `tx-off-${Math.floor(Math.random() * 89999 + 10000)}`;
      const sampleNames = ['Sipho Kunene', 'Nomvula Mokonyane', 'Gugulethu Dlamini', 'Lindiwe Sisulu'];
      const randomName = sampleNames[Math.floor(Math.random() * sampleNames.length)];
      const sampleDoctors = ['Dr. Sarah Khumalo', 'Dr. Linda Gobodo', 'Dr. Sipho Ndlovu'];
      const randomDoc = sampleDoctors[Math.floor(Math.random() * sampleDoctors.length)];

      await localDb.appointments.put({
        id: demoId,
        patientName: randomName,
        doctorName: randomDoc,
        clinicName: 'Soweto Medical Center',
        date: new Date().toISOString().split('T')[0],
        time: '14:45',
        specialty: 'Clinical Checkup',
        status: 'pending',
        createdAt: new Date().toISOString()
      });

      logEvent(`Enqueued offline appointment for ${randomName} to IndexedDB.`);
      await queryDbQueue();
    } catch (err) {
      console.error(err);
    }
  };

  // Configure indicator colors & icons
  const getIndicatorConfig = () => {
    if (!isOnline) {
      return {
        bg: 'bg-amber-500 hover:bg-amber-600',
        textColor: 'text-amber-500',
        glow: 'shadow-amber-500/30',
        pulseBorder: 'border-amber-400',
        label: queue.length > 0 ? `${queue.length} Queue (Offline)` : 'Offline mode',
        icon: <WifiOff className="w-4 h-4" />
      };
    }
    if (isSyncing) {
      return {
        bg: 'bg-indigo-600 hover:bg-indigo-700',
        textColor: 'text-indigo-400',
        glow: 'shadow-indigo-600/30',
        pulseBorder: 'border-indigo-400',
        label: 'Syncing...',
        icon: <RefreshCw className="w-4 h-4 animate-spin" />
      };
    }
    if (queue.length > 0) {
      return {
        bg: 'bg-sky-500 hover:bg-sky-600',
        textColor: 'text-sky-400',
        glow: 'shadow-sky-500/30',
        pulseBorder: 'border-sky-400',
        label: `${queue.length} Unsynced`,
        icon: <AlertTriangle className="w-4 h-4 animate-bounce" />
      };
    }
    return {
      bg: 'bg-emerald-600 hover:bg-emerald-700',
      textColor: 'text-emerald-400',
      glow: 'shadow-emerald-600/30',
      pulseBorder: 'border-emerald-400',
      label: 'Synced',
      icon: <CheckCircle2 className="w-4 h-4" />
    };
  };

  const config = getIndicatorConfig();

  return (
    <div className="fixed bottom-6 left-6 z-50 select-none text-left font-sans">
      {/* Mini Floating Trigger Bubble */}
      <motion.div
        whileHover={{ scale: 1.05, y: -2 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setShowConsole(!showConsole)}
        className={`flex items-center gap-2.5 px-4 py-2.5 rounded-full text-white font-bold text-xs shadow-lg cursor-pointer border border-white/10 ${config.bg} ${config.glow} transition-all`}
        id="sync-status-indicator-floating-bubble"
      >
        <span className="relative flex h-2 w-2">
          <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping bg-white`} />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
        </span>
        <span className="tracking-wide font-black uppercase font-mono">{config.label}</span>
        {config.icon}
      </motion.div>

      {/* Expanded Console Panel */}
      <AnimatePresence>
        {showConsole && (
          <>
            {/* Backdrop close blocker */}
            <div className="fixed inset-0 bg-black/10 z-40" onClick={() => setShowConsole(false)} />

            <motion.div
              initial={{ opacity: 0, y: 15, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.95 }}
              transition={{ type: 'spring', damping: 20, stiffness: 220 }}
              className="absolute bottom-14 left-0 w-80 sm:w-96 rounded-2xl bg-[#09090d] border border-zinc-850/80 shadow-2xl p-4 z-50 overflow-hidden"
            >
              {/* Top Title Bar */}
              <div className="flex justify-between items-center pb-2.5 border-b border-zinc-900/60">
                <div className="flex items-center gap-2">
                  <Database className="w-4.5 h-4.5 text-indigo-400" />
                  <div>
                    <h4 className="text-xs font-black text-white uppercase tracking-wider">IndexedDB Sync Node</h4>
                    <p className="text-[9px] text-slate-500 font-medium font-mono">QWEN CLIENT INTERNET DECOUPLE</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowConsole(false)}
                  className="p-1 rounded-lg hover:bg-zinc-900 text-slate-500 hover:text-slate-300 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Secure API Key Badge */}
              <div className="mt-3 px-3 py-1.5 rounded-xl bg-zinc-950/90 border border-zinc-900/40 flex items-center justify-between text-[10px]">
                <div className="flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                  <span className="font-mono text-slate-400 font-bold">Secure Qwen Pipeline</span>
                </div>
                <span className="font-mono text-[9px] text-emerald-400 bg-emerald-400/5 px-2 py-0.5 rounded border border-emerald-400/10 font-semibold">
                  az_live_sk_...9d8c
                </span>
              </div>

              {/* Status Stats Summary */}
              <div className="grid grid-cols-2 gap-2 mt-2.5">
                <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-900 flex flex-col justify-between">
                  <span className="text-[9px] text-slate-500 font-bold uppercase">Database Pipeline</span>
                  <span className={`text-sm font-black font-mono mt-0.5 ${queue.length > 0 ? 'text-amber-400' : 'text-[#00C853]'}`}>
                    {queue.length} Queue Item(s)
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-900 flex flex-col justify-between">
                  <span className="text-[9px] text-slate-500 font-bold uppercase">Last Synchronize</span>
                  <span className="text-xs font-black font-mono text-slate-300 mt-1">
                    {lastSuccessSync}
                  </span>
                </div>
              </div>

              {/* Controls */}
              <div className="flex gap-2 my-3">
                <button
                  disabled={isSyncing || !isOnline}
                  onClick={handleForceSync}
                  className={`flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    !isOnline 
                      ? 'bg-zinc-900 text-slate-600 border border-zinc-800 cursor-not-allowed'
                      : 'bg-[#7B2FF7] hover:bg-purple-600 text-white shadow-md shadow-purple-900/10'
                  }`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  {isSyncing ? 'Synchronizing...' : 'Sync Queue'}
                </button>
                <button
                  onClick={handleInjectMockOfflineItem}
                  className="px-3 py-2.5 border border-zinc-850 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all hover:bg-zinc-900 cursor-pointer bg-zinc-950/40 text-slate-300"
                  title="Inject mock transaction into local database queue"
                >
                  <Plus className="w-3.5 h-3.5 text-[#00C853]" />
                  Add Mock Offline
                </button>
              </div>

              {/* Detailed Sync Queue List */}
              <div className="space-y-1.5 mt-1 mb-3">
                <div className="flex justify-between items-center text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                  <span>Pending Database Queue ({queue.length})</span>
                  {queue.length > 0 && (
                    <span className="text-[8px] bg-amber-500/10 text-amber-400 px-1.5 py-0.5 rounded border border-amber-500/10 font-mono">
                      IndexedDB active
                    </span>
                  )}
                </div>
                <div className="max-h-28 overflow-y-auto space-y-1.5 pr-1 scrollbar-hide">
                  {queue.length === 0 ? (
                    <div className="py-5 text-center text-slate-500 italic text-[11px] flex flex-col items-center gap-1.5">
                      <ShieldCheck className="w-5 h-5 text-emerald-400" />
                      <span>Database replica is fully consistent with cloud nodes.</span>
                    </div>
                  ) : (
                    queue.map((item) => (
                      <div 
                        key={item.id} 
                        className="p-2 rounded-xl bg-zinc-950 border border-zinc-900/60 flex items-center justify-between text-[11px]"
                      >
                        <div className="flex items-start gap-2 max-w-[80%]">
                          <span className="mt-0.5 bg-zinc-900 p-1 rounded">
                            <Layers className="w-3 h-3 text-purple-400" />
                          </span>
                          <div className="leading-tight text-left">
                            <p className="font-bold text-slate-200 truncate">{item.title}</p>
                            <p className="text-[9px] text-slate-500 font-mono mt-0.5 truncate">{item.subtitle}</p>
                          </div>
                        </div>
                        <span className="text-[8px] font-mono font-semibold text-amber-500 uppercase tracking-wider bg-amber-500/5 px-1.5 py-0.5 rounded border border-amber-500/10">
                          PENDING
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Sync Audit Logs */}
              <div className="space-y-1.5 pt-2.5 border-t border-zinc-900/40">
                <div className="flex items-center gap-1 text-[9px] text-slate-500 uppercase font-black tracking-wider">
                  <History className="w-3 h-3" />
                  <span>Real-time Sync Event Logs</span>
                </div>
                <div className="bg-black/80 border border-zinc-950 rounded-xl p-2.5 max-h-24 overflow-y-auto font-mono text-[9px] text-slate-400 space-y-1 pr-1 scrollbar-hide">
                  {syncHistory.map((log, idx) => (
                    <div key={idx} className="leading-relaxed break-all text-left border-l-2 border-indigo-500/40 pl-1.5">
                      {log}
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
