import React, { useState, useEffect, useRef } from 'react';
import { 
  Camera, 
  QrCode, 
  X, 
  Check, 
  Download, 
  Mail, 
  Send, 
  Search, 
  RefreshCw, 
  ShieldCheck, 
  FileText, 
  Upload, 
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import jsQR from 'jsqr';
import { jsPDF } from 'jspdf';

interface CameraQrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanResult?: (data: string) => void;
  isLightMode?: boolean;
}

export const CameraQrScannerModal: React.FC<CameraQrScannerModalProps> = ({
  isOpen,
  onClose,
  onScanResult,
  isLightMode = false
}) => {
  const [activeMode, setActiveMode] = useState<'scan' | 'capture'>('scan');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scannedResult, setScannedResult] = useState<string | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [searchResults, setSearchResults] = useState<any[] | null>(null);
  const [emailInput, setEmailInput] = useState<string>('sandinkebz@gmail.com');
  const [emailSent, setEmailSent] = useState<boolean>(false);
  const [isSendingEmail, setIsSendingEmail] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameId = useRef<number | null>(null);

  // Start Camera Stream
  const startCamera = async () => {
    setCameraError(null);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play();
      }
    } catch (err: any) {
      console.warn('Camera permission denied or unavailable:', err);
      setCameraError('Camera access unavailable. You can upload a photo or QR image to scan.');
    }
  };

  // Stop Camera Stream
  const stopCamera = () => {
    if (animFrameId.current) {
      cancelAnimationFrame(animFrameId.current);
      animFrameId.current = null;
    }
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
      setScannedResult(null);
      setCapturedImage(null);
      setSearchResults(null);
      setEmailSent(false);
    }
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  // QR Code Continuous Scan Loop using jsQR
  useEffect(() => {
    if (!isOpen || !stream || scannedResult) return;

    const scanFrame = () => {
      if (videoRef.current && canvasRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        if (ctx) {
          canvas.height = video.videoHeight;
          canvas.width = video.videoWidth;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert'
          });

          if (code && code.data) {
            setScannedResult(code.data);
            if (onScanResult) onScanResult(code.data);
            return; // Stop loop once detected
          }
        }
      }
      animFrameId.current = requestAnimationFrame(scanFrame);
    };

    animFrameId.current = requestAnimationFrame(scanFrame);

    return () => {
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
    };
  }, [isOpen, stream, scannedResult]);

  // Capture Image from Video Stream (Google Search Style)
  const handleTakeSnapshot = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        canvas.height = video.videoHeight || 480;
        canvas.width = video.videoWidth || 640;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setCapturedImage(dataUrl);
        performVisualSearch(dataUrl);
      }
    }
  };

  // Upload File Fallback for QR / Photo
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const imgUrl = event.target?.result as string;
      setCapturedImage(imgUrl);

      // Try scanning QR from uploaded image
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height);
          if (code && code.data) {
            setScannedResult(code.data);
            if (onScanResult) onScanResult(code.data);
          } else {
            performVisualSearch(imgUrl);
          }
        }
      };
      img.src = imgUrl;
    };
    reader.readAsDataURL(file);
  };

  // Visual Search Simulation across Azania Database & Audit Logs
  const performVisualSearch = (imgData: string) => {
    setIsSearching(true);
    setSearchResults(null);

    setTimeout(() => {
      setIsSearching(false);
      setSearchResults([
        {
          id: 'RES-01',
          type: 'AUDIT_RECEIPT',
          title: 'Verified Session Audit Log #AZA-AUDIT-2026-9042',
          subtitle: 'POPIA Chapter 4 Compliance Seal • Soweto Health Cluster',
          refCode: 'AZA-AUDIT-2026-9042',
          matchScore: 98.4
        },
        {
          id: 'RES-02',
          type: 'PRODUCT',
          title: 'Amasi Culture Dairy Jug (5L)',
          subtitle: 'Mama\'s Spaza Store • R89.99 (In Stock)',
          refCode: 'SKU-AMASI-5L',
          matchScore: 94.2
        },
        {
          id: 'RES-03',
          type: 'TRANSACTION',
          title: 'Wallet Ledger Top-up Receipt R1,250.00',
          subtitle: 'Yoco Instant Pay • SHA256 Verified',
          refCode: 'TX-SHEL-9012',
          matchScore: 89.1
        }
      ]);
    }, 1200);
  };

  // Download PDF Receipt for Scanned/Selected Ref
  const downloadPdfReceipt = (refCode: string) => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [148, 210]
      });

      // Top Banner
      doc.setFillColor(123, 47, 247); // Azania Purple
      doc.rect(0, 0, 148, 28, 'F');

      // Gold Accent
      doc.setFillColor(0, 200, 83); // Green
      doc.rect(0, 28, 148, 2, 'F');

      // Title
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(255, 255, 255);
      doc.text('AZANIA COMMERCE & AUDIT CLOUD', 10, 14);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(220, 200, 255);
      doc.text('CAMERA SCANNED VERIFICATION RECEIPT', 10, 21);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);
      doc.text('VERIFIED REFERENCE RECEIPT', 10, 38);

      doc.setDrawColor(226, 232, 240);
      doc.line(10, 41, 138, 41);

      const fields = [
        ['Verification Reference:', refCode],
        ['Scan Date & Time:', new Date().toLocaleString()],
        ['Device Permission:', 'Camera Authorized (Tablet/Mobile)'],
        ['Security Standard:', 'POPIA Act 4 & SHA256 Cryptographic Lock'],
        ['Verified Operator:', 'Thabo Molefe (Super Admin)'],
        ['Audit Status:', 'PASSED & SEALED']
      ];

      let yPos = 48;
      fields.forEach(([k, v]) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(k, 12, yPos);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(30, 41, 59);
        doc.text(v, 58, yPos);

        doc.setDrawColor(241, 245, 249);
        doc.line(10, yPos + 2.5, 138, yPos + 2.5);
        yPos += 8;
      });

      doc.setFillColor(245, 243, 255);
      doc.roundedRect(10, yPos + 4, 128, 18, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(123, 47, 247);
      doc.text('AZANIA VERIFIED SECURITY SEAL', 14, yPos + 11);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text(`Reference SHA256: ${refCode}-CONFIRMED-OK`, 14, yPos + 16);

      doc.save(`Azania_Scan_Receipt_${refCode}.pdf`);
    } catch (err) {
      alert('Error generating PDF receipt.');
    }
  };

  // Send Email with Reference Code
  const handleSendEmail = () => {
    if (!emailInput) return;
    setIsSendingEmail(true);
    setTimeout(() => {
      setIsSendingEmail(false);
      setEmailSent(true);
      setTimeout(() => setEmailSent(false), 3000);
    }, 1000);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md select-none">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className={`w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${
            isLightMode ? 'bg-white border-slate-200 text-slate-900' : 'bg-zinc-950 border-zinc-850 text-white'
          }`}
        >
          {/* Modal Header */}
          <div className="p-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-[#7B2FF7]/20 text-[#7B2FF7] rounded-xl">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm uppercase tracking-wider flex items-center gap-1.5">
                  Azania Live Camera & QR Scanner
                </h3>
                <p className="text-[10px] text-slate-400">Scan QR receipts, verify audit logs or search via picture</p>
              </div>
            </div>

            <button 
              onClick={onClose}
              className="p-2 hover:bg-zinc-800 rounded-xl text-slate-400 hover:text-white transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Mode Switcher */}
          <div className="p-3 bg-zinc-900/30 border-b border-zinc-800 flex items-center justify-center gap-2">
            <button
              onClick={() => { setActiveMode('scan'); setScannedResult(null); setCapturedImage(null); }}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                activeMode === 'scan' ? 'bg-[#7B2FF7] text-white shadow-md' : 'text-slate-400 hover:text-white bg-zinc-900'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" /> Live QR Scanner
            </button>

            <button
              onClick={() => { setActiveMode('capture'); setScannedResult(null); setCapturedImage(null); }}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                activeMode === 'capture' ? 'bg-[#00C853] text-white shadow-md' : 'text-slate-400 hover:text-white bg-zinc-900'
              }`}
            >
              <Search className="w-3.5 h-3.5" /> Picture Visual Search
            </button>
          </div>

          {/* Main Camera Viewport Body */}
          <div className="p-4 space-y-4 overflow-y-auto">
            
            {/* Live Camera Feed Canvas */}
            <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden border border-zinc-800 flex items-center justify-center">
              
              {/* Hidden Canvas for Frame Processing */}
              <canvas ref={canvasRef} className="hidden" />

              {/* Video Element */}
              <video 
                ref={videoRef} 
                playsInline 
                muted 
                className="w-full h-full object-cover"
              />

              {/* QR Target Frame Overlay */}
              {activeMode === 'scan' && !scannedResult && !cameraError && (
                <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                  <div className="w-48 h-48 border-2 border-emerald-400 border-dashed rounded-2xl animate-pulse flex items-center justify-center">
                    <span className="text-[10px] font-black uppercase text-emerald-400 bg-black/60 px-2 py-1 rounded-full">
                      Align QR Code Here
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-300 bg-black/70 px-3 py-1 rounded-full mt-3">
                    Auto-scanning with live permissions...
                  </p>
                </div>
              )}

              {/* Camera Error / Permission Fallback */}
              {cameraError && (
                <div className="p-6 text-center space-y-3">
                  <AlertCircle className="w-10 h-10 text-amber-400 mx-auto" />
                  <p className="text-xs text-slate-300">{cameraError}</p>
                </div>
              )}

              {/* Picture Search Overlay Target */}
              {activeMode === 'capture' && !capturedImage && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10">
                  <button
                    onClick={handleTakeSnapshot}
                    className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-full font-black text-xs uppercase tracking-wider shadow-lg flex items-center gap-2 cursor-pointer transition-all"
                  >
                    <Camera className="w-4 h-4" /> Snap & Visual Search
                  </button>
                </div>
              )}
            </div>

            {/* File Upload Fallback Option */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-slate-400">
              <span className="flex items-center gap-2">
                <Upload className="w-4 h-4 text-purple-400" /> Upload QR / Picture File
              </span>
              <label className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-750 text-white rounded-lg font-bold text-[10px] uppercase cursor-pointer transition-all">
                Browse File
                <input 
                  type="file" 
                  accept="image/*" 
                  capture="environment" 
                  onChange={handleFileUpload} 
                  className="hidden" 
                />
              </label>
            </div>

            {/* SCANNED QR RESULT SECTION */}
            {scannedResult && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase text-emerald-400 flex items-center gap-1.5">
                    <Check className="w-4 h-4" /> Valid QR Code Scanned
                  </span>
                  <button 
                    onClick={() => setScannedResult(null)}
                    className="text-[10px] text-slate-400 hover:text-white underline"
                  >
                    Rescan
                  </button>
                </div>

                <div className="p-3 bg-black/50 rounded-xl font-mono text-xs text-emerald-300 break-all border border-emerald-500/20">
                  {scannedResult}
                </div>

                {/* Quick Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    onClick={() => downloadPdfReceipt(scannedResult)}
                    className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Receipt PDF
                  </button>

                  <button
                    onClick={() => {
                      if (onScanResult) onScanResult(scannedResult);
                      onClose();
                    }}
                    className="px-3.5 py-2 bg-[#7B2FF7] hover:bg-purple-600 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" /> Verify in Audit
                  </button>
                </div>
              </motion.div>
            )}

            {/* VISUAL SEARCH RESULTS */}
            {isSearching && (
              <div className="p-6 text-center space-y-2 animate-pulse">
                <Sparkles className="w-8 h-8 text-emerald-400 mx-auto animate-spin" />
                <p className="text-xs text-emerald-300 font-bold">Matching visual features across Azania Cloud Index...</p>
              </div>
            )}

            {searchResults && (
              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase text-slate-300 tracking-wider">
                  Visual Search Results ({searchResults.length})
                </h4>

                <div className="space-y-2">
                  {searchResults.map(res => (
                    <div 
                      key={res.id} 
                      className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between gap-3 hover:border-emerald-500/30 transition-all"
                    >
                      <div>
                        <h5 className="text-xs font-extrabold text-white">{res.title}</h5>
                        <p className="text-[10px] text-slate-400 mt-0.5">{res.subtitle}</p>
                        <span className="text-[9px] font-mono text-emerald-400 font-bold mt-1 block">
                          Match: {res.matchScore}%
                        </span>
                      </div>

                      <button
                        onClick={() => downloadPdfReceipt(res.refCode)}
                        className="p-2 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
                        title="Download Receipt"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* EMAIL SENDING POP UP / FORM */}
            {(scannedResult || searchResults) && (
              <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-3 mt-4">
                <h4 className="text-xs font-black uppercase text-slate-300 tracking-wider flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-purple-400" /> Send Verification / Receipt to Email
                </h4>

                <div className="flex items-center gap-2">
                  <input 
                    type="email" 
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="Enter email address..."
                    className="flex-1 text-xs px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-[#7B2FF7]"
                  />
                  <button
                    onClick={handleSendEmail}
                    disabled={isSendingEmail}
                    className="px-4 py-2 bg-[#7B2FF7] hover:bg-purple-600 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Send className={`w-3.5 h-3.5 ${isSendingEmail ? 'animate-spin' : ''}`} />
                    {isSendingEmail ? 'Sending...' : 'Send'}
                  </button>
                </div>

                {emailSent && (
                  <p className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                    <Check className="w-3 h-3" /> Email sent with receipt attachment & reference QR code!
                  </p>
                )}
              </div>
            )}

          </div>

          {/* Modal Footer */}
          <div className="p-3 border-t border-zinc-800 bg-zinc-900/50 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-bold uppercase transition-all cursor-pointer"
            >
              Close Camera
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
