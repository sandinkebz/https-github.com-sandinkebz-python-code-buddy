import React, { useState } from 'react';
import { Download, Smartphone, X, Check, Share2, PlusSquare } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export interface PWAInstallButtonProps {
  variant?: 'compact' | 'full' | 'banner';
  className?: string;
  isLightMode?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  className = '',
  isLightMode = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  // If already running as an installed PWA in standalone mode, suppress
  if (isInstalled) {
    return null;
  }

  // Handle Chrome / Android prompt
  const handleInstallClick = async () => {
    if (isInstallable) {
      setIsInstalling(true);
      try {
        await install();
      } finally {
        setIsInstalling(false);
      }
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  // If not installable and not iOS (e.g. unsupported desktop browser), hide
  if (!isInstallable && !isIOS) {
    return null;
  }

  return (
    <>
      {variant === 'banner' ? (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border transition-all text-xs ${
            isLightMode
              ? 'bg-gradient-to-r from-purple-50 to-indigo-50 border-purple-200 text-slate-800'
              : 'bg-gradient-to-r from-purple-950/60 to-indigo-950/60 border-purple-800/40 text-purple-100'
          } ${className}`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#7B2FF7] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <p className="font-extrabold text-[12px] leading-tight">Install FAMHUB App</p>
              <p className="text-[10px] opacity-75">1-Tap launch, offline wallet & fast POS</p>
            </div>
          </div>

          <button
            onClick={handleInstallClick}
            disabled={isInstalling}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#7B2FF7] hover:bg-[#6825d1] text-white font-bold text-xs shadow-sm transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isInstalling ? 'Installing...' : 'Install'}</span>
          </button>
        </div>
      ) : (
        <button
          onClick={handleInstallClick}
          disabled={isInstalling}
          aria-label="Install FAMHUB PWA"
          title="Install FAMHUB PWA on your home screen"
          className={`flex items-center gap-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm ${
            variant === 'full'
              ? 'px-3.5 py-2 bg-[#7B2FF7] hover:bg-[#6926d4] text-white'
              : isLightMode
              ? 'px-2.5 py-1.5 bg-purple-100 hover:bg-purple-200 text-purple-900 border border-purple-200'
              : 'px-2.5 py-1.5 bg-purple-950/60 hover:bg-purple-900/80 text-purple-200 border border-purple-800/60'
          } ${className}`}
        >
          <Download className="w-3.5 h-3.5 text-current" />
          <span>{isIOS ? 'Install on iOS' : 'Install PWA'}</span>
        </button>
      )}

      {/* iOS Safari Installation Guide Modal */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div
            className={`w-full max-w-sm rounded-2xl p-6 shadow-2xl border ${
              isLightMode
                ? 'bg-white border-slate-200 text-slate-900'
                : 'bg-zinc-900 border-zinc-800 text-white'
            }`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#7B2FF7] text-white flex items-center justify-center">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold">Install on iPhone / iPad</h3>
                  <p className="text-[10px] text-slate-400">Add to your Home Screen in 2 taps</p>
                </div>
              </div>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="w-7 h-7 rounded-full bg-zinc-800 text-slate-300 flex items-center justify-center hover:bg-zinc-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs leading-relaxed">
              <div className="flex items-start gap-3 p-3 rounded-xl bg-purple-500/10 border border-purple-500/20">
                <Share2 className="w-5 h-5 text-[#7B2FF7] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-200">1. Tap the Share button</p>
                  <p className="text-[11px] text-slate-400">Located in Safari's bottom toolbar (square with upward arrow).</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-purple-500/10 border border-purple-500/20">
                <PlusSquare className="w-5 h-5 text-[#7B2FF7] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-200">2. Select "Add to Home Screen"</p>
                  <p className="text-[11px] text-slate-400">Scroll down in the share sheet and tap <strong>Add to Home Screen</strong>.</p>
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full rounded-xl bg-[#7B2FF7] hover:bg-[#6825d1] py-2.5 text-xs font-bold text-white shadow-md transition-all cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
