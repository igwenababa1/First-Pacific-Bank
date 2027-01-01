import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import {
  Camera,
  Upload,
  X,
  AlertCircle,
  Flashlight,
  SwitchCamera,
  Copy,
  Check,
  ShieldCheck,
  Building2,
  ArrowRight,
  FileText,
  RotateCcw,
  Layers,
} from 'lucide-react';
import { triggerHaptic, triggerSuccessHaptic, triggerFailureHaptic } from '../utils/haptics';
import {
  parseBankingQr,
  ParsedBankingQr,
  REALISTIC_BANKING_QR_PRESETS,
  getCurrencySymbol,
} from '../utils/bankingQrParser';

// jsQR loaded via CDN in index.html
declare const jsQR: (data: Uint8ClampedArray, width: number, height: number) => { data: string } | null;

interface RecipientQrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmPreFill: (details: ParsedBankingQr) => void;
  hapticsEnabled?: boolean;
}

async function decodeQrCanvas(canvas: HTMLCanvasElement): Promise<string | null> {
  if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
    try {
      const BarcodeDetectorCtor = (window as any).BarcodeDetector;
      const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
      const results = await detector.detect(canvas);
      if (results?.length > 0 && results[0].rawValue) {
        return String(results[0].rawValue).trim();
      }
    } catch {
      // Fallback to jsQR
    }
  }
  if (typeof jsQR !== 'undefined') {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      try {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);
        if (code?.data?.trim()) return code.data.trim();
      } catch {
        // Ignore frame error
      }
    }
  }
  return null;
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

  const [detectedPayload, setDetectedPayload] = useState<ParsedBankingQr | null>(null);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [manualInput, setManualInput] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const decodingRef = useRef(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    decodingRef.current = false;
    setIsTorchOn(false);
  }, []);

  const handleCapturedRawData = useCallback(
    (rawString: string) => {
      if (!rawString || !rawString.trim()) return;
      if (hapticsEnabled) triggerSuccessHaptic();
      else triggerHaptic(20);

      stopCamera();
      const parsed = parseBankingQr(rawString);
      setDetectedPayload(parsed);
      setCustomAmount(parsed.amount ? parsed.amount.toFixed(2) : '');
    },
    [hapticsEnabled, stopCamera]
  );

  const scanVideoFrame = useCallback(() => {
    if (
      videoRef.current &&
      videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA &&
      canvasRef.current &&
      !decodingRef.current
    ) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        decodingRef.current = true;
        decodeQrCanvas(canvas)
          .then((decoded) => {
            decodingRef.current = false;
            if (decoded && streamRef.current) {
              handleCapturedRawData(decoded);
            }
          })
          .catch(() => {
            decodingRef.current = false;
          });
      }
    }
    animFrameRef.current = requestAnimationFrame(scanVideoFrame);
  }, [handleCapturedRawData]);

  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraStatus('initializing');
    setCameraError(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera access is not supported in this browser. Upload an image or paste a code.');
      setCameraStatus('error');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      streamRef.current = stream;

      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        const capabilities = (videoTrack.getCapabilities ? videoTrack.getCapabilities() : {}) as any;
        setTorchSupported(Boolean(capabilities?.torch));
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        const onCanPlay = () => {
          videoRef.current?.play().catch(() => {});
          setCameraStatus('scanning');
          animFrameRef.current = requestAnimationFrame(scanVideoFrame);
          videoRef.current?.removeEventListener('canplay', onCanPlay);
        };
        videoRef.current.addEventListener('canplay', onCanPlay);
      }
    } catch (err: any) {
      setCameraStatus('error');
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setCameraError('Camera permission was denied. You can upload a QR image, paste a code, or choose a sample.');
      } else {
        setCameraError('Unable to access your camera. Try uploading a QR screenshot instead.');
      }
    }
  }, [facingMode, scanVideoFrame, stopCamera]);

  const toggleTorch = async () => {
    const videoTrack = streamRef.current?.getVideoTracks()[0];
    if (!videoTrack) return;
    try {
      const next = !isTorchOn;
      await (videoTrack as any).applyConstraints({ advanced: [{ torch: next }] });
      setIsTorchOn(next);
      triggerHaptic(15);
    } catch {
      // ignore unsupported
    }
  };

  const processImageFile = (file: File) => {
    if (!file) return;
    setUploadError(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const decoded = await decodeQrCanvas(canvas);
          if (decoded) {
            handleCapturedRawData(decoded);
            return;
          }
        }
        if (hapticsEnabled) triggerFailureHaptic();
        setUploadError('No readable QR code found in that image. Try a sharper screenshot.');
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setManualError(null);
    const clean = manualInput.trim();
    if (!clean) {
      setManualError('Paste a QR payload, payment link, IBAN, or account number.');
      if (hapticsEnabled) triggerFailureHaptic();
      return;
    }
    handleCapturedRawData(clean);
  };

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    triggerHaptic(10);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const handleApplyPreFill = () => {
    if (!detectedPayload) return;
    if (hapticsEnabled) triggerSuccessHaptic();
    const finalAmount = customAmount ? parseFloat(customAmount) : detectedPayload.amount;
    onConfirmPreFill({
      ...detectedPayload,
      amount: finalAmount && !isNaN(finalAmount) ? finalAmount : detectedPayload.amount,
    });
    onClose();
  };

  useEffect(() => {
    if (isOpen && activeTab === 'camera' && !detectedPayload) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [isOpen, activeTab, detectedPayload, startCamera, stopCamera]);

  if (!isOpen) return null;

  const tabs = [
    { id: 'camera' as const, label: 'Camera', icon: Camera },
    { id: 'upload' as const, label: 'Upload', icon: Upload },
    { id: 'manual' as const, label: 'Paste', icon: FileText },
    { id: 'presets' as const, label: 'Samples', icon: Layers },
  ];

  return (
    <div
      className="fixed inset-0 z-[220] bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
      id="recipient-qr-scanner-modal"
      onClick={() => {
        stopCamera();
        onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl w-full max-w-md shadow-[0_24px_64px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col my-auto max-h-[92vh]"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
              Scan recipient QR
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Auto-fill bank details from First Pacific, SEPA, or SWIFT QR
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Close"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {detectedPayload ? (
            <div className="space-y-4" id="qr-verification-details-panel">
              <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-300">
                    Recipient details verified
                  </p>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400/90 truncate">
                    {detectedPayload.formatLabel} · {detectedPayload.rail}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 divide-y divide-slate-200/70 dark:divide-slate-700/60 text-xs">
                <div className="flex items-center justify-between px-4 py-3 gap-3">
                  <span className="text-slate-500 dark:text-slate-400">Beneficiary</span>
                  <span className="font-semibold text-slate-900 dark:text-white truncate max-w-[200px]">
                    {detectedPayload.recipientName}
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3 gap-3">
                  <span className="text-slate-500 dark:text-slate-400">Bank</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[200px]">
                    {detectedPayload.bankName}
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3 gap-3">
                  <span className="text-slate-500 dark:text-slate-400">
                    {detectedPayload.iban ? 'IBAN' : 'Account'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(detectedPayload.accountNumber, 'acc')}
                    className="inline-flex items-center gap-1.5 font-mono font-semibold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
                  >
                    <span className="truncate max-w-[170px]">{detectedPayload.accountNumber}</span>
                    {copiedField === 'acc' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </button>
                </div>
                {detectedPayload.routingNumber && (
                  <div className="flex items-center justify-between px-4 py-3 gap-3">
                    <span className="text-slate-500 dark:text-slate-400">Routing</span>
                    <span className="font-mono font-medium text-slate-900 dark:text-white">
                      {detectedPayload.routingNumber}
                    </span>
                  </div>
                )}
                {detectedPayload.swiftBic && (
                  <div className="flex items-center justify-between px-4 py-3 gap-3">
                    <span className="text-slate-500 dark:text-slate-400">SWIFT / BIC</span>
                    <span className="font-mono font-medium text-slate-900 dark:text-white">
                      {detectedPayload.swiftBic}
                    </span>
                  </div>
                )}
                {detectedPayload.purpose && (
                  <div className="flex items-center justify-between px-4 py-3 gap-3">
                    <span className="text-slate-500 dark:text-slate-400">Memo</span>
                    <span className="text-slate-700 dark:text-slate-300 truncate max-w-[200px]">
                      {detectedPayload.purpose}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Amount ({detectedPayload.currency})
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3.5 text-xs font-mono text-slate-400">
                    {getCurrencySymbol(detectedPayload.currency).trim()}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="Optional"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 rounded-xl text-sm font-mono font-semibold text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setDetectedPayload(null);
                    setCustomAmount('');
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Rescan
                </button>
                <button
                  type="button"
                  onClick={handleApplyPreFill}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Auto-fill</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Segmented Tabs */}
              <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                {tabs.map((t) => {
                  const Icon = t.icon;
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic(8);
                        if (t.id !== 'camera') stopCamera();
                        setActiveTab(t.id);
                      }}
                      className={`py-2 px-1 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {activeTab === 'camera' && (
                <div className="space-y-3">
                  <div className="relative w-full aspect-square max-w-[290px] mx-auto bg-slate-950 rounded-[1.5rem] overflow-hidden border border-slate-200/20 dark:border-slate-700">
                    <video
                      ref={videoRef}
                      className="absolute inset-0 w-full h-full object-cover"
                      playsInline
                      muted
                    />
                    <canvas ref={canvasRef} className="hidden" />

                    {cameraStatus === 'scanning' && (
                      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                        <div className="relative w-48 h-48 rounded-2xl overflow-hidden shadow-[0_0_0_999px_rgba(2,6,23,0.34)]">
                          <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-white rounded-tl-xl" />
                          <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-white rounded-tr-xl" />
                          <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-white rounded-bl-xl" />
                          <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-white rounded-br-xl" />
                          <motion.div
                            initial={{ y: 8 }}
                            animate={{ y: [8, 180, 8] }}
                            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                            className="absolute left-3 right-3 h-[1.5px] bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.8)] rounded-full"
                          />
                        </div>
                      </div>
                    )}

                    {cameraStatus === 'initializing' && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-300">
                        <div className="w-6 h-6 border-2 border-white/25 border-t-white rounded-full animate-spin" />
                        <p className="text-xs font-medium">Starting camera…</p>
                      </div>
                    )}

                    {cameraStatus === 'error' && (
                      <div className="absolute inset-0 bg-slate-50 dark:bg-slate-900 flex flex-col items-center justify-center text-center p-5 gap-2">
                        <AlertCircle className="w-6 h-6 text-slate-500 dark:text-slate-400" />
                        <p className="text-xs text-slate-700 dark:text-slate-200 font-medium max-w-[210px]">
                          {cameraError}
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveTab('upload')}
                          className="mt-1 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 text-[11px] font-semibold cursor-pointer"
                        >
                          Upload image instead
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-center gap-2">
                    {torchSupported && (
                      <button
                        type="button"
                        onClick={toggleTorch}
                        className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                          isTorchOn
                            ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-950'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <Flashlight className="w-3.5 h-3.5" />
                        <span>Light</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setFacingMode((p) => (p === 'environment' ? 'user' : 'environment'))}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <SwitchCamera className="w-3.5 h-3.5" />
                      <span>Flip camera</span>
                    </button>
                  </div>
                </div>
              )}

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
                      e.target.value = '';
                    }}
                  />
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file && file.type.startsWith('image/')) processImageFile(file);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
                      isDragging
                        ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-500/10'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-slate-100/70 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center mb-3 text-slate-600 dark:text-slate-300">
                      <Upload className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Upload QR image
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Drop an invoice screenshot or tap to browse
                    </p>
                  </div>
                  {uploadError && (
                    <p className="text-xs text-rose-600 dark:text-rose-400 font-medium text-center">
                      {uploadError}
                    </p>
                  )}
                </div>
              )}

              {activeTab === 'manual' && (
                <form onSubmit={handleManualSubmit} className="space-y-3">
                  <textarea
                    rows={4}
                    value={manualInput}
                    onChange={(e) => {
                      setManualInput(e.target.value);
                      setManualError(null);
                    }}
                    placeholder='Paste JSON, "Name|Account|Bank|SWIFT", SEPA EPC string, payment URL, or IBAN…'
                    className="w-full p-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono text-slate-900 dark:text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 resize-none"
                  />
                  {manualError && (
                    <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                      {manualError}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-semibold text-xs cursor-pointer"
                  >
                    Parse &amp; verify
                  </button>
                </form>
              )}

              {activeTab === 'presets' && (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                  {REALISTIC_BANKING_QR_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleCapturedRawData(preset.payload)}
                      className="w-full text-left p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 hover:border-emerald-500/40 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-white dark:bg-slate-700 border border-slate-200/80 dark:border-slate-600 flex items-center justify-center text-slate-600 dark:text-slate-200 shrink-0">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {preset.beneficiary}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {preset.bank} · {preset.rail}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                        {preset.amountStr}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
};
