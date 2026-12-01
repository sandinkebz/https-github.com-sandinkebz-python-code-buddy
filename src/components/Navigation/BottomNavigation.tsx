import React, { useState } from 'react';
import { Home, Wallet, Calendar, Sparkles, Grid, X, ChevronRight, LogOut, Store, ShoppingBag, Package, UserCircle, ShieldAlert, Settings, Coins, Bot } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { TabType, RoleType } from '../CommerceOS/types';
import { PWAInstallButton } from '../PWA/PWAInstallButton';

export interface BottomNavigationProps {
  activeTab?: string | TabType;
  setActiveTab?: (tab: any) => void;
  role?: RoleType;
  setRole?: (role: RoleType) => void;
  isLightMode?: boolean;
  sheleniCoins?: number;
  onLogout?: () => void;
  onToggleAssistant?: () => void;
  isChatOpen?: boolean;
}

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  activeTab = 'dashboard',
  setActiveTab = () => {},
  role = 'merchant',
  setRole = () => {},
  isLightMode = false,
  sheleniCoins = 450,
  onLogout,
  onToggleAssistant,
  isChatOpen = false
}) => {
  const [isMenuSheetOpen, setIsMenuSheetOpen] = useState(false);

  // Core navigation items requested: Home, Wallet, Appointments/Calendar, Assistant (Sparkles), Menu (Grid)
  const navItems = [
    { id: 'dashboard', label: 'Home', icon: Home, isAction: false },
    { id: 'wallet', label: 'Wallet', icon: Wallet, isAction: false },
    { id: 'appointments', label: 'Calendar', icon: Calendar, isAction: false },
    { id: 'assistant', label: 'Assistant', icon: Sparkles, isAction: true, actionType: 'assistant' },
    { id: 'menu', label: 'Menu', icon: Grid, isAction: true, actionType: 'menu' },
  ];

  const handleNavClick = (item: typeof navItems[0]) => {
    if (item.isAction) {
      if (item.actionType === 'assistant') {
        if (onToggleAssistant) {
          onToggleAssistant();
        }
      } else if (item.actionType === 'menu') {
        setIsMenuSheetOpen(true);
      }
    } else {
      setActiveTab(item.id as TabType);
      setIsMenuSheetOpen(false);
    }
  };

  const featureGroups = [
    {
      title: 'CORE PLATFORM',
      items: [
        { id: 'dashboard', label: 'Dashboard Home', icon: Home, desc: 'Sales metrics & system overview' },
        { id: 'ai_workflows', label: 'AI Agents & BOSH', icon: Bot, desc: 'AI agent orchestration & catalog' },
        { id: 'wallet', label: 'Sovereign Wallet', icon: Wallet, desc: 'Crypto, Sheleni coins & card vault' },
        { id: 'appointments', label: 'Appointments Calendar', icon: Calendar, desc: 'Book medical & service consultations' },
        { id: 'marketplace', label: 'FAM HUB Store', icon: Store, desc: 'Cooperative digital storefront' },
        { id: 'pos', label: 'POS Terminal', icon: ShoppingBag, desc: 'Tap-to-pay & split cash register' },
        { id: 'inventory', label: 'Stock Control', icon: Package, desc: 'Real-time inventory & restocking' },
      ]
    },
    {
      title: 'ECOSYSTEM & COMPLIANCE',
      items: [
        { id: 'profile', label: 'Profile & Passkeys', icon: UserCircle, desc: 'Biometric credential management' },
        { id: 'rewards', label: 'Sheleni Rewards', icon: Coins, desc: 'Loyalty coins balance & history' },
        { id: 'security_audit', label: 'POPIA Audit Logs', icon: ShieldAlert, desc: 'Cryptographic security handshakes' },
        { id: 'settings', label: 'System Settings', icon: Settings, desc: 'Store preferences & node config' },
      ]
    }
  ];

  return (
    <>
      {/* Fixed Bottom Navigation Bar for Mobile and Tablet View */}
      <nav
        aria-label="Bottom Navigation Bar"
        className={`fixed bottom-0 left-0 right-0 z-40 lg:hidden border-t backdrop-blur-xl transition-colors select-none ${
          isLightMode
            ? 'bg-white/95 border-slate-200 text-slate-800 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]'
            : 'bg-zinc-950/95 border-zinc-800/90 text-slate-100 shadow-[0_-4px_25px_rgba(0,0,0,0.5)]'
        }`}
      >
        <div className="max-w-md mx-auto px-2 py-1 flex items-center justify-around h-16">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isAssistantItem = item.actionType === 'assistant';
            const isActive = isAssistantItem
              ? isChatOpen
              : item.id === activeTab && !item.isAction;

            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item)}
                aria-label={`Navigate to ${item.label}`}
                className="flex-1 flex flex-col items-center justify-center h-full min-h-[44px] min-w-[44px] py-1 relative group cursor-pointer transition-all"
              >
                <motion.div
                  whileTap={{ scale: 0.88 }}
                  className="relative flex items-center justify-center"
                >
                  <Icon
                    className={`w-5 h-5 transition-all duration-200 ${
                      isActive
                        ? 'text-[#7B2FF7] scale-110'
                        : isLightMode
                        ? 'text-slate-500 group-hover:text-slate-900'
                        : 'text-slate-400 group-hover:text-white'
                    }`}
                  />
                  {isActive && (
                    <motion.div
                      layoutId="bottomNavDot"
                      className="absolute -bottom-1.5 w-1.5 h-1.5 rounded-full bg-[#7B2FF7]"
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    />
                  )}
                </motion.div>

                <span
                  className={`text-[10px] font-bold mt-1 tracking-tight transition-colors ${
                    isActive
                      ? 'text-[#7B2FF7] font-black'
                      : isLightMode
                      ? 'text-slate-500'
                      : 'text-slate-400'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Airbnb / Instagram Inspired Full Feature Drawer Sheet */}
      <AnimatePresence>
        {isMenuSheetOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end bg-black/75 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMenuSheetOpen(false)}
              className="flex-1"
            />

            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 350, damping: 32 }}
              className={`w-full max-h-[85vh] rounded-t-3xl border-t overflow-hidden flex flex-col shadow-2xl ${
                isLightMode ? 'bg-white border-slate-200 text-slate-900' : 'bg-zinc-950 border-zinc-800 text-white'
              }`}
            >
              {/* Top Handle & Title */}
              <div className="pt-3 pb-2 px-6 flex flex-col items-center border-b border-zinc-800/50 relative shrink-0">
                <div className="w-12 h-1.5 bg-zinc-700/60 rounded-full mb-3" />

                <div className="w-full flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">✨</span>
                    <div>
                      <h3 className="text-xs font-black uppercase tracking-wider text-[#7B2FF7]">
                        Azania Navigation Menu
                      </h3>
                      <p className="text-[10px] text-slate-400">Instagram & Airbnb Mobile Layout</p>
                    </div>
                  </div>

                  <button
                    onClick={() => setIsMenuSheetOpen(false)}
                    aria-label="Close navigation drawer"
                    className="w-8 h-8 rounded-full bg-zinc-800/80 hover:bg-zinc-700 text-slate-300 flex items-center justify-center font-bold text-xs cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
                {/* PWA Install Banner */}
                <PWAInstallButton variant="banner" isLightMode={isLightMode} />

                {/* Persona Switcher */}
                <div className={`p-4 rounded-2xl border space-y-2 ${isLightMode ? 'bg-slate-50 border-slate-200' : 'bg-zinc-900/60 border-zinc-850'}`}>
                  <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block">System Persona Role</span>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as RoleType)}
                    aria-label="Switch active system persona role"
                    className="w-full bg-zinc-950 border border-zinc-800 text-xs font-bold text-white p-2.5 rounded-xl focus:outline-none focus:border-[#7B2FF7] cursor-pointer"
                  >
                    <option value="merchant">Role: Owner / Merchant</option>
                    <option value="admin">Role: Super Admin</option>
                    <option value="manager">Role: Store Manager</option>
                    <option value="cashier">Role: POS Cashier</option>
                    <option value="inventory">Role: Stock Manager</option>
                    <option value="driver">Role: CCC Driver</option>
                    <option value="customer">Role: Ecosystem Citizen</option>
                  </select>
                </div>

                {/* Feature Categories */}
                {featureGroups.map((group) => (
                  <div key={group.title} className="space-y-2">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                      {group.title}
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {group.items.map((item) => {
                        const ItemIcon = item.icon;
                        const isCurrent = activeTab === item.id;

                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              setActiveTab(item.id);
                              setIsMenuSheetOpen(false);
                            }}
                            aria-label={`Open ${item.label}`}
                            className={`p-3 rounded-2xl border text-left transition-all flex items-center justify-between cursor-pointer ${
                              isCurrent
                                ? 'bg-purple-950/40 border-[#7B2FF7] text-white shadow-md'
                                : isLightMode
                                ? 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-800'
                                : 'bg-zinc-900/40 border-zinc-850 hover:bg-zinc-850 text-slate-200'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                isCurrent ? 'bg-[#7B2FF7] text-white' : 'bg-zinc-800 text-slate-300'
                              }`}>
                                <ItemIcon className="w-4 h-4" />
                              </div>
                              <div>
                                <h5 className="text-xs font-extrabold">{item.label}</h5>
                                <p className="text-[10px] text-slate-400 line-clamp-1">{item.desc}</p>
                              </div>
                            </div>
                            <ChevronRight className={`w-4 h-4 ${isCurrent ? 'text-[#7B2FF7]' : 'text-slate-600'}`} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                {/* Footer status */}
                <div className="pt-4 border-t border-zinc-800 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 font-black text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-xl">
                    <span>🪙</span>
                    <span>{sheleniCoins} Sheleni Coins</span>
                  </div>

                  {onLogout && (
                    <button
                      onClick={() => {
                        setIsMenuSheetOpen(false);
                        onLogout();
                      }}
                      className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Logout
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
