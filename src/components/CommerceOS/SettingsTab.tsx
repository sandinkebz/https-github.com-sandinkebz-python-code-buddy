import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  Database, 
  Sliders, 
  Globe, 
  Code, 
  BellRing, 
  UserCheck, 
  Sparkles, 
  Copy, 
  Check, 
  ExternalLink, 
  Server,
  Terminal,
  Cpu,
  Cloud,
  Mail,
  FileSpreadsheet,
  AlertCircle,
  Loader2,
  Send
} from 'lucide-react';
import { User } from 'firebase/auth';
import { 
  subscribeToWorkspaceAuth, 
  authorizeWorkspaceServices, 
  disconnectWorkspaceServices, 
  sendGmailEmail, 
  fetchGmailMessages, 
  createGoogleSheet, 
  fetchDriveFiles, 
  GmailMessage, 
  DriveFileItem 
} from '../../services/googleWorkspace';
import { localDb } from '../../lib/localDb';

interface SettingsTabProps {
  isLightMode: boolean;
  setIsLightMode: React.Dispatch<React.SetStateAction<boolean>>;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  isLightMode,
  setIsLightMode
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'general' | 'webhooks' | 'database' | 'lovable-mcp' | 'workspace'>('general');
  const [copied, setCopied] = useState(false);
  const mcpUrl = "https://mcp.lovable.dev/?src=settings";

  // Google Workspace integration states
  const [workspaceUser, setWorkspaceUser] = useState<User | null>(null);
  const [workspaceToken, setWorkspaceToken] = useState<string | null>(null);
  const [isAuthorizing, setIsAuthorizing] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  
  // Gmail Test & Feed States
  const [testEmailTo, setTestEmailTo] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [gmailMessages, setGmailMessages] = useState<GmailMessage[]>([]);
  const [isLoadingGmail, setIsLoadingGmail] = useState(false);
  const [gmailError, setGmailError] = useState<string | null>(null);

  // Sheets Export States
  const [isExportingSheets, setIsExportingSheets] = useState(false);
  const [exportedSheetUrl, setExportedSheetUrl] = useState<string | null>(null);

  // Drive Feed States
  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);

  // Subscribe to real-time OAuth token cache
  useEffect(() => {
    const unsubscribe = subscribeToWorkspaceAuth((user, token) => {
      setWorkspaceUser(user);
      setWorkspaceToken(token);
    });
    return unsubscribe;
  }, []);

  // Fetch feeds when token changes or is authorized
  useEffect(() => {
    if (workspaceToken) {
      loadGmailFeed();
      loadDriveFeed();
    } else {
      setGmailMessages([]);
      setDriveFiles([]);
    }
  }, [workspaceToken]);

  const loadGmailFeed = async () => {
    setIsLoadingGmail(true);
    setGmailError(null);
    try {
      const msgs = await fetchGmailMessages(5);
      setGmailMessages(msgs);
    } catch (err: any) {
      setGmailError(err.message || 'Failed to fetch Gmail feed.');
    } finally {
      setIsLoadingGmail(false);
    }
  };

  const loadDriveFeed = async () => {
    setIsLoadingDrive(true);
    setDriveError(null);
    try {
      const files = await fetchDriveFiles(5);
      setDriveFiles(files);
    } catch (err: any) {
      setDriveError(err.message || 'Failed to fetch Drive file catalog.');
    } finally {
      setIsLoadingDrive(false);
    }
  };

  const handleAuthorizeWorkspace = async () => {
    setIsAuthorizing(true);
    try {
      const result = await authorizeWorkspaceServices();
      if (!result) {
        console.info('Google Workspace authorization popup was closed.');
      }
    } catch (err: any) {
      alert(`OAuth authorization failed: ${err.message || err}`);
    } finally {
      setIsAuthorizing(false);
    }
  };

  const handleDisconnectWorkspace = async () => {
    if (window.confirm('Disconnect Google Workspace access? All localized sync pipelines will stand by.')) {
      setIsDisconnecting(true);
      try {
        await disconnectWorkspaceServices();
        setExportedSheetUrl(null);
      } catch (err: any) {
        alert(`Failed to disconnect: ${err.message || err}`);
      } finally {
        setIsDisconnecting(false);
      }
    }
  };

  const handleSendTestEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testEmailTo) return;
    setIsSendingEmail(true);
    try {
      await sendGmailEmail(
        testEmailTo,
        'BOS Workspace Integration Verified',
        `
        <div style="font-family: sans-serif; padding: 24px; background-color: #f8fafc; border-radius: 16px;">
          <h2 style="color: #7B2FF7; margin-bottom: 8px;">Workspace Integration Active!</h2>
          <p style="font-size: 14px; color: #334155;">
            This is a secure automated confirmation message from your Business Operating System (BOS) cockpit.
          </p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
          <p style="font-size: 12px; color: #64748b;">
            OAuth Handshake Verified successfully. Gmail Transmission Engine Status: <strong>ONLINE</strong>
          </p>
        </div>
        `
      );
      alert(`Test receipt email sent to ${testEmailTo} successfully via your Gmail account!`);
      setTestEmailTo('');
      await loadGmailFeed();
    } catch (err: any) {
      alert(`Email transmission failure: ${err.message || err}`);
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleExportPrescriptionsToSheets = async () => {
    setIsExportingSheets(true);
    try {
      // 1. Fetch prescriptions from Local db
      const rxs = await localDb.prescriptions.toArray();
      const headers = ['Prescription ID', 'Patient Name', 'Doctor Name', 'Status', 'Date Logged', 'Amount (ZAR)', 'Medications'];
      const rows = rxs.map(rx => [
        rx.id,
        rx.patientName,
        rx.doctorName,
        rx.status,
        rx.date,
        rx.amount.toFixed(2),
        rx.medications.join(', ')
      ]);

      const sheetTitle = `BOS e-Prescriptions Ledger Export - ${new Date().toLocaleDateString()}`;
      const response = await createGoogleSheet(sheetTitle, headers, rows);
      
      setExportedSheetUrl(response.spreadsheetUrl);
      addMcpLog(`Exported ${rxs.length} records to Google Sheet: "${sheetTitle}"`);
      alert(`Successfully generated and synchronized Google Sheet! ${rxs.length} prescriptions archived.`);
      await loadDriveFeed();
    } catch (err: any) {
      alert(`Sheets generation failure: ${err.message || err}`);
    } finally {
      setIsExportingSheets(false);
    }
  };

  const addMcpLog = (msg: string) => {
    console.log(`[GoogleWorkspace] ${msg}`);
  };

  const handleCopyMcpUrl = () => {
    navigator.clipboard.writeText(mcpUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  
  // Webhooks states
  const [n8nUrl, setN8nUrl] = useState(() => localStorage.getItem('azania_n8n_webhook_url') || 'https://azaniadg.app.n8n.cloud/webhook/inventory-alert');
  const [n8nEmail, setN8nEmail] = useState(() => localStorage.getItem('azania_n8n_email') || 'famhubza@gmail.com');
  const [n8nEnabled, setN8nEnabled] = useState(() => localStorage.getItem('azania_n8n_enabled') !== 'false');

  const saveWebhookConfig = () => {
    localStorage.setItem('azania_n8n_webhook_url', n8nUrl);
    localStorage.setItem('azania_n8n_email', n8nEmail);
    localStorage.setItem('azania_n8n_enabled', String(n8nEnabled));
    alert("BOS webhooks and triggers configured successfully!");
  };

  const schemaTables = [
    {
      name: 'users',
      desc: 'Holds sovereign identity profiles & tier logs',
      fields: [
        { name: 'uid', type: 'VARCHAR(128) [PK]', desc: 'Unique Firebase authenticated ID' },
        { name: 'email', type: 'VARCHAR(255)', desc: 'Secured citizen contact' },
        { name: 'role', type: 'VARCHAR(50)', desc: 'Security access role' },
        { name: 'loyalty_coins', type: 'INTEGER', desc: 'Current Sheleni coins balance' },
        { name: 'created_at', type: 'TIMESTAMP', desc: 'Sovereign registration date' }
      ]
    },
    {
      name: 'products',
      desc: 'Decentralized stock room list',
      fields: [
        { name: 'id', type: 'SERIAL [PK]', desc: 'Internal sequential incrementor' },
        { name: 'sku', type: 'VARCHAR(64) [UNIQUE]', desc: 'Universal barcode identifier' },
        { name: 'name', type: 'VARCHAR(255)', desc: 'Human-readable product tag' },
        { name: 'cost_price', type: 'NUMERIC(10,2)', desc: 'B2B distributor cost price' },
        { name: 'selling_price', type: 'NUMERIC(10,2)', desc: 'Point of sale retail checkout price' },
        { name: 'stock_level', type: 'INTEGER', desc: 'Current on-shelf quantity' }
      ]
    },
    {
      name: 'ledger_settlements',
      desc: 'Chronological transaction logs',
      fields: [
        { name: 'id', type: 'VARCHAR(64) [PK]', desc: 'Secured cryptographic ID' },
        { name: 'customer_uid', type: 'VARCHAR(128)', desc: 'References users(uid)' },
        { name: 'total_zar', type: 'NUMERIC(10,2)', desc: 'Aggregated total' },
        { name: 'commission_split_zar', type: 'NUMERIC(10,2)', desc: 'Routed platform commission (12.5%)' },
        { name: 'payment_method', type: 'VARCHAR(50)', desc: 'Google Pay or cash' }
      ]
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 max-w-7xl mx-auto text-left items-stretch">
      
      {/* Settings Navigation Rails: 3 Cols */}
      <div className="md:col-span-3 flex flex-col space-y-1 select-none">
        {[
          { id: 'general', label: 'General & Appearance', icon: Sliders },
          { id: 'webhooks', label: 'n8n & Webhooks', icon: Globe },
          { id: 'database', label: 'PostgreSQL Schemas', icon: Database },
          { id: 'lovable-mcp', label: 'Lovable MCP Server', icon: Sparkles },
          { id: 'workspace', label: 'Google Workspace', icon: Cloud }
        ].map(sub => (
          <button
            key={sub.id}
            onClick={() => setActiveSubTab(sub.id as any)}
            className={`w-full flex items-center gap-2.5 px-4 py-3 rounded-xl font-bold text-xs transition-all cursor-pointer ${
              activeSubTab === sub.id 
                ? 'bg-[#7B2FF7] text-white shadow-md' 
                : 'bg-zinc-950 border border-zinc-900 text-slate-400 hover:text-white'
            }`}
          >
            <sub.icon className="w-4 h-4 shrink-0" />
            <span>{sub.label}</span>
          </button>
        ))}
      </div>

      {/* Settings Panel Content: 9 Cols */}
      <div className="md:col-span-9">
        <div className={`p-6 rounded-3xl border space-y-6 ${
          isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-[#121214] border-zinc-900 bg-gradient-to-b from-zinc-900/40 to-zinc-950/20'
        }`}>
          
          {/* Active Sub-Tab: General & Appearance */}
          {activeSubTab === 'general' && (
            <div className="space-y-6">
              <div>
                <h4 className="font-extrabold text-sm uppercase tracking-wider flex items-center gap-1.5 text-white">
                  <Sliders className="w-4 h-4 text-[#7B2FF7]" /> General & Theme Profile
                </h4>
                <p className="text-xs text-slate-500">Configure global layout styles and secure local state limits</p>
              </div>

              <div className="space-y-4">
                {/* Light/Dark Toggle */}
                <div className="p-4 bg-zinc-950 border border-zinc-900 rounded-2xl flex items-center justify-between gap-4">
                  <div>
                    <h5 className="text-xs font-extrabold text-white">Ecosystem Visual Theme</h5>
                    <p className="text-[10px] text-slate-500">Toggle high-contrast light mode or dark glassmorphism.</p>
                  </div>
                  <button
                    onClick={() => setIsLightMode(!isLightMode)}
                    className="px-4 py-2 bg-zinc-905 hover:bg-zinc-800 border border-zinc-800 text-xs font-black uppercase rounded-xl transition-all cursor-pointer"
                  >
                    {isLightMode ? '🌙 Switch Dark' : '☀️ Switch Light'}
                  </button>
                </div>

                {/* Developer Mode */}
                <div className="p-4 bg-zinc-950 border border-zinc-900 rounded-2xl flex items-center justify-between gap-4">
                  <div>
                    <h5 className="text-xs font-extrabold text-white">Interactive Sandbox Simulation</h5>
                    <p className="text-[10px] text-slate-500">Permit rapid, unauthenticated Google Pay and OTP verification checkout.</p>
                  </div>
                  <span className="text-[9px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 px-2 py-1 rounded font-black uppercase tracking-wider">
                    Always Enabled
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Active Sub-Tab: n8n Webhooks */}
          {activeSubTab === 'webhooks' && (
            <div className="space-y-6">
              <div>
                <h4 className="font-extrabold text-sm uppercase tracking-wider flex items-center gap-1.5 text-white">
                  <Globe className="w-4 h-4 text-[#7B2FF7]" /> n8n Webhook Configuration
                </h4>
                <p className="text-xs text-slate-500">Route real-time low-stock thresholds to external co-operative dispatch engines</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Active Status</label>
                  <div className="flex items-center gap-2 py-1">
                    <input
                      type="checkbox"
                      id="n8nEnabledCheck"
                      checked={n8nEnabled}
                      onChange={(e) => setN8nEnabled(e.target.checked)}
                      className="w-4 h-4 accent-[#7B2FF7] bg-zinc-950 border border-zinc-900 rounded cursor-pointer"
                    />
                    <label htmlFor="n8nEnabledCheck" className="text-xs text-white font-semibold cursor-pointer">
                      Emit Webhook Triggers on low stock thresholds
                    </label>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">n8n Webhook Target URL</label>
                  <input
                    type="url"
                    placeholder="https://azaniadg.app.n8n.cloud/..."
                    value={n8nUrl}
                    onChange={(e) => setN8nUrl(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-900 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#7B2FF7]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Cooperative Alert Email</label>
                  <input
                    type="email"
                    placeholder="manager@famhub.com"
                    value={n8nEmail}
                    onChange={(e) => setN8nEmail(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-900 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#7B2FF7]"
                  />
                </div>

                <button
                  onClick={saveWebhookConfig}
                  className="px-4 py-2 bg-[#7B2FF7] hover:bg-[#6c28d9] text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-md min-h-[38px]"
                >
                  Save Webhook Settings
                </button>
              </div>
            </div>
          )}

          {/* Active Sub-Tab: PostgreSQL Schemas */}
          {activeSubTab === 'database' && (
            <div className="space-y-6">
              <div>
                <h4 className="font-extrabold text-sm uppercase tracking-wider flex items-center gap-1.5 text-white">
                  <Database className="w-4 h-4 text-[#7B2FF7]" /> PostgreSQL Database Schema Visualizer
                </h4>
                <p className="text-xs text-slate-500">Live schema catalog mapping. Integrates Drizzle ORM to Postgres instance.</p>
              </div>

              <div className="space-y-6">
                {schemaTables.map(tbl => (
                  <div key={tbl.name} className="bg-zinc-950 border border-zinc-900 rounded-2xl overflow-hidden">
                    {/* Table Header */}
                    <div className="p-3.5 bg-zinc-900/60 border-b border-zinc-900 flex justify-between items-center">
                      <div className="text-left">
                        <span className="text-[9px] font-mono text-[#7B2FF7] bg-[#7B2FF7]/10 px-2 py-0.5 rounded uppercase font-black tracking-widest border border-[#7B2FF7]/15">
                          TABLE
                        </span>
                        <h5 className="text-xs font-black text-white mt-1 font-mono">{tbl.name}</h5>
                      </div>
                      <span className="text-[10px] text-slate-500 font-semibold">{tbl.desc}</span>
                    </div>

                    {/* Table Fields */}
                    <div className="divide-y divide-zinc-900/60 p-1">
                      {tbl.fields.map(f => (
                        <div key={f.name} className="flex flex-col sm:flex-row sm:items-center justify-between p-2.5 hover:bg-zinc-900/30 text-xs">
                          <span className="font-mono font-black text-slate-200">{f.name}</span>
                          <div className="flex items-center gap-3 mt-1 sm:mt-0">
                            <span className="font-mono text-[10.5px] text-indigo-400 font-extrabold">{f.type}</span>
                            <span className="text-slate-500 text-[10px] font-medium">{f.desc}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Sub-Tab: Lovable MCP */}
          {activeSubTab === 'lovable-mcp' && (
            <div className="space-y-6">
              <div>
                <h4 className="font-extrabold text-sm uppercase tracking-wider flex items-center gap-1.5 text-white">
                  <Sparkles className="w-4 h-4 text-[#7B2FF7]" /> Lovable MCP Marketplace Integration
                </h4>
                <p className="text-xs text-slate-500">Expose and connect your decentralized Model Context Protocol servers securely</p>
              </div>

              <div className="space-y-4">
                {/* Connection card */}
                <div className="p-5 bg-zinc-950 border border-zinc-900 rounded-2xl space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <h5 className="text-xs font-extrabold text-white">Marketplace MCP Server URL</h5>
                      <p className="text-[10px] text-slate-500 leading-normal">
                        Register this server in your Lovable project parameters or LLM interface to let AI agents fetch products, update ledger entries, and schedule medical requests directly.
                      </p>
                    </div>
                    <span className="text-[9px] bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded font-black uppercase font-mono tracking-wider">
                      Lovable Standard
                    </span>
                  </div>

                  <div className="flex items-center gap-2 bg-[#09090c] border border-zinc-900 rounded-xl p-2.5">
                    <code className="flex-1 font-mono text-xs text-indigo-400 select-all truncate">
                      {mcpUrl}
                    </code>
                    <button
                      onClick={handleCopyMcpUrl}
                      className="px-3 py-1.5 bg-[#7B2FF7]/10 hover:bg-[#7B2FF7]/20 border border-[#7B2FF7]/20 rounded-lg text-[10px] font-bold text-white uppercase flex items-center gap-1 transition-all cursor-pointer min-w-[70px] justify-center"
                    >
                      {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-indigo-400" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                    <a
                      href={mcpUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-slate-400 hover:text-white transition-all cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                {/* Additional Guidance */}
                <div className="p-4 bg-zinc-950/40 border border-zinc-900/60 rounded-2xl space-y-3">
                  <h6 className="text-[10.5px] font-black uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-[#7B2FF7]" /> How to use Model Context Protocol with Lovable
                  </h6>
                  <ul className="space-y-2 text-[10.5px] text-slate-400 list-disc list-inside leading-relaxed pl-1 text-left">
                    <li>Copy the marketplace MCP URL above.</li>
                    <li>Navigate to your Lovable project workspace settings page.</li>
                    <li>Add a new MCP server connector pointing to this secure bridge endpoint.</li>
                    <li>Your workspace agents will automatically obtain read/write access to the database ledger and medical queues.</li>
                  </ul>
                </div>

                {/* Secure Gateway Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-zinc-950 border border-zinc-900 rounded-xl flex items-center gap-2.5">
                    <Server className="w-5 h-5 text-indigo-400" />
                    <div>
                      <p className="text-[9px] text-slate-500 uppercase font-bold text-left">Node State</p>
                      <p className="text-xs font-black text-emerald-400 font-mono text-left">ONLINE</p>
                    </div>
                  </div>
                  <div className="p-3 bg-zinc-950 border border-zinc-900 rounded-xl flex items-center gap-2.5">
                    <Cpu className="w-5 h-5 text-amber-500" />
                    <div>
                      <p className="text-[9px] text-slate-500 uppercase font-bold text-left">Protocol</p>
                      <p className="text-xs font-black text-slate-200 font-mono text-left">MCP v1.0.4</p>
                    </div>
                  </div>
                  <div className="p-3 bg-zinc-950 border border-zinc-900 rounded-xl flex items-center gap-2.5">
                    <Globe className="w-5 h-5 text-purple-400" />
                    <div>
                      <p className="text-[9px] text-slate-500 uppercase font-bold text-left">Global SLA</p>
                      <p className="text-xs font-black text-slate-200 font-mono text-left">99.98% uptime</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Active Sub-Tab: Google Workspace */}
          {activeSubTab === 'workspace' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className={`font-extrabold text-sm uppercase tracking-wider flex items-center gap-1.5 ${isLightMode ? 'text-slate-900' : 'text-white'}`}>
                    <Cloud className="w-4 h-4 text-[#7B2FF7]" /> Google Workspace Integrations
                  </h4>
                  <p className="text-xs text-slate-500">Enable cloud sheets automation, send e-receipts, and log clinic metrics directly with permission.</p>
                </div>
                
                {/* Connection Pill */}
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                  workspaceToken 
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25' 
                    : 'bg-amber-500/10 text-amber-500 border-amber-500/25'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${workspaceToken ? 'bg-emerald-400 animate-pulse' : 'bg-amber-500'}`} />
                  {workspaceToken ? 'INTEGRATED' : 'STANDBY (OAUTH REQUIRED)'}
                </span>
              </div>

              {/* SECTION 1: OAUTH CONNECTOR CARD */}
              <div className={`p-5 border rounded-2xl space-y-4 ${
                isLightMode ? 'bg-slate-50 border-slate-200' : 'bg-zinc-950 border-zinc-900'
              }`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h5 className={`text-xs font-extrabold ${isLightMode ? 'text-slate-800' : 'text-white'}`}>Administrative Authorization</h5>
                    <p className="text-[10px] text-slate-500 max-w-xl leading-normal">
                      Connect your verified workspace administrator account to authorize Gmail, Google Sheets, and Google Drive services for the BOS ecosystem.
                    </p>
                  </div>

                  <div>
                    {workspaceToken ? (
                      <button
                        onClick={handleDisconnectWorkspace}
                        disabled={isDisconnecting}
                        className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl text-[10px] font-black text-rose-400 uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5"
                      >
                        {isDisconnecting ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                        Disconnect Services
                      </button>
                    ) : (
                      <button
                        onClick={handleAuthorizeWorkspace}
                        disabled={isAuthorizing}
                        className="gsi-material-button w-full sm:w-auto"
                        style={{ margin: 0 }}
                      >
                        <div className="gsi-material-button-state"></div>
                        <div className="gsi-material-button-content-wrapper">
                          <div className="gsi-material-button-icon">
                            <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                              <path fill="none" d="M0 0h48v48H0z"></path>
                            </svg>
                          </div>
                          <span className="gsi-material-button-contents font-bold text-xs">
                            {isAuthorizing ? 'Authorizing...' : 'Sign in with Google'}
                          </span>
                        </div>
                      </button>
                    )}
                  </div>
                </div>

                {/* Logged in User Profile Info banner */}
                {workspaceToken && workspaceUser && (
                  <div className={`p-4 border rounded-xl flex items-center justify-between gap-4 ${
                    isLightMode ? 'bg-white border-slate-200' : 'bg-[#09090c] border-zinc-900/60'
                  }`}>
                    <div className="flex items-center gap-3">
                      {workspaceUser.photoURL ? (
                        <img 
                          src={workspaceUser.photoURL} 
                          alt="Avatar" 
                          className="w-10 h-10 rounded-full border border-purple-500/20"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 font-black text-xs flex items-center justify-center uppercase">
                          {workspaceUser.displayName?.charAt(0) || workspaceUser.email?.charAt(0) || 'G'}
                        </div>
                      )}
                      <div>
                        <h6 className={`text-xs font-black ${isLightMode ? 'text-slate-800' : 'text-slate-100'}`}>
                          {workspaceUser.displayName || 'Google Workspace Administrator'}
                        </h6>
                        <p className="text-[10px] text-slate-500 font-medium font-mono">{workspaceUser.email}</p>
                      </div>
                    </div>

                    <span className="text-[9px] font-mono bg-[#7B2FF7]/10 text-purple-400 border border-[#7B2FF7]/20 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                      Active Access Token
                    </span>
                  </div>
                )}
              </div>

              {/* INTEGRATION FEATURES PANEL (Visible only when authorized) */}
              {workspaceToken ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  
                  {/* FEATURE A: GMAIL CONNECTOR CONTROLS */}
                  <div className={`p-5 border rounded-2xl space-y-4 flex flex-col justify-between ${
                    isLightMode ? 'bg-slate-50 border-slate-200' : 'bg-zinc-950 border-zinc-900'
                  }`}>
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <div className="p-2 bg-[#EA4335]/10 border border-[#EA4335]/25 rounded-xl text-[#EA4335]">
                          <Mail className="w-4 h-4" />
                        </div>
                        <div>
                          <h5 className={`text-xs font-extrabold ${isLightMode ? 'text-slate-800' : 'text-white'}`}>Gmail Transmission Engine</h5>
                          <p className="text-[10px] text-slate-500 font-medium">Verify outgoing SMTP relays and list incoming patient inquiries.</p>
                        </div>
                      </div>

                      {/* Test outgoing email form */}
                      <form onSubmit={handleSendTestEmail} className="space-y-2">
                        <label className="block text-[10px] font-black uppercase text-slate-400 tracking-wider">
                          Send Handshake Receipt
                        </label>
                        <div className="flex gap-2">
                          <input 
                            type="email" 
                            required
                            placeholder="recipient@example.com"
                            value={testEmailTo}
                            onChange={(e) => setTestEmailTo(e.target.value)}
                            className={`flex-1 text-xs px-3 py-2 rounded-xl border focus:outline-none focus:ring-1 focus:ring-[#7B2FF7] ${
                              isLightMode 
                                ? 'bg-white border-slate-200 text-slate-950' 
                                : 'bg-[#09090c] border-zinc-900 text-white'
                            }`}
                          />
                          <button
                            type="submit"
                            disabled={isSendingEmail}
                            className="px-3 py-2 bg-[#7B2FF7] hover:bg-[#6c24e6] text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50 transition-all"
                          >
                            {isSendingEmail ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                            Test
                          </button>
                        </div>
                      </form>

                      {/* Gmail Feed List */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                            Inbox Monitor Feed
                          </span>
                          <button 
                            onClick={loadGmailFeed} 
                            disabled={isLoadingGmail}
                            className="text-[9px] font-bold text-indigo-400 hover:underline cursor-pointer"
                          >
                            Refresh Feed
                          </button>
                        </div>

                        {isLoadingGmail ? (
                          <div className="py-4 flex justify-center">
                            <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
                          </div>
                        ) : gmailError ? (
                          <div className="p-3 border border-red-500/10 bg-red-500/5 text-[10px] text-rose-400 rounded-xl flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{gmailError}</span>
                          </div>
                        ) : gmailMessages.length === 0 ? (
                          <p className="text-[10px] text-slate-500 font-medium py-2 italic text-center">No recent inbox messages detected.</p>
                        ) : (
                          <div className="divide-y divide-zinc-900/40 max-h-[180px] overflow-y-auto pr-1">
                            {gmailMessages.map(msg => (
                              <div key={msg.id} className="py-2 text-[10px] space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className={`font-bold truncate max-w-[120px] ${isLightMode ? 'text-slate-800' : 'text-slate-200'}`}>
                                    {msg.from}
                                  </span>
                                  <span className="font-mono text-[9px] text-slate-500 shrink-0">{msg.date}</span>
                                </div>
                                <p className={`font-medium truncate ${isLightMode ? 'text-slate-700' : 'text-slate-300'}`}>{msg.subject}</p>
                                <p className="text-slate-500 truncate leading-relaxed">{msg.snippet}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* FEATURE B: GOOGLE SHEETS CONNECTOR CONTROLS */}
                  <div className={`p-5 border rounded-2xl space-y-4 flex flex-col justify-between ${
                    isLightMode ? 'bg-slate-50 border-slate-200' : 'bg-zinc-950 border-zinc-900'
                  }`}>
                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <div className="p-2 bg-[#0F9D58]/10 border border-[#0F9D58]/25 rounded-xl text-[#0F9D58]">
                          <FileSpreadsheet className="w-4 h-4" />
                        </div>
                        <div>
                          <h5 className={`text-xs font-extrabold ${isLightMode ? 'text-slate-800' : 'text-white'}`}>Google Sheets Sync & Ledger</h5>
                          <p className="text-[10px] text-slate-500 font-medium">Export operational database lists to live Google spreadsheets.</p>
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        <h6 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                          Ecosystem Export Engine
                        </h6>
                        <p className="text-[10.5px] text-slate-500 leading-relaxed">
                          Synchronize the complete IndexedDB clinical **e-Prescription** database records straight into a fresh Google Sheet under your Drive account.
                        </p>

                        <button
                          onClick={handleExportPrescriptionsToSheets}
                          disabled={isExportingSheets}
                          className="w-full px-4 py-2.5 bg-[#0F9D58] hover:bg-[#0d8c4e] text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                        >
                          {isExportingSheets ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              Generating Sheet...
                            </>
                          ) : (
                            <>
                              <FileSpreadsheet className="w-3.5 h-3.5" />
                              Export e-Prescriptions
                            </>
                          )}
                        </button>

                        {/* Generated Sheet Link */}
                        {exportedSheetUrl && (
                          <div className="p-3 border border-emerald-500/10 bg-emerald-500/5 rounded-xl space-y-2">
                            <p className="text-[10px] text-emerald-400 font-black uppercase tracking-wider flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> Export Successful!
                            </p>
                            <a
                              href={exportedSheetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10.5px] font-bold text-indigo-400 hover:underline flex items-center gap-1"
                            >
                              Open Exported Google Sheet <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        )}
                      </div>

                      {/* Drive Catalog Feed preview */}
                      <div className="space-y-2 pt-2 border-t border-zinc-900/40">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                            Drive Archive Catalog
                          </span>
                          <button 
                            onClick={loadDriveFeed} 
                            disabled={isLoadingDrive}
                            className="text-[9px] font-bold text-indigo-400 hover:underline cursor-pointer"
                          >
                            Refresh
                          </button>
                        </div>

                        {isLoadingDrive ? (
                          <div className="py-2 flex justify-center">
                            <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
                          </div>
                        ) : driveError ? (
                          <p className="text-[9px] text-rose-400">{driveError}</p>
                        ) : driveFiles.length === 0 ? (
                          <p className="text-[10px] text-slate-500 font-medium py-1 italic text-center">Drive inventory is empty.</p>
                        ) : (
                          <div className="max-h-[100px] overflow-y-auto space-y-1.5 pr-1">
                            {driveFiles.map(file => (
                              <div key={file.id} className="flex items-center justify-between gap-3 text-[10px] py-0.5">
                                <span className="font-medium text-slate-400 truncate max-w-[180px]">{file.name}</span>
                                {file.webViewLink ? (
                                  <a 
                                    href={file.webViewLink} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="text-indigo-400 hover:underline flex items-center gap-0.5 shrink-0"
                                  >
                                    View <ExternalLink className="w-2.5 h-2.5" />
                                  </a>
                                ) : (
                                  <span className="text-slate-600 font-mono text-[9px] shrink-0">Protected</span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                </div>
              ) : (
                <div className={`p-8 border rounded-2xl flex flex-col items-center justify-center text-center space-y-4 ${
                  isLightMode ? 'bg-slate-50 border-slate-150' : 'bg-zinc-950/40 border-zinc-900/60'
                }`}>
                  <Cloud className="w-12 h-12 text-[#7B2FF7]/40 animate-pulse" />
                  <div className="space-y-1 max-w-md">
                    <h5 className={`text-sm font-extrabold ${isLightMode ? 'text-slate-800' : 'text-white'}`}>Workspace Authorization Required</h5>
                    <p className="text-[11px] text-slate-500 leading-normal">
                      Connecting your Google Account enables a secure, high-integrity communications relay to send alerts, archive consultation logs, and generate live report spreads securely.
                    </p>
                  </div>
                  <button
                    onClick={handleAuthorizeWorkspace}
                    disabled={isAuthorizing}
                    className="px-5 py-2.5 bg-[#7B2FF7] hover:bg-[#6c24e6] text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-lg shadow-indigo-500/10"
                  >
                    {isAuthorizing ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                    Grant OAuth Permission
                  </button>
                </div>
              )}
            </div>
          )}

        </div>
      </div>

    </div>
  );
};
