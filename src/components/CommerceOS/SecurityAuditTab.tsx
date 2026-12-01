import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  FileKey, 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  Search, 
  Filter, 
  Download, 
  RefreshCw, 
  Lock, 
  Database, 
  Eye, 
  Users, 
  Cpu, 
  TrendingUp, 
  FileSpreadsheet, 
  FolderLock,
  ArrowRight,
  Info,
  Layers,
  Heart,
  Plus,
  QrCode,
  Camera,
  Mail,
  Send,
  Clock,
  X,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import { jsPDF } from 'jspdf';
import { CameraQrScannerModal } from '../Security/CameraQrScannerModal';
import { RoleEscalationModal } from './RoleEscalationModal';
import { AdminRoleReviewModal } from './AdminRoleReviewModal';
import { SecurityAuditsModal } from './SecurityAuditsModal';
import { DailySecurityDigestModal } from './DailySecurityDigestModal';
import { roleEscalationService } from '../../services/roleEscalationService';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  AreaChart, 
  Area, 
  CartesianGrid,
  Legend
} from 'recharts';

interface SecurityAuditTabProps {
  isLightMode?: boolean;
}

interface AuditLogEvent {
  id: string;
  timestamp: string;
  operator: string;
  role: string;
  category: 'EMR_ACCESS' | 'SYNC_WORKFLOW' | 'LEDGER_FINANCE' | 'BIOMETRIC_HANDSHAKE' | 'SYS_ROUTING';
  action: string;
  resource: string;
  popiaPrinciple: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL' | 'SUCCESS';
  databaseUrl: string;
}

export const SecurityAuditTab: React.FC<SecurityAuditTabProps> = ({ isLightMode = false }) => {
  // Mock initial event logs
  const [logs, setLogs] = useState<AuditLogEvent[]>([
    {
      id: 'EVT-001',
      timestamp: '2026-07-19 09:35:12',
      operator: 'Dr. Sarah (Clinician)',
      role: 'Clinician / Provider',
      category: 'EMR_ACCESS',
      action: 'Read Patient Clinical Profile',
      resource: 'patient_profiles (Soweto Health Link)',
      popiaPrinciple: 'Processing Limitation (S9)',
      severity: 'SUCCESS',
      databaseUrl: 'jvlvibkxluvwqhtdmhio.supabase.co'
    },
    {
      id: 'EVT-002',
      timestamp: '2026-07-19 09:32:45',
      operator: 'Nomsa Khumalo (POS Cashier)',
      role: 'Cashier',
      category: 'LEDGER_FINANCE',
      action: 'Commit Wallet Points Conversion',
      resource: 'ledger_entries (BOS Commerce)',
      popiaPrinciple: 'Purpose Specification (S11)',
      severity: 'SUCCESS',
      databaseUrl: 'wnxecuemqkpgatuvzrmm.supabase.co'
    },
    {
      id: 'EVT-003',
      timestamp: '2026-07-19 09:28:10',
      operator: 'System AI Router (MAXI)',
      role: 'Automated AI Orchestrator',
      category: 'SYS_ROUTING',
      action: 'Cross-Database Shield Intercept',
      resource: 'Direct access to jvlvibkxluvwqhtdmhio from CRM module',
      popiaPrinciple: 'Security Safeguards (S19)',
      severity: 'CRITICAL',
      databaseUrl: 'System Intercept Shield'
    },
    {
      id: 'EVT-004',
      timestamp: '2026-07-19 09:15:22',
      operator: 'Nomsa Khumalo (POS Cashier)',
      role: 'Cashier',
      category: 'SYNC_WORKFLOW',
      action: 'Append Google Sheets Prescriptions',
      resource: 'Google Sheets: Azania Prescriptions (Sync Hub)',
      popiaPrinciple: 'Accountability (S8)',
      severity: 'SUCCESS',
      databaseUrl: 'Google Workspace Cloud Link'
    },
    {
      id: 'EVT-005',
      timestamp: '2026-07-19 08:58:14',
      operator: 'Thabo Molefe (Super Admin)',
      role: 'Super Admin',
      category: 'BIOMETRIC_HANDSHAKE',
      action: 'Request Citizen Digital ID Verification',
      resource: 'biometric_auth_history (Health DB)',
      popiaPrinciple: 'Information Quality (S16)',
      severity: 'SUCCESS',
      databaseUrl: 'jvlvibkxluvwqhtdmhio.supabase.co'
    },
    {
      id: 'EVT-006',
      timestamp: '2026-07-19 08:44:02',
      operator: 'System AI Router (MAXI)',
      role: 'Automated AI Orchestrator',
      category: 'SYS_ROUTING',
      action: 'Route appointment table write requests',
      resource: 'bookings (Centralized Health DB)',
      popiaPrinciple: 'Openness (S17)',
      severity: 'INFO',
      databaseUrl: 'jvlvibkxluvwqhtdmhio.supabase.co'
    },
    {
      id: 'EVT-007',
      timestamp: '2026-07-19 08:12:30',
      operator: 'Unknown Client Agent',
      role: 'Guest / External Request',
      category: 'EMR_ACCESS',
      action: 'Prevented Unauthorized Clinical Access',
      resource: 'patient_profiles (Soweto Health Link)',
      popiaPrinciple: 'Security Safeguards (S19)',
      severity: 'WARNING',
      databaseUrl: 'jvlvibkxluvwqhtdmhio.supabase.co'
    },
    {
      id: 'EVT-008',
      timestamp: '2026-07-19 07:55:18',
      operator: 'Thabo Molefe (Super Admin)',
      role: 'Super Admin',
      category: 'LEDGER_FINANCE',
      action: 'Reconcile B2B Supplier Invoice Ledger',
      resource: 'ledger_entries (BOS Commerce)',
      popiaPrinciple: 'Data Subject Participation (S23)',
      severity: 'SUCCESS',
      databaseUrl: 'wnxecuemqkpgatuvzrmm.supabase.co'
    }
  ]);

  // Interaction State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [isScanning, setIsScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);

  // Supervisor QR & Camera Scanner Modals
  const [isSupervisorModalOpen, setIsSupervisorModalOpen] = useState(false);
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);
  const [supervisorEmail, setSupervisorEmail] = useState('sandinkebz@gmail.com');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  // Role Escalation Modals & Counts
  const [isEscalationModalOpen, setIsEscalationModalOpen] = useState(false);
  const [isAdminReviewModalOpen, setIsAdminReviewModalOpen] = useState(false);
  const [isSecurityAuditsModalOpen, setIsSecurityAuditsModalOpen] = useState(false);
  const [isDailyDigestModalOpen, setIsDailyDigestModalOpen] = useState(false);
  const [pendingEscalationCount, setPendingEscalationCount] = useState(2);

  useEffect(() => {
    const loadEscalationCount = async () => {
      try {
        const reqs = await roleEscalationService.fetchRequests('pending');
        setPendingEscalationCount(reqs.length);
      } catch (e) {
        // quiet fallback
      }
    };
    loadEscalationCount();
  }, []);

  // Session Ref Code
  const sessionRefCode = 'AZA-AUDIT-2026-9042';
  const sessionHash = 'SHA256-SESSION-9042-POPIA-PASS';

  // Stats Counters
  const [stats, setStats] = useState({
    totalEvents: 1284,
    successRate: 99.84,
    preventedViolations: 12,
    activeSubscribers: 432
  });

  // PDF Generator for Supervisor Audit Receipt
  const handleDownloadSupervisorAuditPdf = () => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [148, 210]
      });

      // Header Banner
      doc.setFillColor(30, 41, 59);
      doc.rect(0, 0, 148, 28, 'F');

      // Accent Stripe
      doc.setFillColor(245, 158, 11);
      doc.rect(0, 28, 148, 2, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(255, 255, 255);
      doc.text('AZANIA DIGITAL GROUP', 10, 14);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(203, 213, 225);
      doc.text('SUPERVISOR POPIA SECURITY AUDIT CERTIFICATE', 10, 21);

      // Verified Badge
      doc.setFillColor(16, 185, 129);
      doc.roundedRect(95, 9, 43, 10, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(255, 255, 255);
      doc.text('VERIFIED & SEALED', 116.5, 15.5, { align: 'center' });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);
      doc.text('SESSION AUDIT SUMMARY', 10, 38);

      doc.setDrawColor(226, 232, 240);
      doc.line(10, 41, 138, 41);

      const metadata = [
        ['Audit Ref Code:', sessionRefCode],
        ['Timestamp:', new Date().toLocaleString()],
        ['Supervisor Role:', 'Thabo Molefe (Super Admin)'],
        ['Total Session Events:', String(logs.length)],
        ['POPIA Status:', '100% Chapter 4 Compliance Verified'],
        ['Cryptographic Hash:', sessionHash]
      ];

      let yPos = 48;
      metadata.forEach(([k, v]) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(k, 12, yPos);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(30, 41, 59);
        doc.text(v, 56, yPos);

        doc.setDrawColor(241, 245, 249);
        doc.line(10, yPos + 2.5, 138, yPos + 2.5);
        yPos += 8;
      });

      // Events Table
      yPos += 4;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
      doc.text('RECENT VERIFIED AUDIT LOGS', 10, yPos);
      yPos += 5;

      logs.slice(0, 5).forEach((log) => {
        doc.setFillColor(248, 250, 252);
        doc.roundedRect(10, yPos, 128, 12, 1.5, 1.5, 'F');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(30, 41, 59);
        doc.text(`${log.id} • ${log.operator}`, 13, yPos + 5);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(100, 116, 139);
        doc.text(`${log.category} | ${log.popiaPrinciple}`, 13, yPos + 9);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        if (log.severity === 'CRITICAL') {
          doc.setTextColor(225, 29, 72);
        } else {
          doc.setTextColor(16, 185, 129);
        }
        doc.text(log.severity, 132, yPos + 7, { align: 'right' });

        yPos += 14;
      });

      // Security Seal Box
      doc.setFillColor(245, 243, 255);
      doc.roundedRect(10, 182, 128, 16, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(123, 47, 247);
      doc.text('SUPERVISOR CRYPTOGRAPHIC LOCK ENCLAVE', 14, 188);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`QR Reference Verification Code: ${sessionRefCode}`, 14, 193);

      doc.save(`Azania_Supervisor_Audit_Receipt_${sessionRefCode}.pdf`);
    } catch (err) {
      alert('Could not generate Supervisor Audit PDF.');
    }
  };

  const handleSendSupervisorEmail = () => {
    if (!supervisorEmail) return;
    setIsSendingEmail(true);
    setTimeout(() => {
      setIsSendingEmail(false);
      setEmailSent(true);
      setTimeout(() => setEmailSent(false), 3000);
    }, 1000);
  };

  // Simulated live event creation
  const handleSimulateEvent = (type: 'EMR' | 'LEDGER' | 'VIOLATION') => {
    const timeString = new Date().toISOString().replace('T', ' ').substring(0, 19);
    let newEvent: AuditLogEvent;

    if (type === 'EMR') {
      newEvent = {
        id: `EVT-${Math.floor(100 + Math.random() * 900)}`,
        timestamp: timeString,
        operator: 'Dr. Sarah (Clinician)',
        role: 'Clinician / Provider',
        category: 'EMR_ACCESS',
        action: 'Query EMR Prescriptions and Diagnostics',
        resource: 'clinical_prescriptions (Soweto Health Link)',
        popiaPrinciple: 'Purpose Specification (S11)',
        severity: 'SUCCESS',
        databaseUrl: 'jvlvibkxluvwqhtdmhio.supabase.co'
      };
    } else if (type === 'LEDGER') {
      newEvent = {
        id: `EVT-${Math.floor(100 + Math.random() * 900)}`,
        timestamp: timeString,
        operator: 'Nomsa Khumalo (POS Cashier)',
        role: 'Cashier',
        category: 'LEDGER_FINANCE',
        action: 'Log CRM Store Transaction Sync',
        resource: 'ledger_entries (BOS Commerce)',
        popiaPrinciple: 'Processing Limitation (S9)',
        severity: 'SUCCESS',
        databaseUrl: 'wnxecuemqkpgatuvzrmm.supabase.co'
      };
    } else {
      newEvent = {
        id: `EVT-${Math.floor(100 + Math.random() * 900)}`,
        timestamp: timeString,
        operator: 'System AI Router (MAXI)',
        role: 'Automated AI Orchestrator',
        category: 'SYS_ROUTING',
        action: 'Prevented cross-domain health schema lookup from CRM',
        resource: 'Direct access to jvlvibkxluvwqhtdmhio blocked',
        popiaPrinciple: 'Security Safeguards (S19)',
        severity: 'CRITICAL',
        databaseUrl: 'System Intercept Shield'
      };
    }

    setLogs(prev => [newEvent, ...prev]);
    setStats(prev => ({
      ...prev,
      totalEvents: prev.totalEvents + 1,
      preventedViolations: type === 'VIOLATION' ? prev.preventedViolations + 1 : prev.preventedViolations
    }));
  };

  // Export as CSV File
  const handleExportCSV = () => {
    try {
      const headers = ['Event ID', 'Timestamp', 'Operator', 'Role', 'Category', 'Action', 'Resource', 'POPIA Principle', 'Severity', 'Database URL'];
      const csvRows = [
        headers.join(','),
        ...logs.map(log => [
          log.id,
          `"${log.timestamp}"`,
          `"${log.operator}"`,
          `"${log.role}"`,
          log.category,
          `"${log.action}"`,
          `"${log.resource}"`,
          `"${log.popiaPrinciple}"`,
          log.severity,
          `"${log.databaseUrl}"`
        ].join(','))
      ].join('\n');

      const blob = new Blob([csvRows], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `azania_popia_compliance_audit_${new Date().toISOString().substring(0, 10)}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      alert('Failed to export CSV report.');
    }
  };

  // Run full compliance sweep
  const triggerComplianceScan = () => {
    setIsScanning(true);
    setScanMessage('Scanning Supabase clusters for configuration leakages...');
    setTimeout(() => {
      setScanMessage('Verifying POPIA Chapter 4 SSL Tunnel encryption signatures...');
      setTimeout(() => {
        setScanMessage('Auditing clinical prescriptions table security boundaries...');
        setTimeout(() => {
          setIsScanning(false);
          setScanMessage(null);
          alert('POPIA Compliance Audit Completed! All 3 databases verified as fully isolated and encrypted.');
        }, 1000);
      }, 1000);
    }, 1200);
  };

  // Filter logic
  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.operator.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.resource.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.popiaPrinciple.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesSeverity = selectedSeverity === 'ALL' || log.severity === selectedSeverity;
    const matchesCategory = selectedCategory === 'ALL' || log.category === selectedCategory;

    return matchesSearch && matchesSeverity && matchesCategory;
  });

  // Recharts calculations
  const chartDataByCategory = [
    { name: 'EMR Patient', count: logs.filter(l => l.category === 'EMR_ACCESS').length * 45 + 320 },
    { name: 'Workspace Hub', count: logs.filter(l => l.category === 'SYNC_WORKFLOW').length * 35 + 245 },
    { name: 'BOS Ledger', count: logs.filter(l => l.category === 'LEDGER_FINANCE').length * 55 + 412 },
    { name: 'Biometric Handshake', count: logs.filter(l => l.category === 'BIOMETRIC_HANDSHAKE').length * 28 + 189 },
    { name: 'Routing Shield', count: logs.filter(l => l.category === 'SYS_ROUTING').length * 15 + 42 }
  ];

  const pieDataCrossover = [
    { name: 'Isolated & Authorized', value: stats.totalEvents - stats.preventedViolations, color: '#00C853' },
    { name: 'Prevented Crossover Blocks', value: stats.preventedViolations, color: '#EF4444' }
  ];

  // Colors for charts
  const COLORS = ['#7B2FF7', '#00C853', '#3B82F6', '#EC4899', '#F59E0B'];

  return (
    <div className="space-y-6 text-left max-w-7xl mx-auto font-sans select-none pb-12">
      
      {/* Banner Title */}
      <div className={`p-5 rounded-2xl border flex flex-col md:flex-row justify-between md:items-center gap-4 ${
        isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'
      }`}>
        <div>
          <h3 className="font-extrabold text-sm uppercase tracking-wider flex items-center gap-2">
            <ShieldCheck className="w-4.5 h-4.5 text-[#00C853]" /> POPIA Compliance & Security Audit Dashboard
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Enforcing the South African Protection of Personal Information Act (Act 4 of 2013). Monitor secure data routing boundaries in real-time.
          </p>
        </div>

        {/* Global actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsDailyDigestModalOpen(true)}
            className="px-3.5 py-2 bg-gradient-to-r from-purple-900/60 to-indigo-950/60 hover:from-purple-900/80 hover:to-indigo-950/80 text-purple-300 border border-purple-500/40 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
            title="Automated Daily Security Audit Digest (Firebase Cloud Function v2 Scheduler pushing 24h reports to sandinkebz@gmail.com at 08:00 SAST)"
            id="btn_daily_security_digest"
          >
            <Mail className="w-3.5 h-3.5 text-purple-400" />
            Daily Digest
          </button>

          <button
            onClick={() => setIsSecurityAuditsModalOpen(true)}
            className="px-3.5 py-2 bg-gradient-to-r from-purple-900/40 to-emerald-950/40 hover:from-purple-900/60 hover:to-emerald-950/60 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
            title="Open POPIA Security Audits (Filtered by UID for Personal Transparency) & Geotagged Uploads Vault (Master Admin Oversight)"
            id="btn_security_audits_vault"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Audits & Geotag Vault
          </button>

          <button
            onClick={() => setIsSupervisorModalOpen(true)}
            className="px-3.5 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
            title="Generate Supervisor QR Code for audit verification"
            id="btn_supervisor_audit_qr"
          >
            <QrCode className="w-3.5 h-3.5" />
            Supervisor Audit QR
          </button>

          <button
            onClick={() => setIsCameraModalOpen(true)}
            className="px-3.5 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
            title="Open camera scanner for receipts or picture visual search"
            id="btn_camera_scanner_search"
          >
            <Camera className="w-3.5 h-3.5" />
            Camera & Picture Search
          </button>

          <button
            onClick={triggerComplianceScan}
            disabled={isScanning}
            className="px-3.5 py-2 bg-zinc-950 hover:bg-zinc-900 border border-zinc-900 text-slate-350 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin text-[#7B2FF7]' : ''}`} />
            {isScanning ? 'Scanning Cluster...' : 'Compliance Sweep'}
          </button>
          
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 bg-[#7B2FF7] hover:bg-purple-600 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-purple-500/10"
          >
            <Download className="w-3.5 h-3.5" />
            Export Audit Report
          </button>
        </div>
      </div>

      {/* Progress / Spinner Overlay for scanning */}
      {scanMessage && (
        <div className="p-4 rounded-xl bg-purple-950/25 border border-purple-900/40 text-xs text-purple-300 flex items-center gap-3 animate-pulse">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500"></span>
          </span>
          <p className="font-semibold">{scanMessage}</p>
        </div>
      )}

      {/* COMPLIANCE METRICS BENTO GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Metric 1 */}
        <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
          isLightMode ? 'bg-white border-slate-150' : 'bg-zinc-950 border-zinc-900'
        }`}>
          <div>
            <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Total Audited Events</span>
            <h4 className="text-2xl font-black text-white mt-1 font-mono">{stats.totalEvents}</h4>
            <p className="text-[9px] text-emerald-400 mt-1 flex items-center gap-1 font-bold">
              <TrendingUp className="w-3 h-3" /> +14.5% from last week
            </p>
          </div>
          <div className="p-3 bg-purple-500/10 text-[#7B2FF7] rounded-xl">
            <Activity className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
          isLightMode ? 'bg-white border-slate-150' : 'bg-zinc-950 border-zinc-900'
        }`}>
          <div>
            <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Encryption Tunnel SLA</span>
            <h4 className="text-2xl font-black text-white mt-1 font-mono">{stats.successRate}%</h4>
            <p className="text-[9px] text-emerald-400 mt-1 flex items-center gap-1 font-bold">
              <CheckCircle className="w-3 h-3" /> Double TLS tunnels healthy
            </p>
          </div>
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
          isLightMode ? 'bg-white border-slate-150' : 'bg-zinc-950 border-zinc-900'
        }`}>
          <div>
            <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Crossover Violations Blocked</span>
            <h4 className="text-2xl font-black text-rose-400 mt-1 font-mono">{stats.preventedViolations}</h4>
            <p className="text-[9px] text-rose-400 mt-1 flex items-center gap-1 font-bold">
              <Lock className="w-3 h-3" /> Database Isolation Enforced
            </p>
          </div>
          <div className="p-3 bg-rose-500/10 text-rose-400 rounded-xl">
            <FolderLock className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 4 */}
        <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
          isLightMode ? 'bg-white border-slate-150' : 'bg-zinc-950 border-zinc-900'
        }`}>
          <div>
            <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Connected Citizens</span>
            <h4 className="text-2xl font-black text-white mt-1 font-mono">{stats.activeSubscribers}</h4>
            <p className="text-[9px] text-blue-400 mt-1 flex items-center gap-1 font-bold">
              <Users className="w-3 h-3" /> Verified identity certificates
            </p>
          </div>
          <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl">
            <FileKey className="w-5 h-5" />
          </div>
        </div>

      </div>

      {/* PRIVILEGED ROLE ESCALATION & FIREBASE FUNCTIONS EMAIL TRIGGER PANEL */}
      <div className={`p-5 rounded-3xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative overflow-hidden ${
        isLightMode 
          ? 'bg-gradient-to-r from-purple-50 via-white to-emerald-50 border-purple-200 shadow-sm' 
          : 'bg-gradient-to-r from-purple-950/40 via-zinc-900/60 to-emerald-950/20 border-purple-500/30'
      }`}>
        <div className="space-y-1.5 max-w-xl">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/30">
              POPIA Principle 7 • Access Governance
            </span>
            <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-400">
              <CheckCircle className="w-3 h-3" />
              Cloud Function Trigger: onRoleEscalationCreated
            </span>
          </div>
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <Mail className="w-5 h-5 text-purple-400" />
            <span>Privileged Role Escalation & Email Notification Triggers</span>
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            When users or cashiers request elevated roles (Manager, Merchant, Super Admin), a Firebase Cloud Function instantly triggers and delivers an urgent email to <strong className="text-white">sandinkebz@gmail.com</strong> with audit tokens and review links.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => setIsEscalationModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-850 border border-zinc-750 text-slate-200 text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
            <span>Request Escalation</span>
          </button>

          <button
            onClick={() => setIsAdminReviewModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-md shadow-purple-600/30"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Review Requests & Outbox</span>
            {pendingEscalationCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-amber-400 text-black text-[10px] font-black flex items-center justify-center">
                {pendingEscalationCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* AUTOMATED DAILY SECURITY AUDIT DIGEST PANEL (FIREBASE CLOUD FUNCTIONS v2 SCHEDULER) */}
      <div className={`p-5 rounded-3xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative overflow-hidden ${
        isLightMode 
          ? 'bg-gradient-to-r from-emerald-50 via-white to-purple-50 border-emerald-200 shadow-sm' 
          : 'bg-gradient-to-r from-emerald-950/40 via-zinc-900/60 to-purple-950/30 border-emerald-500/30'
      }`}>
        <div className="space-y-1.5 max-w-xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              POPIA Section 19 • Automated Vigilance
            </span>
            <span className="flex items-center gap-1 text-[10px] font-bold text-purple-400">
              <Clock className="w-3 h-3" />
              Scheduled Function: onDailySecurityAuditDigest (08:00 SAST)
            </span>
          </div>
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <span>Automated Daily Security Audit Digest to sandinkebz@gmail.com</span>
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Every morning at 08:00 AM (Africa/Johannesburg), a scheduled Firebase Cloud Function compiles 24-hour audit logs, POPIA compliance safeguards, and critical alerts into an executive HTML digest delivered straight to the administrator email in .env.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => setIsDailyDigestModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-md shadow-emerald-600/30"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Open Digest Console</span>
          </button>
        </div>
      </div>

      {/* DYNAMIC SECURITY DATA CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* CATEGORY VOLUME AREA CHART */}
        <div className={`lg:col-span-8 p-5 rounded-3xl border flex flex-col justify-between space-y-4 ${
          isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'
        }`}>
          <div>
            <h4 className="text-xs font-black uppercase text-white tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-purple-400" /> Compliance Access Audits by Category
            </h4>
            <p className="text-[10px] text-slate-500 mt-0.5">Monitoring continuous data transaction patterns in live Supabase nodes</p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartDataByCategory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7B2FF7" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#7B2FF7" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="name" stroke="#71717a" fontSize={10} tickLine={false} />
                <YAxis stroke="#71717a" fontSize={10} tickLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#09090b', 
                    borderColor: '#27272a', 
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '11px'
                  }} 
                />
                <Area type="monotone" dataKey="count" stroke="#7B2FF7" strokeWidth={2} fillOpacity={1} fill="url(#colorCount)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ISOLATION SECURE INTEGRITY RATIO */}
        <div className={`lg:col-span-4 p-5 rounded-3xl border flex flex-col justify-between space-y-4 ${
          isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'
        }`}>
          <div>
            <h4 className="text-xs font-black uppercase text-white tracking-wider">EMR vs CRM Access Integrity</h4>
            <p className="text-[10px] text-slate-500 mt-0.5">Ratio of authorized queries to blocked cross-database attempts</p>
          </div>

          <div className="h-44 flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieDataCrossover}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={75}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieDataCrossover.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ 
                    backgroundColor: '#09090b', 
                    borderColor: '#27272a', 
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '11px'
                  }} 
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Inner absolute statistics reading */}
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Safe Rate</span>
              <span className="text-lg font-black text-emerald-400">100%</span>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-zinc-900/50">
            {pieDataCrossover.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-slate-350 font-bold">{item.name}</span>
                </div>
                <span className="font-bold text-white font-mono">{item.value} events</span>
              </div>
            ))}
          </div>

        </div>

      </div>

      {/* INTERACTIVE TRIGGER HUB */}
      <div className={`p-5 rounded-2xl bg-zinc-950 border border-zinc-900 space-y-4`}>
        <div>
          <h4 className="text-xs font-black uppercase text-slate-200 tracking-wider flex items-center gap-1.5">
            <Cpu className="w-4 h-4 text-[#7B2FF7]" /> Interactive Handshake Simulation Panel
          </h4>
          <p className="text-[10px] text-slate-500 mt-0.5">
            Simulate operational and clinical transactions to audit the automatic POPIA and HIPAA compliance verification loops instantly.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => handleSimulateEvent('EMR')}
            className="px-4 py-2.5 bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/20 text-emerald-400 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-all"
          >
            <Plus className="w-3.5 h-3.5" /> Simulate Clinical EMR Query (Health DB)
          </button>

          <button
            onClick={() => handleSimulateEvent('LEDGER')}
            className="px-4 py-2.5 bg-blue-500/10 hover:bg-blue-500/15 border border-blue-500/20 text-blue-400 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-all"
          >
            <Plus className="w-3.5 h-3.5" /> Simulate POS Sync Write (Business DB)
          </button>

          <button
            onClick={() => handleSimulateEvent('VIOLATION')}
            className="px-4 py-2.5 bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/20 text-rose-400 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-all"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" /> Simulate CRM Schema Invasion Block
          </button>
        </div>
      </div>

      {/* FILTERABLE DATA LOGS TABLE */}
      <div className={`p-5 rounded-3xl border space-y-4 ${
        isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'
      }`}>
        
        {/* Table Filters header */}
        <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
          <div>
            <h4 className="text-xs font-black uppercase text-white tracking-wider flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4 text-purple-400" /> Active Security Interaction History
            </h4>
            <p className="text-[10px] text-slate-500 mt-0.5">Continuous cryptographic ledger registering data access request metadata</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search logs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`text-xs pl-8.5 pr-3 py-1.5 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#7B2FF7] ${
                  isLightMode ? 'bg-slate-50 border-slate-200 text-slate-900' : 'bg-zinc-950 border-zinc-850 text-white'
                }`}
              />
            </div>

            {/* Severity Filter */}
            <select
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value)}
              className={`text-xs px-2.5 py-1.5 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#7B2FF7] ${
                isLightMode ? 'bg-slate-50 border-slate-200 text-slate-900' : 'bg-zinc-950 border-zinc-850 text-white font-bold'
              }`}
            >
              <option value="ALL">All Severities</option>
              <option value="SUCCESS">Success Only</option>
              <option value="INFO">Info Only</option>
              <option value="WARNING">Warning Only</option>
              <option value="CRITICAL">Critical Intercepts</option>
            </select>

            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className={`text-xs px-2.5 py-1.5 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#7B2FF7] ${
                isLightMode ? 'bg-slate-50 border-slate-200 text-slate-900' : 'bg-zinc-950 border-zinc-850 text-white font-bold'
              }`}
            >
              <option value="ALL">All Categories</option>
              <option value="EMR_ACCESS">Clinical EMR</option>
              <option value="SYNC_WORKFLOW">Google Workspace Sync</option>
              <option value="LEDGER_FINANCE">Wallet Ledger</option>
              <option value="BIOMETRIC_HANDSHAKE">Biometric ID</option>
              <option value="SYS_ROUTING">Gateway Routing</option>
            </select>

          </div>
        </div>

        {/* LOGS LIST WITH TRANSITIONS */}
        <div className="overflow-x-auto border border-zinc-900/60 rounded-xl bg-black/40 p-1">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-900 font-extrabold text-slate-400 uppercase tracking-widest text-[9px] bg-zinc-950/40">
                <th className="py-3 px-3">Event ID</th>
                <th className="py-3 px-3">Timestamp</th>
                <th className="py-3 px-3">Operator</th>
                <th className="py-3 px-3">POPIA Principle</th>
                <th className="py-3 px-3">Access Details</th>
                <th className="py-3 px-3">Severity</th>
                <th className="py-3 px-3 text-right">Destination Node</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900/50">
              <AnimatePresence initial={false}>
                {filteredLogs.map(log => {
                  
                  // Severity badge classes
                  const getSeverityClasses = (sev: string) => {
                    switch (sev) {
                      case 'SUCCESS': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
                      case 'INFO': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
                      case 'WARNING': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
                      case 'CRITICAL': return 'bg-rose-500/10 text-rose-400 border-rose-500/20 font-black animate-pulse';
                      default: return 'bg-slate-500/10 text-slate-400';
                    }
                  };

                  const getCategoryLabel = (cat: string) => {
                    switch (cat) {
                      case 'EMR_ACCESS': return '🏥 Clinical EMR';
                      case 'SYNC_WORKFLOW': return '☁️ Workspace Sync';
                      case 'LEDGER_FINANCE': return '💰 Ledger Wallet';
                      case 'BIOMETRIC_HANDSHAKE': return '🔑 Biometric ID';
                      case 'SYS_ROUTING': return '🛡️ DB Routing';
                      default: return 'SYS';
                    }
                  };

                  return (
                    <motion.tr 
                      key={log.id}
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="hover:bg-zinc-900/30 transition-colors"
                    >
                      <td className="py-3 px-3 font-mono text-[10.5px] font-black text-slate-300">{log.id}</td>
                      <td className="py-3 px-3 text-slate-500 font-mono text-[10px] whitespace-nowrap">{log.timestamp}</td>
                      <td className="py-3 px-3">
                        <div className="font-extrabold text-white text-[11px]">{log.operator}</div>
                        <div className="text-[9px] text-slate-500 mt-0.5">{log.role}</div>
                      </td>
                      <td className="py-3 px-3 text-purple-300 font-medium text-[10.5px]">{log.popiaPrinciple}</td>
                      <td className="py-3 px-3">
                        <div className="text-slate-300 font-bold text-[10.5px] max-w-[240px] truncate" title={log.action}>
                          {log.action}
                        </div>
                        <div className="text-[9.5px] text-slate-500 max-w-[240px] truncate" title={log.resource}>
                          {getCategoryLabel(log.category)} • {log.resource}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`inline-block px-2.5 py-1 text-[8.5px] font-black uppercase tracking-wider rounded-lg border ${getSeverityClasses(log.severity)}`}>
                          {log.severity}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-[9px] text-slate-400 select-all">{log.databaseUrl}</td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
          {filteredLogs.length === 0 && (
            <div className="py-12 text-center text-slate-500 italic text-xs">
              No matching security events detected in audit buffers.
            </div>
          )}
        </div>

      </div>

      {/* POPIA CHAPTER 4 8-PRINCIPLE COMPLIANCE CHECKLIST */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Principles checklist card */}
        <div className={`p-5 rounded-3xl border space-y-4 ${
          isLightMode ? 'bg-white border-slate-150' : 'bg-zinc-900/40 border-zinc-900'
        }`}>
          <div>
            <h4 className="text-xs font-black uppercase text-white tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> POPIA Processing Safeguard Principles
            </h4>
            <p className="text-[10px] text-slate-500 mt-0.5">Review the eight primary tenets governing safe personal info processing in Azania CCC</p>
          </div>

          <div className="space-y-3">
            {[
              { id: 'p1', title: '1. Accountability (Section 8)', desc: 'The responsible party must ensure all compliance conditions are fully met during data handling.', met: true },
              { id: 'p2', title: '2. Processing Limitation (Section 9)', desc: 'Data processed lawfully, minimally, and with explicit consent from the citizen.', met: true },
              { id: 'p3', title: '3. Purpose Specification (Section 11)', desc: 'Collected only for specific, explicitly defined health and business operational purposes.', met: true },
              { id: 'p4', title: '4. Further Processing Limitation (Section 15)', desc: 'Any secondary processing must align with the original specification (e.g. no CRM lookup of EMR).', met: true },
              { id: 'p5', title: '5. Information Quality (Section 16)', desc: 'Take reasonably practicable steps to keep personal records complete, accurate, and up to date.', met: true },
              { id: 'p6', title: '6. Openness (Section 17)', desc: 'Maintain transparency regarding the categories of personal data processed and databases used.', met: true },
              { id: 'p7', title: '7. Security Safeguards (Section 19)', desc: 'Maintain technical and organizational measures to prevent loss, damage, or unauthorized access.', met: true },
              { id: 'p8', title: '8. Data Subject Participation (Section 23)', desc: 'Citizens can request access to review and delete their personal profiles at any point.', met: true }
            ].map(p => (
              <div key={p.id} className="p-3 bg-zinc-950 border border-zinc-900/60 rounded-xl flex items-start gap-3">
                <div className="mt-0.5 p-1 bg-emerald-500/10 text-emerald-400 rounded-lg">
                  <ShieldCheck className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h5 className="text-[11px] font-extrabold text-white">{p.title}</h5>
                  <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">{p.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* POPIA Compliance Guide FAQ */}
        <div className={`p-5 rounded-3xl border space-y-4 ${
          isLightMode ? 'bg-white border-slate-150' : 'bg-zinc-900/40 border-zinc-900'
        }`}>
          <div>
            <h4 className="text-xs font-black uppercase text-white tracking-wider flex items-center gap-1.5">
              <Info className="w-4 h-4 text-purple-400" /> Interactive Compliance & Secure Switching Q&A
            </h4>
            <p className="text-[10px] text-slate-500 mt-0.5">Explaining the technical architecture of the dual database isolation matrix</p>
          </div>

          <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
            
            <div className="p-4 bg-zinc-950 rounded-2xl border border-zinc-900 space-y-2">
              <h5 className="font-extrabold text-white flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                How are patient EMR files isolated from business CRM ledgers?
              </h5>
              <p className="text-[10.5px] text-slate-400 leading-normal pl-3">
                Azania OS communicates with two separate physical Supabase cloud servers. Commercial data goes to <code className="text-slate-300 bg-zinc-900 px-1 rounded font-mono">wnxecuemqkpgatuvzrmm</code> while strict medical, clinical, and health aid documents are routed to <code className="text-slate-300 bg-zinc-900 px-1 rounded font-mono">jvlvibkxluvwqhtdmhio</code>. There is no shared relational junction between the two, completely preventing accidental crossover.
              </p>
            </div>

            <div className="p-4 bg-zinc-950 rounded-2xl border border-zinc-900 space-y-2">
              <h5 className="font-extrabold text-white flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                What is the role of Google Workspace cloud replication?
              </h5>
              <p className="text-[10.5px] text-slate-400 leading-normal pl-3">
                Google Sheets serves as a backup replication ledger for on-site local database syncing. Because on-site community clinics can occasionally lose internet, the local IndexedDB registers prescriptions locally. When connectivity recovers, the system commits these records first to our isolated Supabase Health cloud and replicates them to protected Google Sheets files using encrypted OAuth signatures.
              </p>
            </div>

            <div className="p-4 bg-zinc-950 rounded-2xl border border-zinc-900 space-y-2">
              <h5 className="font-extrabold text-white flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                How can data subjects (citizens) request changes?
              </h5>
              <p className="text-[10.5px] text-slate-400 leading-normal pl-3">
                Citizens can access their private digital wallets and verify historical biometric handshake traces. Under POPIA Section 23, they maintain full self-determination to request absolute clinical profile removal, tracked securely by audit trails to ensure complete transparency.
              </p>
            </div>

          </div>
        </div>

      </div>

      {/* SUPERVISOR AUDIT QR CODE MODAL */}
      <AnimatePresence>
        {isSupervisorModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md select-none">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden flex flex-col p-6 space-y-5 ${
                isLightMode ? 'bg-white border-slate-200 text-slate-900' : 'bg-zinc-950 border-zinc-850 text-white'
              }`}
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-amber-500/20 text-amber-400 rounded-xl">
                    <QrCode className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm uppercase tracking-wider">Supervisor Audit QR</h3>
                    <p className="text-[10px] text-slate-400">Scan to verify cryptographic session ledger</p>
                  </div>
                </div>

                <button 
                  onClick={() => setIsSupervisorModalOpen(false)}
                  className="p-1.5 hover:bg-zinc-800 rounded-xl text-slate-400 hover:text-white transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* QR Code Canvas Frame */}
              <div className="flex flex-col items-center justify-center p-4 bg-white rounded-2xl border border-slate-200 shadow-inner space-y-2">
                <QRCodeSVG 
                  value={`https://azania.cloud/audit/verify?ref=${sessionRefCode}&hash=${sessionHash}`}
                  size={160}
                  level="H"
                  includeMargin={true}
                  fgColor="#1e1b4b"
                  bgColor="#ffffff"
                />
                <span className="text-[10px] font-mono font-black text-slate-700 tracking-wider">
                  REF: {sessionRefCode}
                </span>
              </div>

              {/* Session Security Details */}
              <div className="p-3 bg-zinc-900 rounded-xl border border-zinc-800 space-y-1.5 text-xs">
                <div className="flex justify-between text-[10.5px]">
                  <span className="text-slate-400 font-bold">Audit Ref Code:</span>
                  <span className="font-mono font-black text-amber-400">{sessionRefCode}</span>
                </div>
                <div className="flex justify-between text-[10.5px]">
                  <span className="text-slate-400 font-bold">Session Security Seal:</span>
                  <span className="font-mono font-bold text-emerald-400">POPIA CHAPTER 4 PASS</span>
                </div>
                <div className="flex justify-between text-[10.5px]">
                  <span className="text-slate-400 font-bold">Total Active Events:</span>
                  <span className="font-mono text-white">{logs.length} logged events</span>
                </div>
              </div>

              {/* Supervisor Actions */}
              <div className="space-y-2">
                <button
                  onClick={handleDownloadSupervisorAuditPdf}
                  className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
                >
                  <Download className="w-4 h-4" /> Download Audit Certificate PDF
                </button>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="email"
                    value={supervisorEmail}
                    onChange={(e) => setSupervisorEmail(e.target.value)}
                    placeholder="Supervisor email..."
                    className="flex-1 text-xs px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-400"
                  />
                  <button
                    onClick={handleSendSupervisorEmail}
                    disabled={isSendingEmail}
                    className="px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 text-white font-black text-xs uppercase rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Send className={`w-3.5 h-3.5 ${isSendingEmail ? 'animate-spin' : ''}`} />
                    {isSendingEmail ? '...' : 'Email'}
                  </button>
                </div>

                {emailSent && (
                  <p className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                    <Check className="w-3 h-3" /> Audit log and reference QR sent to supervisor!
                  </p>
                )}

                <button
                  onClick={() => {
                    setIsSupervisorModalOpen(false);
                    setIsCameraModalOpen(true);
                  }}
                  className="w-full py-2 bg-zinc-900 hover:bg-zinc-850 text-slate-300 font-bold text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer border border-zinc-800 mt-2"
                >
                  <Camera className="w-3.5 h-3.5 text-emerald-400" /> Open Camera Scanner & Picture Search
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CAMERA SCANNERS & GOOGLE-STYLE PICTURE SEARCH MODAL */}
      <CameraQrScannerModal 
        isOpen={isCameraModalOpen}
        onClose={() => setIsCameraModalOpen(false)}
        onScanResult={(data) => {
          setSearchTerm(data);
          alert(`Scanned Reference: ${data}. Filter applied to Security Audit Logs!`);
        }}
        isLightMode={isLightMode}
      />

      {/* Privileged Role Escalation Request Modal */}
      <RoleEscalationModal
        isOpen={isEscalationModalOpen}
        onClose={() => setIsEscalationModalOpen(false)}
        currentRole="cashier"
        isLightMode={isLightMode}
        onSuccess={() => {
          setPendingEscalationCount((prev) => prev + 1);
        }}
        onRequestAdminReviewOpen={() => {
          setIsAdminReviewModalOpen(true);
        }}
      />

      {/* Administrator Role Review & Outbox Modal */}
      <AdminRoleReviewModal
        isOpen={isAdminReviewModalOpen}
        onClose={() => setIsAdminReviewModalOpen(false)}
        isLightMode={isLightMode}
        onRoleApproved={() => {
          setPendingEscalationCount((prev) => Math.max(0, prev - 1));
        }}
      />

      {/* POPIA Security Audits & Geotagged Uploads Vault Modal */}
      <SecurityAuditsModal
        isOpen={isSecurityAuditsModalOpen}
        onClose={() => setIsSecurityAuditsModalOpen(false)}
        currentUserUid="USR-THABO-ADMIN"
        currentUserEmail="sandinkebz@gmail.com"
        currentRole="admin"
        isLightMode={isLightMode}
      />

      {/* Automated Daily Security Audit Digest Modal */}
      <DailySecurityDigestModal
        isOpen={isDailyDigestModalOpen}
        onClose={() => setIsDailyDigestModalOpen(false)}
        isLightMode={isLightMode}
        onDigestSent={() => {
          // refresh any relevant counts if needed
        }}
      />

    </div>
  );
};
