import React from 'react';
import { 
  LayoutGrid, ShoppingBag, Package, ClipboardList, Users, Store, Shirt, 
  Sparkles, Calendar, Truck, Coins, BarChart3, Users2, FileCheck, FileSpreadsheet, 
  Settings, LogOut, ShieldAlert, ShieldCheck, Cpu, Heart, ChevronDown, Wallet, UserCircle,
  Cloud, ExternalLink, Globe, Bot
} from 'lucide-react';
import { TabType, RoleType } from './types';

interface SidebarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  role: RoleType;
  setRole: (role: RoleType) => void;
  onLogout: () => void;
  isLightMode: boolean;
  onClose?: () => void;
  onRequestEscalation?: () => void;
  onRequestAdminReview?: () => void;
  onRequestSecurityAudits?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  role,
  setRole,
  onLogout,
  isLightMode,
  onClose,
  onRequestEscalation,
  onRequestAdminReview,
  onRequestSecurityAudits,
}) => {
  const categories = [
    {
      title: 'COMMERCE CORE',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid, roles: ['admin', 'merchant', 'manager', 'cashier', 'inventory', 'driver', 'customer'] },
        { id: 'profile', label: 'Ecosystem Profile', icon: UserCircle, roles: ['admin', 'merchant', 'manager', 'cashier', 'inventory', 'driver', 'customer'] },
        { id: 'pos', label: 'POS Terminal', icon: ShoppingBag, roles: ['admin', 'merchant', 'manager', 'cashier'] },
        { id: 'inventory', label: 'Inventory', icon: Package, roles: ['admin', 'merchant', 'manager', 'inventory'] },
        { id: 'orders', label: 'Orders Log', icon: ClipboardList, roles: ['admin', 'merchant', 'manager', 'cashier', 'driver'] },
        { 
          id: 'full_merchant', 
          label: 'Full Merchant Portal ↗', 
          icon: ExternalLink, 
          roles: ['admin', 'merchant', 'manager', 'cashier', 'inventory', 'driver', 'customer'],
          externalUrl: 'https://ais-pre-q26oxooml4asdmgmqsc7sr-654734640551.europe-west2.run.app' 
        },
      ]
    },
    {
      title: 'CLIENTS & CUSTOMER',
      items: [
        { id: 'crm', label: 'Customers CRM', icon: Users, roles: ['admin', 'merchant', 'manager'] },
        { id: 'marketplace', label: 'FAM HUB Shop', icon: Store, roles: ['admin', 'merchant', 'customer'] },
        { id: 'tryon', label: 'Virtual Try-On', icon: Shirt, roles: ['admin', 'merchant', 'customer'] },
        { id: 'beauty', label: 'Beauty AI Sim', icon: Sparkles, roles: ['admin', 'merchant', 'customer'] },
      ]
    },
    {
      title: 'OPERATIONS & REWARDS',
      items: [
        { id: 'ai_workflows', label: 'AI Agent Workflows & BOSH', icon: Bot, roles: ['admin', 'merchant', 'manager', 'cashier', 'inventory', 'driver', 'customer'] },
        { id: 'appointments', label: 'Appointments', icon: Calendar, roles: ['admin', 'merchant', 'manager', 'customer'] },
        { id: 'delivery', label: 'CCC Logistics', icon: Truck, roles: ['admin', 'merchant', 'driver'] },
        { id: 'rewards', label: 'Sheleni Rewards', icon: Coins, roles: ['admin', 'merchant', 'customer'] },
      ]
    },
    {
      title: 'ADMIN & SYSTEM',
      items: [
        { id: 'analytics', label: 'Analytics Insights', icon: BarChart3, roles: ['admin', 'merchant', 'manager'] },
        { id: 'suppliers', label: 'B2B Suppliers', icon: Users2, roles: ['admin', 'merchant', 'inventory'] },
        { id: 'purchase_orders', label: 'Purchase Orders', icon: FileCheck, roles: ['admin', 'merchant', 'inventory'] },
        { id: 'reports', label: 'Reports Hub', icon: FileSpreadsheet, roles: ['admin', 'merchant'] },
        { id: 'workspace_explorer', label: 'Workspace Cloud Hub', icon: Cloud, roles: ['admin', 'merchant', 'manager'] },
        { id: 'famhub_master', label: 'FAMHUB Master Blueprint', icon: Globe, roles: ['admin', 'merchant', 'manager', 'cashier', 'inventory', 'driver', 'customer'] },
        { id: 'sync_monitor', label: 'Sync Monitor', icon: Cpu, roles: ['admin', 'merchant', 'manager'] },
        { id: 'security_audit', label: 'POPIA Security Logs', icon: ShieldAlert, roles: ['admin', 'merchant', 'manager', 'customer'] },
        { id: 'settings', label: 'BOS Settings', icon: Settings, roles: ['admin', 'merchant', 'manager'] },
      ]
    }
  ];

  const roleLabels: Record<RoleType, string> = {
    admin: 'Super Admin',
    merchant: 'Owner / Merchant',
    merchant_owner: 'Merchant Owner',
    merchant_staff: 'Merchant Staff',
    manager: 'Store Manager',
    cashier: 'POS Cashier',
    inventory: 'Stock Manager',
    driver: 'CCC Logistics Driver',
    customer: 'Ecosystem Citizen',
    public_visitor: 'Public Visitor',
    famhub_admin: 'FAM Hub Admin'
  };

  const getRoleBadgeColor = (r: RoleType) => {
    switch (r) {
      case 'admin':
      case 'famhub_admin':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/25';
      case 'merchant':
      case 'merchant_owner':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25';
      case 'merchant_staff':
      case 'cashier':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/25';
      case 'manager':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/25';
      case 'inventory':
        return 'bg-pink-500/10 text-pink-400 border-pink-500/25';
      case 'driver':
        return 'bg-teal-500/10 text-teal-400 border-teal-500/25';
      case 'customer':
      case 'public_visitor':
      default:
        return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25';
    }
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {onClose && (
        <div 
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden" 
        />
      )}

      <aside className={`w-64 shrink-0 flex flex-col h-screen border-r overflow-hidden transition-colors duration-200 z-50 fixed inset-y-0 left-0 lg:static lg:z-auto ${
        isLightMode 
          ? 'bg-white border-slate-150 text-slate-800' 
          : 'bg-zinc-950 border-zinc-900 text-slate-100'
      }`}>
        {/* Brand Header */}
        <div className={`p-6 border-b flex items-center justify-between gap-3 shrink-0 ${isLightMode ? 'border-slate-150' : 'border-zinc-900'}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-tr from-[#7B2FF7] to-[#00C853] rounded-xl flex items-center justify-center text-white font-extrabold shadow-lg shadow-purple-500/10 select-none">
              ✨
            </div>
            <div>
              <h2 className="font-black text-sm tracking-widest leading-none">AZANIA OS</h2>
              <span className="text-[9px] text-[#7B2FF7] font-black tracking-widest uppercase mt-1 block">BOS OPERATIVE</span>
            </div>
          </div>

          {onClose && (
            <button
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-zinc-800 transition-colors"
              aria-label="Close sidebar navigation"
            >
              ✕
            </button>
          )}
        </div>

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-hide select-none">
        {categories.map((cat, idx) => (
          <div key={idx} className="space-y-1">
            <h4 className={`text-[9px] font-black tracking-wider uppercase px-3 mb-2 opacity-40`}>
              {cat.title}
            </h4>
            <div className="space-y-0.5">
              {cat.items.map(item => {
                const isAuthorized = item.roles.includes(role);
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                const externalUrl = (item as any).externalUrl;

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      if (externalUrl) {
                        window.open(externalUrl, '_blank', 'noopener,noreferrer');
                      } else {
                        setActiveTab(item.id as TabType);
                      }
                      if (onClose) onClose();
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl font-bold text-xs transition-all relative ${
                      !isAuthorized 
                        ? 'opacity-60 hover:opacity-100 cursor-pointer' 
                        : externalUrl
                          ? isLightMode
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80 border border-emerald-200/60'
                            : 'bg-emerald-950/40 text-emerald-400 hover:bg-emerald-900/40 border border-emerald-500/20'
                          : isActive 
                            ? isLightMode
                              ? 'bg-purple-50 text-[#7B2FF7]'
                              : 'bg-zinc-900 text-[#7B2FF7] border-l-2 border-[#7B2FF7] rounded-l-none'
                            : isLightMode 
                              ? 'text-slate-605 hover:bg-slate-50 hover:text-slate-900' 
                              : 'text-slate-400 hover:bg-zinc-900 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 shrink-0 ${externalUrl ? 'text-emerald-400' : isActive ? 'text-[#7B2FF7]' : 'opacity-70'}`} />
                      <span>{item.label}</span>
                    </div>
                    {externalUrl && (
                      <span className="text-[8px] uppercase font-black bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/30">
                        LIVE
                      </span>
                    )}
                    {!isAuthorized && (
                      <span className="text-[8px] uppercase bg-zinc-850 px-1 py-0.5 rounded opacity-60">
                        Lock
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* User Account / Sim Widget */}
      <div className={`p-4 border-t shrink-0 space-y-3 ${isLightMode ? 'border-slate-150 bg-slate-50' : 'border-zinc-900 bg-zinc-950/40'}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-tr from-[#7B2FF7] to-[#00C853] rounded-xl flex items-center justify-center font-black text-sm text-white shadow-md">
            {role.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1 text-left leading-tight">
            <h4 className="text-xs font-extrabold truncate">
              {role === 'admin' ? 'Thabo Molefe' : role === 'customer' ? 'Amatha Nkosi' : 'Nomsa Khumalo'}
            </h4>
            <span className={`inline-block border text-[8px] font-black uppercase px-2 py-0.5 rounded-full mt-1 ${getRoleBadgeColor(role)}`}>
              {roleLabels[role]}
            </span>
          </div>
        </div>

        {/* Escalation & Admin Review Quick Triggers */}
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            onClick={() => onRequestEscalation && onRequestEscalation()}
            className="flex items-center justify-center gap-1 py-1.5 px-2 bg-purple-500/10 hover:bg-purple-500/20 text-[#7B2FF7] border border-purple-500/30 rounded-xl font-black text-[9.5px] uppercase tracking-wider transition-all cursor-pointer"
            title="Request Privileged Role Elevation (Firebase Function Alert)"
          >
            <ShieldAlert className="w-3 h-3 text-amber-400 shrink-0" />
            <span>Escalate</span>
          </button>

          <button
            onClick={() => onRequestAdminReview && onRequestAdminReview()}
            className="flex items-center justify-center gap-1 py-1.5 px-2 bg-zinc-850 hover:bg-zinc-800 text-slate-300 border border-zinc-750 rounded-xl font-black text-[9.5px] uppercase tracking-wider transition-all cursor-pointer"
            title="Open Admin Role Review & Email Logs"
          >
            <ShieldAlert className="w-3 h-3 text-purple-400 shrink-0" />
            <span>Admin Review</span>
          </button>
        </div>

        {/* Security Audits & Geotagged Data Vault Trigger */}
        <button
          onClick={() => onRequestSecurityAudits && onRequestSecurityAudits()}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-black text-[10px] uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-sm"
          title="Open POPIA Security Audits & Master Admin Geotag Vault"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>Security Audits Vault</span>
        </button>

        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-1.5 py-2 hover:bg-red-500/10 hover:text-red-500 text-slate-400 font-extrabold text-[10.5px] uppercase tracking-wider rounded-xl transition-all cursor-pointer min-h-[38px]"
        >
          <LogOut className="w-3.5 h-3.5" />
          Exit Session
        </button>
      </div>
    </aside>
  </>
  );
};
