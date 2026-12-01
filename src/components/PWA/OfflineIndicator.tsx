import React from 'react';
import { WifiOff, ShieldCheck } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-4 right-4 sm:left-auto sm:right-6 sm:w-auto z-50 flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-amber-600 to-orange-600 px-4 py-2.5 text-xs font-bold text-white shadow-2xl border border-amber-400/40 animate-fade-in backdrop-blur-md"
    >
      <div className="flex items-center gap-2.5">
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white" />
        </span>
        <WifiOff className="w-4 h-4 text-amber-100" />
        <span className="leading-tight">
          Offline Mode — Dexie IndexedDB local ledger active. Transactions queued for sync.
        </span>
      </div>
      <div className="flex items-center gap-1 text-[10px] bg-black/20 px-2 py-0.5 rounded-lg text-amber-100 font-mono">
        <ShieldCheck className="w-3 h-3 text-amber-200" />
        <span>POPIA SECURE</span>
      </div>
    </div>
  );
};
