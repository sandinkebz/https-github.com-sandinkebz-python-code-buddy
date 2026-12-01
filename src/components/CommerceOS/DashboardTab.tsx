import React from 'react';
import { 
  TrendingUp, TrendingDown, Coins, ClipboardCheck, Sparkles, 
  AlertTriangle, ArrowRight, ArrowUpRight, ArrowDownRight, Package, ExternalLink
} from 'lucide-react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, Legend 
} from 'recharts';
import { Product, Order, RoleType } from './types';

interface DashboardTabProps {
  products: Product[];
  orders: Order[];
  role: RoleType;
  setActiveTab: (t: any) => void;
  isLightMode: boolean;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  products,
  orders,
  role,
  setActiveTab,
  isLightMode
}) => {
  const lowStock = products.filter(p => p.stock <= 5);
  const totalSales = orders.reduce((sum, o) => sum + o.total, 0);

  // Simulated chart data
  const chartData = [
    { name: '08:00', sales: 1200, profit: 450, sheleni: 12 },
    { name: '10:00', sales: 2400, profit: 920, sheleni: 24 },
    { name: '12:00', sales: 4800, profit: 1800, sheleni: 48 },
    { name: '14:00', sales: 3600, profit: 1400, sheleni: 36 },
    { name: '16:00', sales: 6200, profit: 2450, sheleni: 62 },
    { name: '18:00', sales: 7500, profit: 3100, sheleni: 75 },
    { name: '20:00', sales: 4100, profit: 1650, sheleni: 41 }
  ];

  const getGreeting = () => {
    switch (role) {
      case 'admin': return 'Sawubona, Thabo! 👑';
      case 'merchant': return 'Sawubona, Nomsa! 🏪';
      case 'manager': return 'Sawubona, Mbali! 📊';
      case 'cashier': return 'Welcome back, Sipho! 💳';
      case 'inventory': return 'Welcome back, Jabu! 📦';
      case 'driver': return 'Sharp sharp, Lerato! 🚚';
      default: return 'Sawubona, Citizen! 👋';
    }
  };

  const getSubGreeting = () => {
    switch (role) {
      case 'admin': return 'System engine, database integrity, and connected cooperative nodes are nominal.';
      case 'merchant': return 'Track inventory shelves, check retail tills, and approve supplier Restocks.';
      case 'customer': return 'Explore localized stores, redeem Sheleni points, and style virtual Try-Ons.';
      default: return 'Workspace loaded. All localized POS ledgers are synchronized.';
    }
  };

  return (
    <div className="space-y-6 text-left max-w-7xl mx-auto">
      {/* Welcome Banner */}
      <div className={`p-6 rounded-3xl relative overflow-hidden border ${
        isLightMode 
          ? 'bg-gradient-to-r from-purple-50 to-indigo-50 border-purple-100' 
          : 'bg-[#121214] border-zinc-900 bg-gradient-to-r from-zinc-950/80 to-zinc-900/50'
      }`}>
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#7B2FF7]/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-48 h-48 bg-[#00C853]/5 rounded-full blur-2xl pointer-events-none" />
        
        <div className="relative z-10 space-y-1">
          <h1 className="text-2xl font-black tracking-tight">{getGreeting()}</h1>
          <p className="text-xs text-slate-400 font-medium leading-relaxed max-w-2xl">{getSubGreeting()}</p>
          <div className="flex items-center gap-2 mt-4 flex-wrap">
            <span className="text-[9.5px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full border border-emerald-500/15 flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-[#00C853] rounded-full animate-pulse" />
              Sovereign Node Online
            </span>
            <span className="text-[9.5px] font-black uppercase tracking-wider bg-[#7B2FF7]/10 text-purple-400 px-3 py-1 rounded-full border border-[#7B2FF7]/15">
              POPIA Compliant Ledger
            </span>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: 'Ecosystem Turnover', val: `R ${totalSales.toFixed(2)}`, desc: '+14% from yesterday', icon: Coins, color: 'text-purple-400 bg-[#7B2FF7]/10' },
          { label: 'Net Profit Margin', val: `R ${(totalSales * 0.42).toFixed(2)}`, desc: 'Average 42.1% profit margin', icon: TrendingUp, color: 'text-emerald-400 bg-emerald-500/10' },
          { label: 'Settled Orders', val: `${orders.length} Trxs`, desc: '100% split settlements okay', icon: ClipboardCheck, color: 'text-blue-400 bg-blue-500/10' },
          { label: 'Active Low Stock Alerts', val: `${lowStock.length} Items`, desc: 'Needs manual supplier restock', icon: AlertTriangle, color: 'text-amber-400 bg-amber-500/10' }
        ].map((card, idx) => (
          <div key={idx} className={`p-5 rounded-2xl border flex items-start justify-between gap-3 ${
            isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'
          }`}>
            <div className="space-y-1 text-left">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{card.label}</span>
              <h3 className="text-xl font-extrabold">{card.val}</h3>
              <p className="text-[10px] text-slate-500 font-medium">{card.desc}</p>
            </div>
            <span className={`p-2.5 rounded-xl ${card.color}`}>
              <card.icon className="w-4 h-4" />
            </span>
          </div>
        ))}
      </div>

      {/* Sales Trend Chart */}
      <div className={`p-6 rounded-3xl border ${
        isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'
      }`}>
        <div className="flex justify-between items-center mb-6 flex-wrap gap-3">
          <div>
            <h3 className="font-extrabold text-sm uppercase tracking-wider">Turnover & Net Income Streams</h3>
            <p className="text-xs text-slate-500">Real-time split commissions ledger settlements</p>
          </div>
          <div className="flex gap-2 text-xs font-bold bg-zinc-950 p-1.5 rounded-xl border border-zinc-900">
            <span className="px-3 py-1 bg-zinc-900 text-white rounded-lg">Today</span>
            <span className="px-3 py-1 text-slate-400 hover:text-slate-200 cursor-pointer">Weekly</span>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7B2FF7" stopOpacity={0.25}/>
                  <stop offset="95%" stopColor="#7B2FF7" stopOpacity={0.0}/>
                </linearGradient>
                <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00C853" stopOpacity={0.25}/>
                  <stop offset="95%" stopColor="#00C853" stopOpacity={0.0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.15} />
              <XAxis dataKey="name" stroke="#71717a" fontSize={10} tickLine={false} />
              <YAxis stroke="#71717a" fontSize={10} tickLine={false} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#18181b', 
                  border: '1px solid #27272a', 
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '11px'
                }} 
              />
              <Area type="monotone" dataKey="sales" name="Turnover ZAR" stroke="#7B2FF7" strokeWidth={2} fillOpacity={1} fill="url(#colorSales)" />
              <Area type="monotone" dataKey="profit" name="Net Profit ZAR" stroke="#00C853" strokeWidth={2} fillOpacity={1} fill="url(#colorProfit)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Grid: Alerts, Orders, Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left column: Recent Orders & Alerts (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Low Stock Alerts */}
          <div className={`p-6 rounded-3xl border space-y-4 text-left ${
            isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'
          }`}>
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-xs uppercase tracking-wider flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Inventory Shelf Refill Alerts
              </h3>
              <button 
                onClick={() => setActiveTab('inventory')}
                className="text-[10.5px] font-black uppercase text-[#7B2FF7] hover:underline flex items-center gap-1 cursor-pointer"
              >
                Stock Room
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {lowStock.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">All product shelves are safely stocked.</p>
            ) : (
              <div className="space-y-2.5">
                {lowStock.map(p => (
                  <div key={p.id} className="p-3 bg-zinc-950 rounded-2xl border border-zinc-900 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{p.emoji}</span>
                      <div>
                        <h4 className="text-xs font-extrabold text-white">{p.name}</h4>
                        <p className="text-[10px] text-slate-500">SKU: {p.sku} • Supplier: {p.supplier}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-extrabold text-red-400 block">{p.stock} units left</span>
                      <span className="text-[9px] bg-red-500/10 text-red-400 border border-red-500/15 px-2 py-0.5 rounded uppercase font-black tracking-wider">
                        Critical
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Orders Log */}
          <div className={`p-6 rounded-3xl border space-y-4 text-left ${
            isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'
          }`}>
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-xs uppercase tracking-wider">
                Recent Ledger Orders
              </h3>
              <button 
                onClick={() => setActiveTab('orders')}
                className="text-[10.5px] font-black uppercase text-[#7B2FF7] hover:underline flex items-center gap-1 cursor-pointer"
              >
                Log Archive
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[500px]">
                <thead>
                  <tr className="border-b border-zinc-900 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="pb-3 pl-2">Order ID</th>
                    <th className="pb-3">Customer</th>
                    <th className="pb-3">Channel</th>
                    <th className="pb-3 text-right">Settlement</th>
                    <th className="pb-3 text-right pr-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map(o => (
                    <tr key={o.id} className="border-b border-zinc-900/40 text-xs hover:bg-zinc-900/20">
                      <td className="py-3 pl-2 font-mono font-bold text-indigo-300">{o.id}</td>
                      <td className="py-3 font-semibold">{o.customer}</td>
                      <td className="py-3">
                        <span className="text-[10px] bg-zinc-950 px-2 py-0.5 rounded border border-zinc-900 font-bold">
                          {o.type}
                        </span>
                      </td>
                      <td className="py-3 text-right font-extrabold">R {o.total.toFixed(2)}</td>
                      <td className="py-3 text-right pr-2">
                        <span className={`inline-block text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                          o.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/15' : 'bg-amber-500/10 text-amber-400 border border-amber-500/15'
                        }`}>
                          {o.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right column: AI P-Maker Insights (4 cols) */}
        <div className="lg:col-span-4 flex flex-col justify-stretch">
          <div className={`p-6 rounded-3xl border flex flex-col justify-between gap-5 h-full text-left ${
            isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900 bg-gradient-to-br from-zinc-900/30 to-zinc-950/20'
          }`}>
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-[#7B2FF7]/10 text-purple-400 rounded-lg">
                  <Sparkles className="w-4 h-4 animate-pulse" />
                </span>
                <h3 className="font-extrabold text-xs uppercase tracking-wider">P-Maker AI Insights</h3>
              </div>

              <div className="space-y-4 text-xs font-semibold leading-relaxed">
                <div className="p-3.5 bg-zinc-950 rounded-2xl border border-zinc-900 space-y-1">
                  <h5 className="font-black text-[#7B2FF7] text-[10.5px] uppercase">Demand Spike Forecast</h5>
                  <p className="text-slate-400 text-[11px]">
                    High likelihood of <strong>Amasi</strong> demand spike near Senaoane on Friday afternoon. Recommended pre-order of <strong>5 additional cases</strong>.
                  </p>
                </div>

                <div className="p-3.5 bg-zinc-950 rounded-2xl border border-zinc-900 space-y-1">
                  <h5 className="font-black text-emerald-400 text-[10.5px] uppercase">B2B Restock Recommendation</h5>
                  <p className="text-slate-400 text-[11px]">
                    Cooking Oil is currently at <strong>4 bottles remaining</strong>. Auto-compiled B2B Purchase Order is ready to dispatch to Clover SA.
                  </p>
                </div>

                <div className="p-3.5 bg-zinc-950 rounded-2xl border border-zinc-900 space-y-1">
                  <h5 className="font-black text-amber-400 text-[10.5px] uppercase">Loyalty Booster Activation</h5>
                  <p className="text-slate-400 text-[11px]">
                    Activating <strong>1.5x Sheleni loyalty points</strong> on fresh produce will clear aging stock before product expiry dates.
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={() => setActiveTab('settings')}
              className="w-full py-2.5 bg-[#7B2FF7] hover:bg-[#6c28d9] text-white text-[11px] font-black uppercase tracking-widest rounded-xl transition-all shadow-lg flex items-center justify-center gap-1.5 cursor-pointer"
            >
              Configure AI Automation
            </button>
          </div>
        </div>

      </div>

      {/* Sovereign Cooperatives Connected Ecosystem Hubs Section */}
      <div className={`p-6 rounded-3xl border text-left space-y-4 ${
        isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900 bg-gradient-to-r from-zinc-950/40 to-zinc-900/40'
      }`}>
        <div className="flex justify-between items-center">
          <div>
            <h3 className="font-extrabold text-xs uppercase tracking-wider text-[#7B2FF7]">Connected Cooperative Nodes</h3>
            <p className="text-xs text-slate-500">Instant gateway paths to other independent system branches within the Soweto cooperative network</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              name: "FAM Hub Marketplace",
              url: "https://preview--famhubonline.lovable.app/",
              desc: "Explore public citizen-authored storefronts, order products online, and access virtual clothing Try-ons.",
              badge: "Sovereign Consumer Node",
              color: "text-blue-400 bg-blue-500/5 hover:border-blue-500/30"
            },
            {
              name: "Azania Health Specialist Link",
              url: "https://azania-health-link.base44.app",
              desc: "Clinical Electronic Medical Records (EMRs), medical aid clearance, and active clinic practitioner rosters.",
              badge: "EMR Health Node",
              color: "text-purple-400 bg-purple-500/5 hover:border-purple-500/30"
            },
            {
              name: "Merchant POS & CRM Engine",
              url: "https://azania-health-link.base44.app/",
              desc: "Decentralized point-of-sale customer directory CRM, cashier log managers, and dispatch fleet hubs.",
              badge: "Operational B2B Node",
              color: "text-emerald-400 bg-emerald-500/5 hover:border-emerald-500/30"
            }
          ].map((hub, hIdx) => (
            <a
              key={hIdx}
              href={hub.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`p-4 rounded-2xl border border-zinc-900 bg-zinc-950/60 block transition-all group flex flex-col justify-between hover:scale-[1.01] ${hub.color}`}
            >
              <div className="space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">{hub.badge}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-white transition-all shrink-0" />
                </div>
                <h4 className="font-extrabold text-xs text-white group-hover:text-[#7B2FF7] transition-all">{hub.name}</h4>
                <p className="text-[10.5px] text-slate-400 leading-relaxed">{hub.desc}</p>
              </div>
              <span className="text-[9.5px] font-black uppercase text-indigo-400 group-hover:underline mt-4 inline-flex items-center gap-1">
                Establish Connection Path
                <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-all" />
              </span>
            </a>
          ))}
        </div>
      </div>

    </div>
  );
};
