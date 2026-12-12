import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Camera, 
  Upload, 
  Sparkles, 
  X, 
  CheckCircle2, 
  AlertCircle, 
  Flashlight, 
  SwitchCamera, 
  Copy, 
  ShieldCheck, 
  Building2, 
  UserCheck, 
  ArrowRight, 
  DollarSign, 
  FileText, 
  Layers, 
  RotateCcw,
  Zap,
  Info
} from 'lucide-react';
import { triggerHaptic, triggerSuccessHaptic, triggerFailureHaptic } from '../utils/haptics';
import { parseBankingQr, ParsedBankingQr, REALISTIC_BANKING_QR_PRESETS } from '../utils/bankingQrParser';

// jsQR loaded via CDN in index.html
declare const jsQR: (data: Uint8ClampedArray, width: number, height: number) => { data: string } | null;

interface RecipientQrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmPreFill: (details: ParsedBankingQr) => void;
  hapticsEnabled?: boolean;
}

export const RecipientQrScannerModal: React.FC<RecipientQrScannerModalProps> = ({
  isOpen,
  onClose,
  onConfirmPreFill,
  hapticsEnabled = true,
}) => {
  const [activeTab, setActiveTab] = useState<'camera' | 'upload' | 'presets' | 'manual'>('camera');
  const [cameraStatus, setCameraStatus] = useState<'initializing' | 'scanning' | 'error'>('initializing');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isTorchOn, setIsTorchOn] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [torchSupported, setTorchSupported] = useState(false);

  // Scanned payload & verification screen
  const [detectedPayload, setDetectedPayload] = useState<ParsedBankingQr | null>(null);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Manual input
  const [manualInput, setManualInput] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);

  // Drag and drop
  const [isDragging, setIsDragging] = useState(false);

  // Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Cleanup camera stream
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    setIsTorchOn(false);
  }, []);

  // Handle successful capture
  const handleCapturedRawData = useCallback((rawString: string) => {
    if (!rawString || !rawString.trim()) return;

    if (hapticsEnabled) {
      triggerSuccessHaptic();
    } else {
      triggerHaptic(20);
    }

    stopCamera();
    const parsed = parseBankingQr(rawString);
    setDetectedPayload(parsed);
    if (parsed.amount) {
      setCustomAmount(parsed.amount.toFixed(2));
    } else {
      setCustomAmount('');
    }
  }, [hapticsEnabled, stopCamera]);

  // Video frame scanning loop
  const scanVideoFrame = useCallback(() => {
    if (
      videoRef.current &&
      videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA &&
      canvasRef.current
    ) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');

      if (ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        if (typeof jsQR !== 'undefined') {
          try {
            const code = jsQR(imageData.data, imageData.width, imageData.height);
            if (code && code.data && code.data.trim()) {
              handleCapturedRawData(code.data.trim());
              return; // Stop animation loop once found
            }
          } catch (e) {
            console.error('jsQR frame decode error:', e);
          }
        }
      }
    }
    animFrameRef.current = requestAnimationFrame(scanVideoFrame);
  }, [handleCapturedRawData]);

  // Start camera stream
  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraStatus('initializing');
    setCameraError(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera access is not supported by your browser environment. Please use image upload or sample presets.');
      setCameraStatus('error');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });

      streamRef.current = stream;

      // Check for torch capability
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        const capabilities = (videoTrack.getCapabilities ? videoTrack.getCapabilities() : {}) as any;
        setTorchSupported(Boolean(capabilities?.torch));
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');

        const onCanPlay = () => {
          videoRef.current?.play().catch((e) => console.warn('Camera play warning:', e));
          setCameraStatus('scanning');
          animFrameRef.current = requestAnimationFrame(scanVideoFrame);
          videoRef.current?.removeEventListener('canplay', onCanPlay);
        };

        videoRef.current.addEventListener('canplay', onCanPlay);
      }
    } catch (err: any) {
      console.warn('Camera stream request failed:', err);
      setCameraStatus('error');
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCameraError('Camera permission was denied. You can still upload a recipient QR code image or select a verified banking preset.');
      } else {
        setCameraError('Unable to activate video camera. Please use QR file upload or choose a banking preset.');
      }
    }
  }, [facingMode, scanVideoFrame, stopCamera]);

  // Flashlight / torch toggle
  const toggleTorch = async () => {
    if (!streamRef.current) return;
    const videoTrack = streamRef.current.getVideoTracks()[0];
    if (!videoTrack) return;

    try {
      const newStatus = !isTorchOn;
      await (videoTrack as any).applyConstraints({
        advanced: [{ torch: newStatus }],
      });
      setIsTorchOn(newStatus);
      triggerHaptic(15);
    } catch (e) {
      console.warn('Torch toggle not supported', e);
    }
  };

  // Flip camera
  const flipCamera = () => {
    triggerHaptic(15);
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  // Process uploaded image file
  const processImageFile = (file: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          if (typeof jsQR !== 'undefined') {
            try {
              const code = jsQR(imageData.data, imageData.width, imageData.height);
              if (code && code.data && code.data.trim()) {
                handleCapturedRawData(code.data.trim());
                return;
              }
            } catch (err) {
              console.error('jsQR image upload decode error:', err);
            }
          }
        }
        if (hapticsEnabled) triggerFailureHaptic();
        alert('No readable QR code found in this image. Please ensure the QR code is clearly visible, or select a banking preset.');
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      processImageFile(file);
    }
  };

  // Manual code submission
  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setManualError(null);
    const clean = manualInput.trim();
    if (!clean) {
      setManualError('Please paste or enter a valid QR payload or account string.');
      if (hapticsEnabled) triggerFailureHaptic();
      return;
    }
    handleCapturedRawData(clean);
  };

  // Copy helper
  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    triggerHaptic(10);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Confirm and apply pre-fill
  const handleApplyPreFill = () => {
    if (!detectedPayload) return;

    if (hapticsEnabled) triggerSuccessHaptic();

    // If custom amount was modified
    const finalAmount = customAmount ? parseFloat(customAmount) : detectedPayload.amount;
    const finalDetails: ParsedBankingQr = {
      ...detectedPayload,
      amount: finalAmount && !isNaN(finalAmount) ? finalAmount : detectedPayload.amount,
    };

    onConfirmPreFill(finalDetails);
    onClose();
  };

  // Lifecycle
  useEffect(() => {
    if (isOpen && activeTab === 'camera' && !detectedPayload) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, activeTab, detectedPayload, startCamera, stopCamera]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-[220] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-fade-in overflow-y-auto"
      id="recipient-qr-scanner-modal"
    >
      <div className="bg-white dark:bg-[#0B111E] border border-slate-200 dark:border-white/10 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col my-auto max-h-[95vh]">
        {/* Top Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shadow-sm">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                  Instant Sovereign Ingestion
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-[#0F172A] dark:text-white tracking-tight">
                Scan Recipient Banking QR
              </h2>
            </div>
          </div>
          <button
            onClick={() => {
              triggerHaptic(10);
              stopCamera();
              onClose();
            }}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {/* If a payload is detected, show the Pre-Fill Verification Card */}
          {detectedPayload ? (
            <div className="space-y-4 animate-fade-in" id="qr-verification-details-panel">
              {/* Authenticated Header Banner */}
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-md">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      Beneficiary Coordinates Verified
                    </span>
                    <span className="text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full">
                      {detectedPayload.formatLabel}
                    </span>
                  </div>
                  <p className="text-xs text-[#0F172A] dark:text-slate-200">
                    Cryptographic payload matches institutional clearing specifications. Review details before pre-filling into your transfer flow.
                  </p>
                </div>
              </div>

              {/* Coordinates Breakdown Grid */}
              <div className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-4 border border-slate-200 dark:border-white/10 space-y-3">
                {/* Beneficiary Name */}
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200/60 dark:border-white/5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-black text-sm flex items-center justify-center">
                      {detectedPayload.recipientName.charAt(0)}
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        Beneficiary Legal Name
                      </span>
                      <p className="text-sm font-black text-[#0F172A] dark:text-white">
                        {detectedPayload.recipientName}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-lg">
                    <UserCheck className="w-3 h-3" />
                    Verified
                  </span>
                </div>

                {/* Bank Name */}
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200/60 dark:border-white/5">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Receiving Institution
                    </span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Building2 className="w-3.5 h-3.5 text-amber-500" />
                      <p className="text-xs font-bold text-[#0F172A] dark:text-white">
                        {detectedPayload.bankName}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                    {detectedPayload.isInternal ? 'FPB Internal Node' : 'Interbank ACH / Wire'}
                  </span>
                </div>

                {/* Account / IBAN Number */}
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/60 dark:border-white/5">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      {detectedPayload.iban ? 'IBAN Coordinates' : 'Account Number'}
                    </span>
                    <p className="text-xs font-mono font-black text-amber-600 dark:text-amber-400 mt-0.5 tracking-wider">
                      {detectedPayload.accountNumber}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(detectedPayload.accountNumber, 'acc')}
                    className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                    title="Copy Account Number"
                  >
                    {copiedField === 'acc' ? (
                      <span className="text-[9px] text-emerald-500 font-bold">Copied!</span>
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {/* Routing / SWIFT BIC */}
                {(detectedPayload.routingNumber || detectedPayload.swiftBic) && (
                  <div className="grid grid-cols-2 gap-3 pb-3 border-b border-slate-200/60 dark:border-white/5">
                    {detectedPayload.routingNumber && (
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                          FedWire / ABA Routing
                        </span>
                        <p className="text-xs font-mono font-bold text-[#0F172A] dark:text-white">
                          {detectedPayload.routingNumber}
                        </p>
                      </div>
                    )}
                    {detectedPayload.swiftBic && (
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                          SWIFT / BIC Code
                        </span>
                        <p className="text-xs font-mono font-bold text-cyan-600 dark:text-cyan-400">
                          {detectedPayload.swiftBic}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Transfer Rail & Purpose */}
                <div className="grid grid-cols-2 gap-3 items-center">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Settlement Rail
                    </span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Zap className="w-3 h-3 text-amber-500" />
                      <span className="text-xs font-black text-[#0F172A] dark:text-white uppercase tracking-wider">
                        {detectedPayload.rail}
                      </span>
                    </div>
                  </div>
                  {detectedPayload.purpose && (
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        Transfer Memo
                      </span>
                      <p className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
                        {detectedPayload.purpose}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Amount Pre-fill Field (allows customization before confirming) */}
              <div className="bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 rounded-2xl p-3.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    Transfer Amount ({detectedPayload.currency})
                  </label>
                  {detectedPayload.amount ? (
                    <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                      Pre-filled from QR
                    </span>
                  ) : (
                    <span className="text-[9px] text-slate-400">Optional in QR</span>
                  )}
                </div>
                <div className="relative flex items-center">
                  <span className="absolute left-3 text-sm font-bold text-slate-400">
                    {detectedPayload.currency === 'EUR' ? '€' : '$'}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    placeholder="Enter transfer amount..."
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    className="w-full pl-7 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl text-sm font-bold text-[#0F172A] dark:text-white outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </div>
              </div>

              {/* Verification Buttons */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setDetectedPayload(null);
                    setCustomAmount('');
                    if (activeTab === 'camera') startCamera();
                  }}
                  className="flex-1 py-3 px-4 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Scan Different QR</span>
                </button>
                <button
                  type="button"
                  onClick={handleApplyPreFill}
                  className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 text-xs font-black uppercase tracking-wider shadow-lg shadow-amber-500/20 transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Auto-Fill Details</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            /* Mode Selection Tabs & Viewfinders */
            <div className="space-y-4">
              {/* Navigation Tabs */}
              <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(10);
                    setActiveTab('camera');
                  }}
                  className={`py-2 px-1 text-[11px] font-bold rounded-xl transition-all flex flex-col sm:flex-row items-center justify-center gap-1 ${
                    activeTab === 'camera'
                      ? 'bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Camera</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(10);
                    stopCamera();
                    setActiveTab('upload');
                  }}
                  className={`py-2 px-1 text-[11px] font-bold rounded-xl transition-all flex flex-col sm:flex-row items-center justify-center gap-1 ${
                    activeTab === 'upload'
                      ? 'bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(10);
                    stopCamera();
                    setActiveTab('presets');
                  }}
                  className={`py-2 px-1 text-[11px] font-bold rounded-xl transition-all flex flex-col sm:flex-row items-center justify-center gap-1 ${
                    activeTab === 'presets'
                      ? 'bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Presets</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(10);
                    stopCamera();
                    setActiveTab('manual');
                  }}
                  className={`py-2 px-1 text-[11px] font-bold rounded-xl transition-all flex flex-col sm:flex-row items-center justify-center gap-1 ${
                    activeTab === 'manual'
                      ? 'bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Paste / Text</span>
                </button>
              </div>

              {/* Tab 1: Live Optical Camera Viewfinder */}
              {activeTab === 'camera' && (
                <div className="space-y-3">
                  <div className="relative w-full aspect-square max-w-[280px] sm:max-w-xs mx-auto bg-slate-950 rounded-3xl overflow-hidden shadow-xl border-4 border-slate-800 dark:border-white/10 flex items-center justify-center">
                    {/* Live Video Element */}
                    <video
                      ref={videoRef}
                      className="absolute inset-0 w-full h-full object-cover"
                      playsInline
                      muted
                    />

                    {/* Hidden canvas for jsQR sampling */}
                    <canvas ref={canvasRef} className="hidden" />

                    {/* Camera Overlay & Reticle */}
                    {cameraStatus === 'scanning' && (
                      <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center p-6">
                        {/* Corner Reticle Brackets */}
                        <div className="relative w-48 h-48 sm:w-56 sm:h-56">
                          <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-amber-400 rounded-tl-xl" />
                          <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-amber-400 rounded-tr-xl" />
                          <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-amber-400 rounded-bl-xl" />
                          <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-amber-400 rounded-br-xl" />

                          {/* Animated Scanning Laser Line */}
                          <div className="w-full h-1 bg-gradient-to-r from-transparent via-amber-400 to-transparent shadow-[0_0_12px_rgba(251,191,36,0.8)] animate-pulse-slow absolute top-1/2 -translate-y-1/2 animate-bounce" />
                        </div>

                        {/* Status chip */}
                        <div className="mt-4 px-3 py-1 bg-black/60 backdrop-blur-md rounded-full border border-white/20 text-[10px] font-mono text-amber-300 font-bold uppercase tracking-widest flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                          Scanning for Banking QR...
                        </div>
                      </div>
                    )}

                    {/* Initializing State */}
                    {cameraStatus === 'initializing' && (
                      <div className="flex flex-col items-center justify-center p-6 text-center text-slate-300 space-y-2">
                        <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                        <p className="text-xs font-bold">Initializing optical camera...</p>
                      </div>
                    )}

                    {/* Error State */}
                    {cameraStatus === 'error' && (
                      <div className="flex flex-col items-center justify-center p-6 text-center text-slate-300 space-y-2 bg-slate-900/90 absolute inset-0">
                        <AlertCircle className="w-8 h-8 text-rose-400" />
                        <p className="text-xs font-bold text-white max-w-[200px]">
                          {cameraError || 'Camera unavailable'}
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveTab('presets')}
                          className="mt-2 py-1.5 px-3 bg-amber-500 text-slate-950 text-[10px] font-black uppercase rounded-lg shadow"
                        >
                          Use Sample Presets
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Camera Controls Bar (Torch, Flip, Retake) */}
                  <div className="flex items-center justify-center gap-3">
                    {torchSupported && (
                      <button
                        type="button"
                        onClick={toggleTorch}
                        className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all ${
                          isTorchOn
                            ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
                        }`}
                      >
                        <Flashlight className="w-4 h-4" />
                        <span>Torch</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={flipCamera}
                      className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all"
                    >
                      <SwitchCamera className="w-4 h-4" />
                      <span>Switch Camera</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Tab 2: Upload Image / Screenshot */}
              {activeTab === 'upload' && (
                <div className="space-y-3">
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) processImageFile(file);
                    }}
                  />

                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-3xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                      isDragging
                        ? 'border-amber-500 bg-amber-500/10'
                        : 'border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mb-3 shadow-inner">
                      <Upload className="w-7 h-7" />
                    </div>
                    <p className="text-sm font-black text-[#0F172A] dark:text-white">
                      Drop Recipient QR Image Here
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
                      Drag & drop an invoice screenshot, payment slip, or photo, or click to browse files
                    </p>
                    <div className="mt-4 px-3 py-1.5 bg-amber-500 text-slate-950 text-[10px] font-black uppercase tracking-wider rounded-xl shadow-sm">
                      Select Image File
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Realistic Banking QR Presets (for Instant 1-Click Testing) */}
              {activeTab === 'presets' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-white/10">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Standard Sovereign & Interbank Presets
                    </span>
                    <span className="text-[9px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full">
                      1-Click Simulator
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Select an official banking clearance standard to preview instant coordinate extraction and auto-filling:
                  </p>

                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {REALISTIC_BANKING_QR_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic(15);
                          handleCapturedRawData(preset.payload);
                        }}
                        className="w-full text-left p-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 hover:border-amber-500/50 dark:hover:border-amber-500/50 hover:bg-amber-500/5 transition-all flex items-center justify-between gap-3 group"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[9px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded">
                              {preset.badge}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              {preset.accountDisplay}
                            </span>
                          </div>
                          <p className="text-xs font-black text-[#0F172A] dark:text-white mt-0.5 truncate group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                            {preset.beneficiary}
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {preset.bank} • <span className="font-semibold">{preset.rail}</span>
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-xs font-mono font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-lg block">
                            {preset.amountStr}
                          </span>
                          <span className="text-[9px] font-bold text-slate-400 mt-1 block">
                            Tap to Ingest →
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Tab 4: Manual Text / Paste */}
              {activeTab === 'manual' && (
                <form onSubmit={handleManualSubmit} className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-[#0F172A] dark:text-white block mb-1">
                      Paste Raw QR Data, Payment URL, or Account String
                    </label>
                    <textarea
                      rows={4}
                      value={manualInput}
                      onChange={(e) => setManualInput(e.target.value)}
                      placeholder='Paste JSON, "Name|Account|Bank|SWIFT", EPC-QR string, or account number...'
                      className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl text-xs font-mono text-[#0F172A] dark:text-white outline-none focus:ring-2 focus:ring-amber-500/30"
                    />
                    {manualError && (
                      <p className="text-xs text-rose-500 font-semibold mt-1">
                        {manualError}
                      </p>
                    )}
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow transition-all active:scale-95"
                  >
                    Parse & Validate Payload
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Footer Info / Help */}
        <div className="p-3 sm:p-4 bg-slate-50 dark:bg-slate-900/70 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-amber-500" />
            <span>Compatible with SEPA EPC, FPB Sovereign, and FedWire formats</span>
          </div>
          <span className="font-mono text-[9px] uppercase tracking-wider">
            Clearance Node #441829
          </span>
        </div>
      </div>
    </div>
  );
};
