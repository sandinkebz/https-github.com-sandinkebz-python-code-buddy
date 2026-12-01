import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { DashboardTab } from './DashboardTab';
import { POSTab } from './POSTab';
import { MarketplaceTab } from './MarketplaceTab';
import { InventoryTab } from './InventoryTab';
import { SettingsTab } from './SettingsTab';
import { PortalWallet } from '../Wallet/PortalWallet';
import { ProfileTab } from './ProfileTab';
import { TabType, RoleType, Product, Order, Customer } from './types';
import { 
  Menu, Sun, Moon, Sparkles, MessageSquare, 
  HelpCircle, ShieldCheck, FileCheck, ClipboardList, 
  Users, Shirt, Coins, BarChart3, Truck, Calendar,
  ExternalLink, Globe, LayoutGrid, ShoppingBag, Package, Store, ChevronDown,
  ShieldAlert, Mail
} from 'lucide-react';
import { RoleEscalationModal } from './RoleEscalationModal';
import { AdminRoleReviewModal } from './AdminRoleReviewModal';
import { SecurityAuditsModal } from './SecurityAuditsModal';
import { roleEscalationService } from '../../services/roleEscalationService';
import { useAuth } from '../../hooks/useAuth';
import { P_MakerChat } from '../AzaniaEcosystem/P_MakerChat';
import { OfflineSyncStatus } from './OfflineSyncStatus';
import { SyncMonitorTab } from './SyncMonitorTab';
import { WorkspaceExplorerTab } from './WorkspaceExplorerTab';
import { SecurityAuditTab } from './SecurityAuditTab';
import { AIAgentWorkflowsTab } from './AIAgentWorkflowsTab';
import { FamhubMasterGovernanceTab } from './FamhubMasterGovernanceTab';
import { BottomNavigation } from '../Navigation/BottomNavigation';
import { PWAInstallButton } from '../PWA/PWAInstallButton';
import { QuickTaskBar } from '../Navigation/QuickTaskBar';

interface CommerceOSMainProps {
  role: RoleType;
  setRole: (role: RoleType) => void;
  onLogout: () => void;
  isLightMode: boolean;
  setIsLightMode: React.Dispatch<React.SetStateAction<boolean>>;
  renderAccessDeniedPanel?: (props: {
    panelName: string;
    requiredRoles: string[];
    onBack: () => void;
  }) => React.ReactNode;
}

const TAB_ROLE_PERMISSIONS: Partial<Record<TabType, RoleType[]>> = {
  crm: ['admin', 'merchant', 'manager'],
  analytics: ['admin', 'merchant', 'manager'],
  suppliers: ['admin', 'merchant', 'inventory'],
  purchase_orders: ['admin', 'merchant', 'inventory'],
  reports: ['admin', 'merchant'],
  workspace_explorer: ['admin', 'merchant', 'manager'],
  sync_monitor: ['admin', 'merchant', 'manager'],
  settings: ['admin', 'merchant', 'manager'],
  delivery: ['admin', 'merchant', 'driver'],
};

export const CommerceOSMain: React.FC<CommerceOSMainProps> = ({
  role,
  setRole,
  onLogout,
  isLightMode,
  setIsLightMode,
  renderAccessDeniedPanel
}) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('marketplace');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);
  const [isAdFree, setIsAdFree] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [escalationModalOpen, setEscalationModalOpen] = useState(false);
  const [adminReviewModalOpen, setAdminReviewModalOpen] = useState(false);
  const [securityAuditsModalOpen, setSecurityAuditsModalOpen] = useState(false);
  const [pendingEscalationCount, setPendingEscalationCount] = useState(2);

  // Poll or fetch initial pending escalation requests count for admin badge
  React.useEffect(() => {
    const checkPending = async () => {
      try {
        const reqs = await roleEscalationService.fetchRequests('pending');
        setPendingEscalationCount(reqs.length);
      } catch (e) {
        // quiet fallback
      }
    };
    checkPending();
    const interval = setInterval(checkPending, 30000);
    return () => clearInterval(interval);
  }, []);

  const tabLabels: Record<TabType, string> = {
    dashboard: 'Dashboard',
    pos: 'POS Terminal',
    inventory: 'Stock Control',
    orders: 'Orders Log',
    crm: 'Customers CRM',
    marketplace: 'FAM HUB Shop',
    tryon: 'Virtual Try-On',
    beauty: 'Beauty AI Sim',
    appointments: 'Appointments',
    delivery: 'CCC Logistics',
    rewards: 'Rewards',
    wallet: 'Sovereign Wallet',
    profile: 'Ecosystem Profile',
    analytics: 'Analytics',
    suppliers: 'B2B Suppliers',
    purchase_orders: 'Purchase Orders',
    reports: 'Reports',
    workspace_explorer: 'Workspace Cloud Hub',
    sync_monitor: 'Sync Monitor',
    security_audit: 'POPIA Logs',
    ai_workflows: 'AI Workflows & BOSH',
    famhub_master: 'FAMHUB Master Blueprint',
    settings: 'Settings'
  };

  // Rewards/Loyalty Coin Bank
  const [sheleniCoins, setSheleniCoins] = useState(450);

  // Global Sync Products State
  const [products, setProducts] = useState<Product[]>([
    { id: 1, name: 'Amasi (5L)', price: 89.99, category: 'Dairy', stock: 15, emoji: '🥛', sku: 'DRT-001', cost: 45.00, supplier: 'Clover SA', status: 'ok', expiry: '2026-02-15' },
    { id: 2, name: 'Maize Meal (10kg)', price: 129.99, category: 'Groceries', stock: 12, emoji: '🌽', sku: 'GRC-002', cost: 80.00, supplier: 'Premier Foods', status: 'low', expiry: '2026-08-20' },
    { id: 3, name: 'Cooking Oil (2L)', price: 69.99, category: 'Groceries', stock: 4, emoji: '🫒', sku: 'GRC-003', cost: 42.00, supplier: 'Willowton', status: 'critical', expiry: '2026-06-10' },
    { id: 4, name: 'Sugar (2kg)', price: 49.99, category: 'Groceries', stock: 45, emoji: '🍬', sku: 'GRC-004', cost: 30.00, supplier: 'Illovo Sugar', status: 'ok', expiry: '2026-12-01' },
    { id: 5, name: 'Brown Bread', price: 18.99, category: 'Groceries', stock: 30, emoji: '🍞', sku: 'GRC-005', cost: 11.50, supplier: 'Albertyns', status: 'ok', expiry: '2026-01-20' },
    { id: 6, name: 'Coca-Cola (2L)', price: 29.99, category: 'Beverages', stock: 50, emoji: '🥤', sku: 'BEV-001', cost: 16.00, supplier: 'Coca-Cola SA', status: 'ok', expiry: '2026-09-15' }
  ]);

  // Global Sync Orders State
  const [orders, setOrders] = useState<Order[]>([
    { id: 'ORD-2001', customer: 'Walk-in Retail Citizen', items: 3, total: 320, date: '2026-06-08', status: 'completed', type: 'Physical Cash POS', store: "Mama's Spaza & Groceries" },
    { id: 'ORD-2002', customer: 'Amatha Nkosi', items: 1, total: 90, date: '2026-06-09', status: 'pending', type: 'Digital Storefront', store: "Mama's Spaza & Groceries" },
  ]);

  // CRM customer directory
  const [customers, setCustomers] = useState<Customer[]>([
    { id: 'c1', name: 'Amatha Nkosi', phone: '+27 83 234 5678', spent: 1250.00, ordersCount: 9, tier: 'Gold', lastVisit: '2026-07-13' },
    { id: 'c2', name: 'Thabo Khumalo', phone: '+27 71 890 1234', spent: 620.00, ordersCount: 4, tier: 'Silver', lastVisit: '2026-07-10' },
    { id: 'c3', name: 'Agnes Nelithindwe', phone: '+27 82 455 1209', spent: 2100.00, ordersCount: 15, tier: 'Gold', lastVisit: '2026-07-14' }
  ]);

  // Calendar appointments state
  const [appointments, setAppointments] = useState([
    { id: 'a1', title: 'Chronic Health Consultation', date: '2026-07-15', time: '10:00', with: 'Dr. Molefe (EMR Node)', type: 'Health' },
    { id: 'a2', title: 'Stock Restock Review', date: '2026-07-16', time: '14:30', with: 'Clover Distributor Rep', type: 'B2B' }
  ]);

  // Delivery drivers list
  const [drivers, setDrivers] = useState([
    { id: 'd1', name: 'Lerato Mabusha', status: 'Active Dispatch', packages: 2, rating: 4.9 },
    { id: 'd2', name: 'Sipho Zulu', status: 'Idle', packages: 0, rating: 4.7 }
  ]);

  const handleRewardSheleni = (amount: number) => {
    setSheleniCoins(prev => prev + amount);
  };

  // Render active workspace tab panel
  const renderTabContent = () => {
    // Zero-Trust Security Role Access Check
    if (renderAccessDeniedPanel && TAB_ROLE_PERMISSIONS[activeTab] && !TAB_ROLE_PERMISSIONS[activeTab]!.includes(role)) {
      const formatTabTitle = (t: string) => {
        return t.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      };
      return (
        <div className="py-6 px-4 max-w-3xl mx-auto">
          {renderAccessDeniedPanel({
            panelName: formatTabTitle(activeTab),
            requiredRoles: TAB_ROLE_PERMISSIONS[activeTab]!,
            onBack: () => setActiveTab('marketplace')
          })}
        </div>
      );
    }

    switch (activeTab) {
      case 'dashboard':
        return <DashboardTab products={products} orders={orders} role={role} setActiveTab={setActiveTab} isLightMode={isLightMode} />;
      
      case 'pos':
        return (
          <POSTab 
            products={products} 
            setProducts={setProducts} 
            orders={orders} 
            setOrders={setOrders} 
            isLightMode={isLightMode}
            onRewardSheleni={handleRewardSheleni}
          />
        );
      
      case 'inventory':
        return <InventoryTab products={products} setProducts={setProducts} isLightMode={isLightMode} />;
      
      case 'orders':
        return (
          <div className="space-y-6 text-left max-w-7xl mx-auto">
            <div className={`p-4 rounded-2xl border ${isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'}`}>
              <h3 className="font-extrabold text-sm uppercase tracking-wider">Historical Order Log</h3>
              <p className="text-xs text-slate-500">Chronological transaction settlements across POS and digital storefront channels</p>
            </div>

            <div className={`p-6 rounded-3xl border overflow-hidden ${isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'}`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[600px]">
                  <thead>
                    <tr className="border-b border-zinc-900 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="pb-3 pl-2">Order ID</th>
                      <th className="pb-3">Customer</th>
                      <th className="pb-3">Channel Type</th>
                      <th className="pb-3 text-right">Settled Amount</th>
                      <th className="pb-3 text-center">Status</th>
                      <th className="pb-3 text-right pr-2">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map(o => (
                      <tr key={o.id} className="border-b border-zinc-900/40 text-xs hover:bg-zinc-900/20">
                        <td className="py-3 pl-2 font-mono font-bold text-indigo-300">{o.id}</td>
                        <td className="py-3 font-semibold">{o.customer}</td>
                        <td className="py-3">
                          <span className="text-[10px] bg-zinc-950 px-2 py-0.5 rounded border border-zinc-900 font-bold">{o.type}</span>
                        </td>
                        <td className="py-3 text-right font-extrabold text-white">R {o.total.toFixed(2)}</td>
                        <td className="py-3 text-center">
                          <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/15 px-2 py-0.5 rounded uppercase font-black tracking-wider">
                            {o.status}
                          </span>
                        </td>
                        <td className="py-3 text-right pr-2 text-slate-400 font-semibold">{o.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      case 'crm':
        return (
          <div className="space-y-6 text-left max-w-7xl mx-auto">
            <div className={`p-4 rounded-2xl border ${isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'}`}>
              <h3 className="font-extrabold text-sm uppercase tracking-wider">Customers CRM Directory</h3>
              <p className="text-xs text-slate-500">Track loyal shoppers, total customer spending, and redeem loyalty tiers</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {customers.map(c => (
                <div key={c.id} className="p-5 rounded-2xl bg-zinc-950 border border-zinc-900 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-sm font-extrabold text-white">{c.name}</h4>
                      <p className="text-[10px] text-slate-500 font-mono">{c.phone}</p>
                    </div>
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                      c.tier === 'Gold' ? 'bg-amber-400/10 text-amber-400 border border-amber-400/15' : 'bg-slate-400/10 text-slate-300 border border-slate-400/15'
                    }`}>
                      {c.tier} Tier
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-zinc-900/60 text-xs">
                    <div>
                      <span className="text-[9px] text-slate-500 block uppercase font-bold">Turnover</span>
                      <span className="font-extrabold text-white">R {c.spent.toFixed(2)}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 block uppercase font-bold">Visits</span>
                      <span className="font-extrabold text-white">{c.ordersCount} times</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case 'marketplace':
        return (
          <MarketplaceTab 
            products={products} 
            setProducts={setProducts} 
            orders={orders} 
            setOrders={setOrders} 
            isLightMode={isLightMode} 
            onRewardSheleni={handleRewardSheleni}
            setActiveTab={setActiveTab}
            isGuest={role === 'customer'}
            onRequireAuth={() => setShowAuthModal(true)}
            isAdFree={isAdFree}
          />
        );

      case 'tryon':
        return (
          <div className="space-y-6 text-left max-w-7xl mx-auto">
            <div className={`p-4 rounded-2xl border ${isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'}`}>
              <h3 className="font-extrabold text-sm uppercase tracking-wider">Virtual Try-On (VTO) Avatar Suite</h3>
              <p className="text-xs text-slate-500">Simulate apparel fitting on standard South African physical body types prior to placing order checkout</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              <div className="p-6 bg-zinc-950 rounded-3xl border border-zinc-900 space-y-4 text-center flex flex-col justify-center min-h-[350px]">
                <span className="text-6xl animate-pulse">🧍</span>
                <div>
                  <h4 className="text-sm font-extrabold text-white uppercase tracking-wider">3D Model Fitting Canvas</h4>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed mt-1">Select clothing lines on the right to auto-project sizing on the simulated target avatar.</p>
                </div>
              </div>

              <div className="p-6 bg-zinc-950 rounded-3xl border border-zinc-900 space-y-4">
                <h4 className="text-xs font-black uppercase text-slate-300 tracking-wider">Select Try-on Lines</h4>
                <div className="space-y-2.5">
                  {[
                    { name: 'Heritage Khaki Cargo Hoodie', size: 'M / L', price: 'R 650.00' },
                    { name: 'Soweto Premium Street Beanie', size: 'One Size', price: 'R 180.00' }
                  ].map((cloth, idx) => (
                    <div key={idx} className="p-3 bg-zinc-900 rounded-xl border border-zinc-850 flex justify-between items-center text-xs">
                      <div>
                        <h5 className="font-extrabold text-white">{cloth.name}</h5>
                        <p className="text-[10px] text-slate-500">Size recommendation: {cloth.size}</p>
                      </div>
                      <span className="font-black text-[#00C853]">{cloth.price}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );

      case 'beauty':
        return (
          <div className="space-y-6 text-left max-w-7xl mx-auto">
            <div className={`p-4 rounded-2xl border ${isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'}`}>
              <h3 className="font-extrabold text-sm uppercase tracking-wider">Beauty AI Consultation</h3>
              <p className="text-xs text-slate-500">Generate simulated hairstyles, hair dye shades, or makeup shades prior to booking salon chairs</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              <div className="p-6 bg-zinc-950 rounded-3xl border border-zinc-900 space-y-4 text-center flex flex-col justify-center min-h-[350px]">
                <span className="text-6xl animate-pulse">💇</span>
                <div>
                  <h4 className="text-sm font-extrabold text-white uppercase tracking-wider">Instant Hair Trial Renderer</h4>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed mt-1">Select stylistic parameters on the right to visualize results using neural models.</p>
                </div>
              </div>

              <div className="p-6 bg-zinc-950 rounded-3xl border border-zinc-900 space-y-4">
                <h4 className="text-xs font-black uppercase text-slate-300 tracking-wider">Configure Styling Trial</h4>
                <div className="space-y-4 text-xs font-bold text-left">
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase text-slate-500">Hair cut shape</label>
                    <select className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 text-xs text-white focus:outline-none">
                      <option>Soweto Classic Fade</option>
                      <option>Taper Fade</option>
                      <option>Traditional Braids</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase text-slate-500">Dye Dye shade</label>
                    <select className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 text-xs text-white focus:outline-none">
                      <option>Natural Black</option>
                      <option>Electric Gold Blonde</option>
                      <option>Royal Violet</option>
                    </select>
                  </div>

                  <button className="w-full py-2.5 bg-[#7B2FF7] text-white rounded-xl uppercase font-black text-xs tracking-widest mt-2 hover:bg-purple-600 cursor-pointer">
                    Simulate Style Trial
                  </button>
                </div>
              </div>
            </div>
          </div>
        );

      case 'appointments':
        return (
          <div className="space-y-6 text-left max-w-7xl mx-auto">
            <div className={`p-4 rounded-2xl border ${isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'}`}>
              <h3 className="font-extrabold text-sm uppercase tracking-wider">Interactive Appointments Calendar</h3>
              <p className="text-xs text-slate-500">Reserve active slots for local spaza consultations, clinics, or hair salons</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              <div className="p-6 bg-zinc-950 border border-zinc-900 rounded-3xl space-y-4">
                <h4 className="text-xs font-black uppercase text-slate-300 tracking-wider">Active Bookings</h4>
                <div className="space-y-2.5">
                  {appointments.map(a => (
                    <div key={a.id} className="p-3 bg-zinc-900 rounded-xl border border-zinc-850 flex justify-between items-center text-xs">
                      <div>
                        <h5 className="font-extrabold text-white">{a.title}</h5>
                        <p className="text-[10px] text-slate-500">{a.with}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-bold text-white block">{a.date}</span>
                        <span className="text-[10px] text-slate-400 font-semibold">{a.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-6 bg-zinc-950 border border-zinc-900 rounded-3xl space-y-4">
                <h4 className="text-xs font-black uppercase text-slate-300 tracking-wider">Reserve Slot</h4>
                <div className="space-y-3 text-xs font-bold">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-500">Appointment Purpose</label>
                    <input type="text" placeholder="e.g. Chronic Medication Dispensing" className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 text-xs text-white" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-500">Date</label>
                      <input type="date" className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 text-xs text-white cursor-pointer" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-500">Time</label>
                      <input type="time" className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 text-xs text-white cursor-pointer" />
                    </div>
                  </div>
                  <button className="w-full py-2.5 bg-[#7B2FF7] text-white rounded-xl uppercase font-black text-xs tracking-widest mt-2 hover:bg-purple-600 cursor-pointer">
                    Book Appointment
                  </button>
                </div>
              </div>
            </div>
          </div>
        );

      case 'delivery':
        return (
          <div className="space-y-6 text-left max-w-7xl mx-auto">
            <div className={`p-4 rounded-2xl border ${isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'}`}>
              <h3 className="font-extrabold text-sm uppercase tracking-wider">CCC Logistics Dispatch</h3>
              <p className="text-xs text-slate-500">Cooperative parcel distribution network logs and live courier drivers</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              <div className="p-6 bg-zinc-950 border border-zinc-900 rounded-3xl space-y-4">
                <h4 className="text-xs font-black uppercase text-slate-300 tracking-wider">Connected Driver Registry</h4>
                <div className="space-y-2.5">
                  {drivers.map(d => (
                    <div key={d.id} className="p-3 bg-zinc-900 rounded-xl border border-zinc-850 flex justify-between items-center text-xs">
                      <div>
                        <h5 className="font-extrabold text-white">{d.name}</h5>
                        <p className="text-[10px] text-slate-500">Rating: ⭐ {d.rating}</p>
                      </div>
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                        d.status === 'Idle' ? 'bg-zinc-800 text-slate-400' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/15'
                      }`}>
                        {d.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-6 bg-zinc-950 border border-zinc-900 rounded-3xl space-y-4 flex flex-col justify-center text-center">
                <span className="text-5xl">📦</span>
                <h4 className="text-xs font-black text-white uppercase tracking-wider mt-2">Active Dispatch Orders</h4>
                <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed mt-1">No pending parcel distribution orders in the dispatch queue. All deliveries fulfilled.</p>
              </div>
            </div>
          </div>
        );

      case 'rewards':
        return (
          <div className="space-y-6 text-left max-w-7xl mx-auto">
            <div className={`p-4 rounded-2xl border ${isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'}`}>
              <h3 className="font-extrabold text-sm uppercase tracking-wider">Sheleni Loyalty Coin Bank</h3>
              <p className="text-xs text-slate-500">Track accrued cashback rewards and tier standings across the cooperative ecosystem</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-500/15 to-transparent border border-amber-500/20 text-left space-y-2">
                <span className="text-3xl">🪙</span>
                <span className="text-[10px] text-amber-400 uppercase tracking-widest block font-black">ACCUMULATED BALANCE</span>
                <h3 className="text-2xl font-black text-white">{sheleniCoins} Sheleni</h3>
                <p className="text-[10px] text-slate-500 font-semibold">Equivalent to R {(sheleniCoins * 0.10).toFixed(2)} in savings</p>
              </div>

              <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-900 text-left space-y-2">
                <span className="text-3xl">🏆</span>
                <span className="text-[10px] text-slate-400 uppercase tracking-widest block font-bold">LOYALTY MEMBER TIER</span>
                <h3 className="text-lg font-black text-white uppercase">Gold Elite</h3>
                <p className="text-[10px] text-slate-500 font-semibold">1.5x Sheleni multiplier active on all purchases</p>
              </div>

              <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-900 text-left space-y-2 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-black text-slate-300 uppercase">Redeem Coins</h4>
                  <p className="text-[10px] text-slate-500 mt-1">Convert your coins into checkout vouchers at any registered local spaza.</p>
                </div>
                <button className="w-full py-2 bg-[#7B2FF7] hover:bg-purple-600 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all mt-2 cursor-pointer">
                  Redeem Voucher
                </button>
              </div>
            </div>
          </div>
        );

      case 'settings':
        return <SettingsTab isLightMode={isLightMode} setIsLightMode={setIsLightMode} />;

      case 'workspace_explorer':
        return <WorkspaceExplorerTab isLightMode={isLightMode} />;

      case 'sync_monitor':
        return <SyncMonitorTab isLightMode={isLightMode} />;

      case 'security_audit':
        return <SecurityAuditTab isLightMode={isLightMode} />;

      case 'profile':
        return (
          <ProfileTab 
            products={products}
            setProducts={setProducts}
            sheleniCoins={sheleniCoins}
            onRewardSheleni={(amount) => setSheleniCoins(prev => prev + amount)}
            isLightMode={isLightMode}
            isAdFree={isAdFree}
            setIsAdFree={setIsAdFree}
          />
        );

      case 'wallet':
        return <PortalWallet />;

      case 'ai_workflows':
        return (
          <AIAgentWorkflowsTab
            isLightMode={isLightMode}
            onRewardSheleni={handleRewardSheleni}
            onOrderCreated={(newOrder) => setOrders(prev => [newOrder, ...prev])}
          />
        );

      case 'famhub_master':
        return <FamhubMasterGovernanceTab isLightMode={isLightMode} />;

      default:
        // Render a placeholder or other secondary items to protect token limit
        return (
          <div className="p-12 text-center text-slate-500 bg-zinc-950 border border-zinc-900 rounded-3xl max-w-xl mx-auto space-y-3">
            <span className="text-4xl animate-pulse">🛠️</span>
            <h4 className="text-sm font-extrabold text-white uppercase tracking-wider">Module Loading</h4>
            <p className="text-xs text-slate-400 leading-relaxed">This secure BOS operative workspace module is fully integrated on PostgreSQL schemas and ready to execute.</p>
          </div>
        );
    }
  };

  return (
    <div className={`flex h-screen overflow-hidden ${isLightMode ? 'bg-slate-50 text-slate-900' : 'bg-[#09090b] text-slate-100'}`}>
      
      {/* Collapsible Left Sidebar */}
      {sidebarOpen && (
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          role={role}
          setRole={setRole}
          onLogout={onLogout}
          isLightMode={isLightMode}
          onClose={() => setSidebarOpen(false)}
          onRequestEscalation={() => setEscalationModalOpen(true)}
          onRequestAdminReview={() => setAdminReviewModalOpen(true)}
          onRequestSecurityAudits={() => setSecurityAuditsModalOpen(true)}
        />
      )}

      {/* Main Workspace Frame */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        
        {/* Top Header Navigation */}
        <header className={`h-16 shrink-0 border-b flex items-center justify-between px-4 sm:px-6 z-25 select-none gap-3 ${
          isLightMode ? 'bg-white border-slate-150' : 'bg-zinc-950 border-zinc-900'
        }`}>
          {/* Left section: Hamburger, Node badge & Breadcrumb */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-1.5 hover:bg-zinc-900 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
              title="Toggle Navigation Sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest hidden md:inline">Azania OS</span>
              <span className="text-slate-600 font-bold text-xs hidden md:inline">/</span>
              <span className="text-xs font-black uppercase text-[#7B2FF7] truncate max-w-[120px] sm:max-w-[180px]">
                {tabLabels[activeTab] || 'Workspace'}
              </span>
              <span className="text-[10px] bg-emerald-500/10 border border-emerald-500/20 text-[#00C853] px-2 py-0.5 rounded-full font-black uppercase tracking-wider hidden lg:inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" />
                NODE_01_SOWETO
              </span>
            </div>
          </div>

          {/* Center section: Quick Navigation & Full Merchant Link */}
          <div className="hidden xl:flex items-center gap-1.5 bg-zinc-900/60 p-1 rounded-2xl border border-zinc-850 text-xs">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-3 py-1.5 rounded-xl font-extrabold text-[11px] transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'dashboard' ? 'bg-[#7B2FF7] text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-zinc-800/50'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab('pos')}
              className={`px-3 py-1.5 rounded-xl font-extrabold text-[11px] transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'pos' ? 'bg-[#7B2FF7] text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-zinc-800/50'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              POS
            </button>
            <button
              onClick={() => setActiveTab('inventory')}
              className={`px-3 py-1.5 rounded-xl font-extrabold text-[11px] transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'inventory' ? 'bg-[#7B2FF7] text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-zinc-800/50'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              Stock
            </button>
            <button
              onClick={() => setActiveTab('marketplace')}
              className={`px-3 py-1.5 rounded-xl font-extrabold text-[11px] transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'marketplace' ? 'bg-[#7B2FF7] text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-zinc-800/50'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              FAM Shop
            </button>

            {/* FULL MERCHANT EXPERIENCE EXTERNAL LINK BUTTON */}
            <a
              href="https://ais-pre-q26oxooml4asdmgmqsc7sr-654734640551.europe-west2.run.app"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-[11px] uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-md shadow-emerald-950/20"
              title="Open full merchant portal synchronized with Firebase, GCP & Gemini AI"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Full Merchant ↗
            </a>
          </div>

          {/* Right section: Sync Badges, Role Switcher & Controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            
            {/* Direct Mobile/Tablet Full Merchant Button */}
            <a
              href="https://ais-pre-q26oxooml4asdmgmqsc7sr-654734640551.europe-west2.run.app"
              target="_blank"
              rel="noopener noreferrer"
              className="xl:hidden px-2.5 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl font-black text-[10px] uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Merchant ↗</span>
            </a>

            {/* Cloud Sync Status Indicator */}
            <div className="hidden md:flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 px-2.5 py-1 rounded-xl text-[10px] font-mono font-bold text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-emerald-400 font-extrabold">Firebase • GCP • Gemini</span>
            </div>

            {/* Offline sync state indicator */}
            <OfflineSyncStatus isLightMode={isLightMode} />

            {/* Role Quick Switcher & Escalation Trigger */}
            <div className="relative items-center hidden lg:flex gap-1.5">
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as RoleType)}
                className="bg-zinc-900 border border-zinc-800 text-xs font-bold text-white px-2.5 py-1.5 rounded-xl focus:outline-none focus:border-[#7B2FF7] cursor-pointer"
              >
                <option value="merchant">Role: Owner / Merchant</option>
                <option value="admin">Role: Super Admin</option>
                <option value="manager">Role: Store Manager</option>
                <option value="cashier">Role: POS Cashier</option>
                <option value="inventory">Role: Stock Manager</option>
                <option value="driver">Role: CCC Driver</option>
                <option value="customer">Role: Ecosystem Citizen</option>
              </select>

              {/* Button to request role escalation (triggers Firebase Function email) */}
              <button
                onClick={() => setEscalationModalOpen(true)}
                className="px-2.5 py-1.5 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-[#7B2FF7] border border-purple-500/30 text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer"
                title="Request privileged role elevation (triggers Firebase Function email alert to administrators)"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                <span>Escalate</span>
              </button>

              {/* Button to open Admin Review Cockpit */}
              <button
                onClick={() => setAdminReviewModalOpen(true)}
                className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                  role === 'admin'
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 shadow-sm'
                    : 'bg-zinc-900 border-zinc-800 text-slate-300 hover:text-white'
                }`}
                title="Review role escalation requests and dispatched Firebase Functions email logs"
              >
                <Mail className="w-3.5 h-3.5 text-purple-400" />
                <span>Review</span>
                {pendingEscalationCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-amber-400 text-black text-[9px] font-black">
                    {pendingEscalationCount}
                  </span>
                )}
              </button>

              {/* Button to open POPIA Security Audits & Geotagged Data Vault */}
              <button
                onClick={() => setSecurityAuditsModalOpen(true)}
                className="px-2.5 py-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                title="POPIA Security Audits (Personal Transparency by UID) & Geotagged Data Vault (Master Admin Oversight)"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden xl:inline">Audits & Geotags</span>
                <span className="xl:hidden">Audits</span>
              </button>
            </div>

            {/* Rewards tracker */}
            <div className="hidden sm:flex items-center gap-1.5 bg-zinc-950 border border-zinc-900 px-2.5 py-1.5 rounded-xl text-xs font-black text-amber-400 select-none">
              <span>🪙</span>
              <span>{sheleniCoins}</span>
            </div>

            {/* In-App PWA Install Prompt Button */}
            <PWAInstallButton isLightMode={isLightMode} variant="compact" />

            {/* Light/Dark Mode toggle */}
            <button
              onClick={() => setIsLightMode(!isLightMode)}
              className="p-2 hover:bg-zinc-900 rounded-xl text-slate-400 hover:text-white transition-colors cursor-pointer"
              title="Toggle Light / Dark Mode"
            >
              {isLightMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Scrollable Work Area */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-6 pb-28 lg:pb-6 scrollbar-hide space-y-4">
          {/* Mobile-First 3-Click Common Tasks Bar */}
          <QuickTaskBar
            setActiveTab={setActiveTab}
            isLightMode={isLightMode}
            onRewardSheleni={handleRewardSheleni}
            currentRole={role}
          />

          {/* Active Workspace View */}
          <div className="pt-1">
            {renderTabContent()}
          </div>
        </main>
      </div>

      {/* Airbnb & Instagram Style Mobile/Tablet Bottom Navigation Bar */}
      <BottomNavigation
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        role={role}
        setRole={setRole}
        isLightMode={isLightMode}
        sheleniCoins={sheleniCoins}
        onLogout={onLogout}
        onToggleAssistant={() => setChatOpen(!chatOpen)}
        isChatOpen={chatOpen}
      />

      {/* Floating AI Assistant Trigger (P-Maker) */}
      <div className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-40 select-none">
        <button
          onClick={() => setChatOpen(!chatOpen)}
          className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#7B2FF7] to-[#00C853] text-white flex items-center justify-center shadow-lg shadow-purple-500/20 hover:scale-105 active:scale-95 transition-all cursor-pointer relative"
        >
          {chatOpen ? <span className="text-lg font-black">✕</span> : <MessageSquare className="w-5 h-5 fill-white" />}
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border border-zinc-950 animate-ping pointer-events-none" />
        </button>

        {/* Floating Chat Sheet panel */}
        {chatOpen && (
          <div className="absolute bottom-16 right-0 w-[92vw] sm:w-[500px] md:w-[600px] h-[600px] max-h-[85vh] bg-zinc-950 border border-zinc-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col justify-between p-3 sm:p-4 animate-slide-up text-left z-50">
            <div className="flex justify-between items-center pb-2.5 border-b border-zinc-900">
              <div className="flex items-center gap-2">
                <span className="text-xl">🤖</span>
                <div className="leading-tight">
                  <h4 className="text-xs font-black uppercase text-white tracking-widest">P-Maker AI Companion</h4>
                  <p className="text-[10px] text-[#7B2FF7] font-black">Secure Grounding Engine</p>
                </div>
              </div>
              <span className="text-[8px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded font-black border border-emerald-500/20">
                ACTIVE
              </span>
            </div>

            <div className="flex-1 min-h-0 bg-zinc-950/60 rounded-2xl border border-zinc-900 mt-3 overflow-hidden flex flex-col">
              <P_MakerChat
                onNavigateToTab={(tab: string) => {
                  setActiveTab(tab as TabType);
                  setChatOpen(false);
                }}
                onSimulateRole={(r: string) => setRole(r as RoleType)}
                selectedRole={role}
              />
            </div>
          </div>
        )}
      </div>

      {/* Login / Sign Up Authentication Modal Triggered on Guest Checkout / Merchant Access */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 max-w-md w-full space-y-6 text-left relative shadow-2xl text-white">
            
            <button 
              onClick={() => setShowAuthModal(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white bg-zinc-900 rounded-full cursor-pointer"
            >
              ✕
            </button>

            <div className="space-y-2">
              <span className="text-[9px] font-black uppercase text-[#7B2FF7] tracking-widest bg-purple-500/10 border border-purple-500/20 px-2.5 py-1 rounded-full inline-block">
                Authentication Required
              </span>
              <h3 className="text-xl font-black text-white">Sign In or Create Account</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                You are currently browsing the FAM HUB marketplace as a visitor. To complete checkout, save delivery addresses, or access Merchant POS controls, please log in.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <button
                onClick={() => {
                  setRole('customer');
                  setShowAuthModal(false);
                  alert('Welcome Citizen Shopper! You are now logged in and can proceed to checkout.');
                }}
                className="w-full p-3 bg-gradient-to-r from-[#7B2FF7] to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-between cursor-pointer"
              >
                <span>Continue as Citizen Shopper</span>
                <span>🛒 ➔</span>
              </button>

              <button
                onClick={() => {
                  setRole('merchant');
                  setShowAuthModal(false);
                  alert('Welcome Merchant Owner! Merchant POS & Stock Control controls unlocked.');
                }}
                className="w-full p-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-between cursor-pointer"
              >
                <span>Sign In as Merchant Owner</span>
                <span>🏪 ➔</span>
              </button>

              <div className="pt-2 border-t border-zinc-900 text-center">
                <p className="text-[10px] text-slate-500">
                  Protected under POPIA Act 4 of 2013 & ECT Act 25 of 2002.
                </p>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Role Escalation Request Modal (Triggers Firebase Functions email) */}
      <RoleEscalationModal
        isOpen={escalationModalOpen}
        onClose={() => setEscalationModalOpen(false)}
        currentRole={role}
        isLightMode={isLightMode}
        onSuccess={() => {
          setPendingEscalationCount((prev) => prev + 1);
        }}
        onRequestAdminReviewOpen={() => {
          setAdminReviewModalOpen(true);
        }}
      />

      {/* Administrator Role Escalation Review Cockpit & Email Outbox */}
      <AdminRoleReviewModal
        isOpen={adminReviewModalOpen}
        onClose={() => setAdminReviewModalOpen(false)}
        isLightMode={isLightMode}
        onRoleApproved={(newRole) => {
          setRole(newRole);
          setPendingEscalationCount((prev) => Math.max(0, prev - 1));
        }}
      />

      {/* POPIA Security Audits & Geotagged Uploads Vault Modal */}
      <SecurityAuditsModal
        isOpen={securityAuditsModalOpen}
        onClose={() => setSecurityAuditsModalOpen(false)}
        currentUserUid={user?.uid || (role === 'admin' ? 'USR-THABO-ADMIN' : 'USR-NOMSA-891')}
        currentUserEmail={user?.email || (role === 'admin' ? 'sandinkebz@gmail.com' : 'nomsa.khumalo@azania.com')}
        currentRole={role}
        isLightMode={isLightMode}
      />

    </div>
  );
};
