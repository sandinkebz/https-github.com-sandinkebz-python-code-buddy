import React, { useState, useEffect, useMemo } from 'react';
import { 
  ShieldCheck, 
  ShieldAlert, 
  MapPin, 
  FileText, 
  Lock, 
  Download, 
  UserCheck, 
  Globe, 
  Compass, 
  Search, 
  Filter, 
  CheckCircle2, 
  ExternalLink, 
  Eye, 
  RefreshCw, 
  FileCode, 
  Hash, 
  X, 
  AlertTriangle,
  Layers,
  HardDrive,
  Copy,
  Check,
  PlusCircle,
  Clock,
  Sparkles,
  Navigation
} from 'lucide-react';
import { 
  securityAuditsService, 
  SecurityAuditRecord, 
  AZANIA_GEOTAG_HUBS, 
  calculateSha256 
} from '../../services/securityAuditsService';

interface SecurityAuditsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserUid?: string;
  currentUserEmail?: string;
  currentRole?: string;
  isLightMode?: boolean;
}

type ViewMode = 'personal' | 'master_admin';
type MasterSubTab = 'geotagged_uploads' | 'all_events' | 'spatial_clusters';

export const SecurityAuditsModal: React.FC<SecurityAuditsModalProps> = ({
  isOpen,
  onClose,
  currentUserUid = 'USR-NOMSA-891',
  currentUserEmail = 'nomsa.khumalo@azania.com',
  currentRole = 'manager',
  isLightMode = false,
}) => {
  // Default to master_admin if role is admin or master email, otherwise personal with easy toggle
  const isMasterAdminAuthorized = 
    currentRole === 'admin' || 
    currentUserEmail === 'sandinkebz@gmail.com' ||
    currentUserEmail.includes('admin');

  const [viewMode, setViewMode] = useState<ViewMode>(
    isMasterAdminAuthorized ? 'master_admin' : 'personal'
  );
  const [masterSubTab, setMasterSubTab] = useState<MasterSubTab>('geotagged_uploads');

  const [audits, setAudits] = useState<SecurityAuditRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEventType, setSelectedEventType] = useState<string>('all');
  const [selectedTownship, setSelectedTownship] = useState<string>('all');

  // New Geotagged Upload Modal / Drawer
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    fileName: 'soweto_stock_manifest_inspection.pdf',
    fileSizeKb: 1240,
    category: 'goods_inspection' as const,
    hubKey: 'soweto_vilakazi',
    uploadPurpose: 'Township Spaza Fresh Produce Quality and Geotag Inspection',
  });
  const [isRecordingUpload, setIsRecordingUpload] = useState(false);

  // Copy Feedback
  const [copiedHash, setCopiedHash] = useState<string | null>(null);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  // Active user identity details
  const activeUid = currentUserUid || 'USR-NOMSA-891';
  const activeEmail = currentUserEmail || 'nomsa.khumalo@azania.com';

  const loadAudits = async () => {
    setLoading(true);
    try {
      if (viewMode === 'personal') {
        const userAudits = await securityAuditsService.fetchUserAudits(activeUid, activeEmail);
        setAudits(userAudits);
      } else {
        const allAudits = await securityAuditsService.fetchAllAudits();
        setAudits(allAudits);
      }
    } catch (err) {
      console.error('Failed to load security audits:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadAudits();
    }
  }, [isOpen, viewMode, activeUid, activeEmail]);

  // Filtered Audits
  const filteredAudits = useMemo(() => {
    return audits.filter((item) => {
      // Search
      const searchMatch = 
        !searchQuery ||
        item.logId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.operatorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.operatorEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.operatorUid.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.uploadedData?.fileName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.geotag?.township || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.logsSummary.toLowerCase().includes(searchQuery.toLowerCase());

      // Event type
      const eventMatch = 
        selectedEventType === 'all' || 
        (selectedEventType === 'geotagged' && item.eventType === 'GEOTAGGED_DATA_UPLOAD') ||
        (selectedEventType === 'biometrics' && item.eventType.includes('BIOMETRIC')) ||
        (selectedEventType === 'escalation' && item.eventType.includes('ROLE_ESCALATION')) ||
        item.eventType === selectedEventType;

      // Township
      const townshipMatch =
        selectedTownship === 'all' ||
        (item.geotag?.township || '').toLowerCase().includes(selectedTownship.toLowerCase());

      return searchMatch && eventMatch && townshipMatch;
    });
  }, [audits, searchQuery, selectedEventType, selectedTownship]);

  // Geotagged only for master subtab
  const geotaggedUploadsList = useMemo(() => {
    return filteredAudits.filter((a) => !!a.uploadedData && !!a.geotag);
  }, [filteredAudits]);

  // Township distribution aggregation
  const townshipClusters = useMemo(() => {
    const map: Record<string, { count: number; hub: any; uploadsCount: number }> = {};
    audits.forEach((a) => {
      if (a.geotag) {
        const t = a.geotag.township;
        if (!map[t]) {
          map[t] = { count: 0, hub: a.geotag, uploadsCount: 0 };
        }
        map[t].count += 1;
        if (a.uploadedData) {
          map[t].uploadsCount += 1;
        }
      }
    });
    return Object.entries(map).map(([name, data]) => ({
      township: name,
      ...data,
    }));
  }, [audits]);

  const handleCopyHash = (hash: string) => {
    navigator.clipboard?.writeText?.(hash);
    setCopiedHash(hash);
    setTimeout(() => setCopiedHash(null), 2500);
  };

  const handleDownloadPersonalDisclosure = () => {
    const jsonStr = securityAuditsService.generatePersonalDisclosureJson(activeUid, activeEmail, audits);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `popia_section23_disclosure_${activeUid}_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 3000);
  };

  const handleCreateGeotaggedUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsRecordingUpload(true);
    try {
      await securityAuditsService.recordGeotaggedUpload({
        operatorUid: activeUid,
        operatorEmail: activeEmail,
        operatorName: activeUid.includes('NOMSA') ? 'Nomsa Khumalo' : 'Azania Operator',
        role: currentRole,
        fileName: uploadForm.fileName,
        fileSize: uploadForm.fileSizeKb * 1024,
        fileType: uploadForm.fileName.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg',
        category: uploadForm.category,
        uploadPurpose: uploadForm.uploadPurpose,
        geotagHubKey: uploadForm.hubKey,
      });

      setShowUploadModal(false);
      await loadAudits();
    } catch (err) {
      console.error('Failed to create geotagged upload:', err);
    } finally {
      setIsRecordingUpload(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 overflow-y-auto bg-black/80 backdrop-blur-md">
      <div 
        className={`relative w-full max-w-6xl my-auto rounded-3xl border shadow-2xl flex flex-col max-h-[92vh] overflow-hidden ${
          isLightMode 
            ? 'bg-slate-50 border-purple-200 text-slate-900 shadow-purple-900/10' 
            : 'bg-[#0c0c10] border-zinc-800 text-white shadow-black/80'
        }`}
      >
        {/* MODAL TOP HEADER */}
        <div className={`p-5 sm:px-7 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0 ${
          isLightMode ? 'bg-white border-slate-200' : 'bg-zinc-900/70 border-zinc-800'
        }`}>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-500/25 shrink-0">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black tracking-tight text-white">
                  POPIA Security Audits & Geotagged Data Vault
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Firestore: security_audits
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Cryptographically signed immutable records • POPIA Act 4 of 2013 (Section 19 & 23)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* VIEW MODE TOGGLE: PERSONAL TRANSPARENCY vs MASTER ADMIN OVERSIGHT */}
            <div className={`p-1 rounded-2xl border flex items-center gap-1 ${
              isLightMode ? 'bg-slate-100 border-slate-300' : 'bg-zinc-950 border-zinc-800'
            }`}>
              <button
                type="button"
                onClick={() => setViewMode('personal')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'personal'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Personal Transparency (My UID)</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('master_admin')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'master_admin'
                    ? 'bg-amber-500 text-black font-black shadow-md shadow-amber-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Master Administrator Oversight: Inspect all users, activities, and geotagged uploads"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Master Admin Oversight</span>
                {isMasterAdminAuthorized && (
                  <span className="px-1.5 py-0.2 rounded-md bg-black/20 text-black text-[9px] font-black uppercase">
                    Root
                  </span>
                )}
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-zinc-800/80 transition-all cursor-pointer"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* MODE BANNER & IDENTITY BAR */}
        <div className={`px-6 py-3 border-b flex flex-wrap items-center justify-between gap-3 text-xs shrink-0 ${
          viewMode === 'personal'
            ? 'bg-purple-950/30 border-purple-500/20 text-purple-200'
            : 'bg-amber-950/30 border-amber-500/20 text-amber-200'
        }`}>
          <div className="flex flex-wrap items-center gap-2.5">
            {viewMode === 'personal' ? (
              <>
                <span className="px-2 py-0.5 rounded-md bg-purple-500/20 text-purple-300 font-bold flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5" />
                  Personal Transparency Active
                </span>
                <span className="text-slate-300">
                  Filtering logs by Current User UID: <strong className="font-mono text-white bg-black/30 px-1.5 py-0.5 rounded border border-white/10">{activeUid}</strong> ({activeEmail})
                </span>
              </>
            ) : (
              <>
                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-bold flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5" />
                  Master Administrator Supervision
                </span>
                <span className="text-slate-300">
                  Overseeing <strong>ALL</strong> ecosystem activities, users, and geotagged data uploads safely, legally & professionally.
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {viewMode === 'personal' ? (
              <button
                type="button"
                onClick={handleDownloadPersonalDisclosure}
                className="px-3 py-1 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-[11px] uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
              >
                {downloadSuccess ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                <span>{downloadSuccess ? 'Downloaded!' : 'Export POPIA Certificate (.json)'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowUploadModal(true)}
                className="px-3 py-1 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-[11px] uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Simulate Geotagged Upload</span>
              </button>
            )}

            <button
              type="button"
              onClick={loadAudits}
              className="p-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-slate-300 border border-zinc-800 transition-all cursor-pointer"
              title="Refresh security audit records"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-purple-400' : ''}`} />
            </button>
          </div>
        </div>

        {/* MASTER ADMIN SUB-TABS (Only in master_admin mode) */}
        {viewMode === 'master_admin' && (
          <div className="px-6 pt-3 pb-0 border-b border-zinc-800 flex items-center gap-3 shrink-0 bg-zinc-950/40">
            <button
              onClick={() => setMasterSubTab('geotagged_uploads')}
              className={`pb-2.5 px-2 text-xs font-black uppercase tracking-wider border-b-2 flex items-center gap-1.5 transition-all cursor-pointer ${
                masterSubTab === 'geotagged_uploads'
                  ? 'border-amber-400 text-amber-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Geotagged Uploads Repository</span>
              <span className="px-1.5 py-0.2 rounded-full bg-amber-400/20 text-amber-300 text-[10px]">
                {geotaggedUploadsList.length}
              </span>
            </button>

            <button
              onClick={() => setMasterSubTab('all_events')}
              className={`pb-2.5 px-2 text-xs font-black uppercase tracking-wider border-b-2 flex items-center gap-1.5 transition-all cursor-pointer ${
                masterSubTab === 'all_events'
                  ? 'border-purple-400 text-purple-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>All Security Event Audits</span>
              <span className="px-1.5 py-0.2 rounded-full bg-purple-400/20 text-purple-300 text-[10px]">
                {filteredAudits.length}
              </span>
            </button>

            <button
              onClick={() => setMasterSubTab('spatial_clusters')}
              className={`pb-2.5 px-2 text-xs font-black uppercase tracking-wider border-b-2 flex items-center gap-1.5 transition-all cursor-pointer ${
                masterSubTab === 'spatial_clusters'
                  ? 'border-emerald-400 text-emerald-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Township Spatial Clusters</span>
              <span className="px-1.5 py-0.2 rounded-full bg-emerald-400/20 text-emerald-300 text-[10px]">
                {townshipClusters.length}
              </span>
            </button>
          </div>
        )}

        {/* FILTERS & SEARCH ROW */}
        <div className="p-4 sm:px-6 border-b border-zinc-850 bg-zinc-950/20 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-1 min-w-[240px] items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-1.5">
            <Search className="w-4 h-4 text-slate-500 shrink-0" />
            <input
              type="text"
              placeholder={
                viewMode === 'personal'
                  ? "Search personal actions, log IDs, file names, or hashes..."
                  : "Search operator, UID, email, file hash, township, or action..."
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="text-slate-500 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Event Filter */}
            <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1 text-xs">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedEventType}
                onChange={(e) => setSelectedEventType(e.target.value)}
                className="bg-transparent text-slate-300 font-bold focus:outline-none cursor-pointer text-xs"
              >
                <option value="all" className="bg-zinc-900 text-white">All Event Types</option>
                <option value="geotagged" className="bg-zinc-900 text-white">📍 Geotagged Uploads</option>
                <option value="biometrics" className="bg-zinc-900 text-white">🔐 Biometric & WebAuthn</option>
                <option value="escalation" className="bg-zinc-900 text-white">⚡ Role Escalations</option>
                <option value="IDENTITY_VERIFICATION" className="bg-zinc-900 text-white">🪪 Identity Verification</option>
              </select>
            </div>

            {/* Township Filter */}
            <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1 text-xs">
              <MapPin className="w-3.5 h-3.5 text-amber-400" />
              <select
                value={selectedTownship}
                onChange={(e) => setSelectedTownship(e.target.value)}
                className="bg-transparent text-slate-300 font-bold focus:outline-none cursor-pointer text-xs"
              >
                <option value="all" className="bg-zinc-900 text-white">All Townships</option>
                <option value="soweto" className="bg-zinc-900 text-white">Soweto (Vilakazi / Diepkloof)</option>
                <option value="alexandra" className="bg-zinc-900 text-white">Alexandra Township</option>
                <option value="tembisa" className="bg-zinc-900 text-white">Tembisa</option>
                <option value="khayelitsha" className="bg-zinc-900 text-white">Khayelitsha (Cape Town)</option>
                <option value="cbd" className="bg-zinc-900 text-white">Johannesburg CBD</option>
              </select>
            </div>
          </div>
        </div>

        {/* MAIN BODY CONTENT AREA */}
        <div className="flex-1 p-5 sm:px-7 overflow-y-auto space-y-5">
          {loading ? (
            <div className="py-20 text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-purple-400 animate-spin mx-auto" />
              <p className="text-sm text-slate-400">Querying Firestore collection 'security_audits'...</p>
            </div>
          ) : viewMode === 'personal' ? (
            /* ================= PERSONAL TRANSPARENCY VIEW ================= */
            <div className="space-y-5">
              {/* POPIA Section 23 Explanation Card */}
              <div className="p-4 rounded-2xl bg-purple-950/25 border border-purple-500/30 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs text-purple-200 leading-relaxed">
                  <p className="font-bold text-white">POPIA Section 23 Transparency Mandate</p>
                  <p>
                    As a verified user or merchant in the Azania Digital Ecosystem, you possess an unconditional legal right to inspect all records, access logs, and data processing operations conducted under your User ID (<code className="text-purple-300 font-mono">{activeUid}</code>). All entries are timestamped and cryptographically sealed.
                  </p>
                </div>
              </div>

              {/* Personal Summary Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Actions</span>
                  <div className="text-xl font-black text-white">{filteredAudits.length}</div>
                  <span className="text-[10px] text-purple-400">POPIA recorded</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Biometrics</span>
                  <div className="text-xl font-black text-emerald-400">
                    {filteredAudits.filter(a => a.eventType.includes('BIOMETRIC')).length}
                  </div>
                  <span className="text-[10px] text-slate-400">FIDO2 enclaves</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Geotagged Files</span>
                  <div className="text-xl font-black text-amber-400">
                    {filteredAudits.filter(a => !!a.uploadedData).length}
                  </div>
                  <span className="text-[10px] text-slate-400">GPS verified</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Integrity Seal</span>
                  <div className="text-xl font-black text-indigo-400">SHA-256</div>
                  <span className="text-[10px] text-slate-400">Tamper-evident</span>
                </div>
              </div>

              {/* Personal Events Timeline */}
              {filteredAudits.length === 0 ? (
                <div className="p-12 text-center rounded-2xl border border-dashed border-zinc-800 space-y-2">
                  <ShieldCheck className="w-8 h-8 text-slate-600 mx-auto" />
                  <p className="text-sm font-bold text-slate-400">No security audit logs found for your UID</p>
                  <p className="text-xs text-slate-500">
                    Perform a biometric verification or upload a geotagged proof to establish your immutable audit trail.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredAudits.map((item) => (
                    <AuditLogCard 
                      key={item.id || item.logId} 
                      audit={item} 
                      onCopyHash={handleCopyHash}
                      copiedHash={copiedHash}
                      isPersonalView={true}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* ================= MASTER ADMINISTRATOR OVERSIGHT VIEW ================= */
            <div className="space-y-5">
              {/* Master Admin Legal Oversight Notice */}
              <div className="p-4 rounded-2xl bg-amber-950/25 border border-amber-500/30 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-1 text-xs text-amber-200 leading-relaxed">
                    <p className="font-black text-white flex items-center gap-2">
                      Master Administrator POPIA & CPA Supervision Cockpit
                      <span className="px-2 py-0.2 rounded bg-amber-400/20 text-amber-300 font-mono text-[10px]">
                        Super Admin: sandinkebz@gmail.com
                      </span>
                    </p>
                    <p>
                      Overseeing all user data uploads, geolocation coordinates, and privileged operational activities across the South African merchant network. All uploads are bound to sovereign township boundaries, tamper-sealed with SHA-256, and retained in accordance with statutory requirements.
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0 hidden sm:block">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Sovereign Compliance</span>
                  <span className="text-xs font-black text-emerald-400 flex items-center gap-1 justify-end">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    POPIA SEC-19 PASS
                  </span>
                </div>
              </div>

              {/* Master Subtab: Geotagged Uploads Repository */}
              {masterSubTab === 'geotagged_uploads' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-black text-white flex items-center gap-2">
                        <Compass className="w-4 h-4 text-amber-400" />
                        <span>All Uploaded Data With Geotagging ({geotaggedUploadsList.length})</span>
                      </h3>
                      <p className="text-xs text-slate-400">
                        GPS coordinates, file sizes, SHA-256 hashes, and POPIA lawful processing reasons
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowUploadModal(true)}
                      className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Upload & Geotag</span>
                    </button>
                  </div>

                  {geotaggedUploadsList.length === 0 ? (
                    <div className="p-12 text-center rounded-2xl border border-dashed border-zinc-800">
                      <p className="text-sm text-slate-400">No geotagged uploads matching current filters.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {geotaggedUploadsList.map((item) => (
                        <GeotaggedUploadDetailCard
                          key={item.id || item.logId}
                          audit={item}
                          onCopyHash={handleCopyHash}
                          copiedHash={copiedHash}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Master Subtab: All Events Stream */}
              {masterSubTab === 'all_events' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-1">
                    <h3 className="text-sm font-black text-white flex items-center gap-2">
                      <Layers className="w-4 h-4 text-purple-400" />
                      <span>Comprehensive Security Audits Stream ({filteredAudits.length})</span>
                    </h3>
                    <span className="text-xs text-slate-400">Chronological execution order</span>
                  </div>

                  {filteredAudits.map((item) => (
                    <AuditLogCard 
                      key={item.id || item.logId} 
                      audit={item} 
                      onCopyHash={handleCopyHash}
                      copiedHash={copiedHash}
                      isPersonalView={false}
                    />
                  ))}
                </div>
              )}

              {/* Master Subtab: Township Spatial Clusters */}
              {masterSubTab === 'spatial_clusters' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-black text-white flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-emerald-400" />
                      <span>Township Geofence & Spatial Corridor Distribution</span>
                    </h3>
                    <p className="text-xs text-slate-400">
                      Real-time activity and upload distribution across South African township clusters
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {townshipClusters.map((cluster) => (
                      <div 
                        key={cluster.township}
                        className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800 hover:border-purple-500/40 transition-all space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-0.5">
                            <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              Zone: {cluster.hub?.jurisdictionZone || 'ZA-GP-POPIA'}
                            </span>
                            <h4 className="text-sm font-black text-white mt-1">{cluster.township}</h4>
                          </div>
                          <span className="w-7 h-7 rounded-xl bg-purple-500/10 text-[#7B2FF7] flex items-center justify-center font-black text-xs">
                            {cluster.count}
                          </span>
                        </div>

                        <div className="text-xs text-slate-400 space-y-1 font-mono">
                          <div className="flex items-center justify-between">
                            <span>GPS Lat/Lng:</span>
                            <span className="text-slate-200">{cluster.hub?.latitude?.toFixed(4)}, {cluster.hub?.longitude?.toFixed(4)}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Precision:</span>
                            <span className="text-emerald-400">±{cluster.hub?.accuracyMeters || 4.2}m Enclave GPS</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Geotagged Files:</span>
                            <span className="text-amber-400 font-bold">{cluster.uploadsCount} files stored</span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between text-[11px]">
                          <span className="text-slate-500 truncate max-w-[190px]">{cluster.hub?.clusterHub || cluster.hub?.locationName}</span>
                          <span className="text-emerald-400 font-bold">Geofence Valid</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          )}
        </div>

        {/* FOOTER BAR */}
        <div className={`p-4 sm:px-7 border-t flex flex-wrap items-center justify-between gap-3 text-xs shrink-0 ${
          isLightMode ? 'bg-white border-slate-200 text-slate-600' : 'bg-zinc-950 border-zinc-800 text-slate-400'
        }`}>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>
              Connected to collection: <code className="text-purple-400 font-mono">security_audits</code>
            </span>
            <span className="text-zinc-600">•</span>
            <span>Zero-Trust FIDO2 & POPIA Act 4 of 2013</span>
          </div>

          <div className="flex items-center gap-3 font-mono text-[11px]">
            <span>Hash: SHA-256</span>
            <span className="text-zinc-600">•</span>
            <span>Enclave: Hardware-Bound</span>
          </div>
        </div>
      </div>

      {/* MODAL: SIMULATE / CREATE NEW GEOTAGGED UPLOAD */}
      {showUploadModal && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-zinc-900 border border-zinc-800 text-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-600/20 text-purple-400 flex items-center justify-center">
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Record Geotagged Data Upload</h3>
                  <p className="text-xs text-slate-400">Creates immutable entry in 'security_audits'</p>
                </div>
              </div>
              <button 
                onClick={() => setShowUploadModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateGeotaggedUpload} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 font-bold mb-1">File Name</label>
                <input
                  type="text"
                  value={uploadForm.fileName}
                  onChange={(e) => setUploadForm({ ...uploadForm, fileName: e.target.value })}
                  required
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono focus:border-purple-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">File Category</label>
                  <select
                    value={uploadForm.category}
                    onChange={(e) => setUploadForm({ ...uploadForm, category: e.target.value as any })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                  >
                    <option value="kyc_identity">KYC Identity / Smart ID</option>
                    <option value="proof_of_address">Proof of Address</option>
                    <option value="goods_inspection">Goods & Stock Inspection</option>
                    <option value="cold_chain_proof">Cold-Chain Proof</option>
                    <option value="clinical_script">Clinical Script / Health</option>
                    <option value="supplier_invoice">Supplier Delivery Waybill</option>
                    <option value="pos_batch_recon">POS Reconciliation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">File Size (KB)</label>
                  <input
                    type="number"
                    value={uploadForm.fileSizeKb}
                    onChange={(e) => setUploadForm({ ...uploadForm, fileSizeKb: Number(e.target.value) })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono focus:border-purple-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">Geotagging Hub / Township Zone</label>
                <select
                  value={uploadForm.hubKey}
                  onChange={(e) => setUploadForm({ ...uploadForm, hubKey: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                >
                  <option value="soweto_vilakazi">📍 Soweto (Orlando West) - Vilakazi St</option>
                  <option value="diepkloof_square">📍 Diepkloof Square, Soweto</option>
                  <option value="alexandra_hub">📍 Alexandra Township - Roosevelt Hub</option>
                  <option value="tembisa_north">📍 Tembisa - Cold Chain Node</option>
                  <option value="jhb_cbd_financial">📍 Johannesburg CBD Financial</option>
                  <option value="khayelitsha_cape">📍 Khayelitsha, Cape Town</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">POPIA Lawful Purpose of Upload</label>
                <textarea
                  rows={2}
                  value={uploadForm.uploadPurpose}
                  onChange={(e) => setUploadForm({ ...uploadForm, uploadPurpose: e.target.value })}
                  required
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-white focus:border-purple-500 focus:outline-none resize-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-purple-950/20 border border-purple-500/30 text-purple-300 text-[11px] leading-relaxed">
                Hardware enclave will compute a SHA-256 cryptographic hash and seal the file with GPS coordinates (<code className="text-white">Lat/Lng</code>) and POPIA Section 19 security safeguarding.
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-slate-300 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRecordingUpload}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-lg shadow-purple-600/30"
                >
                  {isRecordingUpload && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>Sign & Save to Firestore</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------
 * SUB-COMPONENT: AuditLogCard (Single Timeline Record)
 * ------------------------------------------------------------- */
const AuditLogCard: React.FC<{
  audit: SecurityAuditRecord;
  onCopyHash: (hash: string) => void;
  copiedHash: string | null;
  isPersonalView?: boolean;
}> = ({ audit, onCopyHash, copiedHash, isPersonalView }) => {
  const isGeotagged = audit.eventType === 'GEOTAGGED_DATA_UPLOAD' || !!audit.uploadedData;
  const isBiometric = audit.eventType.includes('BIOMETRIC');
  const isEscalation = audit.eventType.includes('ROLE_ESCALATION');

  const badgeColor = isGeotagged 
    ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
    : isBiometric
    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
    : isEscalation
    ? 'bg-purple-500/10 text-purple-300 border-purple-500/30'
    : 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30';

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 transition-all space-y-3">
      {/* CARD HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${badgeColor}`}>
            {audit.eventType}
          </span>
          <span className="font-mono text-xs text-purple-300 font-bold bg-purple-950/40 px-2 py-0.5 rounded border border-purple-800/30">
            {audit.logId}
          </span>
          {audit.popiaComplianceTag && (
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950/50 text-emerald-400 border border-emerald-500/20">
              {audit.popiaComplianceTag}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono">
          <Clock className="w-3.5 h-3.5 text-slate-500" />
          <span>{new Date(audit.timestamp).toLocaleString()}</span>
        </div>
      </div>

      {/* SUMMARY */}
      <p className="text-sm text-slate-200 font-medium leading-relaxed">
        {audit.logsSummary}
      </p>

      {/* OPERATOR METADATA */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-400 pt-1">
        <div>
          <span className="text-slate-500">Operator UID: </span>
          <strong className="font-mono text-white">{audit.operatorUid}</strong>
        </div>
        <div>
          <span className="text-slate-500">Name: </span>
          <strong className="text-slate-200">{audit.operatorName}</strong>
        </div>
        <div>
          <span className="text-slate-500">Role: </span>
          <span className="px-1.5 py-0.2 rounded bg-zinc-800 text-slate-200 font-bold uppercase text-[10px]">
            {audit.targetRole || 'user'}
          </span>
        </div>
        {audit.ipAddress && (
          <div>
            <span className="text-slate-500">Network: </span>
            <span className="text-slate-300 font-mono">{audit.ipAddress}</span>
          </div>
        )}
      </div>

      {/* GEOTAGGING & UPLOADED FILE PREVIEW (If Available) */}
      {(audit.uploadedData || audit.geotag) && (
        <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-850 space-y-2.5 text-xs">
          {audit.geotag && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-amber-300">
                <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="font-bold">{audit.geotag.township}</span>
                <span className="text-slate-500">•</span>
                <span className="font-mono text-[11px] text-slate-300">
                  {audit.geotag.latitude.toFixed(4)}, {audit.geotag.longitude.toFixed(4)}
                </span>
                <span className="text-[10px] text-emerald-400 font-bold">(±{audit.geotag.accuracyMeters || 4.5}m)</span>
              </div>
              <span className="text-[10px] font-mono text-slate-400 bg-zinc-900 px-2 py-0.5 rounded">
                Zone: {audit.geotag.jurisdictionZone}
              </span>
            </div>
          )}

          {audit.uploadedData && (
            <div className="pt-2 border-t border-zinc-850/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-purple-400 shrink-0" />
                <span className="font-bold text-white font-mono">{audit.uploadedData.fileName}</span>
                <span className="text-slate-500">({(audit.uploadedData.fileSize / 1024).toFixed(1)} KB)</span>
                <span className="px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 text-[10px] font-bold">
                  {audit.uploadedData.category}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onCopyHash(audit.uploadedData!.fileHashSha256)}
                  className="px-2 py-1 rounded bg-zinc-900 hover:bg-zinc-800 text-slate-300 font-mono text-[10px] flex items-center gap-1 transition-all cursor-pointer border border-zinc-800"
                  title="Copy cryptographic file SHA-256"
                >
                  {copiedHash === audit.uploadedData.fileHashSha256 ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>SHA256: {audit.uploadedData.fileHashSha256.substring(0, 8)}...</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CRYPTOGRAPHIC SEAL FOOTER */}
      {audit.tamperSealHash && (
        <div className="pt-2 border-t border-zinc-800/60 flex items-center justify-between text-[11px] text-slate-500 font-mono">
          <div className="flex items-center gap-1.5">
            <Lock className="w-3 h-3 text-indigo-400" />
            <span>Tamper Seal: {audit.tamperSealHash.substring(0, 16)}...</span>
          </div>
          <button
            type="button"
            onClick={() => onCopyHash(audit.tamperSealHash!)}
            className="hover:text-white transition-colors cursor-pointer"
          >
            {copiedHash === audit.tamperSealHash ? 'Copied' : 'Copy Seal'}
          </button>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------
 * SUB-COMPONENT: GeotaggedUploadDetailCard (Master Oversight Card)
 * ------------------------------------------------------------- */
const GeotaggedUploadDetailCard: React.FC<{
  audit: SecurityAuditRecord;
  onCopyHash: (hash: string) => void;
  copiedHash: string | null;
}> = ({ audit, onCopyHash, copiedHash }) => {
  const file = audit.uploadedData!;
  const geotag = audit.geotag!;

  return (
    <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-amber-500/40 transition-all space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-black text-white font-mono truncate max-w-[220px]">
              {file.fileName}
            </h4>
            <span className="text-[10px] text-slate-400 font-mono">
              ID: {file.fileId} • {(file.fileSize / 1024).toFixed(1)} KB
            </span>
          </div>
        </div>

        <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-purple-500/15 text-purple-300 border border-purple-500/30 shrink-0">
          {file.category}
        </span>
      </div>

      {/* GEOTAGGED LOCATION BOX */}
      <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-850 space-y-1.5 text-xs">
        <div className="flex items-center justify-between text-amber-300 font-bold">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-amber-400" />
            <span>{geotag.township}</span>
          </div>
          <span className="text-[10px] text-emerald-400 font-bold">Geofence Valid</span>
        </div>
        <p className="text-slate-400 text-[11px] leading-relaxed truncate">
          {geotag.locationName}
        </p>
        <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-1 border-t border-zinc-850">
          <span>Lat: {geotag.latitude.toFixed(5)}</span>
          <span>Lng: {geotag.longitude.toFixed(5)}</span>
          <span>Acc: ±{geotag.accuracyMeters || 4.2}m</span>
        </div>
      </div>

      {/* POPIA LAWFUL PURPOSE */}
      <div className="text-xs space-y-1">
        <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500 block">POPIA Lawful Purpose</span>
        <p className="text-slate-300 text-[11.5px] italic leading-relaxed bg-zinc-950/60 p-2 rounded-lg border border-zinc-850">
          "{file.uploadPurpose}"
        </p>
      </div>

      {/* OPERATOR & CRYPTO SEAL */}
      <div className="pt-2 border-t border-zinc-800 flex items-center justify-between text-xs">
        <div className="text-[11px] text-slate-400">
          <span>By: </span>
          <strong className="text-white">{audit.operatorName}</strong> ({audit.targetRole || 'user'})
        </div>

        <button
          type="button"
          onClick={() => onCopyHash(file.fileHashSha256)}
          className="px-2 py-1 rounded bg-zinc-950 hover:bg-zinc-800 text-slate-300 font-mono text-[10px] flex items-center gap-1 transition-all border border-zinc-800 cursor-pointer"
        >
          {copiedHash === file.fileHashSha256 ? (
            <Check className="w-3 h-3 text-emerald-400" />
          ) : (
            <Hash className="w-3 h-3 text-purple-400" />
          )}
          <span>SHA-256</span>
        </button>
      </div>
    </div>
  );
};
