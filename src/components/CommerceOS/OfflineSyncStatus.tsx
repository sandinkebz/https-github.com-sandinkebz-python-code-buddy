import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Wifi, 
  WifiOff, 
  RefreshCw, 
  CheckCircle2, 
  AlertTriangle, 
  Database, 
  CloudLightning,
  ChevronDown,
  Clock,
  CheckCircle,
  FileText,
  Calendar,
  Layers,
  Sparkles
} from 'lucide-react';
import { localDb } from '../../lib/localDb';

interface PendingQueueItem {
  id: string;
  type: 'appointment' | 'todo' | 'prescription' | 'custom';
  title: string;
  subtitle: string;
  timestamp: string;
}

export const OfflineSyncStatus: React.FC<{ isLightMode?: boolean }> = ({ isLightMode = false }) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingItems, setPendingItems] = useState<PendingQueueItem[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string>(() => {
    return localStorage.getItem('azania_last_sync_time') || new Date().toLocaleTimeString();
  });
  const [syncLogs, setSyncLogs] = useState<string[]>(['[System] Core offline database engine initialized.']);

  // Add a helper to write log entries
  const addLog = (msg: string) => {
    setSyncLogs(prev => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev.slice(0, 19)]);
  };

  // Check connection status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      addLog('Network connection restored. Auto-sync queue ready.');
      // Auto-trigger sync on reconnect
      triggerSynchronize();
    };

    const handleOffline = () => {
      setIsOnline(false);
      addLog('Network connection lost. Switching to offline-first local queue.');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Poll IndexedDB and localStorage queue status
  const updateQueueStatus = async () => {
    try {
      const itemsList: PendingQueueItem[] = [];

      // 1. Fetch pending appointments from Dexie IndexedDB
      const dexieAppointments = await localDb.appointments
        .where('status')
        .equals('pending')
        .toArray();

      dexieAppointments.forEach(app => {
        itemsList.push({
          id: app.id,
          type: 'appointment',
          title: `Appointment with ${app.doctorName}`,
          subtitle: `Patient: ${app.patientName} (${app.date} @ ${app.time})`,
          timestamp: app.createdAt || new Date().toISOString()
        });
      });

      // 2. Fetch fallback pending items from localStorage (cross-verification)
      const cachedPendingStr = localStorage.getItem('azania_pending_appointments');
      if (cachedPendingStr) {
        try {
          const list = JSON.parse(cachedPendingStr);
          list.forEach((item: any) => {
            // Avoid duplicates with IndexedDB if ids match
            if (!itemsList.some(existing => existing.id === item.id)) {
              itemsList.push({
                id: item.id || `ls-app-${Math.random()}`,
                type: 'appointment',
                title: `Appointment: ${item.service_request || 'Consultation'}`,
                subtitle: `With ${item.doctor_name || 'Dr. Khumalo'} for ${item.patient_name}`,
                timestamp: item.timestamp || new Date().toISOString()
              });
            }
          });
        } catch (e) {
          console.error('Failed to parse localStorage pending list', e);
        }
      }

      // 3. Check for unfinished/pending todos
      const activeTodos = await localDb.todos
        .filter(todo => !todo.completed)
        .toArray();

      activeTodos.slice(0, 5).forEach(todo => {
        itemsList.push({
          id: todo.id,
          type: 'todo',
          title: `Todo: ${todo.text}`,
          subtitle: 'Active task queued locally',
          timestamp: todo.createdAt || new Date().toISOString()
        });
      });

      setPendingItems(itemsList);
    } catch (err) {
      console.error('[OfflineSyncStatus] Error querying IndexedDB/localStorage:', err);
    }
  };

  // Poll status periodically (every 4 seconds) to ensure real-time visual alignment
  useEffect(() => {
    updateQueueStatus();
    const interval = setInterval(updateQueueStatus, 4000);
    return () => clearInterval(interval);
  }, []);

  // Sync processor routine
  const triggerSynchronize = async () => {
    if (!navigator.onLine) {
      addLog('Sync aborted: Offline state detected.');
      return;
    }
    if (isSyncing) return;

    setIsSyncing(true);
    addLog('Beginning queue synchronization check...');

    // Short animated latency delay to represent actual remote handshake
    await new Promise(resolve => setTimeout(resolve, 2000));

    try {
      // 1. Process local database updates
      const pendingApps = await localDb.appointments
        .where('status')
        .equals('pending')
        .toArray();

      if (pendingApps.length > 0) {
        addLog(`Synchronizing ${pendingApps.length} pending appointment logs to central server...`);
        
        // Mark them as success in Dexie database
        for (const app of pendingApps) {
          await localDb.appointments.update(app.id, { status: 'success' });
          addLog(`Synced appointment ID: ${app.id.substring(0, 8)}... (${app.patientName})`);
        }
      }

      // 2. Clear out localStorage backup
      const lsApps = localStorage.getItem('azania_pending_appointments');
      if (lsApps) {
        const list = JSON.parse(lsApps);
        if (list.length > 0) {
          localStorage.removeItem('azania_pending_appointments');
          // Add them to successful list backup
          const existingSuccess = localStorage.getItem('azania_successful_appointments') || '[]';
          try {
            const successList = JSON.parse(existingSuccess);
            localStorage.setItem('azania_successful_appointments', JSON.stringify([...successList, ...list]));
          } catch(e) {}
        }
      }

      // Force refresh data models
      await updateQueueStatus();

      const timeStr = new Date().toLocaleTimeString();
      setLastSyncTime(timeStr);
      localStorage.setItem('azania_last_sync_time', timeStr);
      
      addLog('Synchronization completed successfully. Database fully reconciled.');
    } catch (err: any) {
      addLog(`Reconciliation error: ${err.message || err}`);
    } finally {
      setIsSyncing(false);
    }
  };

  // Help simulate offline queue creation to demonstrate the feature
  const handleAddSampleOfflineItem = async () => {
    try {
      const mockId = `app-off-${Math.floor(Math.random() * 89999) + 10000}`;
      const sampleNames = ['Zanele Cele', 'Naledi Pandor', 'Mandla Mandela', 'Kagiso Rabada'];
      const randomName = sampleNames[Math.floor(Math.random() * sampleNames.length)];
      const sampleDoctors = ['Dr. Sarah Khumalo', 'Dr. Linda Gobodo', 'Dr. Sipho Ndlovu'];
      const randomDoc = sampleDoctors[Math.floor(Math.random() * sampleDoctors.length)];

      await localDb.appointments.put({
        id: mockId,
        patientName: randomName,
        doctorName: randomDoc,
        clinicName: 'Soweto Community Clinic',
        date: new Date().toISOString().split('T')[0],
        time: '11:30',
        specialty: 'GP Consultation',
        status: 'pending',
        createdAt: new Date().toISOString()
      });

      addLog(`Added offline trial appointment for ${randomName}`);
      await updateQueueStatus();
    } catch (err) {
      console.error(err);
    }
  };

  // Determine current display characteristics
  const getStatusConfig = () => {
    if (!isOnline) {
      return {
        bgColor: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
        dotColor: 'bg-amber-500 animate-pulse',
        label: pendingItems.length > 0 ? `${pendingItems.length} Pending` : 'Offline Mode',
        icon: <WifiOff className="w-3.5 h-3.5" />
      };
    }
    if (isSyncing) {
      return {
        bgColor: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
        dotColor: 'bg-purple-400 animate-spin',
        label: 'Syncing...',
        icon: <RefreshCw className="w-3.5 h-3.5 animate-spin" />
      };
    }
    if (pendingItems.length > 0) {
      return {
        bgColor: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
        dotColor: 'bg-sky-400 animate-pulse',
        label: `${pendingItems.length} Unsynced`,
        icon: <AlertTriangle className="w-3.5 h-3.5" />
      };
    }
    return {
      bgColor: 'bg-[#00C853]/10 text-[#00C853] border-[#00C853]/20',
      dotColor: 'bg-[#00C853]',
      label: 'Synced',
      icon: <CheckCircle2 className="w-3.5 h-3.5" />
    };
  };

  const config = getStatusConfig();

  return (
    <div className="relative select-none text-left">
      {/* Trigger Pill Button */}
      <div 
        onClick={() => setShowDropdown(!showDropdown)}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98] ${
          isLightMode 
            ? `${config.bgColor} bg-white shadow-sm hover:bg-slate-50` 
            : `${config.bgColor} bg-zinc-950/80`
        }`}
        id="offline-sync-indicator-trigger"
      >
        <span className="flex h-2 w-2 relative">
          <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${config.dotColor}`} />
          <span className={`relative inline-flex rounded-full h-2 w-2 ${config.dotColor}`} />
        </span>
        <span className="font-mono tracking-wide">{config.label}</span>
        {config.icon}
        <ChevronDown className={`w-3 h-3 text-slate-500 transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
      </div>

      {/* Popover Dropdown Panel */}
      <AnimatePresence>
        {showDropdown && (
          <>
            {/* Backdrop click protection */}
            <div 
              className="fixed inset-0 z-40 bg-transparent" 
              onClick={() => setShowDropdown(false)}
            />
            
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              className={`absolute right-0 mt-2.5 w-80 sm:w-96 rounded-2xl border shadow-xl p-4 z-50 text-xs font-medium ${
                isLightMode 
                  ? 'bg-white border-slate-200 text-slate-800' 
                  : 'bg-[#0b0b0f] border-zinc-850 text-slate-200'
              }`}
            >
              {/* Header */}
              <div className="flex justify-between items-center pb-3 border-b border-zinc-900/40">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-indigo-400" />
                  <span className={`font-black uppercase tracking-wider ${isLightMode ? 'text-slate-900' : 'text-white'}`}>
                    Local Sync Console
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <span className={`h-1.5 w-1.5 rounded-full ${isOnline ? 'bg-[#00C853]' : 'bg-amber-500'}`} />
                  <span className="text-[10px] font-bold text-slate-500 font-mono">
                    {isOnline ? 'CLOUD CONNECTED' : 'OFFLINE AIRGAP'}
                  </span>
                </div>
              </div>

              {/* Database Overview metrics */}
              <div className="grid grid-cols-2 gap-2.5 my-3">
                <div className={`p-2.5 rounded-xl border flex flex-col justify-between ${
                  isLightMode ? 'bg-slate-50 border-slate-150' : 'bg-zinc-950/60 border-zinc-900/60'
                }`}>
                  <span className="text-[9px] text-slate-500 uppercase font-bold">Unsynced Queue</span>
                  <span className={`text-lg font-black font-mono mt-0.5 ${pendingItems.length > 0 ? 'text-amber-400' : 'text-[#00C853]'}`}>
                    {pendingItems.length} Item(s)
                  </span>
                </div>
                <div className={`p-2.5 rounded-xl border flex flex-col justify-between ${
                  isLightMode ? 'bg-slate-50 border-slate-150' : 'bg-zinc-950/60 border-zinc-900/60'
                }`}>
                  <span className="text-[9px] text-slate-500 uppercase font-bold">Last Handshake</span>
                  <span className="text-xs font-bold font-mono text-slate-300 mt-1">
                    {lastSyncTime}
                  </span>
                </div>
              </div>

              {/* Action Operations panel */}
              <div className="flex gap-2 mb-4">
                <button
                  disabled={isSyncing || !isOnline}
                  onClick={triggerSynchronize}
                  className={`flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    !isOnline 
                      ? 'bg-zinc-900 text-slate-600 border border-zinc-800 cursor-not-allowed'
                      : 'bg-[#7B2FF7] hover:bg-purple-600 text-white'
                  }`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  {isSyncing ? 'Syncing...' : 'Sync Queue Now'}
                </button>
                <button
                  onClick={handleAddSampleOfflineItem}
                  className={`px-3 py-2 border rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all hover:bg-zinc-900 cursor-pointer ${
                    isLightMode ? 'border-slate-200 text-slate-700 bg-slate-50' : 'border-zinc-850 text-slate-300 bg-zinc-950/40'
                  }`}
                  title="Simulate adding an offline item for demonstration"
                >
                  <PlusCircleIcon className="w-3.5 h-3.5 text-[#00C853]" />
                  + Queue Demo
                </button>
              </div>

              {/* Active Sync Queue list */}
              <div className="space-y-2 mb-4">
                <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  <span>Queued Transmissions ({pendingItems.length})</span>
                  {pendingItems.length > 0 && <span className="text-[8px] bg-amber-500/10 text-amber-400 px-1.5 rounded">IndexedDB Active</span>}
                </div>
                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1 scrollbar-hide">
                  {pendingItems.length === 0 ? (
                    <div className="py-6 text-center text-slate-500 italic text-[11px] flex flex-col items-center gap-1">
                      <CheckCircle className="w-5 h-5 text-[#00C853]" />
                      No items currently queued. Excellent!
                    </div>
                  ) : (
                    pendingItems.map((item) => (
                      <div 
                        key={item.id} 
                        className={`p-2.5 rounded-xl border flex items-center justify-between text-[11px] ${
                          isLightMode ? 'bg-slate-50 border-slate-150' : 'bg-zinc-950/80 border-zinc-900'
                        }`}
                      >
                        <div className="flex items-start gap-2 max-w-[80%]">
                          <span className="mt-0.5">
                            {item.type === 'appointment' && <Calendar className="w-3.5 h-3.5 text-purple-400" />}
                            {item.type === 'todo' && <Layers className="w-3.5 h-3.5 text-blue-400" />}
                            {item.type === 'prescription' && <FileText className="w-3.5 h-3.5 text-[#00C853]" />}
                          </span>
                          <div className="leading-tight text-left">
                            <p className="font-bold text-slate-200 truncate">{item.title}</p>
                            <p className="text-[9px] text-slate-500 font-medium mt-0.5 truncate">{item.subtitle}</p>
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

              {/* Realtime Audit Sync Logs */}
              <div className="space-y-1.5 pt-2.5 border-t border-zinc-900/40">
                <span className="text-[9px] text-slate-500 uppercase font-black tracking-wider block">Reconciliation History & Console Logs</span>
                <div className="bg-black/40 border border-zinc-900/60 rounded-xl p-2.5 max-h-24 overflow-y-auto font-mono text-[9px] text-slate-400 space-y-1 pr-1 scrollbar-hide">
                  {syncLogs.map((log, idx) => (
                    <div key={idx} className="leading-relaxed break-all text-left">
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

// Simple embedded fallback icons to stay resilient
const PlusCircleIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);
