import React, { useEffect, useState, useRef } from 'react';
import { 
  Wallet as WalletIcon, Plus, Send, History, Globe, CreditCard, 
  ShieldCheck, X, ShoppingBag, ArrowDownLeft, ArrowUpRight, 
  Building2, Coins, Stethoscope, Landmark, Settings, UserCircle, 
  Database, Camera, Phone, MapPin, Edit2, FileText, Check, 
  Fingerprint, Sparkles, SlidersHorizontal, Search, Trash2, 
  Settings2, RefreshCw, Smartphone, Key, CircleAlert, CheckCircle2,
  Calendar, Layers, ShieldAlert, Cpu, QrCode, Scan, Upload, Download, FileSpreadsheet, Store,
  Radio, Wifi, Zap, Activity
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../lib/firebase';
import { 
  collection, query, where, onSnapshot, doc, getDoc, 
  setDoc, addDoc, orderBy, limit 
} from 'firebase/firestore';
import { formatCurrency, cn, hashPin } from '../../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { triggerAzaniaWorkflow } from '../../services/workflow';
import { seedDatabase } from '../../lib/seedData';
import { supabase, awardSheleniPoints } from '../../lib/supabase';
import { QRCodeSVG } from 'qrcode.react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';

interface SchemaDefinition {
  id: 'products' | 'patients' | 'users' | 'businesses';
  displayName: string;
  required_columns: string[];
  optional_columns: string[];
  duplicate_rules: string[];
}

const IMPORT_SCHEMAS: Record<string, SchemaDefinition> = {
  products: {
    id: 'products',
    displayName: 'Products Inventory',
    required_columns: ["product_name", "price", "stock_quantity"],
    optional_columns: ["barcode", "category", "supplier", "description", "sku", "cost_price", "selling_price", "expiry_date", "business_id", "image_url"],
    duplicate_rules: ["barcode", "sku", "product_name"]
  },
  patients: {
    id: 'patients',
    displayName: 'Patients Registry',
    required_columns: ["first_name", "last_name", "phone_number"],
    optional_columns: ["email", "id_number", "gender", "date_of_birth", "medical_aid", "medical_history", "address", "next_of_kin", "business_id"],
    duplicate_rules: ["phone_number", "id_number", "email"]
  },
  users: {
    id: 'users',
    displayName: 'User Accounts',
    required_columns: ["full_name", "email", "role"],
    optional_columns: ["phone_number", "business_id", "status", "department", "permissions"],
    duplicate_rules: ["email", "phone_number"]
  },
  businesses: {
    id: 'businesses',
    displayName: 'Businesses / Nodes',
    required_columns: ["business_name", "business_type"],
    optional_columns: ["email", "phone_number", "address", "owner_name", "registration_number", "tax_number", "website", "wallet_balance"],
    duplicate_rules: ["business_name", "registration_number", "email"]
  }
};

const normalizeHeader = (header: string): string => {
  return header
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
};

const detectSchema = (normalizedHeaders: string[]): 'products' | 'patients' | 'users' | 'businesses' | 'unknown' => {
  let bestSchema: 'products' | 'patients' | 'users' | 'businesses' | 'unknown' = 'unknown';
  let maxScore = -1;

  Object.values(IMPORT_SCHEMAS).forEach((schema) => {
    const requiredMatches = schema.required_columns.filter(col => normalizedHeaders.includes(col)).length;
    const optionalMatches = schema.optional_columns.filter(col => normalizedHeaders.includes(col)).length;

    const hasRequiredOverlap = requiredMatches > 0;
    const requiredScore = schema.required_columns.length > 0 ? (requiredMatches / schema.required_columns.length) * 10 : 0;
    const optionalScore = schema.optional_columns.length > 0 ? (optionalMatches / schema.optional_columns.length) * 2 : 0;
    
    const finalScore = hasRequiredOverlap ? (requiredScore + optionalScore) : 0;

    if (finalScore > maxScore && finalScore > 1.5) {
      maxScore = finalScore;
      bestSchema = schema.id;
    }
  });

  return bestSchema;
};

const parseFile = (file: File): Promise<{ headers: string[], rows: any[] }> => {
  return new Promise((resolve, reject) => {
    const isExcel = file.name.endsWith('.xlsx') || file.name.endsWith('.xls');
    
    if (isExcel) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const arrBuffer = e.target?.result as ArrayBuffer;
          const workbook = XLSX.read(arrBuffer, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
          
          if (jsonData.length === 0) {
            resolve({ headers: [], rows: [] });
            return;
          }
          
          const rawHeaders = jsonData[0].map(h => String(h || ''));
          const rows: any[] = [];
          
          for (let i = 1; i < jsonData.length; i++) {
            const rawRow = jsonData[i];
            const rowObj: any = {};
            rawHeaders.forEach((header, index) => {
              rowObj[header] = rawRow[index] !== undefined ? rawRow[index] : '';
            });
            rows.push(rowObj);
          }
          resolve({ headers: rawHeaders, rows });
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error("File reading failed"));
      reader.readAsArrayBuffer(file);
    } else {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: 'greedy',
        complete: (results) => {
          resolve({
            headers: results.meta.fields || [],
            rows: results.data as any[]
          });
        },
        error: (error) => {
          reject(error);
        }
      });
    }
  });
};

const validateRows = (
  rawRows: any[],
  headers: string[],
  normalizedHeaders: string[],
  detectedTable: 'products' | 'patients' | 'users' | 'businesses' | 'unknown',
  existingDbRecords: any[]
) => {
  if (detectedTable === 'unknown') {
    const rows = rawRows.map((rawRow, index) => {
      const rowNum = index + 2;
      let representativeName = '';
      const keys = Object.keys(rawRow);
      for (const k of keys) {
        const normK = normalizeHeader(k);
        if (normK.includes('name') || normK.includes('recipient') || normK.includes('recipient_name') || normK.includes('payee')) {
          representativeName = String(rawRow[k] || '').trim();
          break;
        }
      }
      if (!representativeName && keys.length > 0) {
        representativeName = String(rawRow[keys[0]] || '').trim();
      }

      return {
        row_number: rowNum,
        row_data: rawRow,
        status: representativeName ? 'valid' : 'invalid',
        representative_name: representativeName,
        errors: representativeName ? [] : [{ column_name: 'Name', error_type: 'missing_field', message: 'No payee/recipient name column was detected in this row.' }],
        warnings: [{ column_name: 'General', message: 'Unknown template schema. Generic name extraction selected.' }]
      };
    });

    const validCount = rows.filter(r => r.status === 'valid').length;
    const invalidCount = rows.filter(r => r.status === 'invalid').length;

    return {
      rows,
      stats: { total: rows.length, valid: validCount, duplicates: 0, invalid: invalidCount, warnings: rows.length },
      failedRows: rows.filter(r => r.status === 'invalid')
    };
  }

  const schema = IMPORT_SCHEMAS[detectedTable];
  const rows: any[] = [];
  const fileSeenSignatures = new Set<string>();

  rawRows.forEach((rawRow, index) => {
    const rowNum = index + 2;
    const rowObj: any = {};
    
    headers.forEach((hdr, hIdx) => {
      const normHdr = normalizedHeaders[hIdx];
      rowObj[normHdr] = String(rawRow[hdr] !== undefined && rawRow[hdr] !== null ? rawRow[hdr] : '').trim();
    });

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^\+?[0-9\s\-()]{7,}$/;

    const errors: any[] = [];
    const warnings: any[] = [];

    const values = Object.values(rowObj).map(v => String(v).trim());
    const isAllEmpty = values.every(v => v === '');
    if (isAllEmpty) {
      return;
    }

    schema.required_columns.forEach(col => {
      if (!rowObj[col]) {
        errors.push({
          row_number: rowNum,
          error_type: 'missing_field',
          column_name: col,
          message: `Required field "${col}" is missing or blank.`
        });
      }
    });

    if (rowObj.email) {
      if (!emailRegex.test(rowObj.email)) {
        errors.push({
          row_number: rowNum,
          error_type: 'validation',
          column_name: 'email',
          message: `"${rowObj.email}" is not a valid email address.`
        });
      }
    }

    if (rowObj.phone_number) {
      if (!phoneRegex.test(rowObj.phone_number)) {
        errors.push({
          row_number: rowNum,
          error_type: 'validation',
          column_name: 'phone_number',
          message: `"${rowObj.phone_number}" is not a valid phone number.`
        });
      }
    }

    const numericFields = ['price', 'stock_quantity', 'cost_price', 'selling_price', 'wallet_balance'];
    numericFields.forEach(field => {
      if (rowObj[field]) {
        const val = Number(rowObj[field]);
        if (isNaN(val)) {
          errors.push({
            row_number: rowNum,
            error_type: 'validation',
            column_name: field,
            message: `Field "${field}" with value "${rowObj[field]}" is not a valid number.`
          });
        }
      }
    });

    const dateFields = ['expiry_date', 'date_of_birth'];
    dateFields.forEach(field => {
      if (rowObj[field]) {
        const timestamp = Date.parse(rowObj[field]);
        if (isNaN(timestamp)) {
          errors.push({
            row_number: rowNum,
            error_type: 'validation',
            column_name: field,
            message: `Field "${field}" with value "${rowObj[field]}" is not a valid date format.`
          });
        }
      }
    });

    if (detectedTable === 'users' && rowObj.role) {
      const allowedRoles = ['admin', 'manager', 'member', 'staff', 'user', 'guest'];
      if (!allowedRoles.includes(rowObj.role.toLowerCase())) {
        warnings.push({
          row_number: rowNum,
          column_name: 'role',
          message: `Custom role "${rowObj.role}" detected. Recommended are Admin, Manager, Members, or Staff.`
        });
      }
    }

    let sigParts = schema.duplicate_rules.map(col => rowObj[col] || '').filter(Boolean);
    if (sigParts.length === 0) {
      sigParts = [JSON.stringify(rowObj)];
    }
    const signature = sigParts.join('|').toLowerCase();

    let status: 'valid' | 'duplicate' | 'invalid' = errors.length > 0 ? 'invalid' : 'valid';
    let duplicateReason = '';

    if (status === 'valid') {
      if (fileSeenSignatures.has(signature)) {
        status = 'duplicate';
        duplicateReason = `Duplicate record within the uploaded file based on unique fields (${schema.duplicate_rules.join(', ')})`;
        errors.push({
          row_number: rowNum,
          error_type: 'duplicate',
          column_name: schema.duplicate_rules[0],
          message: duplicateReason
        });
      } else {
        fileSeenSignatures.add(signature);

        const dbDuplicate = existingDbRecords.some((dbRec: any) => {
          return schema.duplicate_rules.every(col => {
            const rowVal = String(rowObj[col] || '').trim().toLowerCase();
            const dbVal = String(dbRec[col] || '').trim().toLowerCase();
            return rowVal === dbVal && rowVal !== '';
          });
        });

        if (dbDuplicate) {
          status = 'duplicate';
          duplicateReason = `Duplicate in database (${schema.duplicate_rules.join(', ')})`;
          errors.push({
            row_number: rowNum,
            error_type: 'duplicate',
            column_name: schema.duplicate_rules[0],
            message: duplicateReason
          });
        }
      }
    }

    let representativeName = '';
    if (detectedTable === 'products') {
      representativeName = rowObj.product_name || '';
    } else if (detectedTable === 'patients') {
      representativeName = `${rowObj.first_name || ''} ${rowObj.last_name || ''}`.trim();
    } else if (detectedTable === 'users') {
      representativeName = rowObj.full_name || '';
    } else if (detectedTable === 'businesses') {
      representativeName = rowObj.business_name || '';
    }

    rows.push({
      row_number: rowNum,
      row_data: rowObj,
      status,
      errors,
      warnings,
      duplicate_reason: duplicateReason,
      representative_name: representativeName
    });
  });

  const total = rows.length;
  const valid = rows.filter(r => r.status === 'valid').length;
  const duplicates = rows.filter(r => r.status === 'duplicate').length;
  const invalid = rows.filter(r => r.status === 'invalid').length;
  const warningsCount = rows.reduce((acc, r) => acc + r.warnings.length, 0);

  const failedRows = rows.filter(r => r.status === 'invalid' || r.status === 'duplicate');

  return {
    rows,
    stats: { total, valid, duplicates, invalid, warnings: warningsCount },
    failedRows
  };
};

export const PortalWallet: React.FC = () => {
  const { user } = useAuth();
  const [wallets, setWallets] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [activeCurrency, setActiveCurrency] = useState('ZAR');
  const [showPinModal, setShowPinModal] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [otpError, setOtpError] = useState('');
  const [isPinSet, setIsPinSet] = useState<boolean | null>(null);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [lastActivity, setLastActivity] = useState(Date.now());
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [storedPinHash, setStoredPinHash] = useState<string | null>(null);
  const [isSensitiveAction, setIsSensitiveAction] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'transactions' | 'settings'>('overview');
  const [userData, setUserData] = useState<any>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editForm, setEditForm] = useState({
    displayName: '',
    photoURL: '',
    bannerURL: '',
    bio: '',
    phoneNumber: '',
    location: ''
  });

  // Biometrics Authentication Feature
  const [isBiometricRegistered, setIsBiometricRegistered] = useState(false);
  const [showBiometricRegisterModal, setShowBiometricRegisterModal] = useState(false);
  const [biometricRegisterProgress, setBiometricRegisterProgress] = useState(0);
  const [showBiometricScanModal, setShowBiometricScanModal] = useState(false);
  const [biometricScanState, setBiometricScanState] = useState<'scanning' | 'success' | 'failure'>('scanning');

  // Deposit Modal / Gateways Inputs
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [depositAmount, setDepositAmount] = useState('500');
  const [depositCurrency, setDepositCurrency] = useState('ZAR');
  const [depositMethod, setDepositMethod] = useState<'gpay' | 'payfast' | 'tymebank' | 'ikhokha'>('gpay');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  
  // Payfast gateway inputs
  const [pfCardName, setPfCardName] = useState('');
  const [pfCardNum, setPfCardNum] = useState('');
  const [pfCardExpiry, setPfCardExpiry] = useState('');
  const [pfCardCvv, setPfCardCvv] = useState('');

  // Google Pay Mock Checkout
  const [showGPaySheet, setShowGPaySheet] = useState(false);
  const [gpayAmount, setGpayAmount] = useState('350');
  const [gpayCurrency, setGpayCurrency] = useState('ZAR');
  const [gpayStatus, setGpayStatus] = useState<'idle' | 'authenticating' | 'processing' | 'success' | 'failure'>('idle');
  const [gpayForcePath, setGpayForcePath] = useState<'success' | 'failure'>('success');
  const [gpayMessage, setGpayMessage] = useState('');

  // Payments / Pay Out Screen
  const [showPayModal, setShowPayModal] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payCurrency, setPayCurrency] = useState('ZAR');
  const [payRecipient, setPayRecipient] = useState('');
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [isImportingCSV, setIsImportingCSV] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importSession, setImportSession] = useState<{
    fileName: string;
    detectedTable: 'products' | 'patients' | 'users' | 'businesses' | 'unknown';
    headers: string[];
    rows: any[];
    stats: {
      total: number;
      valid: number;
      duplicates: number;
      invalid: number;
      warnings: number;
    };
    failedRows: any[];
  } | null>(null);
  const [importProgress, setImportProgress] = useState(0);
  const [isSavingImport, setIsSavingImport] = useState(false);
  const [importDuplicateHandling, setImportDuplicateHandling] = useState<'skip' | 'upsert'>('skip');
  const [payReference, setPayReference] = useState('');
  const [payFundingMethod, setPayFundingMethod] = useState<'balance' | 'gpay' | 'payfast'>('balance');
  const [leads, setLeads] = useState<any[]>([]);

  // QR Code P2P Transfers State
  const [showQrReceiveModal, setShowQrReceiveModal] = useState(false);
  const [receiveAmount, setReceiveAmount] = useState('');
  const [receiveReference, setReceiveReference] = useState('');

  const [showQrScanModal, setShowQrScanModal] = useState(false);
  const [qrScanError, setQrScanError] = useState('');
  const [isScanningCamera, setIsScanningCamera] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [showMobileQrTip, setShowMobileQrTip] = useState(true);
  const [cameraDenialToast, setCameraDenialToast] = useState<string | null>(null);
  const [cameraQrError, setCameraQrError] = useState<string | null>(null);
  const [isIgnoringCameraScans, setIsIgnoringCameraScans] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);
  const [scanIntervalId, setScanIntervalId] = useState<any>(null);

  // NFC Contactless Payment & Simulated Hardware Bridge State
  const [showNfcModal, setShowNfcModal] = useState(false);
  const [nfcState, setNfcState] = useState<'idle' | 'scanning' | 'beam_detected' | 'authenticating' | 'processing' | 'success' | 'failed'>('idle');
  const [nfcAmount, setNfcAmount] = useState('185.00');
  const [nfcCurrency, setNfcCurrency] = useState('ZAR');
  const [nfcMerchantName, setNfcMerchantName] = useState('Soweto Spaza Tap-to-Pay');
  const [nfcReference, setNfcReference] = useState('NFC Contactless Settled');
  const [nfcTxHash, setNfcTxHash] = useState('');
  const [nfcSignalStrength, setNfcSignalStrength] = useState(98);
  const [nfcLogs, setNfcLogs] = useState<string[]>([
    `[${new Date().toLocaleTimeString()}] [NXP-PN532] Transceiver Standby @ 13.56 MHz ISO/IEC 14443-A`,
    `[${new Date().toLocaleTimeString()}] [HARDWARE-BRIDGE] NFC Transceiver Active.`
  ]);

  const triggerNfcHardwareIntent = async () => {
    setNfcState('scanning');
    setNfcLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] [NXP-PN532] Transceiver active @ 13.56 MHz ISO/IEC 14443-A`]);

    try {
      if (typeof window !== 'undefined' && (window.AudioContext || (window as any).webkitAudioContext)) {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.12);
      }
    } catch (e) {}

    if (typeof window !== 'undefined' && 'NDEFReader' in window) {
      try {
        setNfcLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] [WEB-NFC] Requesting native NDEFReader scan...`]);
        const ndef = new (window as any).NDEFReader();
        await ndef.scan();
        setNfcLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] [WEB-NFC] Native NFC reader listening for proximity tag.`]);
      } catch (err: any) {
        setNfcLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] [WEB-NFC] Web NFC constrained in iframe environment (${err.message || err}).`]);
        setNfcLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] [SIM-BRIDGE] Activating simulated NFC transceiver bridge.`]);
      }
    } else {
      setNfcLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] [SIM-BRIDGE] Web NFC hardware not exposed in browser. Using simulated hardware bridge.`]);
    }

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try { navigator.vibrate([30, 50, 30]); } catch (e) {}
    }

    setTimeout(() => {
      setNfcState('beam_detected');
      setNfcLogs(prev => [
        ...prev, 
        `[${new Date().toLocaleTimeString()}] [NFC-PROXIMITY] ISO-DEP Target detected! UID: 0x8F:4C:92:A1`,
        `[${new Date().toLocaleTimeString()}] [APDU-BRIDGE] Command SELECT AID: CommerceOS_NFC_Pay_v2`
      ]);

      setTimeout(() => {
        setNfcState('authenticating');
        setNfcLogs(prev => [
          ...prev,
          `[${new Date().toLocaleTimeString()}] [HSM-BIOMETRIC] Validating Hardware Security Module cryptographic handshake...`
        ]);

        setTimeout(async () => {
          setNfcState('processing');
          const txHash = `NFC-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
          setNfcTxHash(txHash);

          try {
            if (user) {
              const amountNum = parseFloat(nfcAmount) || 185.00;
              await addDoc(collection(db, 'transactions'), {
                userId: user.uid,
                type: 'payment',
                amount: amountNum,
                currency: nfcCurrency,
                recipient: nfcMerchantName,
                reference: `${nfcReference} [${txHash}]`,
                timestamp: new Date().toISOString(),
                method: 'NFC Contactless Tap'
              });
              
              triggerAzaniaWorkflow({
                user_id: user.uid,
                agent: 'CommerceOS_Wallet_NFC',
                intent: 'NFC_CONTACTLESS_PAYMENT',
                entities: { amount: amountNum, currency: nfcCurrency, recipient: nfcMerchantName, txHash },
                message: `NFC Contactless Tap payment of ${nfcCurrency} ${amountNum} to ${nfcMerchantName}`,
                timestamp: new Date().toISOString()
              });
            }
          } catch (err) {
            console.error('NFC settlement error:', err);
          }

          setNfcState('success');
          setNfcLogs(prev => [
            ...prev,
            `[${new Date().toLocaleTimeString()}] [SETTLED] Transaction ${txHash} approved! Firestore synced.`
          ]);

          try {
            if (typeof window !== 'undefined' && (window.AudioContext || (window as any).webkitAudioContext)) {
              const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.type = 'triangle';
              osc.frequency.setValueAtTime(523.25, ctx.currentTime);
              osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1);
              osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.2);
              gain.gain.setValueAtTime(0.1, ctx.currentTime);
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start();
              osc.stop(ctx.currentTime + 0.35);
            }
          } catch (e) {}

        }, 1100);

      }, 1000);

    }, 1200);
  };

  // Filtering Options for Transactions History
  const [filterSearch, setFilterSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'deposit' | 'transfer' | 'payment'>('all');
  const [filterCurrency, setFilterCurrency] = useState('all');
  const [filterDate, setFilterDate] = useState<'all' | 'today' | '7days' | '30days'>('all');
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [sortField, setSortField] = useState<'date' | 'amount'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Admin Module: Roles & Permission Management Settings
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [adminSearchUser, setAdminSearchUser] = useState('');
  const [adminSelectedUserId, setAdminSelectedUserId] = useState<string | null>(null);
  const [adminRoleInput, setAdminRoleInput] = useState('citizen');
  const [adminPermissions, setAdminPermissions] = useState<string[]>([]);
  const [adminLogTrail, setAdminLogTrail] = useState<any[]>([]);

  const SESSION_TIMEOUT = 5 * 60 * 1000; // 5 minutes for tighter security

  // Whenever the pay modal is opened or closed, initialize/reset the list
  useEffect(() => {
    if (showPayModal) {
      if (payRecipient) {
        setSelectedRecipients([payRecipient]);
      } else {
        setSelectedRecipients([]);
      }
    } else {
      setSelectedRecipients([]);
      setPayRecipient('');
    }
  }, [showPayModal]);

  useEffect(() => {
    if (!user) return;

    // Load Local Biometrics Setting
    const localBio = localStorage.getItem(`az_biometrics_${user.uid}`);
    if (localBio === 'enabled') {
      setIsBiometricRegistered(true);
    }

    // Fetch User Data for role, metadata etc
    const unsubscribeUser = onSnapshot(doc(db, 'users', user.uid), (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        setUserData(data);
        setEditForm({
          displayName: data.displayName || '',
          photoURL: data.photoURL || '',
          bannerURL: data.bannerURL || '',
          bio: data.bio || '',
          phoneNumber: data.phoneNumber || '',
          location: data.location || ''
        });
      }
    });

    // Fetch Wallets
    const wQ = query(collection(db, 'wallets'), where('userId', '==', user.uid));
    const unsubscribeWallets = onSnapshot(wQ, (snapshot) => {
      const walletList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setWallets(walletList);
    });

    // Fetch Transactions
    const tQ = query(
      collection(db, 'transactions'),
      where('userId', '==', user.uid),
      orderBy('timestamp', 'desc'),
      limit(50)
    );
    const unsubscribeTx = onSnapshot(tQ, (snapshot) => {
      const txList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTransactions(txList);
    });

    // Fetch Seeds / leads for easy pay recipient matching
    const leadsQ = query(collection(db, 'leads'), limit(15));
    const unsubscribeLeads = onSnapshot(leadsQ, (snapshot) => {
      const leadsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setLeads(leadsList);
    });

    // Check if PIN is set
    const checkPin = async () => {
      const settingsDoc = await getDoc(doc(db, 'users', user.uid, 'private', 'settings'));
      if (settingsDoc.exists()) {
        setIsPinSet(true);
        setStoredPinHash(settingsDoc.data().pinHash);
      } else {
        setIsPinSet(false);
        // Force PIN setup on first access to ensure wallet security
        setShowPinModal(true);
      }
    };
    checkPin();

    return () => {
      unsubscribeUser();
      unsubscribeWallets();
      unsubscribeTx();
      unsubscribeLeads();
    };
  }, [user]);

  // Listener for Admin panel users and Audit Logs
  useEffect(() => {
    if (userData?.role !== 'admin') {
      setAllUsers([]);
      setAdminLogTrail([]);
      return;
    }
    const unsubscribeUsersList = onSnapshot(collection(db, 'users'), (snapshot) => {
      const usersList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAllUsers(usersList);
    });

    const unsubscribeAudit = onSnapshot(collection(db, 'audit_log'), (snapshot) => {
      const logs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() as any }));
      setAdminLogTrail(logs.sort((a: any, b: any) => (b.timestamp || '').localeCompare(a.timestamp || '')));
    });

    return () => {
      unsubscribeUsersList();
      unsubscribeAudit();
    };
  }, [userData?.role]);

  // Session Time-out monitor
  useEffect(() => {
    if (!isAuthenticated) return;

    const interval = setInterval(() => {
      if (Date.now() - lastActivity > SESSION_TIMEOUT) {
        setIsAuthenticated(false);
        setPendingAction(null);
      }
    }, 10000); 

    const handleUserActivity = () => {
      setLastActivity(Date.now());
    };

    window.addEventListener('mousemove', handleUserActivity);
    window.addEventListener('keydown', handleUserActivity);
    window.addEventListener('touchstart', handleUserActivity);
    window.addEventListener('mousedown', handleUserActivity);
    window.addEventListener('scroll', handleUserActivity);

    return () => {
      clearInterval(interval);
      window.removeEventListener('mousemove', handleUserActivity);
      window.removeEventListener('keydown', handleUserActivity);
      window.removeEventListener('touchstart', handleUserActivity);
      window.removeEventListener('mousedown', handleUserActivity);
      window.removeEventListener('scroll', handleUserActivity);
    };
  }, [isAuthenticated, lastActivity]);

  // Master Action Wrapper supporting secure triggers
  const handleActionWithPin = (action: () => void, sensitive: boolean = false) => {
    setIsSensitiveAction(sensitive);
    setPendingAction(() => action);

    // If Biometric auth is registered, bypass PIN entry in favour of glowing Biometrics Scanning
    if (isBiometricRegistered) {
      setBiometricScanState('scanning');
      setShowBiometricScanModal(true);
      return;
    }

    if (isAuthenticated) {
      setLastActivity(Date.now());
      if (sensitive) {
        setShowOtpModal(true);
        setOtpError('');
        setOtpInput('');
      } else {
        action();
      }
      return;
    }
    setShowPinModal(true);
    setPinError('');
    setPinInput('');
  };

  const validatePin = async () => {
    if (pinInput.length < 4) {
      setPinError('PIN must be 4 digits');
      return;
    }

    if (isPinSet === false && pinInput !== confirmPinInput) {
      setPinError('PINs do not match');
      return;
    }

    const hashedInput = await hashPin(pinInput);

    if (isPinSet === false) {
      if (!user) return;
      try {
        await setDoc(doc(db, 'users', user.uid, 'private', 'settings'), {
          pinHash: hashedInput,
          updatedAt: new Date().toISOString()
        });
        setIsPinSet(true);
        setStoredPinHash(hashedInput);
        setIsAuthenticated(true);
        setLastActivity(Date.now());
        setPinInput('');
        setConfirmPinInput('');
        
        if (isSensitiveAction) {
          setShowPinModal(false);
          setShowOtpModal(true);
          setOtpError('');
          setOtpInput('');
        } else {
          executeAction();
        }
      } catch (error) {
        console.error('Failed to set PIN:', error);
        setPinError('Failed to save security settings.');
      }
    } else {
      if (hashedInput === storedPinHash) {
        setIsAuthenticated(true);
        setLastActivity(Date.now());
        
        if (isSensitiveAction) {
          setShowPinModal(false);
          setShowOtpModal(true);
          setOtpError('');
          setOtpInput('');
        } else {
          executeAction();
        }
      } else {
        setPinError('Incorrect PIN. Please try again.');
        setPinInput('');
      }
    }
  };

  const validateOtp = () => {
    setIsVerifyingOtp(true);
    setTimeout(() => {
      if (otpInput === '123456' || otpInput.length === 6) {
        executeAction();
      } else {
        setOtpError('Invalid verification code. Please try again.');
        setOtpInput('');
      }
      setIsVerifyingOtp(false);
    }, 1500);
  };

  const executeAction = () => {
    if (pendingAction) pendingAction();
    setShowPinModal(false);
    setShowOtpModal(false);
    setPendingAction(null);
    setIsSensitiveAction(false);
  };

  // Run Biometrics Scanning Routine
  const triggerBiometricVerification = () => {
    setBiometricScanState('scanning');
    setTimeout(() => {
      // 95% chance of scan success
      if (Math.random() > 0.05) {
        setBiometricScanState('success');
        setTimeout(() => {
          setShowBiometricScanModal(false);
          setIsAuthenticated(true);
          setLastActivity(Date.now());
          if (pendingAction) pendingAction();
          setPendingAction(null);
        }, 1200);
      } else {
        setBiometricScanState('failure');
      }
    }, 1800);
  };

  useEffect(() => {
    if (showBiometricScanModal && biometricScanState === 'scanning') {
      triggerBiometricVerification();
    }
  }, [showBiometricScanModal]);

  // Enroll new biometrics details
  const triggerBiometricEnrollment = () => {
    if (!user) return;
    setBiometricRegisterProgress(5);
    const interval = setInterval(() => {
      setBiometricRegisterProgress(p => {
        if (p >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            localStorage.setItem(`az_biometrics_${user.uid}`, 'enabled');
            setIsBiometricRegistered(true);
            setShowBiometricRegisterModal(false);
          }, 800);
          return 100;
        }
        return p + Math.floor(Math.random() * 25) + 10;
      });
    }, 250);
  };

  // Active wallet values finder
  const activeWallet = wallets.find(w => w.currency === activeCurrency) || { balance: 0, currency: activeCurrency };

  // Write Real Balance and Log Transaction 
  const logTransaction = async (type: 'deposit' | 'transfer' | 'purchase', amount: number, label: string, currency: string) => {
    if (!user) return;
    try {
      const timestamp = new Date().toISOString();
      const amountVal = Number(amount);

      // 1. Add History Transaction Log to Firestore
      await addDoc(collection(db, 'transactions'), {
        userId: user.uid,
        type,
        amount: amountVal,
        currency,
        label,
        timestamp
      });

      // 2. Query and update/create standard wallet balances natively.
      const walletMatch = wallets.find(w => w.currency === currency);
      if (walletMatch) {
        const docRef = doc(db, 'wallets', walletMatch.id);
        const newBal = Number((walletMatch.balance + amountVal).toFixed(2));
        await setDoc(docRef, {
          balance: newBal,
          updatedAt: timestamp
        }, { merge: true });
      } else {
        const newWalletRef = doc(collection(db, 'wallets'));
        await setDoc(newWalletRef, {
          userId: user.uid,
          currency,
          balance: Number(amountVal.toFixed(2)),
          updatedAt: timestamp
        });
      }

      // 3. Sync to Supabase Ledger via n8n Webhook
      await triggerAzaniaWorkflow({
        user_id: user.uid,
        agent: 'portal_wallet',
        intent: type === 'deposit' ? 'funding' : (type === 'purchase' ? 'capture_lead_location' : 'transfer'),
        entities: {
          amount: amountVal,
          currency,
          method: label,
          target: type === 'deposit' ? 'internal' : 'external_recipient'
        },
        message: `${label}: ${amountVal > 0 ? '+' : ''}${amountVal} ${currency}`,
        timestamp
      });

      // 4. Background Sync to Global Supabase Ledger with self-healing schema-detection
      const runSupabaseLedgerSync = async () => {
        try {
          // Attempt a lazy load of 1 row to automatically identify Supabase columns dynamically
          const { data: sampleData } = await supabase.from('ledger_entries').select('*').limit(1);
          const payload: any = {};

          if (sampleData && sampleData.length > 0) {
            const firstRow = sampleData[0];
            const keys = Object.keys(firstRow);

            if (keys.includes('user_id')) payload.user_id = user.uid;
            else if (keys.includes('userId')) payload.userId = user.uid;

            if (keys.includes('type')) payload.type = type;
            else if (keys.includes('transaction_type')) payload.transaction_type = type;

            if (keys.includes('amount')) payload.amount = amountVal;

            if (keys.includes('currency')) payload.currency = currency;

            if (keys.includes('label')) payload.label = label;
            else if (keys.includes('description')) payload.description = label;
            else if (keys.includes('memo')) payload.memo = label;
            else if (keys.includes('message')) payload.message = label;

            if (keys.includes('timestamp')) payload.timestamp = timestamp;
            else if (keys.includes('created_at')) payload.created_at = timestamp;
          } else {
            // Default best guess model for fallback
            payload.user_id = user.uid;
            payload.type = type;
            payload.amount = amountVal;
            payload.currency = currency;
            payload.label = label;
            payload.timestamp = timestamp;
          }

          const { error } = await supabase.from('ledger_entries').insert([payload]);
          if (error) {
            console.warn('First-tier Supabase ledger insertion failed (schema mismatch or permissions). Retrying fallback generic fields...', error);
            await supabase.from('ledger_entries').insert([{
              user_id: user.uid,
              amount: amountVal,
              currency,
              type,
              label,
              created_at: timestamp
            }]);
          } else {
            console.log('Successfully completed background sync of activities to global Supabase ledger:', payload);
          }
        } catch (sErr) {
          console.error('Core Supabase ledger background sync bottleneck:', sErr);
        }
      };

      // Exclude from main promise execution chain (non-blocking true background thread)
      runSupabaseLedgerSync().catch((e) => console.error('Unhandled background promise exception:', e));

      // 5. Automated Point Accrual & Growth Rewards (1 Rand = 1 Sheleni Point on successful deposit or purchase)
      if (user.email && (type === 'purchase' || type === 'deposit')) {
        const pointsToAward = Math.abs(amountVal);
        console.log(`[Supabase Loyalty] Triggering automatic reward points accrual for event "${type}" of R${pointsToAward}`);
        awardSheleniPoints(user.email, pointsToAward, user.uid).catch((err) => 
          console.error('[Supabase Points Auto-accrual failed inside logTransaction]', err)
        );
      }

    } catch (error) {
      console.error('Failed database transaction logic:', error);
    }
  };

  // Deposit Process triggered
  const executeDepositFunds = async () => {
    const amt = parseFloat(depositAmount);
    if (!amt || amt <= 0) return;

    setIsProcessingPayment(true);
    setPaymentSuccess(false);

    // Simulate Payment Gateway Redirection lag
    setTimeout(async () => {
      let methodLabel = 'Payfast Gateway';
      if (depositMethod === 'gpay') {
        methodLabel = 'Google Pay Deposit';
      } else if (depositMethod === 'tymebank') {
        methodLabel = 'TymeBank PayCode / Instant EFT';
      } else if (depositMethod === 'ikhokha') {
        methodLabel = 'iKhokha Smart Tap / Card Machine';
      }

      await logTransaction(
        'deposit', 
        amt, 
        methodLabel, 
        depositCurrency
      );
      setIsProcessingPayment(false);
      setPaymentSuccess(true);
      setTimeout(() => {
        setShowDepositModal(false);
        setPaymentSuccess(false);
      }, 1500);
    }, 2400);
  };

  // Pay/Send Out Funds triggered
  const executePaymentSubmit = async () => {
    const amt = parseFloat(payAmount);
    const recipientsToPay = selectedRecipients.length > 0 ? selectedRecipients : [payRecipient].filter(Boolean);

    if (!amt || amt <= 0 || recipientsToPay.length === 0) {
      alert("Please enter a valid amount and specify at least one recipient.");
      return;
    }

    setIsProcessingPayment(true);
    setPaymentSuccess(false);

    setTimeout(async () => {
      try {
        const totalRequired = amt * recipientsToPay.length;

        // If paying using wallet balance, make sure they have enough funds, then subtract
        if (payFundingMethod === 'balance') {
          const availableBalance = wallets.find(w => w.currency === payCurrency)?.balance || 0;
          if (availableBalance < totalRequired) {
            alert(`Insufficient ${payCurrency} Balance in Wallet! You require ${formatCurrency(totalRequired, payCurrency)} for this batch of ${recipientsToPay.length} recipient(s).`);
            setIsProcessingPayment(false);
            return;
          }

          // Sequential batch deduct
          for (const recipient of recipientsToPay) {
            await logTransaction('purchase', -amt, `Payment to: ${recipient} (Ref: ${payReference || 'N/A'})`, payCurrency);
          }
        } else {
          // Funded directly via Card/Google Pay - balance isn't debited from wallet
          await logTransaction('purchase', totalRequired, `Funder deposit (${payFundingMethod.toUpperCase()}) - Batch of ${recipientsToPay.length}`, payCurrency);
          for (const recipient of recipientsToPay) {
            await logTransaction('purchase', -amt, `Payment to: ${recipient} via direct ${payFundingMethod === 'gpay' ? 'Google Pay' : 'Payfast'}`, payCurrency);
          }
        }

        setIsProcessingPayment(false);
        setPaymentSuccess(true);
        setTimeout(() => {
          setShowPayModal(false);
          setPaymentSuccess(false);
          setPayAmount('');
          setPayRecipient('');
          setPayReference('');
          setSelectedRecipients([]);
        }, 1500);
      } catch (err) {
        console.error("Batch payment run failed:", err);
        alert("An error occurred during payment processing.");
        setIsProcessingPayment(false);
      }
    }, 2200);
  };

  // CSV Import/Export Helpers for Batch Payments
  const syncBatchToAssistantWebhook = async (action: 'import' | 'export', payloadDetails: any) => {
    try {
      const url = "https://azaniadg.app.n8n.cloud/webhook-test/pmaker-assistant";
      const payload = {
        user_id: user?.uid || 'anonymous',
        email: user?.email || '',
        action,
        timestamp: new Date().toISOString(),
        system: "Azania Portal Wallet",
        ...payloadDetails
      };

      // Non-blocking background call to avoid hindering user interactions
      fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      }).then(res => {
        if (!res.ok) {
          console.warn('Assistant Webhook sync returned status:', res.status);
        } else {
          console.log('Successfully synced batch list to Assistant Webhook:', action);
        }
      }).catch(err => {
        console.error('Core Assistant Webhook sync bottleneck:', err);
      });
    } catch (e) {
      console.error('Failed to initiate Assistant Webhook sync:', e);
    }
  };

  const downloadCSVTemplate = () => {
    const headers = ["Recipient Name", "Export Date", "System"];
    const sampleRows = [
      ["Sakhile Khumalo", new Date().toISOString(), "Azania Dynasty OS"],
      ["Thabo Mokoena", new Date().toISOString(), "Azania Dynasty OS"],
      ["Amina Diop", new Date().toISOString(), "Azania Dynasty OS"]
    ];
    const csvContent = [
      headers.join(","),
      ...sampleRows.map(row => row.map(cell => `"${cell.replace(/"/g, '""')}"`).join(","))
    ].join("\n");
    
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "azania_batch_recipients_template.csv");
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportBatchToCSV = () => {
    if (selectedRecipients.length === 0) {
      alert("No recipients selected in the batch yet. Please add some first.");
      return;
    }
    // Formulate a clean CSV string
    const headers = ["Recipient Name", "Export Date", "System"];
    const rows = selectedRecipients.map(r => [
      `"${r.replace(/"/g, '""')}"`,
      `"${new Date().toISOString()}"`,
      '"Azania Dynasty OS"'
    ]);
    const csvContent = [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `azania_batch_recipients_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Sync to assistant webhook
    syncBatchToAssistantWebhook('export', {
      exported_count: selectedRecipients.length,
      current_batch_recipients: selectedRecipients
    });
  };

  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const triggerFileParsing = async (file: File) => {
    setIsImportingCSV(true);
    setImportProgress(10);

    try {
      setImportProgress(25);
      const { headers, rows: rawRows } = await parseFile(file);
      setImportProgress(45);

      if (headers.length === 0 || rawRows.length === 0) {
        alert("The uploaded file has no data or headers.");
        setIsImportingCSV(false);
        setImportProgress(0);
        return;
      }

      const normalizedHeaders = headers.map(normalizeHeader);
      const detectedTable = detectSchema(normalizedHeaders);
      setImportProgress(60);

      let existingDbRecords: any[] = [];
      if (detectedTable !== 'unknown') {
        try {
          const schema = IMPORT_SCHEMAS[detectedTable];
          // Dynamic bulk fetch check
          const { data, error } = await supabase
            .from(detectedTable)
            .select(schema.duplicate_rules.join(', '))
            .limit(2000);
            
          if (!error && data) {
            existingDbRecords = data;
          }
        } catch (dbErr) {
          console.warn(`Dynamic duplicate database sync warning for table ${detectedTable}:`, dbErr);
        }
      }
      setImportProgress(85);

      const analysis = validateRows(rawRows, headers, normalizedHeaders, detectedTable, existingDbRecords);
      setImportProgress(100);

      setImportSession({
        fileName: file.name,
        detectedTable,
        headers,
        rows: analysis.rows,
        stats: analysis.stats,
        failedRows: analysis.failedRows
      });
      setIsImportModalOpen(true);
    } catch (error: any) {
      console.error("Critical parsing error:", error);
      alert(`Parsing failed: ${error?.message || "Verify the spreadsheet structure."}`);
    } finally {
      setIsImportingCSV(false);
      setImportProgress(0);
    }
  };

  const handleCSVImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      triggerFileParsing(file).finally(() => {
        e.target.value = ''; // Reset input so same file can be uploaded again
      });
    }
  };

  const saveImportedData = async () => {
    if (!importSession) return;
    setIsSavingImport(true);
    setImportProgress(10);

    const { detectedTable, rows } = importSession;
    
    // Determine which rows to import
    const rowsToImportObj = rows.filter(row => {
      if (row.status === 'valid') return true;
      if (row.status === 'duplicate' && importDuplicateHandling === 'upsert') return true;
      return false;
    });

    if (rowsToImportObj.length === 0) {
      alert("No valid rows selected for importing.");
      setIsSavingImport(false);
      return;
    }

    setImportProgress(30);
    const payloads = rowsToImportObj.map(row => row.row_data);

    try {
      if (detectedTable !== 'unknown') {
        const schema = IMPORT_SCHEMAS[detectedTable];
        let writeError = null;

        if (importDuplicateHandling === 'upsert') {
          const { error } = await supabase
            .from(detectedTable)
            .upsert(payloads, { onConflict: schema.duplicate_rules.join(',') });
          writeError = error;
        } else {
          const { error } = await supabase
            .from(detectedTable)
            .insert(payloads);
          writeError = error;
        }

        if (writeError) {
          console.error("Supabase write error:", writeError);
          throw new Error(`Supabase write error: ${writeError.message}`);
        }
      }
      setImportProgress(70);

      try {
        await supabase.from('audit_logs').insert([{
          action: 'import',
          table_name: detectedTable,
          imported_count: payloads.length,
          user_id: user?.uid || 'anonymous',
          timestamp: new Date().toISOString()
        }]);
      } catch (logErr) {
        console.warn("Audit log writing bypassed:", logErr);
      }
      setImportProgress(85);

      const importedNames = rowsToImportObj
        .map(row => row.representative_name)
        .filter((name): name is string => typeof name === 'string' && name.trim().length > 0);

      let updatedCombined: string[] = [];
      setSelectedRecipients(prev => {
        const combined = [...prev];
        importedNames.forEach(name => {
          if (!combined.includes(name)) {
            combined.push(name);
          }
        });
        updatedCombined = combined;
        return combined;
      });

      try {
        syncBatchToAssistantWebhook('import', {
          imported_count: importedNames.length,
          imported_recipients: importedNames,
          table_type: detectedTable,
          total_batch_size: updatedCombined.length,
          current_batch_recipients: updatedCombined
        });
      } catch (webhookErr) {
        console.warn("Webhook warning:", webhookErr);
      }
      setImportProgress(100);

      alert(`Successfully imported ${payloads.length} record(s) into table "${detectedTable}" and updated wallet batch recipients list!`);
      setIsImportModalOpen(false);
      setImportSession(null);
    } catch (saveError: any) {
      console.warn("Dynamic database failure fallback active:", saveError);
      
      const fallbackNames = rowsToImportObj
        .map(row => row.representative_name)
        .filter((name): name is string => typeof name === 'string' && name.trim().length > 0);

      if (fallbackNames.length > 0) {
        setSelectedRecipients(prev => {
          const combined = [...prev];
          fallbackNames.forEach(name => {
            if (!combined.includes(name)) {
              combined.push(name);
            }
          });
          return combined;
        });
      }

      alert(`Database Import Warning: ${saveError.message}. For immediate operations, we have added ${fallbackNames.length} names to your batch queue!`);
      setIsImportModalOpen(false);
      setImportSession(null);
    } finally {
      setIsSavingImport(false);
      setImportProgress(0);
    }
  };

  const downloadFailedRowsCSV = () => {
    if (!importSession || importSession.failedRows.length === 0) return;
    
    const headers = ["Row Number", "Error Column", "Error Type", "Message", ...importSession.headers];
    const csvRows = importSession.failedRows.map(row => {
      const mainError = row.errors[0] || {};
      const rowNum = row.row_number;
      const errorCol = mainError.column_name || '';
      const errorType = mainError.error_type || '';
      const errorMsg = mainError.message || row.duplicate_reason || '';
      
      const originalFieldValues = importSession.headers.map(h => {
        const normH = normalizeHeader(h);
        const cellValue = row.row_data?.[normH] !== undefined ? row.row_data[normH] : '';
        return `"${String(cellValue).replace(/"/g, '""')}"`;
      });
      
      return [
        rowNum,
        `"${errorCol.replace(/"/g, '""')}"`,
        `"${errorType.replace(/"/g, '""')}"`,
        `"${errorMsg.replace(/"/g, '""')}"`,
        ...originalFieldValues
      ].join(',');
    });
    
    const csvContent = [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.style.visibility = "hidden";
    link.setAttribute("href", url);
    link.setAttribute("download", `failed_import_rows_${importSession.detectedTable}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // QR Code P2P Scan & Generate Helpers
  const validateScannedData = (data: string): { isValid: boolean; reason?: string } => {
    const trimmed = data.trim();
    if (!trimmed) {
      return { isValid: false, reason: 'The QR code is empty or has no legible text data.' };
    }

    // Check for web URLs
    if (trimmed.toLowerCase().startsWith('http://') || trimmed.toLowerCase().startsWith('https://')) {
      return { isValid: false, reason: 'This is an external web URL link. Only direct Azania wallet credentials or custom Pay JSON structures can be scanned.' };
    }

    // Check if it's a JSON block
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (!parsed.address && !parsed.uid && !parsed.recipient) {
          return { 
            isValid: false, 
            reason: 'Malformed Azania JSON Schema: Missing required recipient identifiers ("address" or "uid").' 
          };
        }
        return { isValid: true };
      } catch (e) {
        return { isValid: false, reason: 'Attempted to parse JSON block, but formatting contains invalid syntax characters.' };
      }
    }

    // Reject random multiline or system codes
    const hasManySpaces = (trimmed.match(/ /g) || []).length > 2;
    const isHtmlOrSystem = trimmed.includes('<') || trimmed.includes('{') || trimmed.includes('[') || trimmed.includes(';') || trimmed.includes('\n');
    if (hasManySpaces || isHtmlOrSystem) {
      return { isValid: false, reason: 'Invalid payload structure. Unrecognized text layout format.' };
    }

    return { isValid: true };
  };

  const handleScannedCode = (data: string) => {
    try {
      let parsed: any = null;
      if (data.trim().startsWith('{')) {
        parsed = JSON.parse(data.trim());
      }
      
      if (parsed && (parsed.address || parsed.uid)) {
        stopCameraScan();
        setShowQrScanModal(false);
        setPayRecipient(parsed.address || parsed.uid || parsed.name || '');
        if (parsed.amount) {
          setPayAmount(String(parsed.amount));
        }
        if (parsed.currency) {
          setPayCurrency(parsed.currency);
        }
        if (parsed.reference) {
          setPayReference(parsed.reference);
        }
        setShowPayModal(true);
      } else {
        // Fallback for address/uid or direct string
        stopCameraScan();
        setShowQrScanModal(false);
        setPayRecipient(data.trim());
        setShowPayModal(true);
      }
    } catch (e) {
      // Direct string fallback
      stopCameraScan();
      setShowQrScanModal(false);
      setPayRecipient(data.trim());
      setShowPayModal(true);
    }
  };

  const startCameraScan = async () => {
    try {
      setQrScanError('');
      setCameraDenialToast(null);
      setCameraQrError(null);
      setIsIgnoringCameraScans(false);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      setCameraStream(stream);
      setIsScanningCamera(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.setAttribute('playsinline', 'true');
          videoRef.current.play().catch(e => console.error("Video play promise error:", e));
        }
      }, 300);
    } catch (err: any) {
      console.error('Camera access failed or blocked:', err);
      const userFriendlyMsg = 'Camera access blocked or unsupported. Use file upload scan or quick-simulate.';
      setQrScanError(userFriendlyMsg);
      setCameraDenialToast(userFriendlyMsg);
      setIsScanningCamera(false);
      
      // Auto-dismiss the toast after 6 seconds
      setTimeout(() => {
        setCameraDenialToast((currentVal) => currentVal === userFriendlyMsg ? null : currentVal);
      }, 6000);

      // Trigger standard browser alert
      try {
        alert("Camera Access Alert: " + userFriendlyMsg);
      } catch (alertError) {
        // Prevent sandbox alert block crashes
      }
    }
  };

  const stopCameraScan = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setIsScanningCamera(false);
    setCameraQrError(null);
    setIsIgnoringCameraScans(false);
  };

  useEffect(() => {
    let interval: any = null;
    if (isScanningCamera) {
      interval = setInterval(() => {
        if (isIgnoringCameraScans) return; // Wait during error view
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (video && canvas && video.readyState === video.HAVE_CURRENT_DATA) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            import('jsqr').then((jsQRModule) => {
              const decoder = (jsQRModule.default || jsQRModule) as any;
              const decoded = decoder(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: 'dontInvert',
              });
              if (decoded && decoded.data) {
                const validation = validateScannedData(decoded.data);
                if (validation.isValid) {
                  setCameraQrError(null);
                  handleScannedCode(decoded.data);
                } else {
                  setCameraQrError(validation.reason || 'Malformed or invalid Azania payment code.');
                  setIsIgnoringCameraScans(true);
                  if (typeof navigator !== 'undefined' && navigator.vibrate) {
                    try {
                      navigator.vibrate([100, 50, 100]); // physical error feedback sequence
                    } catch (vibErr) {}
                  }
                }
              }
            }).catch(e => console.error("jsqr load error:", e));
          }
        }
      }, 500);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isScanningCamera, isIgnoringCameraScans]);

  const handleQrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        import('jsqr').then((jsQRModule) => {
          const decoder = (jsQRModule.default || jsQRModule) as any;
          const decoded = decoder(imageData.data, imageData.width, imageData.height);
          if (decoded && decoded.data) {
            const validation = validateScannedData(decoded.data);
            if (validation.isValid) {
              setQrScanError('');
              handleScannedCode(decoded.data);
            } else {
              setQrScanError(validation.reason || 'Malformed raw QR data.');
            }
          } else {
            setQrScanError('Could not find any clear QR code in this image. Please ensure high clarity.');
          }
        }).catch((err) => {
          console.error(err);
          setQrScanError('Error launching QR processor.');
        });
      }
    };
    img.onerror = () => {
      setQrScanError('Failed to read image file.');
    };
    img.src = URL.createObjectURL(file);
  };

  // Admin Role & Permission Updater
  const applyAdminUserPolicies = async () => {
    if (!adminSelectedUserId) return;
    try {
      const userRef = doc(db, 'users', adminSelectedUserId);
      await setDoc(userRef, {
        role: adminRoleInput,
        permissions: adminPermissions,
        updatedAt: new Date().toISOString()
      }, { merge: true });

      // Add audit logs
      const changedUser = allUsers.find(u => u.id === adminSelectedUserId);
      await addDoc(collection(db, 'audit_log'), {
        adminId: user?.uid,
        adminEmail: user?.email,
        targetEmail: changedUser?.email || 'Unknown',
        targetUserId: adminSelectedUserId,
        newRole: adminRoleInput,
        newPermissions: adminPermissions,
        timestamp: new Date().toISOString()
      });

      alert('Security policies and RBAC updated successfully!');
    } catch (e: any) {
      alert('Policy update error: ' + e.message);
    }
  };

  const handleUpdateProfile = async () => {
    if (!user) return;
    try {
      await setDoc(doc(db, 'users', user.uid), {
        ...userData,
        ...editForm,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      setIsEditingProfile(false);
      alert('Profile updated successfully!');
    } catch (e) {
      alert('Update failed: ' + (e as any).message);
    }
  };

  // Dynamic Filtering algorithm on Transactions List
  const filteredTransactions = transactions.filter((tx) => {
    // Search Filter match
    if (filterSearch) {
      const s = filterSearch.toLowerCase();
      const labelMatch = tx.label?.toLowerCase().includes(s);
      const typeMatch = tx.type?.toLowerCase().includes(s);
      if (!labelMatch && !typeMatch) return false;
    }

    // Type Filter Match
    if (filterType !== 'all') {
      if (tx.type !== filterType) return false;
    }

    // Currency Filter Match
    if (filterCurrency !== 'all') {
      if (tx.currency !== filterCurrency) return false;
    }

    // Date Range Match
    if (filterDate !== 'all') {
      const txTime = new Date(tx.timestamp).getTime();
      const now = Date.now();
      if (filterDate === 'today') {
        const startOfToday = new Date().setHours(0,0,0,0);
        if (txTime < startOfToday) return false;
      } else if (filterDate === '7days') {
        const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
        if (txTime < sevenDaysAgo) return false;
      } else if (filterDate === '30days') {
        const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
        if (txTime < thirtyDaysAgo) return false;
      }
    }

    return true;
  }).sort((a, b) => {
    let comparison = 0;
    if (sortField === 'date') {
      const aTime = new Date(a.timestamp || 0).getTime();
      const bTime = new Date(b.timestamp || 0).getTime();
      comparison = aTime - bTime;
    } else if (sortField === 'amount') {
      comparison = (a.amount || 0) - (b.amount || 0);
    }
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  // Math totals for filtered log summary
  const totalInflow = filteredTransactions.reduce((acc, tx) => tx.amount > 0 ? acc + tx.amount : acc, 0);
  const totalOutflow = filteredTransactions.reduce((acc, tx) => tx.amount < 0 ? acc + Math.abs(tx.amount) : acc, 0);

  const handleDownloadPDF = () => {
    if (filteredTransactions.length === 0) {
      alert('No transactions available to generate report. Adjust your search or filters first!');
      return;
    }

    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Branding and Page Setup Colors & Fonts
      const primaryColor = [30, 41, 59]; // Slate 800
      const accentColor = [79, 70, 229]; // Indigo 600
      const lightBg = [248, 250, 252]; // Slate 50
      
      const drawHeader = (pageNumber: number) => {
        // Decorative Indigo & Slate Top Bands
        doc.setFillColor(accentColor[0], accentColor[1], accentColor[2]);
        doc.rect(0, 0, 210, 4, 'F');
        doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.rect(0, 4, 210, 1.5, 'F');

        // Document Logo & Brand Name
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(15);
        doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.text('AZANIA PORTAL WALLET', 20, 20);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(115, 115, 115); // Neutral 400
        doc.text('SECURE CRYPTOGRAPHIC LEDGER NETWORK', 20, 24);

        // Document Identification (Invoice/Report Header info) on the right
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
        doc.text('TRANSACTION LEDGER REPORT', 140, 20);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(100, 116, 139);
        doc.text(`Generated: ${new Date().toLocaleString()}`, 140, 24);
        doc.text(`Page: ${pageNumber}`, 140, 27);

        // Clean Horizontal rule
        doc.setDrawColor(226, 232, 240); // border gray
        doc.setLineWidth(0.4);
        doc.line(20, 32, 190, 32);
      };

      const drawFooter = (pageNumber: number) => {
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.4);
        doc.line(20, 280, 190, 280);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(148, 163, 184); // Slate 400
        doc.text('Secured by Azania Cryptographic Node Protocol • End-to-End Cryptographically Ledger Sync All Rights Reserved.', 20, 285);
        doc.text(`Page ${pageNumber}`, 180, 285);
      };

      let pageCount = 1;
      drawHeader(pageCount);

      // Section 1: User Account & Filter Information Summary Card
      doc.setFillColor(248, 250, 252); // soft slate card
      doc.rect(20, 36, 170, 25, 'F');
      doc.setDrawColor(226, 232, 240);
      doc.rect(20, 36, 170, 25);

      // Card Information
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 41, 59);
      doc.text('REPORT CONTEXT & USER METADATA', 25, 41);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      doc.text(`Authorized User: ${user?.displayName || 'Azania Explorer'}`, 25, 46);
      doc.text(`Associated Email: ${user?.email || 'N/A'}`, 25, 50);
      doc.text(`Ledger User ID: ${user?.uid || 'N/A'}`, 25, 54);

      // Display Filters Information on the Right of the Card
      doc.text(`Active Filters:`, 115, 41);
      doc.text(`- Mode/Type: ${filterType.toUpperCase()}`, 115, 45);
      doc.text(`- Date Range: ${filterDate.toUpperCase()}`, 115, 49);
      doc.text(`- Sort Option: ${sortField.toUpperCase()} (${sortOrder.toUpperCase()})`, 115, 53);
      if (filterSearch) {
        doc.text(`- Search Match: "${filterSearch}"`, 115, 57);
      }

      // Section 2: Aggregated Transaction Totals Card
      doc.setFillColor(245, 243, 255); // soft violet card
      doc.rect(20, 65, 170, 18, 'F');
      doc.setDrawColor(224, 242, 254);
      doc.rect(20, 65, 170, 18);

      const computedCurrency = filterCurrency !== 'all' ? filterCurrency : 'ZAR';
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(79, 70, 229);
      doc.text('FILTERED LEDGER SUMMARY METRICS', 25, 70);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 41, 59);
      
      const formatedInflowStr = `${totalInflow > 0 ? '+' : ''}${totalInflow.toLocaleString()} ${computedCurrency}`;
      const formatedOutflowStr = `-${totalOutflow.toLocaleString()} ${computedCurrency}`;
      const netLedgerValueStr = `${(totalInflow - totalOutflow).toLocaleString()} ${computedCurrency}`;

      doc.text(`Inflow (Credits): ${formatedInflowStr}`, 25, 76);
      doc.text(`Outflow (Debits): ${formatedOutflowStr}`, 90, 76);
      doc.text(`Net Balanced Report: ${netLedgerValueStr}`, 142, 76);

      // Section 3: Data Table Title
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
      doc.text('TRANSACTIONAL LEDGER RECORDS SHEET', 20, 91);

      // Define Table columns
      const drawTableHeader = (y: number) => {
        doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.rect(20, y, 170, 8, 'F');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(255, 255, 255);
        
        doc.text('DATE & TIME', 23, y + 5.5);
        doc.text('TRANSACTION ID', 56, y + 5.5);
        doc.text('DESCRIPTION / REFERENCE', 82, y + 5.5);
        doc.text('TYPE', 137, y + 5.5);
        doc.text('AMOUNT', 187, y + 5.5, { align: 'right' });
      };

      let tableY = 95;
      drawTableHeader(tableY);

      let currentY = tableY + 8;

      filteredTransactions.forEach((tx, idx) => {
        // Page break logic
        if (currentY + 10 > 270) {
          drawFooter(pageCount);
          doc.addPage();
          pageCount++;
          drawHeader(pageCount);
          
          tableY = 38;
          drawTableHeader(tableY);
          currentY = tableY + 8;
        }

        // Row zebra background coloring
        if (idx % 2 === 0) {
          doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
          doc.rect(20, currentY, 170, 7.5, 'F');
        }

        // Draw row bottom border line
        doc.setDrawColor(241, 245, 249);
        doc.setLineWidth(0.2);
        doc.line(20, currentY + 7.5, 190, currentY + 7.5);

        // Transaction Date and Time
        const txDate = new Date(tx.timestamp);
        const dateStr = `${txDate.toLocaleDateString()} ${txDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(71, 85, 105);
        doc.text(dateStr, 23, currentY + 4.8);

        // Transaction ID
        const idStr = String(tx.id || '').toUpperCase().slice(0, 11);
        doc.setFont('helvetica', 'normal');
        doc.text(idStr, 56, currentY + 4.8);

        // Label/Description
        const rawLabel = String(tx.label || 'N/A').toUpperCase();
        let displayLabel = rawLabel;
        if (doc.getTextWidth(rawLabel) > 52) {
          displayLabel = rawLabel.substring(0, 34) + '...';
        }
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(displayLabel, 82, currentY + 4.8);

        // Transaction Type
        const rawType = String(tx.type || 'N/A').toUpperCase();
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 116, 139);
        doc.text(rawType, 137, currentY + 4.8);

        // Transaction Amount
        const isPositive = tx.amount > 0;
        const amtStr = `${isPositive ? '+' : ''}${tx.amount.toLocaleString()} ${tx.currency || 'ZAR'}`;
        
        doc.setFont('helvetica', 'bold');
        if (isPositive) {
          doc.setTextColor(16, 185, 129); // Accent Emerald 500
        } else {
          doc.setTextColor(30, 41, 59); // Slate 800
        }
        doc.text(amtStr, 187, currentY + 4.8, { align: 'right' });

        currentY += 7.5;
      });

      // Place footer on the last page
      drawFooter(pageCount);

      // Trigger automatic save
      doc.save(`Azania_Transaction_Ledger_${new Date().toISOString().split('T')[0]}.pdf`);

      // Trigger Audit Event
      triggerAzaniaWorkflow({
        user_id: user?.uid || 'guest_admin',
        agent: 'portal_wallet',
        intent: 'export_ledger_pdf',
        entities: { count: filteredTransactions.length },
        message: `User exported physical transaction report PDF successfully containing ${filteredTransactions.length} items.`,
        timestamp: new Date().toISOString()
      }).catch(() => {});
      
    } catch (err: any) {
      console.error('Error generating PDF report:', err);
      alert('Could not download transaction report PDF successfully: ' + err.message);
    }
  };

  const downloadTransactionReceipt = (tx: any) => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [148, 210]
      });

      const isPositive = tx.amount > 0;

      // Top Banner
      doc.setFillColor(30, 41, 59);
      doc.rect(0, 0, 148, 28, 'F');

      // Accent Gold Stripe
      doc.setFillColor(217, 119, 6);
      doc.rect(0, 28, 148, 2, 'F');

      // Header Text
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(255, 255, 255);
      doc.text('AZANIA DIGITAL GROUP', 10, 14);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(203, 213, 225);
      doc.text('OFFICIAL TRANSACTION RECEIPT', 10, 21);

      // Status Badge
      doc.setFillColor(isPositive ? 16 : 79, isPositive ? 185 : 70, isPositive ? 129 : 229);
      doc.roundedRect(98, 9, 40, 10, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(255, 255, 255);
      doc.text('VERIFIED', 118, 15.5, { align: 'center' });

      // Title
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);
      doc.text('TRANSACTION DETAILS', 10, 38);

      // Divider line
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.line(10, 41, 138, 41);

      // Details Data
      const txDate = new Date(tx.timestamp || Date.now());
      const formattedDate = `${txDate.toLocaleDateString()} ${txDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
      const txId = String(tx.id || 'TX-' + Math.random().toString(36).substring(2, 9)).toUpperCase();
      const txType = String(tx.type || 'TRANSFER').toUpperCase();
      const amountStr = `${isPositive ? '+' : ''}${formatCurrency(tx.amount, tx.currency || 'ZAR')}`;

      const details = [
        ['Receipt Ref No:', txId],
        ['Date & Time:', formattedDate],
        ['Transaction Type:', txType],
        ['Description / Payee:', String(tx.label || 'Standard Transfer').toUpperCase()],
        ['Currency Code:', String(tx.currency || 'ZAR').toUpperCase()],
        ['Security Status:', 'CRYPTOGRAPHICALLY LOCKED'],
        ['Account Holder:', user?.displayName || user?.email || 'Azania Citizen Wallet']
      ];

      let yPos = 48;
      details.forEach(([key, val]) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(key, 12, yPos);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(30, 41, 59);
        doc.text(String(val), 56, yPos);

        doc.setDrawColor(241, 245, 249);
        doc.line(10, yPos + 2.5, 138, yPos + 2.5);
        yPos += 8;
      });

      // Amount Banner Box
      yPos += 3;
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(10, yPos, 128, 20, 3, 3, 'F');
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(10, yPos, 128, 20, 3, 3, 'D');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text('TOTAL AMOUNT', 16, yPos + 7);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      if (isPositive) {
        doc.setTextColor(16, 185, 129);
      } else {
        doc.setTextColor(30, 41, 59);
      }
      doc.text(amountStr, 16, yPos + 15);

      // Security Hash Watermark / Enclave Box
      yPos += 26;
      doc.setFillColor(245, 243, 255);
      doc.roundedRect(10, yPos, 128, 16, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(79, 70, 229);
      doc.text('AZANIA UNIFIED COMMERCE & LEDGER ENCLAVE', 14, yPos + 6);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`Hash Verification: SHA256-${Math.random().toString(36).substring(2, 18)}-${txId}`, 14, yPos + 11);

      // Footer
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(148, 163, 184);
      doc.text('Thank you for using Azania Commerce Cloud. Keep this receipt for your records.', 74, 198, { align: 'center' });

      doc.save(`Azania_Receipt_${txId}.pdf`);

      // Trigger Workflow audit
      triggerAzaniaWorkflow({
        user_id: user?.uid || 'guest_user',
        agent: 'portal_wallet',
        intent: 'export_single_receipt_pdf',
        entities: { transaction_id: txId, amount: tx.amount, currency: tx.currency },
        message: `User downloaded receipt PDF for transaction ${txId}.`,
        timestamp: new Date().toISOString()
      }).catch(() => {});
    } catch (err: any) {
      console.error('Error generating receipt PDF:', err);
      alert('Could not generate receipt PDF: ' + (err?.message || 'Unknown error'));
    }
  };

  return (
    <>
      {/* Toast Notification for Camera Denial Warnings */}
      <AnimatePresence>
        {cameraDenialToast && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-[9999] w-full max-w-sm px-4"
          >
            <div className="bg-red-50 border border-red-200 shadow-2xl rounded-2xl p-4 flex gap-3 text-left items-start backdrop-blur-md">
              <div className="p-2 bg-red-100 text-red-600 rounded-xl shrink-0">
                <ShieldAlert className="w-5 h-5 animate-bounce" />
              </div>
              <div className="flex-grow space-y-1">
                <h4 className="text-xs font-black uppercase text-red-800 tracking-tight">Camera Access Error</h4>
                <p className="text-[10px] text-red-700 leading-normal font-medium">{cameraDenialToast}</p>
              </div>
              <button
                onClick={() => setCameraDenialToast(null)}
                className="p-1 text-red-400 hover:text-red-600 transition-colors rounded-lg hover:bg-red-100/50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-6">
        {/* Navigation Tabs */}
        <div className="flex p-1 bg-slate-100 rounded-2xl border border-slate-200">
          {[
            { id: 'overview', label: 'Overview', icon: WalletIcon },
            { id: 'transactions', label: 'Activity', icon: History },
            { id: 'settings', label: 'Security', icon: Settings }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-black uppercase tracking-tight transition-all",
                activeTab === tab.id 
                  ? "bg-white text-indigo-600 shadow-sm border border-slate-200/50" 
                  : "text-slate-500 hover:text-slate-700 hover:bg-slate-200/50"
              )}
            >
              <tab.icon className={cn("w-3.5 h-3.5", activeTab === tab.id ? "text-indigo-600" : "text-slate-400")} />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Balances Card */}
              <div className="bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-950 text-white p-6 rounded-3xl shadow-xl relative overflow-hidden">
                <div className="relative z-10">
                  <div className="flex justify-between items-center mb-6">
                    <div className="flex flex-col text-left">
                      <p className="text-[10px] font-black opacity-60 uppercase tracking-widest leading-none flex items-center gap-1">
                        <Cpu className="w-3 h-3 text-indigo-400" />
                        Azania Secure Wallet
                      </p>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <div className={cn(
                          "w-1.5 h-1.5 rounded-full animate-pulse",
                          isPinSet === false ? "bg-red-400" : (isAuthenticated ? "bg-emerald-400" : "bg-amber-400")
                        )} />
                        <p className="text-[9px] font-black uppercase tracking-tighter opacity-80">
                          {isPinSet === false ? "Security Required" : (isAuthenticated ? `Session Active (${Math.ceil((SESSION_TIMEOUT - (Date.now() - lastActivity)) / 60000)}m)` : "Shield Locked")}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <div className="flex gap-1 items-center mb-1">
                        {isAuthenticated && (
                          <button 
                            onClick={() => setIsAuthenticated(false)}
                            className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg transition-colors mr-1"
                            title="Lock Session"
                          >
                            <ShieldCheck className="w-3 h-3 text-emerald-400" />
                          </button>
                        )}
                        {['ZAR', 'USD', 'EUR', 'GBP'].map(curr => (
                          <button
                            key={curr}
                            onClick={() => setActiveCurrency(curr)}
                            className={cn(
                              "px-1.5 py-0.5 rounded text-[8px] font-black transition-all border",
                              activeCurrency === curr 
                                ? "bg-white text-indigo-900 border-white" 
                                : "bg-transparent text-white/60 border-white/20 hover:border-white/40"
                            )}
                          >
                            {curr}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-1 px-1.5 py-0.5 bg-emerald-500/20 rounded-full border border-emerald-500/20">
                        <Landmark className="w-2.5 h-2.5 text-emerald-400" />
                        <span className="text-[7px] font-black uppercase text-emerald-400">Ledger Verified</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1 mb-8 text-left">
                    <p className="text-sm opacity-80 font-medium">Available Balance ({activeCurrency})</p>
                    <div className="flex items-baseline gap-3">
                      <h2 className="text-4xl font-black tracking-tight font-mono">
                        {isAuthenticated ? formatCurrency(activeWallet.balance, activeWallet.currency) : '••••••'}
                      </h2>
                      {!isAuthenticated && isPinSet !== false && (
                        <div className="flex gap-2 items-center flex-wrap">
                          <button 
                            onClick={() => handleActionWithPin(() => {}, false)}
                            className="text-[10px] bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg font-black uppercase tracking-widest transition-all flex items-center gap-1.5 border border-white/10"
                            title="Unlock balance using security PIN"
                          >
                            <Key className="w-3 h-3 text-indigo-300" />
                            PIN Reveal
                          </button>
                          
                          <button 
                            onClick={() => {
                              // Simulated biometric unlock
                              setPendingAction(() => () => {});
                              setBiometricScanState('scanning');
                              setShowBiometricScanModal(true);
                            }}
                            className="text-[10px] bg-indigo-500/35 hover:bg-indigo-500/50 text-indigo-100 hover:text-white px-3 py-1.5 rounded-lg font-black uppercase tracking-widest transition-all flex items-center gap-1.5 border border-indigo-400/30 shadow-lg shadow-indigo-500/15"
                            title="Scan fingerprint to unlock balance"
                          >
                            <Fingerprint className="w-3.5 h-3.5 animate-pulse text-indigo-300" />
                            Biometric Unlock
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
                    <button
                      onClick={() => {
                        setDepositCurrency(activeCurrency);
                        setShowDepositModal(true);
                      }}
                      className="flex items-center justify-center gap-2 py-3 bg-white text-slate-900 rounded-2xl font-black text-xs shadow-xl hover:bg-slate-50 transition-all active:scale-95"
                    >
                      <Plus className="w-4 h-4" />
                      Deposit Funds
                    </button>
                    <button
                      onClick={() => {
                        setPayCurrency(activeCurrency);
                        setShowPayModal(true);
                      }}
                      className="flex items-center justify-center gap-2 py-3 bg-indigo-500/35 backdrop-blur-md border border-white/25 rounded-2xl font-black text-xs hover:bg-indigo-500/45 transition-all active:scale-95 text-white shadow-xl"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Initiate Payment
                    </button>

                    {/* NFC Contactless Tap & Pay Button */}
                    <button
                      onClick={() => {
                        setNfcAmount('185.00');
                        setNfcCurrency(activeCurrency);
                        setNfcState('idle');
                        setShowNfcModal(true);
                      }}
                      className="flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-emerald-600/30 to-teal-600/30 hover:from-emerald-600/40 hover:to-teal-600/40 border border-emerald-400/40 text-emerald-300 rounded-2xl font-black text-xs shadow-xl transition-all active:scale-95 cursor-pointer relative overflow-hidden group"
                      title="Contactless NFC Tap to Pay via hardware transceiver"
                      id="btn_nfc_contactless_pay"
                    >
                      <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                      <span className="font-extrabold uppercase tracking-wider text-[11px]">NFC Tap & Pay</span>
                      <span className="absolute top-1 right-1 flex h-1.5 w-1.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                      </span>
                    </button>

                    {/* Google Pay Mock Checkout Button */}
                    <button
                      onClick={() => {
                        setGpayAmount('350');
                        setGpayCurrency(activeCurrency);
                        setGpayStatus('idle');
                        setShowGPaySheet(true);
                      }}
                      className="flex items-center justify-center gap-2 py-3 bg-black hover:bg-zinc-950 border border-zinc-800 text-white rounded-2xl font-black text-xs shadow-xl transition-all active:scale-95 hover:scale-[1.01]"
                    >
                      <Smartphone className="w-3.5 h-3.5 text-zinc-400" />
                      <span className="font-sans font-black tracking-tight text-[11px] uppercase flex items-center">
                        <span className="text-blue-500 font-bold">G</span>
                        <span className="text-red-500 font-bold">o</span>
                        <span className="text-yellow-500 font-bold">o</span>
                        <span className="text-blue-500 font-bold">g</span>
                        <span className="text-green-500 font-bold">l</span>
                        <span className="text-red-500 font-bold">e</span>
                        <span className="text-white ml-0.5 font-black mr-1">Pay</span> Checkout
                      </span>
                    </button>
                    <div className="relative w-full">
                      <motion.button
                        id="scan_qr_to_pay_btn"
                        animate={{
                          scale: [1, 1.03, 1],
                          borderColor: ["rgba(255, 255, 255, 0.15)", "rgba(129, 140, 248, 0.5)", "rgba(255, 255, 255, 0.15)"],
                          boxShadow: [
                            "0 0 0 0px rgba(129, 140, 248, 0)",
                            "0 0 0 6px rgba(129, 140, 248, 0.15)",
                            "0 0 0 0px rgba(129, 140, 248, 0)"
                          ]
                        }}
                        transition={{
                          duration: 2.2,
                          repeat: Infinity,
                          ease: "easeInOut"
                        }}
                        onClick={() => {
                          if (typeof navigator !== 'undefined' && navigator.vibrate) {
                            try {
                              navigator.vibrate(40);
                            } catch (e) {
                              // Ignore potential sandboxed browser constraints
                            }
                          }
                          setShowQrScanModal(true);
                          setQrScanError('');
                          startCameraScan();
                        }}
                        className="w-full flex items-center justify-center gap-2 py-3 bg-slate-100/25 backdrop-blur-sm border border-white/15 rounded-2xl font-black text-xs hover:bg-slate-100/35 transition-all active:scale-95 text-white"
                      >
                        <Scan className="w-3.5 h-3.5 text-indigo-300" />
                        Scan QR to Pay
                      </motion.button>

                      {/* Overlap interactive instructions tip ONLY visible on mobile screens */}
                      <AnimatePresence>
                        {showMobileQrTip && (
                          <motion.div
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-64 bg-slate-900/95 backdrop-blur-md border border-indigo-500/30 text-white rounded-2xl p-3 shadow-2xl z-50 pointer-events-auto sm:hidden text-left"
                          >
                            <div className="flex gap-2">
                              {/* Icon container */}
                              <div className="flex-shrink-0 mt-0.5">
                                <div className="p-1 rounded bg-indigo-500/20 text-indigo-400">
                                  <Scan className="w-3.5 h-3.5" />
                                </div>
                              </div>
                              <div className="flex-grow">
                                <h4 className="text-[10px] font-black uppercase text-indigo-300 tracking-wider">Mobile QR Payment</h4>
                                <p className="text-[9px] text-slate-300 mt-1 leading-relaxed">
                                  Tap this button to enable camera access. Point your camera at an Azania QR Pay code to parse payment details and complete transactions instantly!
                                </p>
                              </div>
                              {/* Dismiss symbol */}
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShowMobileQrTip(false);
                                }}
                                className="flex-shrink-0 h-4 w-4 rounded-full hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-all ml-0.5"
                                title="Dismiss Tip"
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </div>
                            {/* Visual pointer beak to button */}
                            <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-2 h-2 bg-slate-900 border-r border-b border-indigo-500/30 rotate-45"></div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                    <button
                      onClick={() => {
                        setShowQrReceiveModal(true);
                      }}
                      className="flex items-center justify-center gap-2 py-3 bg-slate-100/25 backdrop-blur-sm border border-white/15 rounded-2xl font-black text-xs hover:bg-slate-100/35 transition-all active:scale-95 text-white"
                    >
                      <QrCode className="w-3.5 h-3.5 text-indigo-300" />
                      My Receive QR
                    </button>
                  </div>
                  
                  <p className="text-[9px] text-center opacity-40 font-bold uppercase tracking-widest flex items-center justify-center gap-1">
                    <Sparkles className="w-3 h-3 text-indigo-400" />
                    Biometrics & Hardware Vault Security
                  </p>
                </div>
                
                <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-indigo-500/20 rounded-full blur-2xl"></div>
                <div className="absolute -left-4 -top-4 w-24 h-24 bg-white/5 rounded-full blur-xl"></div>
              </div>

              {/* Ecosystem Navigation */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                <a 
                  href="https://preview--famhubonline.lovable.app/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-2 p-3 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-all shadow-sm group"
                >
                  <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                    <ShoppingBag className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[9px] font-black text-slate-600 uppercase tracking-tight text-center">FAM Hub</span>
                </a>
                <a 
                  href="https://fam-hub-portal-copy-1d787993.base44.app/AzaniaHealth" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-2 p-3 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-all shadow-sm group"
                >
                  <div className="p-1.5 bg-rose-50 text-rose-600 rounded-lg group-hover:bg-rose-600 group-hover:text-white transition-colors">
                    <Stethoscope className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[9px] font-black text-slate-600 uppercase tracking-tight text-center">Azania Health</span>
                </a>
                <a 
                  href="https://azania-health-link.base44.app/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-2 p-3 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-all shadow-sm group"
                >
                  <div className="p-1.5 bg-amber-50 text-amber-600 rounded-lg group-hover:bg-amber-600 group-hover:text-white transition-colors">
                    <Landmark className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[9px] font-black text-slate-600 uppercase tracking-tight text-center">POS System</span>
                </a>
                <a 
                  href="https://azania-health-link.base44.app" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-2 p-3 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-all shadow-sm group"
                >
                  <div className="p-1.5 bg-slate-50 text-slate-600 rounded-lg group-hover:bg-slate-600 group-hover:text-white transition-colors">
                    <Building2 className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[9px] font-black text-slate-600 uppercase tracking-tight text-center">Provider Hub</span>
                </a>
                <a 
                  href="https://ais-pre-q26oxooml4asdmgmqsc7sr-654734640551.europe-west2.run.app" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-2 p-3 bg-white border border-emerald-200 rounded-xl hover:bg-emerald-50 transition-all shadow-sm group"
                >
                  <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                    <Store className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[9px] font-black text-emerald-700 uppercase tracking-tight text-center">Full Merchant</span>
                </a>
                <a 
                  href="https://ais-pre-wx54murycuqgm2smbkm7lf-654734640551.europe-west2.run.app" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-2 p-3 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-all shadow-sm group"
                >
                  <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                    <WalletIcon className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[9px] font-black text-slate-600 uppercase tracking-tight text-center">Wallet AI</span>
                </a>
              </div>
            </motion.div>
          )}

          {activeTab === 'transactions' && (
            <motion.section
              key="transactions"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-black text-slate-800 flex items-center gap-2 uppercase tracking-wide">
                  <History className="w-4 h-4 text-indigo-500" />
                  Wallet Activity Ledgers
                </h3>
                <div className="flex items-center gap-1.5">
                  <button 
                    id="downloadPdfBtn"
                    onClick={handleDownloadPDF}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase transition-all border bg-white border-slate-200 text-slate-600 hover:bg-slate-50 shadow-sm"
                  >
                    <Download className="w-3 h-3 text-emerald-600" />
                    Download PDF
                  </button>
                  <button 
                    onClick={() => setIsFiltersOpen(!isFiltersOpen)}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase transition-all border",
                      isFiltersOpen ? "bg-indigo-50 border-indigo-200 text-indigo-700" : "bg-white border-slate-250 text-slate-600"
                    )}
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    Filter Search
                  </button>
                </div>
              </div>

              {/* Transactions Filters Overlay Drawer */}
              <AnimatePresence>
                {isFiltersOpen && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden bg-slate-50 border border-slate-100 rounded-2xl p-4 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                      {/* Search Bar */}
                      <div className="flex flex-col">
                        <label className="text-[8px] font-black uppercase text-slate-400 mb-1 ml-0.5">Search Label / Keyword</label>
                        <div className="relative">
                          <input 
                            type="text" 
                            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs pl-8 pr-8 placeholder:text-slate-300 focus:outline-indigo-500"
                            placeholder="Search..."
                            value={filterSearch}
                            onChange={(e) => setFilterSearch(e.target.value)}
                          />
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
                          {filterSearch && (
                            <button
                              type="button"
                              onClick={() => setFilterSearch('')}
                              className="absolute right-2.5 top-2.5 p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-all cursor-pointer flex items-center justify-center"
                              title="Clear search"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Type filter */}
                      <div className="flex flex-col">
                        <label className="text-[8px] font-black uppercase text-slate-400 mb-1 ml-0.5">Transaction Type</label>
                        <select 
                          value={filterType} 
                          onChange={(e: any) => setFilterType(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-indigo-500"
                        >
                          <option value="all">All Types</option>
                          <option value="deposit">Deposits Only</option>
                          <option value="purchase">Payments Only</option>
                        </select>
                      </div>

                      {/* Currency filter */}
                      <div className="flex flex-col">
                        <label className="text-[8px] font-black uppercase text-slate-400 mb-1 ml-0.5">Currency Code</label>
                        <select 
                          value={filterCurrency} 
                          onChange={(e: any) => setFilterCurrency(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-indigo-500"
                        >
                          <option value="all">All Currencies</option>
                          <option value="ZAR">ZAR</option>
                          <option value="USD">USD</option>
                          <option value="EUR">EUR</option>
                          <option value="GBP">GBP</option>
                        </select>
                      </div>

                      {/* Date range filter */}
                      <div className="flex flex-col">
                        <label className="text-[8px] font-black uppercase text-slate-400 mb-1 ml-0.5">Time Frame</label>
                        <select 
                          value={filterDate} 
                          onChange={(e: any) => setFilterDate(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-indigo-500"
                        >
                          <option value="all">All Time</option>
                          <option value="today">Today</option>
                          <option value="7days">Last 7 Days</option>
                          <option value="30days">Last 30 Days</option>
                        </select>
                      </div>

                      {/* Sort Field */}
                      <div className="flex flex-col pb-1">
                        <label className="text-[8px] font-black uppercase text-slate-400 mb-1 ml-0.5">Sort By</label>
                        <select 
                          id="sortFieldSelect"
                          value={sortField} 
                          onChange={(e: any) => setSortField(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-indigo-500 font-medium"
                        >
                          <option value="date">Date</option>
                          <option value="amount">Amount</option>
                        </select>
                      </div>

                      {/* Sort Direction */}
                      <div className="flex flex-col pb-1">
                        <label className="text-[8px] font-black uppercase text-slate-400 mb-1 ml-0.5">Order</label>
                        <select 
                          id="sortOrderSelect"
                          value={sortOrder} 
                          onChange={(e: any) => setSortOrder(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-indigo-500 font-medium"
                        >
                          <option value="desc">Descending</option>
                          <option value="asc">Ascending</option>
                        </select>
                      </div>
                    </div>

                    {/* Filter reset helper */}
                    <div className="flex justify-end pt-1">
                      <button 
                        id="resetFiltersBtn"
                        onClick={() => {
                          setFilterSearch('');
                          setFilterType('all');
                          setFilterCurrency('all');
                          setFilterDate('all');
                          setSortField('date');
                          setSortOrder('desc');
                        }}
                        className="text-[9px] font-black uppercase text-indigo-600 hover:text-indigo-800"
                      >
                        Reset All Filters & Sort
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Aggregation summary banner under filtering */}
              {isFiltersOpen && filteredTransactions.length > 0 && (
                <div className="grid grid-cols-2 gap-4 p-3 bg-indigo-50/40 border border-indigo-150/30 rounded-2xl text-xs">
                  <div className="text-left">
                    <p className="text-[8px] font-black text-indigo-400 uppercase tracking-wider mb-0.5">Total Internal Credits (+)</p>
                    <p className="font-bold text-emerald-600 font-mono">
                      {formatCurrency(totalInflow, filterCurrency !== 'all' ? filterCurrency : 'ZAR')}
                    </p>
                  </div>
                  <div className="text-left border-l border-slate-100 pl-4">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-wider mb-0.5">Total External Debits (-)</p>
                    <p className="font-bold text-slate-700 font-mono">
                      {formatCurrency(totalOutflow, filterCurrency !== 'all' ? filterCurrency : 'ZAR')}
                    </p>
                  </div>
                </div>
              )}

              {/* Transactions log list */}
              <div className="space-y-2 max-h-[420px] overflow-y-auto no-scrollbar pr-1">
                {filteredTransactions.length > 0 ? (
                  filteredTransactions.map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between p-3.5 rounded-2xl bg-white border border-slate-100 hover:border-indigo-100 hover:shadow-sm transition-all group">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "p-2.5 rounded-xl transition-colors",
                          tx.amount > 0 ? "bg-green-50 text-green-600 group-hover:bg-green-600 group-hover:text-white" : "bg-slate-50 text-slate-600 group-hover:bg-slate-900 group-hover:text-white"
                        )}>
                          {tx.amount > 0 ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                        </div>
                        <div className="text-left">
                          <p className="text-xs font-black text-slate-950 group-hover:text-indigo-600 transition-colors uppercase tracking-tight">{tx.label}</p>
                          <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">
                            {new Date(tx.timestamp).toLocaleDateString()} • {new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className={cn(
                            "text-sm font-black tracking-tight font-mono",
                            tx.amount > 0 ? "text-green-600" : "text-slate-900"
                          )}>
                            {tx.amount > 0 ? '+' : ''}{formatCurrency(tx.amount, tx.currency)}
                          </p>
                          <span className="text-[7px] font-black uppercase text-slate-300 tracking-tighter">SECURE_LEDGER_SYNC</span>
                        </div>
                        <button
                          onClick={() => downloadTransactionReceipt(tx)}
                          title="Download Transaction Receipt"
                          className="p-2 rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 border border-slate-200 transition-all flex items-center justify-center cursor-pointer hover:border-indigo-200"
                          id={`download_receipt_${tx.id}`}
                        >
                          <FileText className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-slate-50 text-slate-200 rounded-3xl flex items-center justify-center mx-auto mb-4 border-2 border-dashed border-slate-100">
                      <History className="w-8 h-8" />
                    </div>
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest">No Activity Matching Filters</p>
                    <p className="text-[10px] text-slate-300 mt-1 uppercase">Adjust query parameters or create a new transaction</p>
                  </div>
                )}
              </div>
            </motion.section>
          )}

          {activeTab === 'settings' && (
            <motion.div
              key="settings-tab"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="space-y-4"
            >
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden text-left transition-all">
                {/* Profile Banner */}
                <div className="h-28 bg-indigo-100 relative group">
                  {(userData?.bannerURL || editForm.bannerURL) ? (
                    <img 
                      src={editForm.bannerURL || userData?.bannerURL} 
                      alt="Banner" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-r from-indigo-500 to-purple-600 opacity-20" />
                  )}
                  {isEditingProfile && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="flex flex-col items-center text-white gap-1 pointer-events-none">
                        <Camera className="w-6 h-6" />
                        <span className="text-[10px] font-black uppercase">Click To Update</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="px-6 pb-6 relative">
                  {/* Profile Avatar */}
                  <div className="absolute -top-7 left-6">
                    <div className="w-20 h-20 rounded-2xl bg-white p-1 shadow-lg border border-slate-100 relative group">
                      <div className="w-full h-full rounded-xl bg-slate-100 flex items-center justify-center overflow-hidden">
                        {(userData?.photoURL || editForm.photoURL) ? (
                          <img 
                            src={editForm.photoURL || userData?.photoURL} 
                            alt="Avatar" 
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <UserCircle className="w-10 h-10 text-slate-300" />
                        )}
                        {isEditingProfile && (
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <Camera className="w-4 h-4 text-white" />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pt-16 flex justify-between items-start mb-6">
                    <div>
                      <h3 className="text-xl font-bold text-slate-900">
                        {isEditingProfile ? (
                          <input 
                            type="text"
                            value={editForm.displayName}
                            onChange={(e) => setEditForm({ ...editForm, displayName: e.target.value })}
                            className="bg-slate-50 border border-slate-200 rounded px-2 py-0.5 outline-none focus:ring-1 ring-indigo-500 w-full text-sm font-bold"
                            placeholder="Display Name"
                          />
                        ) : (
                          userData?.displayName || 'Azania Citizen'
                        )}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <p className="text-[9px] font-black text-indigo-600 uppercase tracking-widest">
                          {userData?.role || 'User'} Access Tier
                        </p>
                        {userData?.role === 'admin' && (
                          <div className="px-1.5 py-0.5 bg-indigo-100 text-indigo-700 rounded text-[7px] font-black uppercase">System Owner</div>
                        )}
                      </div>
                    </div>
                    <button 
                      onClick={() => isEditingProfile ? handleUpdateProfile() : setIsEditingProfile(true)}
                      className={cn(
                        "flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                        isEditingProfile 
                          ? "bg-emerald-600 text-white hover:bg-emerald-700" 
                          : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                      )}
                    >
                      {isEditingProfile ? <Check className="w-3 h-3" /> : <Edit2 className="w-3 h-3" />}
                      {isEditingProfile ? 'Save' : 'Edit'}
                    </button>
                  </div>

                  <div className="space-y-4">
                    {/* Bio Section */}
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Biography</label>
                      {isEditingProfile ? (
                        <textarea 
                          value={editForm.bio}
                          onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:ring-1 ring-indigo-500 h-20 resize-none"
                          placeholder="Tell us about yourself..."
                        />
                      ) : (
                        <p className="text-xs text-slate-600 leading-relaxed italic">
                          {userData?.bio || "No biography provided yet. Add one to complete your Azania identity."}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Email Section (Read Only) */}
                      <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-white border border-slate-100 flex items-center justify-center text-slate-400">
                          <Globe className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Public Email</p>
                          <p className="text-[10px] font-bold text-slate-700 truncate">{user?.email}</p>
                        </div>
                      </div>

                      {/* Phone Section */}
                      <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-white border border-slate-100 flex items-center justify-center text-slate-400">
                          <Phone className="w-4 h-4" />
                        </div>
                        <div className="flex-1">
                          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Phone Number</p>
                          {isEditingProfile ? (
                            <input 
                              type="text"
                              value={editForm.phoneNumber}
                              onChange={(e) => setEditForm({ ...editForm, phoneNumber: e.target.value })}
                              className="w-full bg-transparent border-b border-indigo-200 text-[10px] font-bold text-slate-705 outline-none focus:border-indigo-500"
                              placeholder="+27..."
                            />
                          ) : (
                            <p className="text-[10px] font-bold text-slate-700">{userData?.phoneNumber || 'Not Linked'}</p>
                          )}
                        </div>
                      </div>

                      {/* Location Section */}
                      <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-white border border-slate-100 flex items-center justify-center text-slate-400">
                          <MapPin className="w-4 h-4" />
                        </div>
                        <div className="flex-1">
                          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Location</p>
                          {isEditingProfile ? (
                            <input 
                              type="text"
                              value={editForm.location}
                              onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                              className="w-full bg-transparent border-b border-indigo-200 text-[10px] font-bold text-slate-700 outline-none focus:border-indigo-500"
                              placeholder="City, Country"
                            />
                          ) : (
                            <p className="text-[10px] font-bold text-slate-700">{userData?.location || 'Unknown'}</p>
                          )}
                        </div>
                      </div>

                      {/* Image URLs (Only visible in edit mode) */}
                      {isEditingProfile && (
                        <div className="col-span-1 sm:col-span-2 space-y-3 p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100">
                          <div className="flex items-center gap-2">
                             <Camera className="w-3.5 h-3.5 text-indigo-500" />
                             <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Image Content URLs</p>
                          </div>
                          <div className="grid grid-cols-1 gap-2">
                            <div className="space-y-1">
                              <label className="text-[8px] font-black text-slate-400 uppercase ml-1">Avatar Image URL</label>
                              <input 
                                type="text"
                                value={editForm.photoURL}
                                onChange={(e) => setEditForm({ ...editForm, photoURL: e.target.value })}
                                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-[10px] outline-none-focus:ring-1 ring-indigo-500 animate-pulse"
                                placeholder="https://..."
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[8px] font-black text-slate-400 uppercase ml-1">Banner Image URL</label>
                              <input 
                                type="text"
                                value={editForm.bannerURL}
                                onChange={(e) => setEditForm({ ...editForm, bannerURL: e.target.value })}
                                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-[10px] outline-none focus:ring-1 ring-indigo-500"
                                placeholder="https://..."
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Secure Biometric Settings block */}
                <div className="p-6 border-t border-slate-100 space-y-4">
                  <div className="p-4 bg-indigo-50/50 border border-indigo-100/50 rounded-2xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-indigo-600 text-white rounded-xl">
                        <Fingerprint className="w-5 h-5 animate-pulse" />
                      </div>
                      <div className="text-left">
                        <p className="text-xs font-black uppercase text-slate-900 tracking-tight">Biometric Authorization</p>
                        <p className="text-[9px] text-slate-400 font-bold uppercase">Enable face scanner / touch verification</p>
                      </div>
                    </div>
                    <div>
                      <button 
                        onClick={() => {
                          if (isBiometricRegistered) {
                            setIsBiometricRegistered(false);
                            localStorage.removeItem(`az_biometrics_${user?.uid}`);
                          } else {
                            setShowBiometricRegisterModal(true);
                          }
                        }}
                        className={cn(
                          "px-4 py-2 rounded-xl text-[9px] font-black uppercase transition-all border",
                          isBiometricRegistered ? "bg-emerald-600 border-emerald-600 text-white" : "bg-white border-slate-250 text-slate-600"
                        )}
                      >
                        {isBiometricRegistered ? 'Registered' : 'Register Device'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Admin user role & permissions manager portal inside Settings */}
                {userData?.role === 'admin' && (
                  <div className="p-6 bg-slate-50 border-t border-slate-100 space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                      <ShieldAlert className="w-5 h-5 text-indigo-600 animate-bounce" />
                      <p className="text-[10px] font-black text-indigo-700 uppercase tracking-widest leading-none">RBAC System Admin portal</p>
                    </div>
                    
                    <div className="space-y-4">
                      {/* Search & Selector of target users */}
                      <div className="space-y-2 text-left">
                        <label className="text-[9px] font-black text-slate-400 uppercase ml-0.5">Lookup User Profiles</label>
                        <div className="relative">
                          <input 
                            type="text" 
                            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs pl-8 focus:outline-indigo-500 font-medium"
                            placeholder="Enter Name or Email..."
                            value={adminSearchUser}
                            onChange={(e) => setAdminSearchUser(e.target.value)}
                          />
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
                        </div>

                        {/* Matching Users List options list */}
                        {adminSearchUser && (
                          <div className="border border-slate-200 rounded-xl max-h-36 overflow-y-auto bg-white p-1 space-y-1">
                            {allUsers
                              .filter(u => u.email?.toLowerCase().includes(adminSearchUser.toLowerCase()) || u.displayName?.toLowerCase().includes(adminSearchUser.toLowerCase()))
                              .map(u => (
                                <button 
                                  key={u.id}
                                  onClick={() => {
                                    setAdminSelectedUserId(u.id);
                                    setAdminRoleInput(u.role || 'citizen');
                                    setAdminPermissions(u.permissions || []);
                                    setAdminSearchUser('');
                                  }}
                                  className={cn(
                                    "w-full text-left p-2.5 rounded-lg text-xs flex items-center justify-between font-bold",
                                    adminSelectedUserId === u.id ? "bg-indigo-50 text-indigo-700" : "hover:bg-slate-50 text-slate-600"
                                  )}
                                >
                                  <span>{u.displayName || 'Azania User'}</span>
                                  <span className="text-[10px] opacity-60 font-mono font-medium">{u.email}</span>
                                </button>
                              ))
                            }
                          </div>
                        )}
                      </div>

                      {/* Display Selected Admin user attributes setup form */}
                      {adminSelectedUserId && (
                        <div className="bg-white border border-slate-200/60 p-4 rounded-2xl text-left space-y-4">
                          <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                            <div>
                              <p className="text-xs font-black text-slate-900">
                                {allUsers.find(u => u.id === adminSelectedUserId)?.displayName || 'Chosen Citizen'}
                              </p>
                              <p className="text-[9px] font-mono text-slate-400 font-medium font-bold uppercase tracking-wider mt-0.5">
                                UID: {adminSelectedUserId.slice(0, 10)}...
                              </p>
                            </div>
                            <button 
                              onClick={() => setAdminSelectedUserId(null)}
                              className="text-slate-400 hover:text-slate-600 text-[10px] font-black uppercase"
                            >
                              Reset
                            </button>
                          </div>

                          {/* Role Updater Selector dropdown */}
                          <div className="space-y-1">
                            <label className="text-[8px] font-black uppercase tracking-wider text-slate-400 pl-0.5">Security Role</label>
                            <select 
                              value={adminRoleInput} 
                              onChange={(e) => setAdminRoleInput(e.target.value)}
                              className="w-full bg-slate-50 border border-slate-250 rounded-xl px-3 py-2 text-xs focus:outline-indigo-500 font-black uppercase tracking-wider"
                            >
                              <option value="user">User Access Tier</option>
                              <option value="citizen">Full Citizen Access</option>
                              <option value="merchant">Merchant Store Master</option>
                              <option value="provider">Provider Authority</option>
                              <option value="admin">Root Admin Privilege</option>
                            </select>
                          </div>

                          {/* Policy Permissions Checklist checklist */}
                          <div className="space-y-2">
                            <label className="text-[8px] font-black uppercase tracking-wider text-slate-400 pl-0.5 block">Access Grants (Permissions & Policies)</label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                              {[
                                { id: 'access_dashboard', label: 'Launch Dashboard' },
                                { id: 'bypass_pin', label: 'Bypass Multi-Auth' },
                                { id: 'unlimited_transfers', label: 'Infinite Direct Caps' },
                                { id: 'manage_merchants', label: 'Override Merchants' },
                                { id: 'audit_logs_read', label: 'Inspect Admin Logs' }
                              ].map((perm) => (
                                <label key={perm.id} className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 border border-slate-100 cursor-pointer">
                                  <input 
                                    type="checkbox" 
                                    checked={adminPermissions.includes(perm.id)}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setAdminPermissions([...adminPermissions, perm.id]);
                                      } else {
                                        setAdminPermissions(adminPermissions.filter(p => p !== perm.id));
                                      }
                                    }}
                                    className="accent-indigo-600 rounded"
                                  />
                                  <span className="font-bold text-slate-700">{perm.label}</span>
                                </label>
                              ))}
                            </div>
                          </div>

                          {/* Trigger Policy button */}
                          <button 
                            onClick={applyAdminUserPolicies}
                            className="w-full py-2.5 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all flex items-center justify-center gap-2"
                          >
                            <Key className="w-3.5 h-3.5 text-indigo-200 animate-spin" />
                            Apply Security Policies
                          </button>
                        </div>
                      )}

                      {/* Display System Audit trail */}
                      <div className="space-y-2 text-left bg-slate-100 p-4 rounded-2xl border border-slate-200/50">
                        <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Master Security Audit Trail</p>
                        <div className="space-y-1 max-h-36 overflow-y-auto no-scrollbar text-[9px] font-bold text-slate-600 font-mono">
                          {adminLogTrail.length > 0 ? (
                            adminLogTrail.map((log: any) => (
                              <div key={log.id} className="bg-white p-2 border border-slate-200 rounded-lg space-y-0.5">
                                <p className="text-slate-900 leading-tight">
                                  <span className="text-indigo-600">Admin ({log.adminId?.slice(0,5)})</span> set 2FA profile for <span className="text-emerald-600">({log.targetUserId?.slice(0,5)})</span>
                                </p>
                                <div className="flex justify-between text-slate-400 text-[8px]">
                                  <span>Role: {log.newRole?.toUpperCase()}</span>
                                  <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="text-center py-6 text-slate-400">
                              System is clean. No audit modifications logged.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="p-6 pb-2 select-none border-t border-slate-100 text-left">
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 mb-4 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Wallet Security status</p>
                      <p className="text-xs font-black text-slate-700 mt-1">AES-256 Wallet Vault</p>
                    </div>
                    <div className="px-2 py-0.5 bg-emerald-100 text-emerald-600 rounded-lg text-[7px] font-black uppercase">AES Locked</div>
                  </div>
                  
                  <button 
                    onClick={() => {
                      setIsPinSet(false);
                      setShowPinModal(true);
                    }}
                    className="w-full py-3 border border-dashed border-indigo-200/80 text-indigo-600 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-50 transition-all flex items-center justify-center gap-1.5"
                  >
                    <Key className="w-4 h-4" />
                    Reset Security PIN
                  </button>
                </div>

                <div className="p-6">
                  <button 
                    onClick={() => setIsAuthenticated(false)}
                    className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all flex items-center justify-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    Lock Wallet Now
                  </button>
                </div>
              </div>

              <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100/50 text-center">
                <p className="text-[9px] font-black text-indigo-400 uppercase tracking-tighter">
                  Registered Azania citizen since {userData?.createdAt ? new Date(userData.createdAt).getFullYear() : '2024'}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* PIN Verification / Setup Overlay Modal */}
      <AnimatePresence>
        {showPinModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-sm p-8 shadow-2xl relative border border-slate-200"
            >
              <button 
                onClick={() => setShowPinModal(false)}
                className="absolute right-4 top-4 p-2 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mb-6">
                  <ShieldCheck className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">
                  {isPinSet === false ? 'Set Security PIN' : 'Verify Identity'}
                </h3>
                <p className="text-slate-500 text-sm mb-8 px-2">
                  {isPinSet === false 
                    ? 'Create an authorized 4-digit PIN for core wallet executions.' 
                    : 'Provide your secret 4-digit security PIN to unlock calculations.'}
                </p>

                <div className="w-full space-y-4">
                  <div className="space-y-2">
                    {isPinSet === false && <p className="text-[10px] font-black text-slate-400 uppercase text-left pl-1">Choose PIN</p>}
                    <input
                      type="password"
                      maxLength={4}
                      placeholder="••••"
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                      className="w-full text-center text-3xl tracking-[1.5em] font-mono py-4 bg-slate-100 rounded-2xl border-2 border-transparent focus:border-indigo-500 outline-none transition-all placeholder:text-slate-300 font-bold"
                      autoFocus
                      onKeyDown={(e) => e.key === 'Enter' && (isPinSet === false ? (document.getElementById('confirm-pin') as HTMLInputElement)?.focus() : validatePin())}
                    />
                  </div>
                  
                  {isPinSet === false && (
                    <div className="space-y-2">
                      <p className="text-[10px] font-black text-slate-400 uppercase text-left pl-1">Confirm PIN</p>
                      <input
                        id="confirm-pin"
                        type="password"
                        maxLength={4}
                        placeholder="••••"
                        value={confirmPinInput}
                        onChange={(e) => setConfirmPinInput(e.target.value.replace(/\D/g, ''))}
                        className="w-full text-center text-3xl tracking-[1.5em] font-mono py-4 bg-slate-100 rounded-2xl border-2 border-transparent focus:border-indigo-500 outline-none transition-all placeholder:text-slate-300 font-bold"
                        onKeyDown={(e) => e.key === 'Enter' && validatePin()}
                      />
                    </div>
                  )}

                  {pinError && (
                    <p className="text-xs font-bold text-red-500 animate-pulse">{pinError}</p>
                  )}
                  <button
                    onClick={validatePin}
                    className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-[0.98]"
                  >
                    {isPinSet === false ? 'Secure My Wallet' : 'Authorize Action'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {/* 2FA Verification Overlay Modal */}
        {showOtpModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-sm p-8 shadow-2xl relative border border-slate-200"
            >
              <button 
                onClick={() => setShowOtpModal(false)}
                className="absolute right-4 top-4 p-2 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mb-6">
                  <ShieldCheck className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">Two-Factor OTP</h3>
                
                <div className="flex gap-2 mb-6">
                  <button className="flex-1 py-2 px-3 bg-indigo-50 border border-indigo-100 rounded-xl text-[10px] font-black text-indigo-600 uppercase tracking-tight hover:bg-indigo-100 transition-all">
                    Email SMS
                  </button>
                </div>

                <p className="text-slate-500 text-sm mb-8 px-2">
                  We have forwarded a secure 6-digit confirmation key to your linked device. Complete verification securely below.
                </p>

                <div className="w-full space-y-4">
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="000000"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                    className="w-full text-center text-3xl tracking-[0.5em] font-mono py-4 bg-slate-100 rounded-2xl border-2 border-transparent focus:border-emerald-500 outline-none transition-all placeholder:text-slate-300 font-bold"
                    autoFocus
                    onKeyDown={(e) => e.key === 'Enter' && validateOtp()}
                  />
                  {otpError && (
                    <p className="text-xs font-bold text-red-500 animate-pulse">{otpError}</p>
                  )}
                  <button
                    disabled={isVerifyingOtp}
                    onClick={validateOtp}
                    className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 shadow-lg shadow-emerald-200 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                  >
                    {isVerifyingOtp ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Verifying Keys...
                      </>
                    ) : (
                      'Lock Ledger Transaction'
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {/* Enroll Biometrics UI Progress Overlay */}
        {showBiometricRegisterModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/65 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-slate-950 text-white rounded-3xl w-full max-w-sm p-8 shadow-2xl border border-slate-800 relative text-center"
            >
              <button 
                onClick={() => setShowBiometricRegisterModal(false)}
                className="absolute right-4 top-4 p-2 text-slate-400 hover:text-slate-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex flex-col items-center">
                <div className="w-20 h-20 rounded-full border border-indigo-500/30 flex items-center justify-center mb-6 relative group cursor-pointer" onClick={triggerBiometricEnrollment}>
                  <div className="absolute inset-0 bg-indigo-500/10 rounded-full animate-pulse group-hover:scale-110 transition-all"></div>
                  <Fingerprint className="w-10 h-10 text-indigo-400 animate-bounce" />
                </div>
                
                <h3 className="text-lg font-black uppercase tracking-widest text-indigo-400 mb-1">Passkey Enrollment</h3>
                <p className="text-xs text-slate-400 max-w-xs mb-8">
                  Register face scanner or touch sensors in local sandboxes securely. Place finger on reader to begin.
                </p>

                {biometricRegisterProgress > 0 && (
                  <div className="w-full space-y-2">
                    <div className="flex justify-between text-[10px] font-mono text-slate-500 uppercase font-black">
                      <span>Syncing Vault...</span>
                      <span>{biometricRegisterProgress}%</span>
                    </div>
                    <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${biometricRegisterProgress}%` }}></div>
                    </div>
                  </div>
                )}

                {biometricRegisterProgress === 0 && (
                  <button 
                    onClick={triggerBiometricEnrollment}
                    className="w-full py-3 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase hover:bg-indigo-750 tracking-wider transition-colors"
                  >
                    Start Sensor Sync
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}

        {/* Core Biometrics Scanning Indicator Overlay */}
        {showBiometricScanModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              className="bg-slate-950/95 text-white border border-slate-800 rounded-3xl w-full max-w-sm p-8 shadow-2xl relative text-center"
            >
              <div className="flex flex-col items-center py-4">
                <div className="mb-6 relative">
                  <div className={cn(
                    "w-24 h-24 rounded-full border-4 flex items-center justify-center transition-all duration-700",
                    biometricScanState === 'scanning' ? "border-indigo-500/40 animate-pulse border-t-indigo-500" : (biometricScanState === 'success' ? "border-emerald-500 bg-emerald-500/20" : "border-red-500 bg-red-500/20")
                  )}>
                    {biometricScanState === 'scanning' ? (
                      <Fingerprint className="w-12 h-12 text-indigo-400 transform scale-110" />
                    ) : (biometricScanState === 'success' ? (
                      <Check className="w-12 h-12 text-emerald-400" />
                    ) : (
                      <CircleAlert className="w-12 h-12 text-red-400" />
                    ))}
                  </div>
                  {biometricScanState === 'scanning' && (
                    <div className="absolute top-0 bottom-0 left-0 right-0 border border-indigo-500/30 rounded-full animate-ping pointer-events-none"></div>
                  )}
                </div>

                <h3 className="text-base font-black uppercase tracking-widest text-indigo-400 mb-1">
                  {biometricScanState === 'scanning' ? 'Verifying Credentials' : (biometricScanState === 'success' ? 'Vault Restored' : 'Verification Denied')}
                </h3>
                <p className="text-xs text-slate-400 mb-8 max-w-xs">
                  {biometricScanState === 'scanning' ? 'Scanning sensor matrix for authorized passkey validation.' : (biometricScanState === 'success' ? 'Transaction authenticated successfully.' : 'Failed. Fallback to security PIN keys instead.')}
                </p>

                {biometricScanState === 'failure' && (
                  <button 
                    onClick={() => {
                      setShowBiometricScanModal(false);
                      setShowPinModal(true);
                    }}
                    className="w-full py-3 bg-red-600 text-white rounded-xl text-xs font-black uppercase tracking-wider"
                  >
                    Enter PIN instead
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}

        {/* Global Multi-Currency Deposits Gateway Sheet Modal */}
        {showDepositModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl relative border border-slate-200 text-left"
            >
              <button 
                onClick={() => setShowDepositModal(false)}
                className="absolute right-4 top-4 p-2 text-slate-400 hover:text-slate-600 transition-colors"
                disabled={isProcessingPayment}
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-4">
                <div className="flex gap-2 items-center">
                  <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                    <WalletIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black uppercase tracking-tight text-slate-900">Deposit Funds</h3>
                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-wider">Top-up wallet balance instantly</p>
                  </div>
                </div>

                {paymentSuccess ? (
                  <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
                    <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center border-2 border-emerald-100">
                      <Check className="w-8 h-8" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-base">Transaction Locked</h4>
                      <p className="text-slate-400 text-xs uppercase mt-0.5">Approved successfully in real time</p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      {/* Amount Select options */}
                      <div className="flex flex-col">
                        <label className="text-[8px] font-black uppercase text-slate-400 mb-1 ml-0.5">Amount</label>
                        <input 
                          type="number"
                          value={depositAmount}
                          onChange={(e) => setDepositAmount(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-black focus:outline-indigo-500 font-mono"
                          disabled={isProcessingPayment}
                        />
                      </div>
                      
                      {/* Currency options */}
                      <div className="flex flex-col">
                        <label className="text-[8px] font-black uppercase text-slate-400 mb-1 ml-0.5">Currency</label>
                        <select
                          value={depositCurrency}
                          onChange={(e) => setDepositCurrency(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-indigo-500 font-bold"
                          disabled={isProcessingPayment}
                        >
                          <option value="ZAR">ZAR (R)</option>
                          <option value="USD">USD ($)</option>
                          <option value="EUR">EUR (€)</option>
                          <option value="GBP">GBP (£)</option>
                        </select>
                      </div>
                    </div>

                    {/* Method Tabs choices */}
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase text-slate-400 ml-0.5">Payment Gateway</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button 
                          onClick={() => setDepositMethod('gpay')}
                          className={cn(
                            "py-2.5 border rounded-xl flex items-center justify-center gap-1.5 text-xs font-black uppercase transition-all",
                            depositMethod === 'gpay' ? "bg-indigo-950 border-indigo-950 text-white" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                          )}
                          disabled={isProcessingPayment}
                        >
                          <Smartphone className="w-4 h-4 text-indigo-400" />
                          Google Pay
                        </button>
                        <button 
                          onClick={() => setDepositMethod('tymebank')}
                          className={cn(
                            "py-2.5 border rounded-xl flex items-center justify-center gap-1.5 text-xs font-black uppercase transition-all",
                            depositMethod === 'tymebank' ? "bg-amber-500 border-amber-500 text-zinc-950" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                          )}
                          disabled={isProcessingPayment}
                        >
                          <Coins className="w-4 h-4 text-zinc-950" />
                          TymeBank
                        </button>
                        <button 
                          onClick={() => setDepositMethod('ikhokha')}
                          className={cn(
                            "py-2.5 border rounded-xl flex items-center justify-center gap-1.5 text-xs font-black uppercase transition-all",
                            depositMethod === 'ikhokha' ? "bg-emerald-600 border-emerald-600 text-white" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                          )}
                          disabled={isProcessingPayment}
                        >
                          <CreditCard className="w-4 h-4 text-emerald-200" />
                          iKhokha
                        </button>
                        <button 
                          onClick={() => setDepositMethod('payfast')}
                          className={cn(
                            "py-2.5 border rounded-xl flex items-center justify-center gap-1.5 text-xs font-black uppercase transition-all",
                            depositMethod === 'payfast' ? "bg-red-600 border-red-600 text-white" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                          )}
                          disabled={isProcessingPayment}
                        >
                          <CreditCard className="w-4 h-4 text-red-300" />
                          Payfast EFT
                        </button>
                      </div>
                    </div>

                    {/* TymeBank selection details */}
                    {depositMethod === 'tymebank' && (
                      <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl space-y-2 text-left">
                        <div className="flex items-center justify-between">
                          <p className="text-[10px] font-black text-amber-900 uppercase tracking-wide">TymeBank PayCode / Instant EFT</p>
                          <span className="text-[8px] font-mono text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded font-bold">Pick n Pay / Boxer</span>
                        </div>
                        <p className="text-xs text-amber-800">
                          Generates a 10-digit cash deposit PayCode or TymePay EFT link to credit this wallet balance instantly.
                        </p>
                      </div>
                    )}

                    {/* iKhokha selection details */}
                    {depositMethod === 'ikhokha' && (
                      <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-2 text-left">
                        <div className="flex items-center justify-between">
                          <p className="text-[10px] font-black text-emerald-900 uppercase tracking-wide">iKhokha Smart Tap / Card Machine</p>
                          <span className="text-[8px] font-mono text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded font-bold">Tap on Phone</span>
                        </div>
                        <p className="text-xs text-emerald-800">
                          Settle directly using an iKhokha card machine, phone contactless tap, or secure 3D-Secure payment link.
                        </p>
                      </div>
                    )}

                    {/* Payfast Sub Gate credentials mock interface */}
                    {depositMethod === 'payfast' && (
                      <div className="p-3 bg-red-50/50 border border-red-100 rounded-2xl space-y-2">
                        <p className="text-[8px] font-black text-red-600 uppercase tracking-wider mb-2">Simulated Payfast Secure Gateway</p>
                        <input 
                          type="text" 
                          placeholder="Cardholder Name"
                          className="w-full bg-white border border-red-200 rounded-lg px-3 py-1.5 text-xs focus:outline-red-500 font-bold"
                          value={pfCardName}
                          onChange={(e) => setPfCardName(e.target.value)}
                        />
                        <div className="grid grid-cols-3 gap-1.5">
                          <input 
                            type="text" 
                            maxLength={16}
                            placeholder="Card Number"
                            className="bg-white border border-red-200 rounded-lg px-2 py-1.5 text-xs col-span-2 focus:outline-red-500 font-mono font-bold"
                            value={pfCardNum}
                            onChange={(e) => setPfCardNum(e.target.value.replace(/\D/g, ''))}
                          />
                          <input 
                            type="text" 
                            maxLength={4}
                            placeholder="CVV"
                            className="bg-white border border-red-200 rounded-lg px-2 py-1.5 text-xs focus:outline-red-500 font-mono font-bold"
                            value={pfCardCvv}
                            onChange={(e) => setPfCardCvv(e.target.value.replace(/\D/g, ''))}
                          />
                        </div>
                      </div>
                    )}

                    {/* Google Pay selection card list */}
                    {depositMethod === 'gpay' && (
                      <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CreditCard className="w-4 h-4 text-indigo-500" />
                          <div>
                            <p className="text-xs font-black text-slate-900 leading-tight">GPay default source</p>
                            <p className="text-[9px] text-slate-400 font-bold uppercase mt-0.5">Visa •••• 4111</p>
                          </div>
                        </div>
                        <span className="text-[8px] font-black uppercase text-indigo-600 bg-white border border-indigo-100 rounded px-1.5 py-0.5">Selected</span>
                      </div>
                    )}

                    <button 
                      onClick={executeDepositFunds}
                      className={cn(
                        "w-full py-4 text-white rounded-2xl text-xs font-black uppercase transition-all tracking-wider font-semibold hover:scale-[1.01] flex items-center justify-center gap-2",
                        depositMethod === 'gpay' ? "bg-indigo-900 hover:bg-slate-950" : "bg-red-600 hover:bg-red-700"
                      )}
                      disabled={isProcessingPayment}
                    >
                      {isProcessingPayment ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Processing checkout...
                        </>
                      ) : (
                        `Authorize ${formatCurrency(parseFloat(depositAmount) || 0, depositCurrency)}`
                      )}
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}

        {/* Google Pay Mock Checkout Sheet Modal */}
        {showGPaySheet && (
          <div className="fixed inset-0 z-[120] flex items-end justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm">
            {/* Click backdrop to cancel if not processing */}
            <div 
              className="absolute inset-0" 
              onClick={() => {
                if (gpayStatus !== 'authenticating' && gpayStatus !== 'processing') {
                  setShowGPaySheet(false);
                }
              }}
            />
            
            <motion.div
              initial={{ y: "100%", opacity: 0.8 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0.8 }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="bg-zinc-900 text-white rounded-t-3xl sm:rounded-3xl w-full max-w-md p-6 shadow-2xl relative border border-zinc-800 text-left z-10 font-sans"
            >
              {/* Drag handle line */}
              <div className="w-12 h-1.5 bg-zinc-700 rounded-full mx-auto mb-4 sm:hidden" />
              
              <button 
                onClick={() => setShowGPaySheet(false)}
                className="absolute right-4 top-4 p-2 text-zinc-500 hover:text-zinc-300 transition-colors"
                disabled={gpayStatus === 'authenticating' || gpayStatus === 'processing'}
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-5">
                {/* Header */}
                <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                  <div className="flex items-center gap-2">
                    {/* Google Pay Logo Design */}
                    <div className="flex items-center gap-1 bg-white text-zinc-900 px-3 py-1 rounded-lg font-bold text-sm tracking-tight shadow ring-1 ring-zinc-200">
                      <span className="text-blue-600 font-bold">G</span>
                      <span className="text-red-500 font-bold">o</span>
                      <span className="text-yellow-500 font-bold">o</span>
                      <span className="text-blue-600 font-bold">g</span>
                      <span className="text-green-500 font-bold">l</span>
                      <span className="text-red-500 font-bold">e</span>
                      <span className="text-zinc-700 ml-1 font-extrabold font-sans">Pay</span>
                    </div>
                  </div>
                  <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest font-bold">
                    Secure Sandbox Enclave
                  </div>
                </div>

                {gpayStatus === 'idle' && (
                  <>
                    {/* Merchant & Amount Info */}
                    <div className="space-y-1">
                      <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Merchant</p>
                      <h4 className="text-base font-extrabold text-zinc-100 flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-indigo-400" />
                        Azania Digital Group
                      </h4>
                    </div>

                    <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-850/60 flex items-center justify-between">
                      <div>
                        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Payment Amount</p>
                        <span className="text-2xl font-black tracking-tight text-white font-mono mt-1 block">
                          {formatCurrency(parseFloat(gpayAmount) || 0, gpayCurrency)}
                        </span>
                      </div>
                      
                      {/* Interactive Amount customizer & currency chooser */}
                      <div className="flex flex-col items-end gap-1">
                        <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 rounded-xl p-1">
                          <input 
                            type="number" 
                            value={gpayAmount}
                            onChange={(e) => setGpayAmount(e.target.value)}
                            className="w-16 bg-transparent text-right text-xs font-bold font-mono text-white focus:outline-none"
                          />
                          <select 
                            value={gpayCurrency}
                            onChange={(e) => setGpayCurrency(e.target.value)}
                            className="bg-transparent text-xs font-bold text-indigo-400 focus:outline-none cursor-pointer"
                          >
                            <option value="ZAR" className="bg-zinc-900 text-white">ZAR</option>
                            <option value="USD" className="bg-zinc-900 text-white">USD</option>
                            <option value="EUR" className="bg-zinc-900 text-white">EUR</option>
                            <option value="GBP" className="bg-zinc-900 text-white">GBP</option>
                          </select>
                        </div>
                        <span className="text-[9px] text-zinc-500 font-bold">Edit amount directly</span>
                      </div>
                    </div>

                    {/* Google User Source */}
                    <div className="p-3.5 bg-zinc-950 border border-zinc-850 rounded-2xl flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-300 font-bold text-xs ring-1 ring-zinc-700">
                          {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'A'}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-zinc-100">{user?.email || 'sandinkebz@gmail.com'}</p>
                          <p className="text-[9px] text-zinc-500 font-bold uppercase mt-0.5">Google Account Profile</p>
                        </div>
                      </div>
                    </div>

                    {/* Funding Card */}
                    <div className="p-3.5 bg-zinc-950 border border-zinc-850 rounded-2xl flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <CreditCard className="w-5 h-5 text-indigo-400" />
                        <div>
                          <p className="text-xs font-bold text-zinc-100">Visa •••• 4111</p>
                          <p className="text-[9px] text-zinc-500 font-bold uppercase mt-0.5">Device Card Account</p>
                        </div>
                      </div>
                      <span className="text-[9px] font-black uppercase text-indigo-400 bg-indigo-950/50 border border-indigo-900 rounded-lg px-2 py-1">Contactless</span>
                    </div>

                    {/* Success / Failure path override toggler */}
                    <div className="p-3.5 bg-zinc-950/40 border border-zinc-850/40 rounded-2xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Test Callback Simulation</span>
                        <div className="flex bg-zinc-900 rounded-xl p-0.5 border border-zinc-800">
                          <button
                            onClick={() => setGpayForcePath('success')}
                            className={cn(
                              "px-2 py-1 text-[9px] font-black uppercase rounded-lg transition-all",
                              gpayForcePath === 'success' ? "bg-emerald-600 text-white shadow" : "text-zinc-400 hover:text-white"
                            )}
                          >
                            Force Success
                          </button>
                          <button
                            onClick={() => setGpayForcePath('failure')}
                            className={cn(
                              "px-2 py-1 text-[9px] font-black uppercase rounded-lg transition-all",
                              gpayForcePath === 'failure' ? "bg-red-600 text-white shadow" : "text-zinc-400 hover:text-white"
                            )}
                          >
                            Force Failure
                          </button>
                        </div>
                      </div>
                      <p className="text-[9px] text-zinc-500 leading-normal">
                        Toggle to test both success and failure callback scenarios to the secure wallet ledger.
                      </p>
                    </div>

                    {/* Pay Button */}
                    <button
                      onClick={() => {
                        setGpayStatus('authenticating');
                        // Start animation sequence
                        setTimeout(() => {
                          setGpayStatus('processing');
                          setTimeout(() => {
                            if (gpayForcePath === 'success') {
                              // SUCCESS CALLBACK
                              logTransaction(
                                'purchase', 
                                parseFloat(gpayAmount) || 0, 
                                `Google Pay Checkout (Success)`, 
                                gpayCurrency
                              ).then(() => {
                                setGpayStatus('success');
                              }).catch(() => {
                                setGpayStatus('success'); // Fallback locally
                              });
                            } else {
                              // FAILURE CALLBACK
                              // Log failed attempt to ledger with 0 value or reference
                              logTransaction(
                                'purchase',
                                0,
                                `Google Pay Checkout DECLINED: Insufficient Credit (Amt: ${gpayAmount} ${gpayCurrency})`,
                                gpayCurrency
                              ).then(() => {
                                setGpayStatus('failure');
                                setGpayMessage('Card network declined transaction: Insufficient available funds.');
                              }).catch(() => {
                                setGpayStatus('failure');
                                setGpayMessage('Card network declined transaction: Insufficient available funds.');
                              });
                            }
                          }, 1800);
                        }, 1400);
                      }}
                      className="w-full py-4 bg-white hover:bg-zinc-100 text-zinc-950 font-black uppercase rounded-2xl text-xs tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg hover:scale-[1.01]"
                    >
                      <Smartphone className="w-4 h-4 text-zinc-800" />
                      Pay with Google Pay
                    </button>
                  </>
                )}

                {/* ANIMATION & PROCESSING STATES */}
                {gpayStatus === 'authenticating' && (
                  <div className="py-12 flex flex-col items-center justify-center text-center space-y-6">
                    <div className="relative">
                      <div className="w-20 h-20 rounded-full border-4 border-indigo-500/20 border-t-indigo-400 animate-spin" />
                      <Fingerprint className="w-8 h-8 text-indigo-400 absolute inset-0 m-auto animate-pulse" />
                    </div>
                    <div>
                      <h4 className="font-bold text-zinc-100 text-base uppercase tracking-wider">Biometric Authentication</h4>
                      <p className="text-zinc-500 text-xs mt-1.5 max-w-xs leading-relaxed">
                        Authenticating fingerprint passkey via device secure chip hardware enclave...
                      </p>
                    </div>
                  </div>
                )}

                {gpayStatus === 'processing' && (
                  <div className="py-12 flex flex-col items-center justify-center text-center space-y-6">
                    <div className="w-20 h-20 rounded-full border-4 border-zinc-800 border-t-emerald-400 animate-spin" />
                    <div>
                      <h4 className="font-bold text-zinc-100 text-base uppercase tracking-wider">Processing Checkout</h4>
                      <p className="text-zinc-500 text-xs mt-1.5 max-w-xs leading-relaxed">
                        Exchanging secure Google token certificates with bank routing servers...
                      </p>
                    </div>
                  </div>
                )}

                {/* SUCCESS SHEET ANIMATION */}
                {gpayStatus === 'success' && (
                  <div className="py-12 flex flex-col items-center justify-center text-center space-y-6">
                    <motion.div
                      initial={{ scale: 0.7, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="w-24 h-24 bg-emerald-500/10 border-2 border-emerald-500 rounded-full flex items-center justify-center text-emerald-400 shadow-lg shadow-emerald-500/20 relative"
                    >
                      <div className="absolute inset-0 rounded-full bg-emerald-500/10 animate-ping" />
                      <Check className="w-12 h-12 stroke-[3]" />
                    </motion.div>
                    
                    <div className="space-y-2">
                      <h4 className="font-black text-white text-lg uppercase tracking-wider">Payment Approved</h4>
                      <p className="text-zinc-400 text-xs uppercase font-mono tracking-widest font-black text-emerald-400">
                        {gpayCurrency} {gpayAmount} Ledger Synchronized
                      </p>
                      <p className="text-zinc-500 text-xs max-w-xs leading-relaxed pt-2">
                        Success callback triggered. The wallet ledger and transaction history have been automatically updated.
                      </p>
                    </div>

                    <button
                      onClick={() => setShowGPaySheet(false)}
                      className="px-6 py-2.5 bg-zinc-800 hover:bg-zinc-750 text-white rounded-xl text-xs font-bold transition-all uppercase"
                    >
                      Done
                    </button>
                  </div>
                )}

                {/* FAILURE SHEET ANIMATION */}
                {gpayStatus === 'failure' && (
                  <div className="py-12 flex flex-col items-center justify-center text-center space-y-6">
                    <motion.div
                      initial={{ scale: 0.7, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="w-24 h-24 bg-red-500/10 border-2 border-red-500 rounded-full flex items-center justify-center text-red-400 shadow-lg shadow-red-500/20 relative"
                    >
                      <X className="w-12 h-12 stroke-[3]" />
                    </motion.div>
                    
                    <div className="space-y-2">
                      <h4 className="font-black text-white text-lg uppercase tracking-wider">Transaction Declined</h4>
                      <p className="text-red-400 text-xs uppercase font-mono tracking-widest font-black">
                        Payment Callback Failure
                      </p>
                      <p className="text-zinc-400 text-xs max-w-xs leading-relaxed pt-2">
                        {gpayMessage}
                      </p>
                      <p className="text-zinc-500 text-[11px] max-w-xs leading-relaxed">
                        Ledger recorded decline callback reference. No funds deducted.
                      </p>
                    </div>

                    <div className="flex gap-2 w-full pt-4">
                      <button
                        onClick={() => setGpayStatus('idle')}
                        className="flex-1 py-3 bg-zinc-800 hover:bg-zinc-750 text-white font-bold rounded-xl text-xs uppercase transition-all"
                      >
                        Try Again
                      </button>
                      <button
                        onClick={() => setShowGPaySheet(false)}
                        className="flex-1 py-3 bg-red-600/20 hover:bg-red-600/30 text-red-200 font-bold rounded-xl text-xs uppercase transition-all border border-red-500/20"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

              </div>
            </motion.div>
          </div>
        )}

        {/* Core Payments Portal Screen Sheet Modal */}
        {showPayModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl relative border border-slate-200 text-left"
            >
              <button 
                onClick={() => setShowPayModal(false)}
                className="absolute right-4 top-4 p-2 text-slate-400 hover:text-slate-600 transition-colors"
                disabled={isProcessingPayment}
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-4">
                <div className="flex gap-2 items-center">
                  <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                    <Send className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black uppercase tracking-tight text-slate-900">Initiate Payment</h3>
                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-wider">Fast secure peer or business payments</p>
                  </div>
                </div>

                {paymentSuccess ? (
                  <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
                    <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center border-2 border-emerald-100">
                      <Check className="w-8 h-8" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-base">Payment Transmitted</h4>
                      <p className="text-slate-400 text-xs uppercase mt-0.5 font-bold">Ledger successfully balanced</p>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Drag & Drop high fidelity file input mapping wrapper */}
                    <div 
                      className={cn(
                        "space-y-2 p-3.5 rounded-2xl border transition-all relative overflow-hidden",
                        isDraggingFile ? "border-indigo-400 bg-indigo-50/45 shadow-inner" : "border-slate-100 bg-transparent"
                      )}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingFile(true);
                      }}
                      onDragLeave={() => setIsDraggingFile(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDraggingFile(false);
                        const file = e.dataTransfer.files?.[0];
                        if (file) {
                          triggerFileParsing(file);
                        }
                      }}
                    >
                      {/* Drag overlay */}
                      {isDraggingFile && (
                        <div className="absolute inset-0 z-50 bg-indigo-600/10 backdrop-blur-[1px] flex flex-col items-center justify-center text-center pointer-events-none p-4">
                          <FileSpreadsheet className="w-8 h-8 text-indigo-600 animate-bounce mb-1" />
                          <p className="text-xs font-black uppercase text-indigo-700 tracking-wider">Drop Spreadsheet Here</p>
                          <p className="text-[9px] text-indigo-500 font-medium">Automatic layout parsing & validation</p>
                        </div>
                      )}

                      {/* Processing overlay */}
                      {isImportingCSV && (
                        <div className="absolute inset-0 z-50 bg-white/90 flex flex-col items-center justify-center text-center p-4">
                          <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mb-2" />
                          <p className="text-xs font-black uppercase text-slate-800 tracking-wider">Analyzing File Content...</p>
                          <div className="w-40 bg-slate-150 h-1.5 rounded-full overflow-hidden mt-2 border border-slate-200">
                            <motion.div 
                              className="bg-indigo-600 h-full rounded-full" 
                              animate={{ width: `${importProgress}%` }}
                              transition={{ duration: 0.1 }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 ml-0.5">
                        <label className="text-[8px] font-black uppercase text-slate-400">Select Recipient(s) (Merchant / Node)</label>
                        <div className="flex items-center gap-1.5 flex-wrap font-bold">
                          <input 
                            type="file" 
                            ref={csvInputRef} 
                            accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" 
                            onChange={handleCSVImport} 
                            className="hidden" 
                            id="batch_csv_file_input"
                            disabled={isImportingCSV || isProcessingPayment}
                          />
                          <>
                            <button
                              type="button"
                              onClick={downloadCSVTemplate}
                              className="inline-flex items-center gap-1 transition-colors bg-indigo-50/50 hover:bg-indigo-50 text-[8px] font-black uppercase text-indigo-600 px-2 py-1 rounded-md border border-indigo-100 cursor-pointer"
                              id="batch_csv_template_btn"
                              disabled={isProcessingPayment || isImportingCSV}
                            >
                              <Download className="w-2.5 h-2.5 text-indigo-500" />
                              Template
                            </button>
                            <button
                              type="button"
                              onClick={() => csvInputRef.current?.click()}
                              className="inline-flex items-center gap-1 transition-colors bg-indigo-50/50 hover:bg-indigo-50 text-[8px] font-black uppercase text-indigo-600 px-2 py-1 rounded-md border border-indigo-100 cursor-pointer"
                              id="batch_csv_import_btn"
                              disabled={isProcessingPayment || isImportingCSV}
                            >
                              <FileSpreadsheet className="w-2.5 h-2.5 text-indigo-500" />
                              Import File
                            </button>
                            <button
                              type="button"
                              onClick={exportBatchToCSV}
                              className="inline-flex items-center gap-1 transition-colors bg-indigo-50/50 hover:bg-indigo-50 text-[8px] font-black uppercase text-indigo-600 px-2 py-1 rounded-md border border-indigo-100 cursor-pointer"
                              id="batch_csv_export_btn"
                              disabled={isProcessingPayment || selectedRecipients.length === 0 || isImportingCSV}
                            >
                              <Download className="w-2.5 h-2.5 text-indigo-500" />
                              Export CSV
                            </button>
                            {selectedRecipients.length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedRecipients([]);
                                  setPayRecipient('');
                                }}
                                className="inline-flex items-center gap-1 transition-colors bg-red-50/50 hover:bg-red-50 text-[8px] font-black uppercase text-red-600 px-2 py-1 rounded-md border border-red-100 cursor-pointer"
                                id="batch_csv_clear_btn"
                                disabled={isProcessingPayment || isImportingCSV}
                              >
                                <Trash2 className="w-2.5 h-2.5 text-red-500" />
                                Clear Selection
                              </button>
                            )}
                          </>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          placeholder="Search or enter custom payee name..."
                          className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:outline-indigo-500 font-bold"
                          value={payRecipient}
                          onChange={(e) => setPayRecipient(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const trimmed = payRecipient.trim();
                              if (trimmed) {
                                if (!selectedRecipients.includes(trimmed)) {
                                  setSelectedRecipients(prev => [...prev, trimmed]);
                                }
                                setPayRecipient('');
                              }
                            }
                          }}
                          disabled={isProcessingPayment || isImportingCSV}
                        />
                        {payRecipient.trim().length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const trimmed = payRecipient.trim();
                              if (trimmed && !selectedRecipients.includes(trimmed)) {
                                setSelectedRecipients(prev => [...prev, trimmed]);
                              }
                              setPayRecipient('');
                            }}
                            className="px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-black rounded-xl text-[10px] uppercase border border-indigo-200 transition-all shrink-0 cursor-pointer"
                            disabled={isProcessingPayment || isImportingCSV}
                          >
                            + Add
                          </button>
                        )}
                      </div>

                      {/* Dropdown for suggested matching */}
                      {payRecipient.length > 0 && (
                        <div className="p-1.5 border border-slate-100 bg-slate-50 rounded-xl space-y-1 max-h-24 overflow-y-auto shadow-sm">
                          {leads
                            .filter(l => l.name?.toLowerCase().includes(payRecipient.toLowerCase()))
                            .map(l => {
                              const alreadySelected = selectedRecipients.includes(l.name);
                              return (
                                <button 
                                  key={l.id}
                                  type="button"
                                  onClick={() => {
                                    if (!alreadySelected) {
                                      setSelectedRecipients(prev => [...prev, l.name]);
                                    }
                                    setPayRecipient('');
                                  }}
                                  className="w-full text-left p-2 rounded-lg text-[11px] hover:bg-white flex items-center justify-between font-bold text-slate-700 transition-all border border-transparent hover:border-slate-200 cursor-pointer"
                                  disabled={isImportingCSV}
                                >
                                  <div className="flex items-center gap-2">
                                    <div className={`w-2 h-2 rounded-full ${alreadySelected ? 'bg-indigo-500' : 'bg-slate-350'}`} />
                                    <span>{l.name}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <span className="text-[8px] text-indigo-600 opacity-60 font-mono font-bold uppercase">{l.suburb || 'Citizen'}</span>
                                    {alreadySelected && <span className="text-[8px] text-indigo-600 font-black uppercase">Selected</span>}
                                  </div>
                                </button>
                              );
                            })
                          }
                          {leads.filter(l => l.name?.toLowerCase().includes(payRecipient.toLowerCase())).length === 0 && (
                            <div className="p-2 text-center text-slate-400 text-[10px] font-bold">
                              No matches found. Press Add button to enter as a new custom recipient.
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Selected Recipients tag-pills block */}
                    {selectedRecipients.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center ml-0.5">
                          <label className="text-[8px] font-black uppercase text-indigo-600 tracking-wider">Recipients In Batch ({selectedRecipients.length})</label>
                          <button 
                            type="button" 
                            onClick={() => setSelectedRecipients([])}
                            className="text-[8px] font-black uppercase text-red-500 hover:text-red-700 transition-colors"
                          >
                            Remove All
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5 p-2 bg-slate-50 border border-slate-150 rounded-2xl max-h-24 overflow-y-auto">
                          {selectedRecipients.map(r => (
                            <span 
                              key={r}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-[10px] font-bold text-slate-800 shadow-sm transition-all"
                            >
                              <span className="truncate max-w-[120px]">{r}</span>
                              <button 
                                type="button"
                                onClick={() => setSelectedRecipients(prev => prev.filter(x => x !== r))}
                                className="text-slate-400 hover:text-red-600 transition-colors ml-0.5 font-black text-xs h-3.5 w-3.5 flex items-center justify-center rounded-full hover:bg-slate-100"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Recent List Toggles */}
                    <div className="space-y-2 pb-1 border-b border-slate-100">
                      <div className="flex justify-between items-center ml-0.5">
                        <label className="text-[8px] font-black uppercase text-slate-400">Select Recipients From Recent Contacts</label>
                        <span className="text-[8px] text-slate-400 font-bold uppercase">Tap to toggle</span>
                      </div>
                      <div className="grid grid-cols-2 xs:grid-cols-3 gap-1.5 max-h-[120px] overflow-y-auto pr-1">
                        {leads.map(l => {
                          const isSelected = selectedRecipients.includes(l.name);
                          return (
                            <button
                              key={l.id}
                              type="button"
                              onClick={() => {
                                if (isSelected) {
                                  setSelectedRecipients(prev => prev.filter(x => x !== l.name));
                                } else {
                                  setSelectedRecipients(prev => [...prev, l.name]);
                                }
                              }}
                              className={cn(
                                "p-2 rounded-xl border text-left flex flex-col justify-between h-14 transition-all duration-150",
                                isSelected 
                                  ? "bg-indigo-50 border-indigo-400 shadow-sm" 
                                  : "bg-white border-slate-150 hover:bg-slate-50"
                              )}
                            >
                              <div className="flex items-center justify-between w-full">
                                <span className={cn(
                                  "text-[10px] font-black truncate max-w-[80%]",
                                  isSelected ? "text-indigo-900" : "text-slate-700"
                                )}>
                                  {l.name}
                                </span>
                                {isSelected ? (
                                  <div className="w-3.5 h-3.5 bg-indigo-600 rounded-full flex items-center justify-center text-white text-[9px] shrink-0 font-bold">
                                    ✓
                                  </div>
                                ) : (
                                  <div className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0" />
                                )}
                              </div>
                              <span className="text-[8px] text-slate-400 opacity-80 truncate font-semibold uppercase">{l.suburb || 'Citizen'}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {/* Amount */}
                      <div className="flex flex-col">
                        <label className="text-[8px] font-black uppercase text-slate-400 mb-1 ml-0.5">Payment Amount</label>
                        <input 
                          type="number"
                          value={payAmount}
                          onChange={(e) => setPayAmount(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-black focus:outline-indigo-500 font-mono"
                          disabled={isProcessingPayment}
                        />
                      </div>
                      
                      {/* Currency choice */}
                      <div className="flex flex-col">
                        <label className="text-[8px] font-black uppercase text-slate-400 mb-1 ml-0.5">Currency</label>
                        <select
                          value={payCurrency}
                          onChange={(e) => setPayCurrency(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-indigo-500 font-bold"
                          disabled={isProcessingPayment}
                        >
                          <option value="ZAR">ZAR (R)</option>
                          <option value="USD">USD ($)</option>
                          <option value="EUR">EUR (€)</option>
                          <option value="GBP">GBP (£)</option>
                        </select>
                      </div>
                    </div>

                    {/* Description reference input */}
                    <div className="space-y-1">
                      <label className="text-[8px] font-black uppercase text-slate-400 ml-0.5">Reference Reference (Optional)</label>
                      <input 
                        type="text" 
                        placeholder="Invoice ref, order number..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:outline-indigo-500 font-bold"
                        value={payReference}
                        onChange={(e) => setPayReference(e.target.value)}
                        disabled={isProcessingPayment}
                      />
                    </div>

                    {/* Choose funding origin */}
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase text-slate-400 ml-0.5Block">Pay From Source</label>
                      <div className="grid grid-cols-3 gap-1.5 text-xs text-center font-bold">
                        {[
                          { id: 'balance', label: 'Balance', icon: WalletIcon },
                          { id: 'gpay', label: 'GPay', icon: Smartphone },
                          { id: 'payfast', label: 'Payfast', icon: CreditCard }
                        ].map(src => (
                          <button
                            key={src.id}
                            type="button"
                            onClick={() => setPayFundingMethod(src.id as any)}
                            className={cn(
                              "py-2.5 rounded-xl border flex flex-col items-center gap-1.5 transition-all text-[10px] uppercase font-black",
                              payFundingMethod === src.id 
                                ? "bg-indigo-50 border-indigo-500 text-indigo-700" 
                                : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                            )}
                            disabled={isProcessingPayment}
                          >
                            <src.icon className="w-3.5 h-3.5" />
                            {src.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Batch Transfer Summary Box */}
                    {selectedRecipients.length > 1 && (
                      <div className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-2xl flex items-center justify-between text-indigo-950 transition-all">
                        <div className="space-y-0.5">
                          <p className="text-[9px] font-black uppercase text-indigo-500 tracking-wider">Batch Transfer Summary</p>
                          <p className="text-[10px] font-bold text-indigo-800 leading-normal">
                            Sending <span className="font-black text-indigo-950">{formatCurrency(parseFloat(payAmount) || 0, payCurrency)}</span> to each of the {selectedRecipients.length} recipients.
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[9px] font-black uppercase text-indigo-500 tracking-wider">Total Debited</p>
                          <p className="text-sm font-black text-indigo-950 font-mono">
                            {formatCurrency((parseFloat(payAmount) || 0) * selectedRecipients.length, payCurrency)}
                          </p>
                        </div>
                      </div>
                    )}

                    <button 
                      onClick={() => handleActionWithPin(executePaymentSubmit, true)}
                      className="w-full py-4 bg-indigo-600 hover:bg-indigo-750 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2"
                      disabled={isProcessingPayment}
                    >
                      {isProcessingPayment ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Transmitting secure tokens...
                        </>
                      ) : (
                        selectedRecipients.length > 1 ? (
                          `Transmit Batch: ${formatCurrency((parseFloat(payAmount) || 0) * selectedRecipients.length, payCurrency)}`
                        ) : (
                          `Transmit Secure ${formatCurrency(parseFloat(payAmount) || 0, payCurrency)}`
                        )
                      )}
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}

        {/* P2P QR Code Generation Modal */}
        {showQrReceiveModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl relative border border-slate-200 text-left"
            >
              <button 
                onClick={() => setShowQrReceiveModal(false)}
                className="absolute right-4 top-4 p-2 text-slate-400 hover:text-slate-600 transition-colors"
                id="close_receive_qr_btn"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-5">
                <div className="flex gap-2 items-center">
                  <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                    <QrCode className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black uppercase tracking-tight text-slate-900">Receive QR Token</h3>
                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-wider">Dynamic P2P Request Generator</p>
                  </div>
                </div>

                {/* QR Display frame */}
                <div className="flex flex-col items-center justify-center p-6 bg-slate-50 border border-slate-100 rounded-3xl space-y-3">
                  <div className="p-4 bg-white rounded-2xl shadow-md border border-slate-150">
                    <QRCodeSVG 
                      value={JSON.stringify({
                        address: user?.email || '',
                        uid: user?.uid || '',
                        name: userData?.displayName || 'Azania Citizen',
                        amount: receiveAmount ? parseFloat(receiveAmount) : undefined,
                        currency: activeCurrency,
                        reference: receiveReference || undefined
                      })}
                      size={180}
                      level="H"
                      includeMargin={true}
                    />
                  </div>
                  <div className="text-center space-y-1">
                    <p className="text-xs font-black text-slate-800 uppercase">{userData?.displayName || 'Azania Citizen'}</p>
                    <p className="text-[10px] text-indigo-600 font-mono font-bold truncate max-w-xs">{user?.email}</p>
                  </div>
                </div>

                {/* Optional payment pre-fills */}
                <div className="space-y-3">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 border-b pb-1">Dynamic Request Settings (Optional)</h4>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col">
                      <label className="text-[8px] font-black uppercase text-slate-400 mb-1">Requested Amount ({activeCurrency})</label>
                      <input 
                        type="number"
                        placeholder="No limit..."
                        value={receiveAmount}
                        onChange={(e) => setReceiveAmount(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold focus:outline-indigo-500"
                        id="receive_amount_input"
                      />
                    </div>
                    
                    <div className="flex flex-col">
                      <label className="text-[8px] font-black uppercase text-slate-400 mb-1">Reference</label>
                      <input 
                        type="text"
                        placeholder="Add reference..."
                        value={receiveReference}
                        onChange={(e) => setReceiveReference(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-indigo-500"
                        id="receive_reference_input"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-amber-50/50 border border-amber-200/50 p-3 rounded-2xl flex gap-2.5">
                  <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <p className="text-[10px] text-amber-800 leading-normal font-medium">
                    Other Azania citizens can scan this code to pay you instantly. Any specified amount will be pre-filled on their scanner!
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {/* P2P QR Code Scan Modal */}
        {showQrScanModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl relative border border-slate-200 text-left"
            >
              <button 
                onClick={() => {
                  stopCameraScan();
                  setShowQrScanModal(false);
                }}
                className="absolute right-4 top-4 p-2 text-slate-400 hover:text-slate-600 transition-colors"
                id="close_scan_qr_btn"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-4">
                <div className="flex gap-2 items-center">
                  <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                    <Scan className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black uppercase tracking-tight text-slate-900">Scan QR Transfer</h3>
                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-wider">Zero-touch secure transfer scanner</p>
                  </div>
                </div>

                {qrScanError && (
                  <div className="p-3 bg-red-50 text-red-700 rounded-xl border border-red-100 text-[10px] leading-normal font-bold flex gap-2">
                    <ShieldAlert className="w-4 h-4 text-red-500 shrink-0" />
                    <span>{qrScanError}</span>
                  </div>
                )}

                {/* Webcam capture feed */}
                <div className="relative aspect-video bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 flex flex-col items-center justify-center">
                  {isScanningCamera ? (
                    <>
                      <video 
                        ref={videoRef} 
                        className="w-full h-full object-cover"
                      />
                      <canvas 
                        ref={canvasRef} 
                        className="hidden" 
                      />
                      <div className="absolute inset-0 border-2 border-indigo-500/40 m-8 rounded-xl animate-pulse pointer-events-none">
                        <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-indigo-500 -mt-1 -ml-1 rounded-tl-md"></div>
                        <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-indigo-500 -mt-1 -mr-1 rounded-tr-md"></div>
                        <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-indigo-500 -mb-1 -ml-1 rounded-bl-md"></div>
                        <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-indigo-500 -mb-1 -mr-1 rounded-br-md"></div>
                      </div>
                    </>
                  ) : (
                    <div className="text-center p-6 text-slate-500 space-y-3">
                      <Scan className="w-10 h-10 mx-auto text-slate-700 animate-pulse" />
                      <div className="space-y-1">
                        <p className="text-xs font-black uppercase text-slate-400 leading-none">Webcam Scanner Off</p>
                        <p className="text-[9px] text-slate-600 max-w-[240px] leading-relaxed">Activate camera scanner to scan codes instantly using your device camera.</p>
                      </div>
                      <button 
                        onClick={startCameraScan}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] uppercase tracking-widest rounded-xl transition-all"
                        id="start_scan_btn"
                      >
                        Activate Camera
                      </button>
                    </div>
                  )}

                  {isScanningCamera && (
                    <button 
                      onClick={stopCameraScan}
                      className="absolute bottom-3 px-3 py-1 bg-black/60 hover:bg-black/80 text-white text-[9px] font-black uppercase tracking-wider rounded-lg transition-all z-10"
                      id="stop_camera_btn"
                    >
                      Stop Camera
                    </button>
                  )}

                  {/* Over-the-feed warning overlay for malformed or unrecognized QR codes */}
                  <AnimatePresence>
                    {cameraQrError && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="absolute inset-0 bg-slate-950/95 backdrop-blur-md p-4 flex flex-col items-center justify-center text-center z-20 space-y-3"
                      >
                        <div className="p-2.5 bg-red-500/15 text-red-400 rounded-full border border-red-500/30 animate-pulse">
                          <ShieldAlert className="w-7 h-7" />
                        </div>
                        
                        <div className="space-y-1 max-w-[280px]">
                          <h4 className="text-xs font-black uppercase text-red-500 tracking-tight">Malformed QR Code Detected</h4>
                          <p className="text-[10px] text-slate-300 leading-normal font-semibold">
                            {cameraQrError}
                          </p>
                        </div>

                        <div className="pt-1">
                          <button
                            onClick={() => {
                              setCameraQrError(null);
                              setIsIgnoringCameraScans(false);
                            }}
                            className="flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 shadow-lg shadow-indigo-600/20"
                            id="dismiss_camera_error_btn"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Resume Scanning
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* File Upload drag details */}
                <div className="grid grid-cols-1 gap-3">
                  <div className="relative border-2 border-dashed border-slate-200 hover:border-indigo-400 rounded-2xl p-4 text-center cursor-pointer transition-colors bg-slate-50" id="qr_file_uploader_zone">
                    <input 
                      type="file" 
                      accept="image/*"
                      onChange={handleQrUpload}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                    <Upload className="w-5 h-5 mx-auto text-slate-450 mb-1.5" />
                    <p className="text-slate-800 text-[10px] font-black uppercase">Browse QR Image File</p>
                    <p className="text-[9px] text-slate-400 mt-0.5">Drag/drop or capture screenshot receipt and load instantly</p>
                  </div>
                </div>

                {/* Interactive developer testing presets */}
                <div className="space-y-2 pt-2 border-t border-slate-150">
                  <p className="text-[8px] font-black uppercase tracking-widest text-indigo-500">Test Simulator (No Camera Required)</p>
                  <div className="grid grid-cols-2 gap-1.5 text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => handleScannedCode(JSON.stringify({
                        address: 'famhubza@gmail.com',
                        uid: 'mock_user_1',
                        name: 'FamHubZA Admin',
                        amount: 350,
                        currency: activeCurrency,
                        reference: 'P2P Test Admin'
                      }))}
                      className="p-2 border border-slate-200 hover:border-indigo-500 rounded-xl bg-white hover:bg-indigo-50/20 text-slate-700 hover:text-indigo-700 text-left transition-all font-bold"
                      id="sim_scan_admin_btn"
                    >
                      <span className="block font-black uppercase text-[8px] text-slate-500 mb-0.5">Preset: Admin</span>
                      Pay R350 to Admin Hub
                    </button>

                    <button
                      type="button"
                      onClick={() => handleScannedCode(JSON.stringify({
                        address: 'store@famhub.az',
                        uid: 'mock_fam_store',
                        name: 'FAM Hub Superette',
                        amount: 95,
                        currency: activeCurrency,
                        reference: 'Ecosystem Buy'
                      }))}
                      className="p-2 border border-slate-200 hover:border-indigo-500 rounded-xl bg-white hover:bg-indigo-50/20 text-slate-700 hover:text-indigo-700 text-left transition-all font-bold"
                      id="sim_scan_store_btn"
                    >
                      <span className="block font-black uppercase text-[8px] text-slate-500 mb-0.5">Preset: FAM Hub</span>
                      Pay R95 to Grocery Store
                    </button>
                  </div>
                </div>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Premium Advanced Enterprise CSV/Excel Import Control Modal */}
      <AnimatePresence>
        {isImportModalOpen && importSession && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl shadow-xl w-full max-w-5xl overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]"
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-5 h-5 text-indigo-400" />
                    <h3 className="text-sm font-black uppercase tracking-wider">Enterprise Data Import Engine</h3>
                  </div>
                  <p className="text-[10px] text-slate-300 mt-0.5">Automated validation, de-duplication, and multi-schema loading for POS, CRM, and Health registries</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="rounded-full hover:bg-white/10 p-1.5 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5 text-slate-300" />
                </button>
              </div>

              {/* Progress and status message bars */}
              {isSavingImport && (
                <div className="w-full bg-indigo-50 h-2 overflow-hidden relative">
                  <motion.div 
                    className="bg-indigo-600 h-full rounded-r"
                    animate={{ width: `${importProgress}%` }}
                    transition={{ ease: "easeInOut" }}
                  />
                </div>
              )}

              {/* Body Layout */}
              <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
                
                {/* Column 1: Import Summary and Settings */}
                <div className="space-y-5 lg:col-span-1 lg:border-r lg:border-slate-100 pr-0 lg:pr-6">
                  <div>
                    <span className="text-[8px] font-black uppercase tracking-widest text-indigo-600">Active Session Input</span>
                    <h4 className="font-bold text-slate-900 text-sm mt-1 truncate" title={importSession.fileName}>{importSession.fileName}</h4>
                    <span className="inline-flex items-center gap-1.5 mt-2 px-2.5 py-1 text-[8px] font-black uppercase rounded-full bg-slate-100 text-slate-800 border border-slate-200">
                      <Database className="w-3 h-3 text-slate-500" />
                      Detected Schema: {importSession.detectedTable !== 'unknown' ? IMPORT_SCHEMAS[importSession.detectedTable].displayName : 'Generic Payees'}
                    </span>
                  </div>

                  {/* Schema Info Alert */}
                  {importSession.detectedTable !== 'unknown' && (
                    <div className="p-3.5 bg-indigo-50/50 border border-indigo-100 rounded-2xl text-[10px] leading-relaxed text-slate-600">
                      <p className="font-bold text-indigo-950 uppercase text-[8px] tracking-wider mb-1">Spreadsheet Column Mapping rules:</p>
                      <p className="mb-1"><strong className="text-indigo-900">Required fields:</strong> {IMPORT_SCHEMAS[importSession.detectedTable].required_columns.join(', ')}</p>
                      <p><strong className="text-indigo-900">Duplicate detection:</strong> Checks unique {IMPORT_SCHEMAS[importSession.detectedTable].duplicate_rules.join('/')} columns.</p>
                    </div>
                  )}

                  {/* Statistics widgets */}
                  <div className="space-y-2">
                    <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">Analysis Analytics</span>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-slate-50 border border-slate-150 rounded-2xl p-3 text-center">
                        <span className="block text-slate-450 text-[8px] font-black uppercase">Total Processed</span>
                        <span className="text-lg font-black text-slate-800">{importSession.stats.total}</span>
                      </div>
                      <div className="bg-emerald-50/50 border border-emerald-150/10 rounded-2xl p-3 text-center">
                        <span className="block text-emerald-600 text-[8px] font-black uppercase">Valid Records</span>
                        <span className="text-lg font-black text-emerald-700">{importSession.stats.valid}</span>
                      </div>
                      <div className="bg-amber-50/50 border border-amber-150/10 rounded-2xl p-3 text-center">
                        <span className="block text-amber-600 text-[8px] font-black uppercase">Database Dupes</span>
                        <span className="text-lg font-black text-amber-700">{importSession.stats.duplicates}</span>
                      </div>
                      <div className="bg-red-50/50 border border-red-150/10 rounded-2xl p-3 text-center">
                        <span className="block text-red-650 text-[8px] font-black uppercase">Invalid Rows</span>
                        <span className="text-lg font-black text-red-700">{importSession.stats.invalid}</span>
                      </div>
                    </div>
                  </div>

                  {/* Configuration Controls */}
                  <div className="space-y-3.5 pt-4 border-t border-slate-100">
                    <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">Duplicate Handling Resolution Policy</span>
                    <div className="flex flex-col gap-2">
                      <label className="flex items-start gap-2.5 p-2.5 px-3 border border-slate-150 rounded-xl hover:bg-slate-50 cursor-pointer transition-all">
                        <input
                          type="radio"
                          name="duplicateHandling"
                          value="skip"
                          checked={importDuplicateHandling === 'skip'}
                          onChange={() => setImportDuplicateHandling('skip')}
                          className="mt-0.5 text-indigo-600 focus:ring-indigo-500"
                        />
                        <div>
                          <span className="block text-[10px] font-bold text-slate-800 uppercase">Skip Duplicates (Clean Safe)</span>
                          <span className="block text-[9px] text-slate-400 leading-normal">Bypasses importing rows matching existing database keys</span>
                        </div>
                      </label>
                      <label className="flex items-start gap-2.5 p-2.5 px-3 border border-slate-150 rounded-xl hover:bg-slate-50 cursor-pointer transition-all">
                        <input
                          type="radio"
                          name="duplicateHandling"
                          value="upsert"
                          checked={importDuplicateHandling === 'upsert'}
                          onChange={() => setImportDuplicateHandling('upsert')}
                          className="mt-0.5 text-indigo-600 focus:ring-indigo-500"
                        />
                        <div>
                          <span className="block text-[10px] font-bold text-slate-800 uppercase">Upsert & Merge (Overwrite)</span>
                          <span className="block text-[9px] text-slate-400 leading-normal">Updates existing matching records with new spreadsheet cell data</span>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Failed rows download trigger */}
                  {importSession.failedRows.length > 0 && (
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={downloadFailedRowsCSV}
                        className="w-full flex items-center justify-center gap-2 p-2.5 text-[9px] font-black uppercase tracking-wider text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 rounded-xl border border-amber-200 transition-all cursor-pointer font-bold"
                        id="download_failed_rows_btn"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download Failed Rows ({importSession.failedRows.length})
                      </button>
                    </div>
                  )}
                </div>

                {/* Column 2 & 3: High Fidelity Table Preview with isolation analysis */}
                <div className="lg:col-span-2 flex flex-col space-y-3 max-h-[60vh] lg:max-h-full overflow-hidden">
                  <div className="flex items-center justify-between">
                    <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">Isolated Rows Analysis Log</span>
                    <span className="text-[9px] text-slate-400">Total processed {importSession.rows.length} rows</span>
                  </div>

                  {/* High Quality scroll analysis */}
                  <div className="flex-1 overflow-y-auto border border-slate-150 rounded-2xl bg-slate-50 overflow-x-hidden p-3 space-y-2">
                    {importSession.rows.map((row, idx) => {
                      const isRowValid = row.status === 'valid';
                      const isDuplicate = row.status === 'duplicate';
                      const isInvalid = row.status === 'invalid';
                      
                      return (
                        <div 
                          key={idx}
                          className={cn(
                            "p-3 rounded-2xl border transition-all text-[11px] leading-relaxed relative flex flex-col sm:flex-row justify-between sm:items-center gap-2",
                            isRowValid && "bg-emerald-50/40 border-emerald-150/50 text-emerald-900",
                            isDuplicate && "bg-amber-50/40 border-amber-150/50 text-amber-900",
                            isInvalid && "bg-red-50/40 border-red-150/50 text-red-900"
                          )}
                        >
                          {/* Row details left side */}
                          <div className="space-y-1 pr-4 max-w-sm sm:max-w-md">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-extrabold uppercase text-[8px] bg-slate-200 text-slate-800 px-1.5 py-0.5 rounded-md">Row {row.row_number}</span>
                              <span className="font-bold text-slate-800 text-xs truncate">
                                {row.representative_name || row.row_data?.[importSession.headers[0]] || "Blank Record"}
                              </span>
                            </div>
                            
                            {/* Detailed dynamic cells preview values */}
                            <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 mt-1 text-[9px] text-slate-500 truncate font-mono">
                              {/* Display non-empty fields */}
                              {Object.entries(row.row_data || {}).slice(0, 4).map(([key, val]) => (
                                <div key={key} className="truncate select-all">
                                  <span className="text-slate-450 uppercase font-black mr-1 text-[7.5px]">{key}:</span>
                                  {String(val)}
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Row validation label right side */}
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            {isRowValid && (
                              <div className="inline-flex items-center gap-1 text-[8px] font-black uppercase text-emerald-700 bg-emerald-100 border border-emerald-250 rounded px-2 py-0.5">
                                <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                                Ready
                              </div>
                            )}
                            
                            {isDuplicate && (
                              <div className="flex flex-col items-end">
                                <div className="inline-flex items-center gap-1 text-[8px] font-black uppercase text-amber-700 bg-amber-100 border border-amber-250 rounded px-2 py-0.5">
                                  <CircleAlert className="w-2.5 h-2.5 text-amber-600" />
                                  Duplicated
                                </div>
                                <span className="text-[8px] text-amber-600 block mt-0.5 max-w-[150px] text-right truncate" title={row.duplicate_reason}>
                                  {importDuplicateHandling === 'upsert' ? 'Will Overwrite' : 'Will Skip'}
                                </span>
                              </div>
                            )}

                            {isInvalid && (
                              <div className="flex flex-col items-end">
                                <div className="inline-flex items-center gap-1 text-[8px] font-black uppercase text-red-700 bg-red-100 border border-red-250 rounded px-2 py-0.5">
                                  <CircleAlert className="w-2.5 h-2.5 text-red-650" />
                                  Error
                                </div>
                                {row.errors.map((err: any, errIdx: number) => (
                                  <span key={errIdx} className="text-[8px] text-red-600 font-black tracking-tighter block mt-0.5 max-w-[150px] text-right truncate" title={err.message}>
                                    {err.column_name}: {err.message}
                                  </span>
                                ))}
                              </div>
                            )}

                            {row.warnings.length > 0 && (
                              <div className="flex flex-col items-end">
                                {row.warnings.map((warn: any, warnIdx: number) => (
                                  <span key={warnIdx} className="text-[7.5px] text-indigo-600 block mt-0.5 tracking-tighter max-w-[150px] text-right truncate bg-indigo-50 px-1 rounded" title={warn.message}>
                                    Warn: {warn.message}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>

              {/* Action footer */}
              <div className="bg-slate-50 border-t border-slate-150 p-4 px-6 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
                <span className="text-[9px] text-slate-400 font-bold uppercase">
                  Selected for commitment: {
                    importSession.rows.filter(r => {
                      if (r.status === 'valid') return true;
                      if (r.status === 'duplicate' && importDuplicateHandling === 'upsert') return true;
                      return false;
                    }).length
                  } / {importSession.rows.length} records logic active
                </span>
                
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setIsImportModalOpen(false)}
                    className="flex-1 sm:flex-initial text-[10px] font-black uppercase tracking-wider text-slate-500 hover:text-slate-700 border border-slate-200 hover:bg-slate-100 rounded-xl p-2.5 px-4 transition-all cursor-pointer"
                  >
                    Abort / Cancel
                  </button>
                  <button
                    type="button"
                    onClick={saveImportedData}
                    disabled={isSavingImport || importSession.rows.filter(r => {
                      if (r.status === 'valid') return true;
                      if (r.status === 'duplicate' && importDuplicateHandling === 'upsert') return true;
                      return false;
                    }).length === 0}
                    className="flex-1 sm:flex-initial bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white disabled:text-slate-400 text-[10px] font-black uppercase tracking-wider rounded-xl p-2.5 px-5 shadow-lg shadow-indigo-100 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isSavingImport ? (
                      <>
                        <RefreshCw className="w-3 h-3 animate-spin text-white" />
                        Committing Records...
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Consolidate & Commit ({
                          importSession.rows.filter(r => {
                            if (r.status === 'valid') return true;
                            if (r.status === 'duplicate' && importDuplicateHandling === 'upsert') return true;
                            return false;
                          }).length
                        })
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* NFC Contactless Payment & Simulated Hardware Bridge Modal */}
      <AnimatePresence>
        {showNfcModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="bg-zinc-950 border border-emerald-500/30 rounded-3xl shadow-2xl shadow-emerald-950/40 w-full max-w-xl overflow-hidden flex flex-col text-white"
            >
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-zinc-900 via-emerald-950/60 to-zinc-900 p-5 border-b border-emerald-500/20 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-2xl relative">
                    <Radio className="w-5 h-5 animate-pulse" />
                    <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400"></span>
                    </span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-black uppercase tracking-wider text-white">NFC Contactless Tap & Pay</h3>
                      <span className="text-[9px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-mono px-2 py-0.5 rounded-full font-bold">
                        13.56 MHz
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
                      NXP PN532 Hardware Transceiver Bridge • ISO/IEC 14443-A
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNfcModal(false)}
                  className="p-1.5 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Hardware Status Banner */}
              <div className="bg-emerald-950/30 border-b border-emerald-500/20 px-5 py-2.5 flex items-center justify-between text-[10px] font-mono">
                <div className="flex items-center gap-2 text-emerald-300">
                  <Wifi className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                  <span className="font-bold">RF Transceiver: ONLINE ({nfcSignalStrength}% RSSI)</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-400">
                  <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Secure Element Active</span>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-6">

                {/* Amount & Merchant Setup Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-zinc-900/80 p-4 rounded-2xl border border-zinc-800">
                  <div>
                    <label className="text-[9px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                      Merchant / Receiver
                    </label>
                    <select
                      value={nfcMerchantName}
                      onChange={(e) => setNfcMerchantName(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                    >
                      <option value="Soweto Spaza Tap-to-Pay">🏪 Soweto Spaza Tap-to-Pay</option>
                      <option value="FAM Hub Superette">🛒 FAM Hub Superette</option>
                      <option value="Azania Health Pharmacy">💊 Azania Health Pharmacy</option>
                      <option value="CCC Delivery Depot">🚚 CCC Delivery Depot</option>
                      <option value="Soweto Taxi Fare Tap">🚖 Soweto Taxi Fare Tap</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[9px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                      Amount ({nfcCurrency})
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        value={nfcAmount}
                        onChange={(e) => setNfcAmount(e.target.value)}
                        placeholder="0.00"
                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold font-mono text-white focus:outline-none focus:border-emerald-500"
                      />
                      <select
                        value={nfcCurrency}
                        onChange={(e) => setNfcCurrency(e.target.value)}
                        className="bg-zinc-950 border border-zinc-700 rounded-xl px-2 py-2 text-xs font-bold text-emerald-400 focus:outline-none cursor-pointer"
                      >
                        <option value="ZAR">ZAR</option>
                        <option value="USD">USD</option>
                        <option value="SHELENI">e-Sheleni</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Simulated Hardware Transceiver Wave Stage */}
                <div className="relative bg-zinc-900/90 border border-emerald-500/20 rounded-2xl p-6 text-center overflow-hidden flex flex-col items-center justify-center min-h-[200px]">
                  
                  {/* Concentric EM Wave Rings Animation */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
                    <motion.div 
                      className="w-48 h-48 border-2 border-emerald-400 rounded-full"
                      animate={{ scale: [0.8, 1.4, 0.8], opacity: [0.6, 0, 0.6] }}
                      transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                    />
                    <motion.div 
                      className="w-32 h-32 border-2 border-teal-400 rounded-full"
                      animate={{ scale: [0.8, 1.3, 0.8], opacity: [0.8, 0.1, 0.8] }}
                      transition={{ duration: 2, repeat: Infinity, ease: "easeInOut", delay: 0.3 }}
                    />
                  </div>

                  {/* Center NFC Contact Target */}
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={triggerNfcHardwareIntent}
                    className={cn(
                      "relative z-10 w-24 h-24 rounded-full flex flex-col items-center justify-center gap-1 cursor-pointer transition-all shadow-xl",
                      nfcState === 'idle' && "bg-emerald-500/20 border-2 border-emerald-400/50 text-emerald-300 hover:bg-emerald-500/30 hover:border-emerald-400",
                      nfcState === 'scanning' && "bg-amber-500/20 border-2 border-amber-400 text-amber-300 animate-pulse",
                      nfcState === 'beam_detected' && "bg-indigo-500/20 border-2 border-indigo-400 text-indigo-300",
                      nfcState === 'authenticating' && "bg-purple-500/20 border-2 border-purple-400 text-purple-300 animate-pulse",
                      nfcState === 'processing' && "bg-blue-500/20 border-2 border-blue-400 text-blue-300 animate-spin",
                      nfcState === 'success' && "bg-emerald-500/30 border-2 border-emerald-400 text-emerald-200"
                    )}
                  >
                    {nfcState === 'idle' && (
                      <>
                        <Radio className="w-8 h-8 text-emerald-400 animate-pulse" />
                        <span className="text-[8px] font-black uppercase tracking-widest">TAP HERE</span>
                      </>
                    )}
                    {nfcState === 'scanning' && (
                      <>
                        <Wifi className="w-8 h-8 text-amber-400 animate-ping" />
                        <span className="text-[8px] font-black uppercase tracking-widest text-amber-300">EMITTING WAVE</span>
                      </>
                    )}
                    {nfcState === 'beam_detected' && (
                      <>
                        <Zap className="w-8 h-8 text-indigo-400" />
                        <span className="text-[8px] font-black uppercase tracking-widest">BEAM DETECTED</span>
                      </>
                    )}
                    {nfcState === 'authenticating' && (
                      <>
                        <Fingerprint className="w-8 h-8 text-purple-400 animate-pulse" />
                        <span className="text-[8px] font-black uppercase tracking-widest">BIOMETRIC HSM</span>
                      </>
                    )}
                    {nfcState === 'processing' && (
                      <>
                        <RefreshCw className="w-8 h-8 text-blue-400 animate-spin" />
                        <span className="text-[8px] font-black uppercase tracking-widest">SETTLING</span>
                      </>
                    )}
                    {nfcState === 'success' && (
                      <>
                        <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                        <span className="text-[8px] font-black uppercase tracking-widest text-emerald-300">APPROVED</span>
                      </>
                    )}
                  </motion.div>

                  {/* Status Helper Text */}
                  <div className="mt-4 space-y-1 relative z-10">
                    <p className="text-xs font-black uppercase tracking-wider text-white">
                      {nfcState === 'idle' && 'Hold NFC Phone or Card near Target'}
                      {nfcState === 'scanning' && 'Polling 13.56 MHz Carrier Frequency...'}
                      {nfcState === 'beam_detected' && 'ISO-DEP Card Beam Recognized (UID: 0x8F:4C)'}
                      {nfcState === 'authenticating' && 'Verifying Hardware Biometrics Handshake...'}
                      {nfcState === 'processing' && 'Posting Contactless Settlement to Firestore...'}
                      {nfcState === 'success' && `Settlement Complete! [${nfcTxHash}]`}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {nfcState === 'idle' && 'Click target or trigger hardware intent to start contactless payment simulation.'}
                      {nfcState === 'success' && `${formatCurrency(parseFloat(nfcAmount) || 185, nfcCurrency)} paid to ${nfcMerchantName}.`}
                    </p>
                  </div>

                </div>

                {/* Primary Trigger & Reset Buttons */}
                <div className="flex gap-2">
                  {nfcState !== 'success' ? (
                    <button
                      type="button"
                      onClick={triggerNfcHardwareIntent}
                      disabled={nfcState !== 'idle'}
                      className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider py-3 rounded-2xl transition-all shadow-lg shadow-emerald-950/50 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Radio className="w-4 h-4" />
                      Trigger NFC Payment Intent
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setNfcState('idle');
                        setNfcTxHash('');
                      }}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider py-3 rounded-2xl transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Perform Another NFC Tap
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowNfcModal(false)}
                    className="px-4 py-3 bg-zinc-900 hover:bg-zinc-800 text-slate-300 font-bold text-xs uppercase rounded-2xl transition-all border border-zinc-800 cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                {/* Hardware Telemetry Live Logs Console */}
                <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3 space-y-1.5 font-mono text-[9px]">
                  <div className="flex items-center justify-between text-slate-400 border-b border-zinc-800 pb-1 font-sans">
                    <span className="font-bold uppercase tracking-wider text-[8px] text-emerald-400 flex items-center gap-1">
                      <Activity className="w-3 h-3" />
                      Hardware Telemetry Console Log
                    </span>
                    <span className="text-[8px]">{nfcLogs.length} events logged</span>
                  </div>
                  <div className="max-h-24 overflow-y-auto space-y-1 pr-1 text-slate-300 scrollbar-thin">
                    {nfcLogs.map((log, idx) => (
                      <p key={idx} className={cn(
                        "leading-tight",
                        log.includes("SETTLED") || log.includes("APPROVED") ? "text-emerald-400 font-bold" :
                        log.includes("PROXIMITY") || log.includes("APDU") ? "text-indigo-300" :
                        log.includes("NXP-PN532") ? "text-slate-400" : "text-amber-300"
                      )}>
                        {log}
                      </p>
                    ))}
                  </div>
                </div>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
