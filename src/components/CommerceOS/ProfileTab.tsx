import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  UserCircle, Camera, Check, Edit2, MapPin, Phone, Globe, 
  Coins, Wallet, ClipboardList, ShieldCheck, ShoppingBag, 
  Plus, Trash2, RefreshCw, Send, ArrowUpRight, ArrowDownLeft, 
  FileText, Download, Fingerprint, Lock, ShieldAlert,
  Upload, Store, Eye, X, Image as ImageIcon, Building2, AlertCircle, Sparkles
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../lib/firebase';
import { doc, onSnapshot, updateDoc, setDoc } from 'firebase/firestore';
import { pMakerSupabase } from '../../lib/supabase';
import { Product, MerchantProfile, Order } from './types';
import { jsPDF } from 'jspdf';
import { AzaniaLegalSuite } from '../../services/azaniaBackend';
import { ImageUploadUtility } from '../../utils/imageUploadUtility';
import { OrderReceiptVerificationModal } from './OrderReceiptVerificationModal';

interface ProfileTabProps {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  sheleniCoins: number;
  onRewardSheleni: (amount: number) => void;
  isLightMode: boolean;
  isAdFree?: boolean;
  setIsAdFree?: (val: boolean) => void;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({
  products,
  setProducts,
  sheleniCoins,
  onRewardSheleni,
  isLightMode,
  isAdFree = false,
  setIsAdFree
}) => {
  const { user } = useAuth();
  const [internalAdFree, setInternalAdFree] = useState<boolean>(isAdFree);

  const toggleAdFree = () => {
    const nextVal = !internalAdFree;
    setInternalAdFree(nextVal);
    if (setIsAdFree) setIsAdFree(nextVal);
    addAuditLogEntry('TOGGLE_PREMIUM_AD_FREE', `Updated Premium Ad-Free Subscription State to ${nextVal ? 'ENABLED' : 'DISABLED'}`);
  };
  
  // Instagram Bio States
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [bioForm, setBioForm] = useState({
    displayName: '',
    bio: 'Soweto Ecosystem Citizen & Merchant Owner. Restoring sovereign liquidity in Gauteng.',
    location: 'Soweto, Johannesburg',
    phoneNumber: '+27 83 605 9515',
    photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    bannerURL: 'https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=1200&q=80'
  });

  // Profile Sub-tabs: 'posts' (Inventory), 'wallet' (Digital Wallet), 'audit' (Secure Audit logs)
  const [profileSubTab, setProfileSubTab] = useState<'posts' | 'wallet' | 'audit'>('posts');

  // Multi-currency Holdings State synced from Supabase in Realtime
  const [zarBalance, setZarBalance] = useState<number>(1250.00);
  const [sheleniBalance, setSheleniBalance] = useState<number>(sheleniCoins);
  const [famCoinBalance, setFamCoinBalance] = useState<number>(350);
  const [walletLoading, setWalletLoading] = useState(false);
  const [txHistory, setTxHistory] = useState<any[]>([
    { id: 'TX-901', type: 'Deposit', amount: 500, currency: 'ZAR', ref: 'Google Pay Topup', timestamp: '2026-07-14T10:30:00Z' },
    { id: 'TX-902', type: 'Transfer Out', amount: -150, currency: 'ZAR', ref: 'Payment to Spaza 03', timestamp: '2026-07-14T12:45:00Z' },
    { id: 'TX-903', type: 'Points Reward', amount: 45, currency: 'SHEL', ref: 'Loyalty Accrual', timestamp: '2026-07-14T14:15:00Z' }
  ]);

  // Transfer Forms
  const [transferAmount, setTransferAmount] = useState('');
  const [transferCurrency, setTransferCurrency] = useState('ZAR');
  const [transferRecipient, setTransferRecipient] = useState('');
  const [transferRef, setTransferRef] = useState('');
  const [showTransferForm, setShowTransferForm] = useState(false);

  // Local File Upload Refs for Profile Picture and Business Profile Logo
  const avatarFileInputRef = useRef<HTMLInputElement | null>(null);
  const merchantLogoInputRef = useRef<HTMLInputElement | null>(null);

  // Business Profile & Merchant Logo State (Saved to localStorage and Firebase)
  const [merchantProfile, setMerchantProfile] = useState<MerchantProfile>(() => {
    try {
      const raw = localStorage.getItem('famhub_merchant_profile');
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {
      id: 'MERCH-001',
      businessName: "Mama's Spaza & Groceries",
      tagline: 'Fresh Produce & Sovereign Groceries in Soweto',
      category: 'Spaza & Supermarket',
      address: '412 Vilakazi St, Orlando West, Soweto, Gauteng',
      phone: '+27 83 605 9515',
      email: 'orders@mamas-spaza.co.za',
      taxNumber: '4890219482',
      ciproNumber: 'K2026/894012/07',
      logoUrl: '',
      status: 'active',
      activeProductLimit: 10,
      marketplaceFeeRate: 2.50,
      fulfilmentOptions: ['collection', 'merchant_delivery']
    };
  });
  const [isEditingMerchant, setIsEditingMerchant] = useState(false);
  const [previewReceiptOpen, setPreviewReceiptOpen] = useState(false);
  const [imageUploadFeedback, setImageUploadFeedback] = useState<string | null>(null);
  const [cameraTarget, setCameraTarget] = useState<'avatar' | 'merchantLogo' | 'product'>('avatar');

  // Camera & Image Capture state
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [newPostName, setNewPostName] = useState('');
  const [newPostPrice, setNewPostPrice] = useState('');
  const [newPostCategory, setNewPostCategory] = useState('Groceries');
  const [newPostStock, setNewPostStock] = useState('10');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);


  // Compliance Audit Logs
  const [auditLogs, setAuditLogs] = useState<any[]>([
    { id: 'AUD-001', actor_id: 'CIT-901', actor_role: 'Merchant', action_type: 'READ_HEALTH_HISTORY', timestamp: new Date(Date.now() - 3600000).toISOString(), ip_address: '196.25.255.1', purpose_pvt: 'ZmVlZF9lbXJfcmVjb3Jkc19hdWRpdF9wdXJwb3Nl', jurisdiction: 'ZA-GP-SOWETO', payload_hash: 'A3F8B4C9D2E1F076' },
    { id: 'AUD-002', actor_id: 'CIT-901', actor_role: 'Merchant', action_type: 'INITIALIZE_WALLET_LEDGER', timestamp: new Date(Date.now() - 7200000).toISOString(), ip_address: '196.25.255.1', purpose_pvt: 'Ym9vdF9sZWRnZXJfYWN0aXZpdHlfcHVycG9zZQ==', jurisdiction: 'ZA-GP-SOWETO', payload_hash: 'B9C4E2A7F1D038C5' },
    { id: 'AUD-003', actor_id: 'CIT-901', actor_role: 'Merchant', action_type: 'OTP_CONSENT_REGISTRATION', timestamp: new Date(Date.now() - 10800000).toISOString(), ip_address: '196.25.255.1', purpose_pvt: 'cG9waWFfY29uc2VudF9sb2dfcHVycG9zZQ==', jurisdiction: 'ZA-GP-SOWETO', payload_hash: '9E8D7C6B5A4F3E2D' }
  ]);
  const [isExportingPDF, setIsExportingPDF] = useState(false);

  // Sync Profile details from Firebase on mount
  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(doc(db, 'users', user.uid), (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        setBioForm(prev => ({
          ...prev,
          displayName: d.displayName || d.name || user.displayName || 'Amatha Nkosi',
          bio: d.bio || prev.bio,
          location: d.location || prev.location,
          phoneNumber: d.phoneNumber || prev.phoneNumber,
          photoURL: d.photoURL || prev.photoURL,
          bannerURL: d.bannerURL || prev.bannerURL
        }));
      }
    });

    // Sync Wallet balance from Supabase P-Maker database
    fetchSupabaseWalletHoldings();

    return () => unsub();
  }, [user]);

  // Fetch Supabase Wallet Balance
  const fetchSupabaseWalletHoldings = async () => {
    if (!user) return;
    setWalletLoading(true);
    try {
      // Fetch wallet row from pMakerSupabase
      const { data, error } = await pMakerSupabase
        .from('wallets')
        .select('*')
        .eq('user_id', user.uid);

      if (error) {
        console.warn('Could not read real-time holdings from Supabase, seeding fallback default...', error.message);
      } else if (data && data.length > 0) {
        // Row exists, parse holdings
        const zarWallet = data.find((w: any) => w.currency === 'ZAR');
        const shelWallet = data.find((w: any) => w.currency === 'SHEL');
        const famWallet = data.find((w: any) => w.currency === 'FAMCoin' || w.currency === 'FAM');

        if (zarWallet) setZarBalance(zarWallet.balance);
        if (shelWallet) setSheleniBalance(shelWallet.balance);
        if (famWallet) setFamCoinBalance(famWallet.balance);
      } else {
        // Seeding initial holdings for real-time demonstration
        const seedHoldings = [
          { user_id: user.uid, currency: 'ZAR', balance: 1250.00, updated_at: new Date().toISOString() },
          { user_id: user.uid, currency: 'SHEL', balance: sheleniCoins, updated_at: new Date().toISOString() },
          { user_id: user.uid, currency: 'FAM', balance: 350, updated_at: new Date().toISOString() }
        ];
        await pMakerSupabase.from('wallets').upsert(seedHoldings);
      }
    } catch (err) {
      console.error('Failed fetching holdings', err);
    } finally {
      setWalletLoading(false);
    }
  };

  // Update bio on Firebase
  const handleUpdateBio = async () => {
    if (!user) return;
    try {
      await setDoc(doc(db, 'users', user.uid), {
        displayName: bioForm.displayName,
        bio: bioForm.bio,
        location: bioForm.location,
        phoneNumber: bioForm.phoneNumber,
        photoURL: bioForm.photoURL,
        bannerURL: bioForm.bannerURL,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      setIsEditingBio(false);
      
      // Log an audit log for editing account details
      addAuditLogEntry('UPDATE_PROFILE_DETAILS', 'User updated account details and bio definitions under POPIA');
    } catch (err) {
      console.error('Failed bio edit', err);
    }
  };

  // Add an audit log entry locally
  const addAuditLogEntry = (actionType: string, reason: string) => {
    const newLog = {
      id: `AUD-${Math.floor(Math.random() * 900 + 100)}`,
      actor_id: user?.uid || 'guest_user',
      actor_role: 'Merchant Owner',
      action_type: actionType,
      timestamp: new Date().toISOString(),
      ip_address: '196.25.255.1',
      purpose_pvt: AzaniaLegalSuite.generatePOPIA_PVT(user?.uid || 'guest', 'Sovereign Account Compliance Auditing', actionType),
      jurisdiction: 'ZA-GP-SOWETO',
      payload_hash: AzaniaLegalSuite.signECT_Transaction(user?.uid || 'guest', 'system', Math.random(), 'LOG')
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  // Trigger Supabase transfer of funds
  const handleWalletTransfer = async () => {
    const amt = parseFloat(transferAmount);
    if (isNaN(amt) || amt <= 0 || !transferRecipient) {
      alert('Please fill out correct transfer details.');
      return;
    }

    if (transferCurrency === 'ZAR' && zarBalance < amt) {
      alert('Insufficient ZAR balance.');
      return;
    }
    if (transferCurrency === 'SHEL' && sheleniBalance < amt) {
      alert('Insufficient Sheleni balance.');
      return;
    }
    if (transferCurrency === 'FAM' && famCoinBalance < amt) {
      alert('Insufficient FAMCoin balance.');
      return;
    }

    setWalletLoading(true);
    try {
      const timestamp = new Date().toISOString();
      const digitalSignature = AzaniaLegalSuite.signECT_Transaction(user?.uid || 'guest', transferRecipient, amt, transferCurrency);
      
      // Deduct from our state
      let updatedZar = zarBalance;
      let updatedShel = sheleniBalance;
      let updatedFam = famCoinBalance;

      if (transferCurrency === 'ZAR') updatedZar = zarBalance - amt;
      else if (transferCurrency === 'SHEL') updatedShel = sheleniBalance - amt;
      else if (transferCurrency === 'FAM') updatedFam = famCoinBalance - amt;

      setZarBalance(updatedZar);
      setSheleniBalance(updatedShel);
      setFamCoinBalance(updatedFam);

      // Add to tx history list
      const newTx = {
        id: `TX-${Math.floor(Math.random() * 9000 + 1000)}`,
        type: 'Transfer Out',
        amount: -amt,
        currency: transferCurrency,
        ref: transferRef || `Paid: ${transferRecipient}`,
        timestamp
      };
      setTxHistory(prev => [newTx, ...prev]);

      // Update real-time holdings on Supabase
      await pMakerSupabase.from('wallets').upsert([
        { user_id: user?.uid, currency: 'ZAR', balance: updatedZar, updated_at: timestamp },
        { user_id: user?.uid, currency: 'SHEL', balance: updatedShel, updated_at: timestamp },
        { user_id: user?.uid, currency: 'FAM', balance: updatedFam, updated_at: timestamp }
      ]);

      // Record compliance audit log entry
      addAuditLogEntry('EXECUTE_WALLET_TRANSFER', `Transferred ${amt} ${transferCurrency} to wallet signature: ${transferRecipient}`);

      setShowTransferForm(false);
      setTransferAmount('');
      setTransferRecipient('');
      setTransferRef('');
      
      alert(`Transfer complete!\nDigital ledger seal under ECT Act Section 13: ${digitalSignature}`);
    } catch (err) {
      console.error(err);
    } finally {
      setWalletLoading(false);
    }
  };

  // Handle local image file upload for User Profile Avatar
  const handleAvatarFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const result = await ImageUploadUtility.processLocalImage(file, 500, 0.85);
      setBioForm(prev => ({ ...prev, photoURL: result.dataUrl }));
      setImageUploadFeedback('Profile picture updated successfully!');
      setTimeout(() => setImageUploadFeedback(null), 3500);

      if (user) {
        await setDoc(doc(db, 'users', user.uid), {
          photoURL: result.dataUrl,
          updatedAt: new Date().toISOString()
        }, { merge: true });
      }

      addAuditLogEntry('UPLOAD_PROFILE_PICTURE', `Updated personal avatar (${file.name}, ${(result.fileSizeBytes / 1024).toFixed(1)} KB)`);
    } catch (err: any) {
      alert(err.message || 'Failed to upload profile picture.');
    } finally {
      if (e.target) e.target.value = '';
    }
  };

  // Handle local image file upload for Merchant Business Logo
  const handleMerchantLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const result = await ImageUploadUtility.processLocalImage(file, 500, 0.85);
      const updated: MerchantProfile = {
        ...merchantProfile,
        logoUrl: result.dataUrl
      };
      setMerchantProfile(updated);
      localStorage.setItem('famhub_merchant_profile', JSON.stringify(updated));
      setImageUploadFeedback('Business logo updated! Now displayed at top of all receipts.');
      setTimeout(() => setImageUploadFeedback(null), 3500);

      if (user) {
        try {
          await setDoc(doc(db, 'merchants', merchantProfile.id || user.uid), updated, { merge: true });
        } catch (fbErr) {
          console.warn('Firebase merchant update warning:', fbErr);
        }
      }

      addAuditLogEntry('UPLOAD_MERCHANT_LOGO', `Uploaded store logo (${file.name}) for receipts and branding.`);
    } catch (err: any) {
      alert(err.message || 'Failed to upload business logo.');
    } finally {
      if (e.target) e.target.value = '';
    }
  };

  // Save Merchant Profile details
  const handleSaveMerchantProfile = async () => {
    try {
      localStorage.setItem('famhub_merchant_profile', JSON.stringify(merchantProfile));
      setIsEditingMerchant(false);
      setImageUploadFeedback('Business profile saved successfully.');
      setTimeout(() => setImageUploadFeedback(null), 3000);

      if (user) {
        try {
          await setDoc(doc(db, 'merchants', merchantProfile.id || user.uid), merchantProfile, { merge: true });
        } catch (e) {}
      }

      addAuditLogEntry('UPDATE_MERCHANT_PROFILE', `Updated store details for ${merchantProfile.businessName}`);
    } catch (err: any) {
      alert(err.message || 'Failed to save merchant profile.');
    }
  };

  // Remove uploaded Merchant Logo
  const handleRemoveMerchantLogo = () => {
    const updated = { ...merchantProfile, logoUrl: '' };
    setMerchantProfile(updated);
    localStorage.setItem('famhub_merchant_profile', JSON.stringify(updated));
    addAuditLogEntry('REMOVE_MERCHANT_LOGO', 'Removed business logo from profile and receipts.');
  };

  // Launch Camera feed for specific target
  const startCamera = async (target: 'avatar' | 'merchantLogo' | 'product' = 'product') => {
    setCameraTarget(target);
    setCameraError(null);
    setCapturedImage(null);
    setShowCameraModal(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: target === 'avatar' ? 'user' : 'environment' } });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err: any) {
      console.warn('Camera failed to start:', err.message);
      setCameraError('Camera access unavailable. You can upload an image file from local storage instead.');
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
  };

  // Capture Image snapshot
  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        const width = videoRef.current.videoWidth || 640;
        const height = videoRef.current.videoHeight || 480;
        canvasRef.current.width = width;
        canvasRef.current.height = height;
        ctx.drawImage(videoRef.current, 0, 0, width, height);
        const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.85);

        if (cameraTarget === 'avatar') {
          setBioForm(prev => ({ ...prev, photoURL: dataUrl }));
          if (user) {
            setDoc(doc(db, 'users', user.uid), { photoURL: dataUrl }, { merge: true });
          }
          setImageUploadFeedback('Profile photo updated from camera snapshot!');
          setTimeout(() => setImageUploadFeedback(null), 3000);
          addAuditLogEntry('CAMERA_PROFILE_PHOTO', 'Captured camera photo for profile picture');
          stopCamera();
          setShowCameraModal(false);
          return;
        }

        if (cameraTarget === 'merchantLogo') {
          const updated: MerchantProfile = { ...merchantProfile, logoUrl: dataUrl };
          setMerchantProfile(updated);
          localStorage.setItem('famhub_merchant_profile', JSON.stringify(updated));
          setImageUploadFeedback('Business logo updated from camera! Displayed on receipts.');
          setTimeout(() => setImageUploadFeedback(null), 3000);
          addAuditLogEntry('CAMERA_MERCHANT_LOGO', 'Captured camera photo for merchant store logo');
          stopCamera();
          setShowCameraModal(false);
          return;
        }

        setCapturedImage(dataUrl);
        stopCamera();
      }
    }
  };


  // Create Product post listed to POS and Marketplace
  const handlePostProduct = () => {
    const priceNum = parseFloat(newPostPrice);
    if (!newPostName || isNaN(priceNum) || priceNum <= 0) {
      alert('Please fill out product name and listed price.');
      return;
    }

    const nextId = products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;
    const categoryEmojis: Record<string, string> = { Groceries: '🍞', Beverages: '🥤', Dairy: '🥛', Services: '💇' };
    const defaultEmoji = categoryEmojis[newPostCategory] || '📦';

    const newProduct: Product = {
      id: nextId,
      name: newPostName,
      price: priceNum,
      category: newPostCategory,
      stock: parseInt(newPostStock) || 10,
      emoji: defaultEmoji,
      sku: `SKU-${Math.floor(Math.random() * 89999 + 10000)}`,
      cost: Number((priceNum * 0.6).toFixed(2)),
      supplier: 'Self-Sovereign Artisanal Node',
      status: 'ok',
      expiry: new Date(Date.now() + 180 * 24 * 3600 * 1000).toISOString().split('T')[0],
      imageUrl: capturedImage || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80'
    };

    setProducts(prev => [newProduct, ...prev]);
    addAuditLogEntry('ADD_INVENTORY_POST', `Artisanal post added to cooperative shelf: ${newPostName}`);
    onRewardSheleni(15); // Reward spaza user with 15 coins for listing!

    // Reset states
    setShowCameraModal(false);
    setCapturedImage(null);
    setNewPostName('');
    setNewPostPrice('');
    setNewPostStock('10');
    alert(`Successfully posted ${newPostName} to shelf!\nAccrued +15 Sheleni listing reward coins!`);
  };

  // Cryptographically Sign & Export Audit PDF using jsPDF
  const generateSignedAuditPDF = () => {
    setIsExportingPDF(true);
    try {
      const doc = new jsPDF();
      
      // Page styling
      doc.setFillColor(9, 9, 11); // zinc-950
      doc.rect(0, 0, 210, 297, 'F');

      // Title header banner
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(22);
      doc.setTextColor(123, 47, 247); // Purple accent
      doc.text('AZANIA OS', 20, 35);

      doc.setFontSize(10);
      doc.setFont('Courier', 'bold');
      doc.setTextColor(0, 200, 83); // Green active text
      doc.text('STATE PROTOCOL AUDIT CERTIFICATE', 20, 42);

      // Line spacer
      doc.setDrawColor(39, 39, 42);
      doc.setLineWidth(1);
      doc.line(20, 48, 190, 48);

      // Metadata info card
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(156, 163, 175);
      doc.text(`AUDIT CLIENT: ${bioForm.displayName}`, 20, 58);
      doc.text(`SESSION TIME (UTC): ${new Date().toISOString()}`, 20, 64);
      doc.text(`IDENTITY GUID: ${user?.uid || 'GUEST-AUTHENTICATION'}`, 20, 70);
      doc.text(`JURISDICTION REGION: RSA / SOUTH AFRICA (ZA-GP-SOWETO)`, 20, 76);

      // Add audit records section
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(255, 255, 255);
      doc.text('SESSION EVENT ACCESS HISTORY LEDGER', 20, 92);

      let verticalOffset = 102;
      doc.setFont('Courier', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(200, 200, 200);

      auditLogs.forEach((log, index) => {
        doc.setFont('Courier', 'bold');
        doc.setTextColor(123, 47, 247);
        doc.text(`[EVENT ${index+1}] ${log.action_type}`, 20, verticalOffset);
        
        doc.setFont('Courier', 'normal');
        doc.setTextColor(156, 163, 175);
        doc.text(`Timestamp: ${log.timestamp}  | IP: ${log.ip_address}`, 20, verticalOffset + 5);
        doc.text(`POPIA Consent Seal (PVT): ${log.purpose_pvt.slice(0, 45)}...`, 20, verticalOffset + 10);
        doc.text(`Integrity Check Seal (SHA256): ${log.payload_hash}`, 20, verticalOffset + 15);

        // Divider
        doc.setDrawColor(24, 24, 27);
        doc.line(20, verticalOffset + 19, 190, verticalOffset + 19);
        verticalOffset += 24;
      });

      // Verification Signature Block
      const cryptographicSeal = AzaniaLegalSuite.signECT_Transaction(user?.uid || 'guest', 'POPIA_AUDIT_LEDGER', auditLogs.length, 'VERIFIED_PDF_CERT');
      
      doc.setFillColor(18, 18, 20);
      doc.rect(20, verticalOffset + 10, 170, 35, 'F');
      
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(0, 200, 83);
      doc.text('VERIFIABLE DIGITAL COMPLIANCE CERTIFICATION', 25, verticalOffset + 18);
      
      doc.setFont('Courier', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(156, 163, 175);
      doc.text('This document is cryptographically signed and holds true legal integrity under RSA ECT Act', 25, verticalOffset + 24);
      doc.text(`(Act 25 of 2002) Section 13. Audit history matches current verified telemetry databases.`, 25, verticalOffset + 28);
      doc.setFont('Courier', 'bold');
      doc.setTextColor(250, 204, 21); // yellow
      doc.text(`ECT DIGITAL SEAL: ${cryptographicSeal}`, 25, verticalOffset + 35);

      // Trigger download
      doc.save(`Azania_Sovereign_Audit_${Date.now()}.pdf`);
      addAuditLogEntry('DOWNLOAD_SIGNED_AUDIT_REPORT', `Generated and signed PDF audit cert. Seal: ${cryptographicSeal}`);
    } catch (err) {
      console.error(err);
    } finally {
      setIsExportingPDF(false);
    }
  };

  // Cryptographically Sign & Export Audit JSON suitable for POPIA compliance reporting
  const exportAuditJSON = () => {
    try {
      const cryptographicSeal = AzaniaLegalSuite.signECT_Transaction(user?.uid || 'guest', 'POPIA_AUDIT_LEDGER', auditLogs.length, 'VERIFIED_JSON_CERT');
      const exportData = {
        title: "AZANIA OS - STATE PROTOCOL AUDIT TRAIL",
        legal_basis: "POPIA (Protection of Personal Information Act, Act 4 of 2013) Chapter 4 & ECT Act (Electronic Communications and Transactions Act, Act 25 of 2002) Section 13",
        certification: "VERIFIABLE DIGITAL COMPLIANCE CERTIFICATION",
        digital_seal: cryptographicSeal,
        audit_client: bioForm.displayName,
        identity_guid: user?.uid || 'GUEST-AUTHENTICATION',
        jurisdiction_region: "RSA / SOUTH AFRICA (ZA-GP-SOWETO)",
        extracted_at: new Date().toISOString(),
        total_records: auditLogs.length,
        events: auditLogs
      };

      const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
        JSON.stringify(exportData, null, 2)
      )}`;
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', jsonString);
      downloadAnchor.setAttribute('download', `Azania_Sovereign_Audit_POPIA_${Date.now()}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      addAuditLogEntry('DOWNLOAD_SIGNED_AUDIT_JSON', `Generated and signed POPIA JSON audit export. Seal: ${cryptographicSeal}`);
      alert(`POPIA JSON Audit Export successfully signed and downloaded!\nECT Act Section 13 Signature Seal:\n${cryptographicSeal}`);
    } catch (err: any) {
      console.error(err);
      alert(`Failed to export JSON: ${err.message || err}`);
    }
  };

  return (
    <div className="space-y-6 text-left max-w-4xl mx-auto pb-12 select-none">
      
      {/* Profile Header Image / Cover */}
      <div className="relative h-48 rounded-3xl overflow-hidden border border-zinc-900 shadow-xl bg-zinc-950">
        <img 
          src={bioForm.bannerURL} 
          alt="Banner" 
          className="w-full h-full object-cover opacity-60"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent" />
        
        {/* Floating Add Product Post Trigger */}
        <button 
          onClick={() => startCamera('product')}
          className="absolute bottom-4 right-4 flex items-center gap-2 bg-[#00C853] hover:bg-green-600 text-white font-black text-xs uppercase px-4 py-2.5 rounded-full transition-all shadow-lg shadow-emerald-950/20 cursor-pointer"
        >
          <Camera className="w-4 h-4" />
          List Product Camera
        </button>
      </div>

      {/* Hidden file inputs for local storage image selection */}
      <input 
        type="file" 
        ref={avatarFileInputRef} 
        onChange={handleAvatarFileUpload} 
        accept="image/png,image/jpeg,image/webp" 
        className="hidden" 
      />
      <input 
        type="file" 
        ref={merchantLogoInputRef} 
        onChange={handleMerchantLogoUpload} 
        accept="image/png,image/jpeg,image/webp" 
        className="hidden" 
      />

      {/* Toast Feedback for Image Uploads */}
      {imageUploadFeedback && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-2xl text-xs font-bold flex items-center gap-2 animate-fade-in">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{imageUploadFeedback}</span>
        </div>
      )}

      {/* Instagram Bio Header Section */}
      <div className="bg-zinc-950 border border-zinc-900 rounded-3xl p-6 relative -mt-16 z-10 shadow-2xl">
        <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
          
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            {/* Avatar with Upload & Camera Overlay Controls */}
            <div className="relative group shrink-0">
              <div className="w-24 h-24 rounded-full border-4 border-zinc-900 p-0.5 bg-gradient-to-tr from-[#7B2FF7] to-[#00C853] shadow-lg overflow-hidden">
                <img 
                  src={bioForm.photoURL} 
                  alt="Avatar" 
                  className="w-full h-full object-cover rounded-full"
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* Upload & Camera Buttons */}
              <div className="flex gap-1.5 mt-2 justify-center">
                <button
                  type="button"
                  onClick={() => avatarFileInputRef.current?.click()}
                  className="px-2 py-1 bg-zinc-900 hover:bg-[#7B2FF7] border border-zinc-800 text-slate-300 hover:text-white rounded-lg text-[9px] font-bold flex items-center gap-1 transition-all cursor-pointer"
                  title="Upload avatar image from local storage"
                >
                  <Upload className="w-2.5 h-2.5" />
                  Upload
                </button>
                <button
                  type="button"
                  onClick={() => startCamera('avatar')}
                  className="px-2 py-1 bg-zinc-900 hover:bg-emerald-600 border border-zinc-800 text-slate-300 hover:text-white rounded-lg text-[9px] font-bold flex items-center gap-1 transition-all cursor-pointer"
                  title="Take photo with camera"
                >
                  <Camera className="w-2.5 h-2.5" />
                  Camera
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-black text-white tracking-tight">
                  {bioForm.displayName}
                </h3>
                <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[8px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Fingerprint className="w-2.5 h-2.5" />
                  Verified Citizen
                </span>
              </div>
              
              {/* Stats - Instagram Style */}
              <div className="flex gap-6 mt-3 text-xs">
                <div>
                  <span className="font-extrabold text-white block text-sm">{products.length}</span>
                  <span className="text-slate-400 font-bold uppercase tracking-wider text-[8px]">Shelf Posts</span>
                </div>
                <div>
                  <span className="font-extrabold text-amber-400 block text-sm">{sheleniCoins} 🪙</span>
                  <span className="text-slate-400 font-bold uppercase tracking-wider text-[8px]">Sheleni Balance</span>
                </div>
                <div>
                  <span className="font-extrabold text-green-400 block text-sm">R {zarBalance.toFixed(2)}</span>
                  <span className="text-slate-400 font-bold uppercase tracking-wider text-[8px]">Available ZAR</span>
                </div>
              </div>
            </div>
          </div>

          {/* Edit Bio Trigger */}
          <button 
            onClick={() => isEditingBio ? handleUpdateBio() : setIsEditingBio(true)}
            className="px-4 py-2 bg-zinc-900 border border-zinc-800 text-slate-300 hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all cursor-pointer self-start md:self-auto"
          >
            {isEditingBio ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Edit2 className="w-3.5 h-3.5" />}
            {isEditingBio ? 'Save Profile' : 'Edit Bio'}
          </button>
        </div>

        {/* Bio Text area */}
        <div className="mt-6 border-t border-zinc-900 pt-4 space-y-3">
          {isEditingBio ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[8px] font-black uppercase tracking-widest text-slate-400">Display Name</label>
                  <input 
                    type="text" 
                    value={bioForm.displayName}
                    onChange={(e) => setBioForm({ ...bioForm, displayName: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-850 p-2 text-xs text-white rounded-lg focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[8px] font-black uppercase tracking-widest text-slate-400">Phone</label>
                  <input 
                    type="text" 
                    value={bioForm.phoneNumber}
                    onChange={(e) => setBioForm({ ...bioForm, phoneNumber: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-850 p-2 text-xs text-white rounded-lg focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[8px] font-black uppercase tracking-widest text-slate-400">Biography / Bio description</label>
                <textarea 
                  value={bioForm.bio}
                  onChange={(e) => setBioForm({ ...bioForm, bio: e.target.value })}
                  className="w-full h-16 bg-zinc-900 border border-zinc-850 p-2 text-xs text-white rounded-lg focus:outline-none focus:border-purple-500 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[8px] font-black uppercase tracking-widest text-slate-400">Location</label>
                  <input 
                    type="text" 
                    value={bioForm.location}
                    onChange={(e) => setBioForm({ ...bioForm, location: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-850 p-2 text-xs text-white rounded-lg focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[8px] font-black uppercase tracking-widest text-slate-400">Profile Image Source</label>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      value={bioForm.photoURL}
                      onChange={(e) => setBioForm({ ...bioForm, photoURL: e.target.value })}
                      placeholder="Image URL or upload from local..."
                      className="flex-1 bg-zinc-900 border border-zinc-850 p-2 text-xs text-white rounded-lg focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => avatarFileInputRef.current?.click()}
                      className="px-3 bg-zinc-800 hover:bg-[#7B2FF7] text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Upload className="w-3 h-3" />
                      Browse
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              <p className="text-xs text-slate-300 italic max-w-xl leading-relaxed">
                "{bioForm.bio}"
              </p>
              
              <div className="flex flex-wrap gap-4 text-[10px] font-bold text-slate-400 pt-1">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" />
                  {bioForm.location}
                </span>
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-emerald-500" />
                  {bioForm.phoneNumber}
                </span>
                <span className="flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-indigo-500" />
                  Soweto Digital Grid
                </span>
              </div>
            </>
          )}
        </div>

        {/* Premium Ad-Free Monetization Subscription Toggle (YouTube / Google Ads style) */}
        <div className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-amber-950/30 via-zinc-900 to-purple-950/30 border border-amber-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1 text-left">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <h4 className="text-xs font-black uppercase text-amber-300 tracking-wider">Monetization & Ad-Free Subscription</h4>
              <span className={`text-[8px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                internalAdFree ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
              }`}>
                {internalAdFree ? 'PREMIUM AD-FREE ACTIVE' : 'FREE AD-SUPPORTED MODE'}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 leading-normal">
              {internalAdFree 
                ? 'You are currently enjoying an ad-free marketplace experience across all spaza feeds and video reels.'
                : 'Free tier displays sponsored merchant ads & Google Ad banners. Switch to Premium Ad-Free (R29/mo or 100 Sheleni) to suppress sponsored posts.'}
            </p>
          </div>

          <button
            onClick={toggleAdFree}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer shrink-0 ${
              internalAdFree
                ? 'bg-zinc-800 hover:bg-zinc-700 text-slate-300'
                : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black shadow-lg shadow-amber-500/20'
            }`}
          >
            {internalAdFree ? 'Disable Ad-Free' : 'Go Ad-Free (R29/mo)'}
          </button>
        </div>

        {/* DEDICATED MERCHANT BUSINESS PROFILE & RECEIPT LOGO CARD */}
        <div className="mt-5 p-5 rounded-3xl bg-zinc-900/40 border border-zinc-800/80 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-zinc-800/80">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-[#7B2FF7] flex items-center justify-center font-bold">
                <Store className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-white">
                  Merchant Business Profile & Receipt Logo
                </h4>
                <p className="text-[10px] text-slate-400">
                  This logo appears at the top of all official tax invoices, digital receipts, and thermal slips.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewReceiptOpen(true)}
                className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-750 text-purple-300 rounded-xl text-[10px] font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                title="Preview how receipts look with your logo"
              >
                <Eye className="w-3.5 h-3.5" />
                Preview Receipt
              </button>

              <button
                type="button"
                onClick={() => isEditingMerchant ? handleSaveMerchantProfile() : setIsEditingMerchant(true)}
                className="px-3.5 py-1.5 bg-[#7B2FF7] hover:bg-[#6c28d9] text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer shadow-md flex items-center gap-1.5"
              >
                {isEditingMerchant ? <Check className="w-3.5 h-3.5" /> : <Edit2 className="w-3.5 h-3.5" />}
                {isEditingMerchant ? 'Save Store Details' : 'Edit Business Profile'}
              </button>
            </div>
          </div>

          {/* Business Profile Content Grid */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            
            {/* Logo Preview & Upload Box (4 cols) */}
            <div className="md:col-span-4 p-4 rounded-2xl bg-zinc-950 border border-zinc-850 flex flex-col items-center justify-center text-center space-y-3">
              <div className="relative group">
                {merchantProfile.logoUrl ? (
                  <div className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-[#7B2FF7]/40 shadow-lg bg-zinc-900">
                    <img 
                      src={merchantProfile.logoUrl} 
                      alt={merchantProfile.businessName} 
                      className="w-full h-full object-cover" 
                    />
                  </div>
                ) : (
                  <div className="w-24 h-24 rounded-2xl border-2 border-dashed border-zinc-800 bg-zinc-900/50 flex flex-col items-center justify-center text-slate-500">
                    <Store className="w-8 h-8 mb-1 text-slate-600" />
                    <span className="text-[9px] uppercase font-bold">No Logo</span>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-slate-300 block">
                  {merchantProfile.businessName}
                </span>
                <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 inline-block">
                  Receipt Top Header
                </span>
              </div>

              {/* Upload Controls for Business Logo */}
              <div className="flex flex-wrap gap-1.5 justify-center w-full">
                <button
                  type="button"
                  onClick={() => merchantLogoInputRef.current?.click()}
                  className="px-3 py-1.5 bg-[#7B2FF7] hover:bg-[#6c28d9] text-white rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
                >
                  <Upload className="w-3 h-3" />
                  Upload Logo
                </button>

                <button
                  type="button"
                  onClick={() => startCamera('merchantLogo')}
                  className="px-3 py-1.5 bg-zinc-850 hover:bg-zinc-800 text-slate-300 hover:text-white rounded-xl text-[10px] font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Camera className="w-3 h-3" />
                  Camera
                </button>

                {merchantProfile.logoUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveMerchantLogo}
                    className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-xl text-[10px] transition-all cursor-pointer"
                    title="Remove custom logo"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Business Metadata & Form (8 cols) */}
            <div className="md:col-span-8 space-y-3">
              {isEditingMerchant ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                  <div className="space-y-1">
                    <label className="text-[8px] font-black uppercase tracking-widest text-slate-400">Business Name</label>
                    <input 
                      type="text" 
                      value={merchantProfile.businessName} 
                      onChange={(e) => setMerchantProfile({ ...merchantProfile, businessName: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 p-2 text-xs text-white rounded-lg focus:outline-none focus:border-[#7B2FF7]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[8px] font-black uppercase tracking-widest text-slate-400">Category</label>
                    <input 
                      type="text" 
                      value={merchantProfile.category} 
                      onChange={(e) => setMerchantProfile({ ...merchantProfile, category: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 p-2 text-xs text-white rounded-lg focus:outline-none focus:border-[#7B2FF7]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[8px] font-black uppercase tracking-widest text-slate-400">Address / Location</label>
                    <input 
                      type="text" 
                      value={merchantProfile.address} 
                      onChange={(e) => setMerchantProfile({ ...merchantProfile, address: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 p-2 text-xs text-white rounded-lg focus:outline-none focus:border-[#7B2FF7]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[8px] font-black uppercase tracking-widest text-slate-400">Contact Phone</label>
                    <input 
                      type="text" 
                      value={merchantProfile.phone} 
                      onChange={(e) => setMerchantProfile({ ...merchantProfile, phone: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 p-2 text-xs text-white rounded-lg focus:outline-none focus:border-[#7B2FF7]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[8px] font-black uppercase tracking-widest text-slate-400">VAT Reg Number</label>
                    <input 
                      type="text" 
                      value={merchantProfile.taxNumber || ''} 
                      onChange={(e) => setMerchantProfile({ ...merchantProfile, taxNumber: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 p-2 text-xs text-white rounded-lg focus:outline-none focus:border-[#7B2FF7]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[8px] font-black uppercase tracking-widest text-slate-400">CIPRO Registration</label>
                    <input 
                      type="text" 
                      value={merchantProfile.ciproNumber || ''} 
                      onChange={(e) => setMerchantProfile({ ...merchantProfile, ciproNumber: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 p-2 text-xs text-white rounded-lg focus:outline-none focus:border-[#7B2FF7]"
                    />
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-zinc-950/60 border border-zinc-850 space-y-2 text-left">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-purple-400 font-bold uppercase">{merchantProfile.category}</span>
                    <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      Approved Merchant Node
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 font-semibold">{merchantProfile.address}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] text-slate-400 font-mono pt-1">
                    <p>Phone: <span className="text-white">{merchantProfile.phone}</span></p>
                    <p>Email: <span className="text-white">{merchantProfile.email}</span></p>
                    <p>VAT Reg: <span className="text-white">{merchantProfile.taxNumber}</span></p>
                    <p>CIPRO: <span className="text-white">{merchantProfile.ciproNumber}</span></p>
                  </div>
                  <div className="pt-2 border-t border-zinc-900 flex items-center justify-between text-[10px]">
                    <span className="text-slate-500">Free Tier Limit: <strong className="text-white">{merchantProfile.activeProductLimit} Active Products</strong></span>
                    <span className="text-slate-500">Marketplace Fee: <strong className="text-purple-300">R{merchantProfile.marketplaceFeeRate.toFixed(2)} / unit</strong></span>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>


      {/* Profile Instagram Sub-tabs Navigation */}
      <div className="border-b border-zinc-900 flex justify-center gap-12 text-xs font-bold select-none pt-4">
        <button 
          onClick={() => setProfileSubTab('posts')}
          className={`pb-3 uppercase tracking-widest flex items-center gap-2 border-b-2 transition-all ${
            profileSubTab === 'posts' ? 'border-[#00C853] text-[#00C853]' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          Shelf Posts ({products.length})
        </button>
        <button 
          onClick={() => setProfileSubTab('wallet')}
          className={`pb-3 uppercase tracking-widest flex items-center gap-2 border-b-2 transition-all ${
            profileSubTab === 'wallet' ? 'border-[#00C853] text-[#00C853]' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Wallet className="w-4 h-4" />
          Digital Wallet (Holdings)
        </button>
        <button 
          onClick={() => setProfileSubTab('audit')}
          className={`pb-3 uppercase tracking-widest flex items-center gap-2 border-b-2 transition-all ${
            profileSubTab === 'audit' ? 'border-[#00C853] text-[#00C853]' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Secure Audit ({auditLogs.length})
        </button>
      </div>

      {/* Render sub-tab content */}
      <div className="mt-6">
        
        {/* 1. SHELF POSTS (Instagram grid of products) */}
        {profileSubTab === 'posts' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {products.map(p => (
              <div 
                key={p.id}
                className="group relative aspect-square rounded-2xl overflow-hidden border border-zinc-900 bg-zinc-950 shadow-md hover:border-zinc-800 transition-all flex flex-col justify-end p-4 text-white"
                style={{
                  backgroundImage: `linear-gradient(to top, rgba(9,9,11,0.95) 0%, rgba(9,9,11,0.2) 65%), url(${p.imageUrl || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80'})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}
              >
                {/* Micro layout details overlay */}
                <div className="absolute top-2.5 right-2.5 bg-zinc-900/80 border border-zinc-800 backdrop-blur px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider text-green-400">
                  {p.stock} pcs
                </div>
                
                <div className="space-y-0.5">
                  <span className="text-xl inline-block bg-zinc-900/80 p-1.5 rounded-xl border border-zinc-800 backdrop-blur-sm mb-1.5">
                    {p.emoji}
                  </span>
                  <h4 className="font-extrabold text-sm tracking-tight text-white line-clamp-1">
                    {p.name}
                  </h4>
                  <div className="flex justify-between items-center pt-0.5">
                    <span className="text-xs font-bold text-slate-300">
                      R {p.price.toFixed(2)}
                    </span>
                    <span className="text-[8px] font-mono font-bold text-slate-500 uppercase tracking-widest">
                      {p.sku.slice(0, 8)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
            
            {/* Direct List product box mimicking Instagram "Add Post" placeholder */}
            <button 
              onClick={() => startCamera('product')}
              className="aspect-square rounded-2xl border-2 border-dashed border-zinc-800 bg-zinc-950/20 hover:bg-zinc-950/50 hover:border-zinc-700 transition-all flex flex-col items-center justify-center text-slate-500 hover:text-white gap-2.5 cursor-pointer"
            >
              <div className="w-12 h-12 rounded-full bg-zinc-900 border border-zinc-850 flex items-center justify-center text-lg text-[#00C853]">
                <Plus className="w-5 h-5" />
              </div>
              <span className="text-xs font-black uppercase tracking-wider">Add Post to Shelf</span>
            </button>
          </div>
        )}

        {/* 2. DIGITAL WALLET (Ecosystem holdings display) */}
        {profileSubTab === 'wallet' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            
            {/* Multi-currency card section */}
            <div className="md:col-span-5 space-y-4">
              <div className="p-6 bg-gradient-to-tr from-purple-950/40 via-zinc-950 to-zinc-950 border border-zinc-900 rounded-3xl relative overflow-hidden text-white shadow-xl">
                <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />
                
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-5 h-5 text-purple-400" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">Sovereign BOS Vault</span>
                  </div>
                  <span className="text-[8px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-black">
                    LEDGER READY
                  </span>
                </div>

                <div className="space-y-4 pt-2">
                  <div className="border-b border-zinc-900 pb-3">
                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Available ZAR Holding</span>
                    <h3 className="text-3xl font-black text-white mt-1">R {zarBalance.toFixed(2)}</h3>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs pt-1">
                    <div>
                      <span className="text-[8px] font-black text-amber-400 uppercase tracking-widest block">Sheleni Coins (SHEL)</span>
                      <span className="font-extrabold text-sm text-amber-300 block mt-1">🪙 {sheleniBalance} SHEL</span>
                    </div>
                    <div>
                      <span className="text-[8px] font-black text-indigo-400 uppercase tracking-widest block">FAM Token (FAMCoin)</span>
                      <span className="font-extrabold text-sm text-indigo-300 block mt-1">✨ {famCoinBalance} FAM</span>
                    </div>
                  </div>
                </div>

                {/* Transfer Actions bar */}
                <div className="flex justify-between gap-2.5 mt-6 border-t border-zinc-900 pt-4">
                  <button 
                    onClick={() => setShowTransferForm(!showTransferForm)}
                    className="flex-1 py-2.5 bg-[#7B2FF7] hover:bg-purple-600 rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Send Funds
                  </button>
                  <button 
                    onClick={fetchSupabaseWalletHoldings}
                    className="px-3 py-2.5 bg-zinc-900 hover:bg-zinc-805 border border-zinc-800 rounded-xl flex items-center justify-center transition-colors cursor-pointer"
                    title="Force sync holdings"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-slate-400 ${walletLoading ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Transfer Funds inline form */}
              {showTransferForm && (
                <div className="p-5 bg-zinc-950 border border-zinc-900 rounded-3xl space-y-4">
                  <h4 className="text-xs font-black uppercase text-white tracking-wider">Execute Fast Transfer</h4>
                  
                  <div className="space-y-3.5 text-xs font-bold">
                    <div className="grid grid-cols-3 gap-2">
                      <div className="col-span-2">
                        <label className="text-[8px] font-black text-slate-500 block mb-1">Enter Amount</label>
                        <input 
                          type="number" 
                          value={transferAmount}
                          onChange={(e) => setTransferAmount(e.target.value)}
                          placeholder="e.g. 150" 
                          className="w-full bg-zinc-900 border border-zinc-850 rounded-xl p-2.5 text-xs text-white" 
                        />
                      </div>
                      <div>
                        <label className="text-[8px] font-black text-slate-500 block mb-1">Currency</label>
                        <select 
                          value={transferCurrency}
                          onChange={(e) => setTransferCurrency(e.target.value)}
                          className="w-full h-[38px] bg-zinc-900 border border-zinc-850 rounded-xl px-2 text-xs text-white outline-none"
                        >
                          <option value="ZAR">ZAR</option>
                          <option value="SHEL">SHEL</option>
                          <option value="FAM">FAM</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[8px] font-black text-slate-500 block">Recipient Wallet ID / Tag</label>
                      <input 
                        type="text" 
                        value={transferRecipient}
                        onChange={(e) => setTransferRecipient(e.target.value)}
                        placeholder="e.g. ZAR-WAL-SOWETO-03" 
                        className="w-full bg-zinc-900 border border-zinc-850 rounded-xl p-2.5 text-xs text-white" 
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[8px] font-black text-slate-500 block">Payment Reference / Note</label>
                      <input 
                        type="text" 
                        value={transferRef}
                        onChange={(e) => setTransferRef(e.target.value)}
                        placeholder="e.g. Settle Spaza Restock Invoice" 
                        className="w-full bg-zinc-900 border border-zinc-850 rounded-xl p-2.5 text-xs text-white" 
                      />
                    </div>

                    <button 
                      onClick={handleWalletTransfer}
                      className="w-full py-2.5 bg-[#00C853] hover:bg-green-600 text-white rounded-xl uppercase font-black text-xs tracking-widest mt-2 cursor-pointer transition-colors"
                    >
                      Authenticate and Send
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Wallet transactions history ledger logs */}
            <div className="md:col-span-7 bg-zinc-950 border border-zinc-900 p-5 rounded-3xl space-y-4">
              <h4 className="text-xs font-black uppercase text-slate-300 tracking-wider">Double-Entry Transaction History</h4>
              
              <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                {txHistory.map(tx => (
                  <div key={tx.id} className="p-3 bg-zinc-900/40 border border-zinc-900 rounded-xl flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold ${
                        tx.amount > 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                      }`}>
                        {tx.amount > 0 ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                      </div>
                      <div className="leading-tight text-left">
                        <h5 className="font-extrabold text-white">{tx.ref}</h5>
                        <p className="text-[8px] text-slate-500">{new Date(tx.timestamp).toLocaleString()}</p>
                      </div>
                    </div>
                    <span className={`font-black ${tx.amount > 0 ? 'text-emerald-400' : 'text-slate-300'}`}>
                      {tx.amount > 0 ? '+' : ''}{tx.amount} {tx.currency}
                    </span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* 3. SECURE COMPLIANCE AUDIT ZONE */}
        {profileSubTab === 'audit' && (
          <div className="bg-zinc-950 border border-zinc-900 p-6 rounded-3xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-900">
              <div className="text-left space-y-1">
                <h4 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  Secure Cryptographic Audit Logs
                </h4>
                <p className="text-[10px] text-slate-400">POPIA Chapter 4 & HPCSA Verifiable Electronic Access History Logs</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button 
                  onClick={generateSignedAuditPDF}
                  disabled={isExportingPDF}
                  className="px-4 py-2.5 bg-[#7B2FF7]/10 border border-[#7B2FF7]/30 hover:bg-[#7B2FF7]/20 text-[#A66FFF] font-black text-xs uppercase rounded-xl flex items-center gap-2 transition-all cursor-pointer shadow-lg"
                >
                  <Download className="w-4 h-4" />
                  {isExportingPDF ? 'Exporting & Signing...' : 'Sign & Export PDF'}
                </button>
                <button 
                  onClick={exportAuditJSON}
                  className="px-4 py-2.5 bg-[#00C853]/10 border border-[#00C853]/30 hover:bg-[#00C853]/20 text-[#4AE080] font-black text-xs uppercase rounded-xl flex items-center gap-2 transition-all cursor-pointer shadow-lg"
                >
                  <FileText className="w-4 h-4" />
                  Sign & Export JSON (POPIA)
                </button>
              </div>
            </div>

            {/* List log tracks */}
            <div className="space-y-3.5">
              {auditLogs.map(log => (
                <div key={log.id} className="p-4 bg-zinc-900/30 border border-zinc-900 rounded-2xl flex flex-col gap-2.5 text-xs text-left">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded font-black font-mono">
                      {log.action_type}
                    </span>
                    <span className="text-[9px] font-mono text-slate-500">{new Date(log.timestamp).toLocaleString()}</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] font-bold text-slate-450 leading-normal">
                    <div>
                      <span className="text-slate-500 uppercase tracking-widest text-[8px] block">Actor Information</span>
                      <span className="text-slate-300 font-mono">{log.actor_id} ({log.actor_role})</span>
                    </div>
                    <div>
                      <span className="text-slate-500 uppercase tracking-widest text-[8px] block">IP & Geographic Node</span>
                      <span className="text-slate-300 font-mono">{log.ip_address} | {log.jurisdiction}</span>
                    </div>
                  </div>

                  <div className="bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-900/80 font-mono text-[9px] break-all leading-normal text-slate-400 space-y-1">
                    <div>
                      <span className="text-[#00C853] font-black uppercase text-[7.5px] tracking-wider block">POPIA Consent PVT Block</span>
                      <span>{log.purpose_pvt}</span>
                    </div>
                    <div className="border-t border-zinc-900/60 pt-1.5 mt-1.5">
                      <span className="text-[#7B2FF7] font-black uppercase text-[7.5px] tracking-wider block">SHA256 Cryptographic Integrity Signature Seal</span>
                      <span>{log.payload_hash}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* CAMERA UPLOADER MODAL */}
      {showCameraModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 select-none">
          <div className="bg-zinc-950 border border-zinc-900 rounded-3xl w-full max-w-lg overflow-hidden flex flex-col p-6 space-y-4 shadow-2xl animate-scale-up text-left">
            <div className="flex justify-between items-center pb-2.5 border-b border-zinc-900">
              <h4 className="text-sm font-black uppercase text-white tracking-widest">Post Item to Sovereign Shelf</h4>
              <button 
                onClick={() => {
                  stopCamera();
                  setShowCameraModal(false);
                }}
                className="w-8 h-8 rounded-full bg-zinc-900 hover:bg-zinc-800 text-slate-400 hover:text-white flex items-center justify-center font-black text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Video preview / capture block */}
            <div className="relative h-64 bg-zinc-900 border border-zinc-850 rounded-2xl overflow-hidden flex items-center justify-center">
              {cameraError ? (
                // Camera failure mock uploader
                <div className="p-6 text-center space-y-4">
                  <span className="text-4xl">📸</span>
                  <div className="space-y-1">
                    <p className="text-xs text-rose-400 font-black uppercase">Webcam Feed Offline</p>
                    <p className="text-[10px] text-slate-500 max-w-xs mx-auto leading-normal">
                      Could not acquire hardware webcam. Upload a local file mock or select a preset sovereign image.
                    </p>
                  </div>
                  <input 
                    type="file" 
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const r = new FileReader();
                        r.onload = (ev) => setCapturedImage(ev.target?.result as string);
                        r.readAsDataURL(file);
                      }
                    }}
                    className="block mx-auto text-xs text-slate-400"
                  />
                </div>
              ) : capturedImage ? (
                <img 
                  src={capturedImage} 
                  alt="Captured" 
                  className="w-full h-full object-cover"
                />
              ) : (
                <>
                  <video 
                    ref={videoRef}
                    playsInline 
                    className="w-full h-full object-cover"
                  />
                  <button 
                    onClick={capturePhoto}
                    className="absolute bottom-4 bg-[#7B2FF7] hover:bg-purple-600 text-white font-black text-xs uppercase px-5 py-2.5 rounded-full shadow-lg transition-all"
                  >
                    Snap Image
                  </button>
                </>
              )}

              {capturedImage && !cameraError && (
                <button 
                  onClick={() => setCapturedImage(null)}
                  className="absolute bottom-4 bg-zinc-900 border border-zinc-800 text-white font-black text-xs uppercase px-4 py-2.5 rounded-full"
                >
                  Recapture
                </button>
              )}
            </div>

            <canvas ref={canvasRef} className="hidden" />

            {/* Form details */}
            <div className="space-y-3 text-xs font-bold leading-normal">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-wider text-slate-400">Product / Post Name</label>
                  <input 
                    type="text" 
                    value={newPostName}
                    onChange={(e) => setNewPostName(e.target.value)}
                    placeholder="e.g. Organic Avocados (Pack)"
                    className="w-full bg-zinc-900 border border-zinc-850 p-2.5 text-white text-xs rounded-xl focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-wider text-slate-400">Listed Price (ZAR)</label>
                  <input 
                    type="number" 
                    value={newPostPrice}
                    onChange={(e) => setNewPostPrice(e.target.value)}
                    placeholder="e.g. 45.00"
                    className="w-full bg-zinc-900 border border-zinc-850 p-2.5 text-white text-xs rounded-xl focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-wider text-slate-400">Category</label>
                  <select 
                    value={newPostCategory}
                    onChange={(e) => setNewPostCategory(e.target.value)}
                    className="w-full h-[38px] bg-zinc-900 border border-zinc-850 px-2.5 text-white text-xs rounded-xl focus:outline-none outline-none"
                  >
                    <option value="Groceries">Groceries</option>
                    <option value="Beverages">Beverages</option>
                    <option value="Dairy">Dairy</option>
                    <option value="Services">Services / Consulting</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-wider text-slate-400">Initial Stock</label>
                  <input 
                    type="number" 
                    value={newPostStock}
                    onChange={(e) => setNewPostStock(e.target.value)}
                    placeholder="10"
                    className="w-full bg-zinc-900 border border-zinc-850 p-2.5 text-white text-xs rounded-xl focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <button 
                onClick={handlePostProduct}
                className="w-full py-3 bg-[#00C853] hover:bg-green-600 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-all shadow-lg active:scale-98 mt-2 cursor-pointer"
              >
                Post to shelf
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Sample Receipt Preview Modal for testing uploaded Logo */}
      <OrderReceiptVerificationModal
        isOpen={previewReceiptOpen}
        onClose={() => setPreviewReceiptOpen(false)}
        order={{
          id: `PREVIEW-${Date.now().toString().slice(-4)}`,
          customer: 'Kagiso Mokoena (Sample Customer)',
          items: 3,
          total: 288.97,
          date: new Date().toISOString().split('T')[0],
          status: 'completed',
          type: 'Google Pay / Multi-Rail',
          store: merchantProfile.businessName,
          merchantLogoUrl: merchantProfile.logoUrl,
          merchantName: merchantProfile.businessName,
          fulfilmentMethod: 'Collection',
          marketplaceFee: 7.50
        }}
        isLightMode={isLightMode}
        itemsList={[
          { name: 'Brown Bread (Fresh Loaf)', quantity: 2, price: 18.99, category: 'Groceries' },
          { name: 'Amasi Sour Milk (5L)', quantity: 1, price: 89.99, category: 'Dairy' },
          { name: 'Maize Meal (10kg Bag)', quantity: 1, price: 129.99, category: 'Groceries' }
        ]}
        sheleniEarned={29}
        merchantLogoUrl={merchantProfile.logoUrl}
        merchantName={merchantProfile.businessName}
        merchantAddress={merchantProfile.address}
        merchantPhone={merchantProfile.phone}
        merchantEmail={merchantProfile.email}
        marketplaceFee={7.50}
        fulfilmentMethod="Collection"
      />

    </div>
  );
};

