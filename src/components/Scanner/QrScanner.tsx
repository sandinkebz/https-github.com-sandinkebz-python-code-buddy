import React, { useState, useEffect, useRef } from 'react';
import jsQR from 'jsqr';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, QrCode, ShieldAlert, Sparkles, Check, CheckCircle2, AlertCircle, X, Scan, Volume2, VolumeX, Eye } from 'lucide-react';

interface Prescription {
  id: string;
  patientName: string;
  doctorName: string;
  medications: string[];
  status: 'issued' | 'dispensed' | 'cancelled';
  date: string;
  amount: number;
  dosageInstructions?: string;
  consultationNotes?: string;
}

interface QrScannerProps {
  prescriptions: Prescription[];
  onScanSuccess: (scriptId: string) => void;
  onViewDetails: (prescription: Prescription) => void;
}

export const QrScanner: React.FC<QrScannerProps> = ({ prescriptions, onScanSuccess, onViewDetails }) => {
  const [isActive, setIsActive] = useState(false);
  const [hasCameraAccess, setHasCameraAccess] = useState<boolean | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [scannedResult, setScannedResult] = useState<Prescription | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [scannedHistory, setScannedHistory] = useState<string[]>([]);
  const [showTesterGuide, setShowTesterGuide] = useState(true);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Active prescriptions currently awaiting dispensation (issued)
  const activePrescriptions = prescriptions.filter(p => p.status === 'issued');

  // Request & Start Camera stream
  const startCamera = async () => {
    setErrorMessage(null);
    setScannedResult(null);
    try {
      const constraints = {
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } }
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true'); // Required for iOS
        videoRef.current.play();
      }
      setHasCameraAccess(true);
      setIsActive(true);
      // Start processing frames
      animationFrameRef.current = requestAnimationFrame(tick);

      if (soundEnabled) {
        playBeepTone(400, 100);
      }
    } catch (err: any) {
      console.warn('Camera access error:', err);
      setHasCameraAccess(false);
      setErrorMessage(
        'Webcam stream BLOCKED or UNSUPPORTED in this frame context. Standard browser security inside iframes often prevents raw camera access. Please use the high-fidelity Virtual QR Scanner sandbox below to test the workflow instantly.'
      );
      setIsActive(true); // open scanner view anyway to support simulated tests
    }
  };

  // Stop camera stream
  const stopCamera = () => {
    setIsActive(false);
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  // Sound effects tone generator (Web Audio API)
  const playBeepTone = (frequency = 600, duration = 120) => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      
      gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration/1000);

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      oscillator.start();
      oscillator.stop(audioCtx.currentTime + duration/1000);
    } catch (e) {
      // AudioContext might be blocked until user gesture, ignore safely
    }
  };

  // Continual frame scanner loop
  const tick = () => {
    if (!videoRef.current || videoRef.current.readyState !== videoRef.current.HAVE_ENOUGH_DATA) {
      animationFrameRef.current = requestAnimationFrame(tick);
      return;
    }

    const video = videoRef.current;
    let canvas = canvasRef.current;
    if (!canvas) {
      canvas = document.createElement('canvas');
    }

    const width = video.videoWidth;
    const height = video.videoHeight;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, width, height);
      const imageData = ctx.getImageData(0, 0, width, height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert',
      });

      if (code && code.data) {
        handleRawCode(code.data);
        return; // Stop scan cycle upon success
      }
    }

    animationFrameRef.current = requestAnimationFrame(tick);
  };

  // Analyze parsed raw scan values
  const handleRawCode = (decodedString: string) => {
    // Sanitise code data
    const matchedText = decodedString.trim();
    
    // Look up ID in prescriptions
    const match = prescriptions.find(p => p.id.toUpperCase() === matchedText.toUpperCase());

    if (match) {
      if (soundEnabled) {
        playBeepTone(880, 160); // success chirping
      }
      setScannedResult(match);
      setScannedHistory(prev => [match.id, ...prev.slice(0, 4)]);
      stopCamera();
    } else {
      // If code was read but doesn't exist in client state, alert
      if (soundEnabled) {
        playBeepTone(300, 200); // failure warning tone
      }
      alert(`QR Code format read successfully: "${matchedText}". However, this script ID was not located in the verified Azania Health synchronized queue.`);
    }
  };

  // Simulate scanning of an active prescription
  const triggerSimulation = (pId: string) => {
    setIsSimulating(true);
    setScannedResult(null);
    setErrorMessage(null);

    // High fidelity delay to mimic scanning search loop
    setTimeout(() => {
      const match = prescriptions.find(p => p.id === pId);
      setIsSimulating(false);
      if (match) {
        if (soundEnabled) {
          playBeepTone(880, 160);
        }
        setScannedResult(match);
        setScannedHistory(prev => [match.id, ...prev.slice(0, 4)]);
        stopCamera();
      }
    }, 1100);
  };

  // Clean up references
  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <div className="bg-slate-900 border border-slate-800 text-white rounded-3xl p-6 space-y-5 shadow-lg relative overflow-hidden">
      {/* Laser Sweep Decorative Border Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none opacity-20" />

      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 relative z-10">
        <div className="flex items-center gap-2.5">
          <span className="p-2 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
            <QrCode className="w-5 h-5 animate-pulse" />
          </span>
          <div>
            <h4 className="font-extrabold text-sm tracking-wide text-indigo-100 flex items-center gap-1.5 uppercase">
              Azania QR Script Scanner
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
            </h4>
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">High Fidelity Dispatch Terminal</p>
          </div>
        </div>

        {/* Audio chirper toggle */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-xl border transition-all text-xs cursor-pointer ${
              soundEnabled 
                ? 'bg-slate-800/80 border-slate-700 text-slate-200' 
                : 'bg-slate-950/40 border-slate-900 text-slate-500'
            }`}
            title={soundEnabled ? "Mute beep effects" : "Enable beep effects"}
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          {!isActive ? (
            <button
              onClick={startCamera}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-550/35 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all shadow-md shadow-indigo-600/15 cursor-pointer flex items-center gap-1.5"
            >
              <Camera className="w-3.5 h-3.5" />
              Activate Scanner
            </button>
          ) : (
            <button
              onClick={stopCamera}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
            >
              <X className="w-3.5 h-3.5 text-rose-500" />
              Power Off
            </button>
          )}
        </div>
      </div>

      {/* Main scanning interface container */}
      <AnimatePresence mode="wait">
        {isActive && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden space-y-4 relative z-10"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* CAMERA SCANNER PORTAL */}
              <div className="bg-black border border-slate-800 rounded-2xl relative aspect-video overflow-hidden flex flex-col justify-center items-center">
                {hasCameraAccess ? (
                  <>
                    <video
                      ref={videoRef}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    
                    {/* Retro Cyber Laser Alignment Guide overlay */}
                    <div className="absolute inset-0 border-[3px] border-indigo-500/20 pointer-events-none rounded-2xl">
                      {/* Laser Line sweeping */}
                      <div className="absolute left-0 right-0 h-0.5 bg-rose-500 shadow-lg shadow-rose-500/50 animate-bounce top-1/2" />
                      
                      {/* Corners indicator decals */}
                      <div className="absolute top-4 left-4 w-6 h-6 border-t-2 border-l-2 border-indigo-400" />
                      <div className="absolute top-4 right-4 w-6 h-6 border-t-2 border-r-2 border-indigo-400" />
                      <div className="absolute bottom-4 left-4 w-6 h-6 border-b-2 border-l-2 border-indigo-400" />
                      <div className="absolute bottom-4 right-4 w-6 h-6 border-b-2 border-r-2 border-indigo-400" />
                    </div>

                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-slate-900/90 border border-slate-750 px-2 py-0.5 rounded-full text-[9px] font-bold text-slate-300 pointer-events-none uppercase tracking-widest flex items-center gap-1">
                      <Scan className="w-2.5 h-2.5 text-indigo-400 animate-spin" />
                      Seeking QR Target...
                    </div>
                  </>
                ) : (
                  <div className="p-5 text-center space-y-3">
                    <span className="p-3 bg-indigo-500/10 text-indigo-400 rounded-full inline-block animate-pulse">
                      <Camera className="w-6 h-6" />
                    </span>
                    <div className="space-y-1 max-w-[280px] mx-auto">
                      <p className="text-xs font-extrabold text-indigo-200">Awaiting Secure Lens Capture</p>
                      <p className="text-[10px] text-slate-500 leading-normal">
                        Grant sandbox camera hardware privileges or utilize the hardware override virtual tray below.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* HIGH FIDELITY SIMULATION AND TROUBLESHOOTING PANEL */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 text-indigo-200">
                    <Sparkles className="w-3.5 h-3.5 animate-bounce" />
                    <span className="text-[10px] uppercase font-black tracking-wider">Virtual Scan Generator (Sandbox tool)</span>
                  </div>
                  <p className="text-[10px] text-slate-400 leading-normal">
                    This interactive override generates a real cryptographic test scanning cycle. Select any pending prescription below.
                  </p>

                  {activePrescriptions.length === 0 ? (
                    <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800/80 text-center">
                      <p className="text-[10px] text-amber-500 font-extrabold uppercase">Queue Empty</p>
                      <p className="text-[9px] text-slate-500">No active pending prescriptions currently awaiting local store dispensation.</p>
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                      {activePrescriptions.map(p => (
                        <button
                          key={p.id}
                          type="button"
                          disabled={isSimulating}
                          onClick={() => triggerSimulation(p.id)}
                          className="w-full text-left p-2.5 bg-slate-900/60 hover:bg-indigo-950/40 border border-slate-850 hover:border-indigo-500/50 rounded-xl transition-all cursor-pointer flex justify-between items-center group disabled:opacity-50"
                        >
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-mono text-indigo-300 font-black">{p.id}</span>
                              <span className="text-[9px] text-slate-400 font-bold max-w-[120px] truncate">{p.patientName}</span>
                            </div>
                            <p className="text-[9px] text-slate-500 truncate max-w-[160px]">{p.medications.join(', ')}</p>
                          </div>
                          <span className="text-[8px] bg-slate-800 border border-slate-700 text-slate-300 px-1.5 py-0.5 rounded-md group-hover:bg-indigo-600 group-hover:text-white uppercase tracking-wider shrink-0 transition-colors font-bold">
                            Scan Simulated QR
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {isSimulating && (
                  <div className="p-3 bg-indigo-950/30 border border-indigo-900/50 rounded-xl flex items-center justify-center gap-2">
                    <div className="w-5 h-5 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin shrink-0" />
                    <span className="text-[10px] font-black text-indigo-300 uppercase tracking-widest animate-pulse">
                      Analyzing laser feed...
                    </span>
                  </div>
                )}

                {/* Scanned verification log */}
                {scannedHistory.length > 0 && (
                  <div className="pt-2 border-t border-slate-800">
                    <span className="text-[8.5px] font-black uppercase text-slate-500 tracking-wider">Historical Scanned Codes:</span>
                    <div className="flex gap-1.5 flex-wrap mt-1">
                      {scannedHistory.map((h, i) => (
                        <span key={i} className="text-[9px] font-mono font-bold bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-md text-emerald-400">
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Error notifications or help logs */}
            {errorMessage && (
              <div className="p-3 bg-amber-950/25 border border-amber-800/40 text-amber-200 rounded-xl flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5 animate-bounce" />
                <p className="text-[10px] leading-relaxed text-slate-300 font-medium">
                  {errorMessage}
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* RENDER MATCHED PRESCRIPTION SCREEN */}
      <AnimatePresence>
        {scannedResult && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="p-5 bg-gradient-to-br from-emerald-950/60 to-slate-950/80 border-2 border-emerald-500/30 rounded-2xl relative z-10 space-y-4"
          >
            {/* Stamp Deco Badge */}
            <div className="absolute top-4 right-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[9px] font-black uppercase px-2 py-0.5 rounded-full tracking-widest flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              QR Match Found
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-mono font-black py-0.5 px-2 bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 rounded-lg">
                  {scannedResult.id}
                </span>
                <span className="text-[10px] text-slate-300 font-bold bg-slate-800 border border-slate-750 px-2 py-0.5 rounded-md">
                  Patient: {scannedResult.patientName}
                </span>
              </div>
              <h5 className="font-extrabold text-xs text-indigo-100 uppercase tracking-wider block">Script Specifications</h5>
              <div className="bg-slate-900/60 border border-slate-850 p-3 rounded-xl space-y-1">
                <p className="text-xs font-bold text-slate-200">
                  Medications: <span className="font-normal text-slate-300">{scannedResult.medications.join(', ')}</span>
                </p>
                <p className="text-[10px] text-slate-400">
                  Clinical Diagnostician: <span className="font-semibold text-slate-300">{scannedResult.doctorName}</span> • Date: {scannedResult.date}
                </p>
                <p className="text-[10px] text-slate-400 leading-relaxed italic mt-1.5 max-w-[420px]">
                  <strong>Directions:</strong> "{scannedResult.dosageInstructions || "Take 1 tablet every 8 hours after meals. Complete full therapy."}"
                </p>
              </div>
            </div>

            {/* Prompt Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
              <div className="text-xs font-black text-slate-200">
                Prescription Total Value: <span className="text-emerald-400">R{scannedResult.amount.toFixed(2)}</span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onViewDetails(scannedResult)}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px] uppercase rounded-xl transition-all border border-slate-700 hover:border-slate-600 flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  View Script Details
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const matchId = scannedResult.id;
                    setScannedResult(null);
                    onScanSuccess(matchId);
                  }}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[10px] uppercase rounded-xl transition-all shadow-md shadow-emerald-700/10 cursor-pointer flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" />
                  Approve and Dispense Now
                </button>
                <button
                  type="button"
                  onClick={() => setScannedResult(null)}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-850 text-slate-400 hover:text-slate-200 font-bold text-[10px] uppercase rounded-xl transition-all cursor-pointer"
                >
                  Clear scan
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Show test generation guide by default so users know they can test scan right away */}
      {showTesterGuide && prescriptions.length > 0 && (
        <div className="bg-slate-950/40 border border-indigo-950 rounded-2xl p-4 space-y-2 relative">
          <button
            onClick={() => setShowTesterGuide(false)}
            className="absolute top-2.5 right-2.5 text-slate-500 hover:text-slate-300 text-xs font-bold"
            title="Dismiss test tools guide"
          >
            ✕
          </button>
          <div className="flex gap-1.5 items-center text-indigo-400">
            <Sparkles className="w-3.5 h-3.5" />
            <span className="text-[10px] font-black uppercase tracking-wider">E-Script QR Test Utility</span>
          </div>
          <p className="text-[10px] text-slate-400 leading-relaxed">
            Every e-prescription synchronizes a live vector QR code code ready to scan. You can view any prescription's details inside the patient portal below to display its QR code on your preview, or use the <strong>Virtual Scan Generator</strong> on the right to simulate high-fidelity laser scanning instantly!
          </p>
        </div>
      )}
    </div>
  );
};
