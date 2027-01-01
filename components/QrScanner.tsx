import React, { useState, useRef, useEffect, useCallback } from 'react';
import { triggerHaptic, triggerSuccessHaptic, triggerFailureHaptic } from '../utils/haptics';
import { motion, AnimatePresence } from 'motion/react';
import {
    Check,
    AlertCircle,
    RefreshCw,
    X,
    CameraOff,
    Upload,
    Keyboard,
    ArrowRight,
    Flashlight,
    FlashlightOff,
    SwitchCamera,
    Download,
    ShieldCheck,
    ClipboardPaste,
    Building2,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import {
    applyBankPdfBackgroundAndWatermark,
    generateQrCodeDataUrl,
    embedVerificationQrCodeBlock,
} from '../utils/pdfWatermarkAndQr';
import {
    parseBankingQr,
    formatQrCurrency,
    REALISTIC_BANKING_QR_PRESETS,
} from '../utils/bankingQrParser';

// jsQR loaded via CDN in index.html as fallback when BarcodeDetector is unavailable
declare const jsQR: (data: Uint8ClampedArray, width: number, height: number) => { data: string } | null;

interface QrScannerProps {
    hapticsEnabled: boolean;
    onScan?: (data: string) => void;
    onClose?: () => void;
    onContactSupport?: (context: string) => void;
}

type ScanStatus = 'initializing' | 'scanning' | 'success' | 'error';

/**
 * Validates whether the scanned QR code matches an official First Pacific Bank
 * or recognized institutional clearing recipient format.
 */
export const validateFirstPacificRecipientFormat = (
    data: string
): { isValid: boolean; reason?: string } => {
    if (!data || typeof data !== 'string') {
        return {
            isValid: false,
            reason: 'The scanned QR code is empty or unreadable.',
        };
    }
    const trimmed = data.trim();
    if (trimmed.length < 5) {
        return {
            isValid: false,
            reason: 'Code is too short to contain valid payment details.',
        };
    }

    if (
        trimmed.startsWith('QR-PAY-') ||
        trimmed.startsWith('FPB-') ||
        (trimmed.includes('/verify?') && (trimmed.includes('doc=') || trimmed.includes('tx='))) ||
        trimmed.includes('tx=') ||
        trimmed.includes('ref=')
    ) {
        return { isValid: true };
    }

    const parsed = parseBankingQr(trimmed);
    if (parsed && parsed.isValid) {
        const hasValidAccount = Boolean(
            parsed.accountNumber &&
                parsed.accountNumber !== 'FPB-000000' &&
                parsed.accountNumber !== 'N/A' &&
                parsed.accountNumber.length >= 6
        );
        if (hasValidAccount) {
            return { isValid: true };
        }
    }

    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
        try {
            const json = JSON.parse(trimmed);
            const hasAccount = Boolean(
                json.accountNumber || json.account || json.iban || json.acc || json.recipientId
            );
            const hasIdentity = Boolean(
                json.recipientName || json.fullName || json.name || json.payee || json.bankName
            );
            if (hasAccount || (hasIdentity && json.amount)) {
                return { isValid: true };
            }
        } catch {
            // Invalid JSON
        }
    }

    if (trimmed.includes('|')) {
        const parts = trimmed.split('|').map((p) => p.trim());
        if (parts.length >= 2 && parts[0] && parts[1] && parts[1].length >= 6) {
            return { isValid: true };
        }
    }

    if (trimmed.includes(' // ')) {
        const parts = trimmed.split(' // ').map((p) => p.trim());
        if (parts.length >= 2 && parts[0] && parts[1] && parts[1].length >= 6) {
            return { isValid: true };
        }
    }

    if (
        /^\d{8,18}$/.test(trimmed) ||
        /^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/i.test(trimmed.replace(/\s+/g, ''))
    ) {
        return { isValid: true };
    }

    return {
        isValid: false,
        reason: 'This QR code is not a recognized banking or payment format.',
    };
};

async function decodeQrFromCanvas(canvas: HTMLCanvasElement): Promise<string | null> {
    // 1. Hardware-accelerated native BarcodeDetector fast-path (Chrome, Edge, Android)
    if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
        try {
            const BarcodeDetectorCtor = (window as any).BarcodeDetector;
            const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
            const results = await detector.detect(canvas);
            if (results && results.length > 0 && results[0].rawValue) {
                return String(results[0].rawValue).trim();
            }
        } catch {
            // Fallback to jsQR
        }
    }

    // 2. Universal jsQR fallback (Safari, Firefox, embedded WebViews)
    if (typeof jsQR !== 'undefined') {
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
            try {
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const code = jsQR(imageData.data, imageData.width, imageData.height);
                if (code?.data?.trim()) {
                    return code.data.trim();
                }
            } catch {
                // Ignore frame decode error
            }
        }
    }
    return null;
}

const downloadPdfReceipt = async (dataString: string) => {
    try {
        const parsed = parseBankingQr(dataString);
        const doc = new jsPDF();
        const refId = `QR-${Math.floor(Math.random() * 90000000 + 10000000)}`;
        const dateStr = new Date().toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
        });
        const timeStr = new Date().toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
        });

        const pageWidth = 210;
        const margin = 20;
        const contentWidth = pageWidth - margin * 2;

        applyBankPdfBackgroundAndWatermark(doc, {
            title: 'QR PAYMENT SCAN SUMMARY',
            documentRef: `REF: ${refId}`,
        });

        doc.setTextColor(15, 23, 42);
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(16);
        doc.text('FIRST PACIFIC BANK', margin, 38);

        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text('QR PAYMENT SCAN VERIFICATION  •  FIRST PACIFIC BANK, N.A.', margin, 43);

        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(226, 232, 240);
        doc.rect(margin, 49, contentWidth, 12, 'FD');
        doc.setTextColor(15, 23, 42);
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.text('VERIFIED RECIPIENT SUMMARY', margin + 4, 56.5);

        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text('DATE', margin, 70);
        doc.text('REFERENCE', margin + 70, 70);
        doc.text('RAIL', margin + 130, 70);

        doc.setTextColor(15, 23, 42);
        doc.setFont('Helvetica', 'normal');
        doc.text(`${dateStr} ${timeStr}`, margin, 75);
        doc.text(refId, margin + 70, 75);
        doc.text(parsed.rail, margin + 130, 75);

        if (parsed.amount && parsed.amount > 0) {
            doc.setFillColor(236, 253, 245);
            doc.setDrawColor(167, 243, 208);
            doc.roundedRect(margin, 84, contentWidth, 22, 2, 2, 'FD');
            doc.setTextColor(6, 95, 70);
            doc.setFont('Helvetica', 'bold');
            doc.setFontSize(8.5);
            doc.text('REQUESTED AMOUNT', margin + 6, 92);
            doc.setFontSize(20);
            doc.text(formatQrCurrency(parsed.amount, parsed.currency), margin + 6, 101);
        }

        const startY = parsed.amount ? 118 : 92;
        const fields = [
            ['Recipient', parsed.recipientName],
            ['Account', parsed.accountNumber],
            ['Institution', parsed.bankName],
            ...(parsed.routingNumber ? [['Routing', parsed.routingNumber]] : []),
            ...(parsed.swiftBic ? [['SWIFT / BIC', parsed.swiftBic]] : []),
            ...(parsed.purpose ? [['Memo', parsed.purpose]] : []),
        ];

        doc.setFontSize(9);
        fields.forEach(([label, val], idx) => {
            const y = startY + idx * 8;
            if (idx % 2 === 1) {
                doc.setFillColor(248, 250, 252);
                doc.rect(margin, y - 5.5, contentWidth, 8, 'F');
            }
            doc.setTextColor(100, 116, 139);
            doc.setFont('Helvetica', 'bold');
            doc.text(label, margin + 4, y);
            doc.setTextColor(15, 23, 42);
            doc.setFont('Helvetica', 'normal');
            doc.text(val, margin + 55, y);
        });

        const originHost =
            typeof window !== 'undefined' ? window.location.origin : 'https://firstpacific.bank';
        const verifyPayload = `${originHost}/verify?doc=QR_${refId}&status=VERIFIED`;
        const qrDataUrl = await generateQrCodeDataUrl(verifyPayload, 180);
        embedVerificationQrCodeBlock(doc, qrDataUrl, margin, 240, { width: contentWidth, height: 22 });

        doc.save(`FPB_QR_Summary_${refId}.pdf`);
    } catch (err) {
        console.error('[QrScanner] Receipt PDF generation failed:', err);
    }
};

export const QrScanner: React.FC<QrScannerProps> = ({
    hapticsEnabled,
    onScan,
    onClose,
    onContactSupport,
}) => {
    const [status, setStatus] = useState<ScanStatus>('initializing');
    const [scanResult, setScanResult] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [errorKind, setErrorKind] = useState<'camera' | 'validation' | null>(null);
    const [errorToast, setErrorToast] = useState<string | null>(null);
    const [isShaking, setIsShaking] = useState(false);

    const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
    const [isTorchOn, setIsTorchOn] = useState(false);
    const [isTorchSupported, setIsTorchSupported] = useState(false);
    const isTorchOnRef = useRef(false);

    const [isManualEntryOpen, setIsManualEntryOpen] = useState(false);
    const [manualCodeInput, setManualCodeInput] = useState('');
    const [manualCodeError, setManualCodeError] = useState<string | null>(null);

    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const animationFrameId = useRef<number | undefined>(undefined);
    const streamRef = useRef<MediaStream | undefined>(undefined);
    const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const lastInvalidScanTime = useRef<number>(0);
    const lastInvalidCodeRef = useRef<string>('');
    const isDecodingFrameRef = useRef(false);
    const scanRequestIdRef = useRef(0);
    const forwardTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
            if (forwardTimerRef.current) clearTimeout(forwardTimerRef.current);
        };
    }, []);

    const stopCamera = useCallback(() => {
        if (streamRef.current) {
            const track = streamRef.current.getVideoTracks()[0];
            if (track && isTorchOnRef.current) {
                try {
                    (track as any).applyConstraints({ advanced: [{ torch: false }] }).catch(() => {});
                } catch {
                    // ignore
                }
            }
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = undefined;
        }
        setIsTorchOn(false);
        isTorchOnRef.current = false;
        if (animationFrameId.current) {
            cancelAnimationFrame(animationFrameId.current);
            animationFrameId.current = undefined;
        }
    }, []);

    const toggleTorch = useCallback(async () => {
        const nextState = !isTorchOn;
        triggerHaptic(hapticsEnabled ? 18 : 8);
        setIsTorchOn(nextState);
        isTorchOnRef.current = nextState;

        const track = streamRef.current?.getVideoTracks()[0];
        if (track) {
            try {
                await (track as any).applyConstraints({ advanced: [{ torch: nextState }] });
            } catch {
                // Device may not support hardware torch
            }
        }
    }, [isTorchOn, hapticsEnabled]);

    const triggerInvalidFormatFeedback = useCallback(
        (customReason?: string) => {
            if (hapticsEnabled) triggerFailureHaptic();
            else triggerHaptic(40);

            setIsShaking(true);
            setTimeout(() => setIsShaking(false), 500);

            setErrorToast(
                customReason || 'This QR code is not a recognized banking or payment format.'
            );
            if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
            toastTimeoutRef.current = setTimeout(() => setErrorToast(null), 3800);
        },
        [hapticsEnabled]
    );

    const handleSuccessfulDetection = useCallback(
        (codeData: string) => {
            if (hapticsEnabled) triggerSuccessHaptic();
            else triggerHaptic(20);

            setErrorToast(null);
            setScanResult(codeData);
            setStatus('success');
            stopCamera();
            setIsManualEntryOpen(false);

            // Notify parent cleanly without auto-downloading unsolicited PDFs
            if (onScan) {
                if (forwardTimerRef.current) clearTimeout(forwardTimerRef.current);
                forwardTimerRef.current = setTimeout(() => onScan(codeData), 700);
            }
        },
        [hapticsEnabled, stopCamera, onScan]
    );

    const handleProcessScannedCode = useCallback(
        (codeData: string) => {
            const trimmed = codeData.trim();
            const validation = validateFirstPacificRecipientFormat(trimmed);
            if (!validation.isValid) {
                triggerInvalidFormatFeedback(validation.reason);
                return false;
            }
            handleSuccessfulDetection(trimmed);
            return true;
        },
        [handleSuccessfulDetection, triggerInvalidFormatFeedback]
    );

    const handleImageUpload = useCallback(
        (file: File) => {
            if (!file) return;
            setStatus('initializing');
            setError(null);
            setErrorToast(null);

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
                        const decoded = await decodeQrFromCanvas(canvas);
                        if (decoded) {
                            setStatus('scanning');
                            handleProcessScannedCode(decoded);
                            return;
                        }
                    }
                    setError('No readable QR code found in that image. Try a clearer crop or paste the code.');
                    setErrorKind('validation');
                    if (hapticsEnabled) triggerFailureHaptic();
                    setStatus('error');
                };
                img.onerror = () => {
                    setError('Could not load that image file. Please select a PNG or JPG screenshot.');
                    setErrorKind('validation');
                    setStatus('error');
                };
                img.src = e.target?.result as string;
            };
            reader.readAsDataURL(file);
        },
        [handleProcessScannedCode, hapticsEnabled]
    );

    const handlePasteFromClipboard = useCallback(async () => {
        try {
            const text = await navigator.clipboard.readText();
            if (text && text.trim()) {
                handleProcessScannedCode(text.trim());
            } else {
                setErrorToast('Clipboard is empty. Copy a payment link or QR payload first.');
            }
        } catch {
            setIsManualEntryOpen(true);
        }
    }, [handleProcessScannedCode]);

    useEffect(() => {
        const handlePaste = (e: ClipboardEvent) => {
            // Avoid hijacking normal typing inside manual input
            const target = e.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

            const items = e.clipboardData?.items;
            if (!items) return;
            for (let i = 0; i < items.length; i++) {
                if (items[i].type.indexOf('image') !== -1) {
                    const file = items[i].getAsFile();
                    if (file) handleImageUpload(file);
                    break;
                } else if (items[i].type === 'text/plain') {
                    items[i].getAsString((text) => {
                        if (text && text.trim().length >= 5) {
                            handleProcessScannedCode(text.trim());
                        }
                    });
                    break;
                }
            }
        };
        window.addEventListener('paste', handlePaste);
        return () => window.removeEventListener('paste', handlePaste);
    }, [handleImageUpload, handleProcessScannedCode]);

    const tick = useCallback(() => {
        const video = videoRef.current;
        const canvas = canvasRef.current;

        if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA && !isDecodingFrameRef.current) {
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (ctx) {
                canvas.height = video.videoHeight;
                canvas.width = video.videoWidth;
                ctx.filter = isTorchOnRef.current ? 'contrast(120%) brightness(112%)' : 'none';
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

                isDecodingFrameRef.current = true;
                decodeQrFromCanvas(canvas)
                    .then((decoded) => {
                        isDecodingFrameRef.current = false;
                        if (decoded && streamRef.current) {
                            const validation = validateFirstPacificRecipientFormat(decoded);
                            if (!validation.isValid) {
                                const now = Date.now();
                                if (now - lastInvalidScanTime.current > 2400 || lastInvalidCodeRef.current !== decoded) {
                                    lastInvalidScanTime.current = now;
                                    lastInvalidCodeRef.current = decoded;
                                    triggerInvalidFormatFeedback(validation.reason);
                                }
                                return;
                            }
                            handleProcessScannedCode(decoded);
                        }
                    })
                    .catch(() => {
                        isDecodingFrameRef.current = false;
                    });
            }
        }
        animationFrameId.current = requestAnimationFrame(tick);
    }, [handleProcessScannedCode, triggerInvalidFormatFeedback]);

    const startScan = useCallback(() => {
        const requestId = ++scanRequestIdRef.current;
        setStatus('initializing');
        setError(null);
        setErrorKind(null);
        setErrorToast(null);
        setScanResult(null);
        setIsManualEntryOpen(false);
        isDecodingFrameRef.current = false;

        stopCamera();

        if (
            typeof navigator === 'undefined' ||
            !navigator.mediaDevices ||
            !navigator.mediaDevices.getUserMedia
        ) {
            setError('Camera access is unavailable in this browser. Upload a QR image or enter a code manually.');
            setErrorKind('camera');
            setStatus('error');
            return;
        }

        const acquireStream = async (): Promise<MediaStream> => {
            try {
                return await navigator.mediaDevices.getUserMedia({
                    video: {
                        facingMode,
                        width: { ideal: 1280 },
                        height: { ideal: 720 },
                    },
                });
            } catch (primaryErr: any) {
                const name = primaryErr?.name || '';
                if (
                    name === 'OverconstrainedError' ||
                    name === 'ConstraintNotSatisfiedError' ||
                    name === 'NotFoundError'
                ) {
                    return await navigator.mediaDevices.getUserMedia({ video: true });
                }
                throw primaryErr;
            }
        };

        acquireStream()
            .then((stream) => {
                if (requestId !== scanRequestIdRef.current) {
                    stream.getTracks().forEach((track) => track.stop());
                    return;
                }
                streamRef.current = stream;
                setIsTorchOn(false);
                isTorchOnRef.current = false;

                const track = stream.getVideoTracks()[0];
                if (track) {
                    try {
                        const capabilities = (track.getCapabilities ? track.getCapabilities() : {}) as any;
                        setIsTorchSupported(Boolean(capabilities && 'torch' in capabilities));
                    } catch {
                        setIsTorchSupported(false);
                    }
                }

                const video = videoRef.current;
                if (video) {
                    video.srcObject = stream;
                    video.setAttribute('playsinline', 'true');
                    const handleCanPlay = () => {
                        video.play().catch(() => {});
                        setStatus('scanning');
                        animationFrameId.current = requestAnimationFrame(tick);
                        video.removeEventListener('canplay', handleCanPlay);
                    };
                    video.addEventListener('canplay', handleCanPlay);
                }
            })
            .catch((err: any) => {
                if (requestId !== scanRequestIdRef.current) return;
                const errName = err?.name || '';
                const errMessage = String(err?.message || err || '');
                const isPermissionDenied =
                    errName === 'NotAllowedError' ||
                    errName === 'PermissionDeniedError' ||
                    /permission\s*denied|not\s*allowed/i.test(errMessage);
                const isNotFound = errName === 'NotFoundError' || errName === 'DevicesNotFoundError';
                const isBusy = errName === 'NotReadableError' || errName === 'TrackStartError';

                if (isPermissionDenied) {
                    setError('Camera permission is blocked. Allow camera access in your browser, upload a QR image, or enter the code manually.');
                } else if (isNotFound) {
                    setError('No camera detected on this device. Upload a QR screenshot or enter the code manually.');
                } else if (isBusy) {
                    setError('Your camera is in use by another app. Close it and tap Retry, or upload a QR image.');
                } else {
                    setError('Could not start the camera. Upload a QR image or use manual entry.');
                }
                setErrorKind('camera');
                setStatus('error');
            });
    }, [facingMode, stopCamera, tick]);

    useEffect(() => {
        startScan();
        return () => {
            scanRequestIdRef.current += 1;
            stopCamera();
        };
    }, [startScan, stopCamera]);

    const handleManualCodeSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setManualCodeError(null);
        const cleanInput = manualCodeInput.trim();
        if (!cleanInput) {
            setManualCodeError('Enter a payment link, QR payload, IBAN, or account number.');
            if (hapticsEnabled) triggerFailureHaptic();
            return;
        }
        const validation = validateFirstPacificRecipientFormat(cleanInput);
        if (!validation.isValid) {
            setManualCodeError(validation.reason || 'Unrecognized payment format.');
            triggerInvalidFormatFeedback(validation.reason);
            return;
        }
        handleSuccessfulDetection(cleanInput);
    };

    const parsedPreview = scanResult ? parseBankingQr(scanResult) : null;

    return (
        <div
            className="w-full max-w-sm mx-auto flex flex-col items-center gap-3.5 relative"
            id="custom-qr-scanner-widget"
        >
            {/* Optional top-right close */}
            {onClose && (
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close scanner"
                    className="absolute right-0 -top-1 z-50 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
                >
                    <X className="w-4 h-4" />
                </button>
            )}

            {/* Minimal header */}
            <div className="text-center px-8">
                <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
                    Scan payment QR
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Point your camera at a First Pacific, SEPA, or bank QR code.
                </p>
            </div>

            {/* Minimal Optical Viewfinder */}
            <motion.div
                animate={
                    isShaking
                        ? { x: [0, -10, 10, -6, 6, 0], transition: { duration: 0.42 } }
                        : { x: 0 }
                }
                id="qr-scanner-viewfinder"
                className={`relative w-full aspect-square max-w-[320px] rounded-[1.75rem] overflow-hidden bg-slate-950 border transition-colors duration-200 shadow-[0_16px_40px_rgba(15,23,42,0.16)] ${
                    isShaking
                        ? 'border-rose-500 ring-2 ring-rose-500/25'
                        : status === 'success'
                          ? 'border-emerald-500 ring-2 ring-emerald-500/25'
                          : 'border-slate-200/20 dark:border-slate-700/80'
                }`}
            >
                <video
                    ref={videoRef}
                    muted
                    playsInline
                    className={`w-full h-full object-cover transition-opacity duration-300 ${
                        status === 'success' || isManualEntryOpen ? 'opacity-20' : 'opacity-100'
                    }`}
                />
                <canvas ref={canvasRef} className="hidden" />

                {/* Floating frosted top controls */}
                <div className="absolute top-3 inset-x-3 z-40 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                        {status === 'scanning' && !isManualEntryOpen && (
                            <button
                                type="button"
                                onClick={() =>
                                    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
                                }
                                aria-label="Switch camera"
                                title="Switch camera"
                                className="w-8 h-8 rounded-full bg-slate-900/65 hover:bg-slate-900/85 backdrop-blur-md border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
                            >
                                <SwitchCamera className="w-3.5 h-3.5" />
                            </button>
                        )}
                        {status === 'scanning' && !isManualEntryOpen && isTorchSupported && (
                            <button
                                type="button"
                                id="qr-torch-toggle-btn"
                                onClick={toggleTorch}
                                aria-pressed={isTorchOn}
                                aria-label="Toggle flashlight"
                                title={isTorchOn ? 'Turn off light' : 'Turn on light'}
                                className={`h-8 px-2.5 rounded-full backdrop-blur-md border text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer ${
                                    isTorchOn
                                        ? 'bg-white text-slate-950 border-white'
                                        : 'bg-slate-900/65 hover:bg-slate-900/85 text-white border-white/15'
                                }`}
                            >
                                {isTorchOn ? (
                                    <Flashlight className="w-3.5 h-3.5" />
                                ) : (
                                    <FlashlightOff className="w-3.5 h-3.5" />
                                )}
                            </button>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            triggerHaptic(10);
                            if (isTorchOn) toggleTorch();
                            setIsManualEntryOpen((v) => !v);
                        }}
                        className="h-8 px-3 rounded-full bg-slate-900/65 hover:bg-slate-900/85 backdrop-blur-md border border-white/15 text-white text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                        <Keyboard className="w-3.5 h-3.5" />
                        <span>{isManualEntryOpen ? 'Camera' : 'Manual'}</span>
                    </button>
                </div>

                {/* Initializing state */}
                {status === 'initializing' && !isManualEntryOpen && (
                    <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center gap-2.5 p-6 text-center z-30">
                        <div className="w-7 h-7 border-2 border-white/25 border-t-white rounded-full animate-spin" />
                        <p className="text-xs font-medium text-slate-200">Starting camera…</p>
                    </div>
                )}

                {/* Minimal optical corner reticle & calm sweep */}
                {status === 'scanning' && !isManualEntryOpen && (
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                        {/* Subtle matte mask */}
                        <div className="absolute inset-0 bg-slate-950/25" />

                        <div className="relative w-[204px] h-[204px] rounded-2xl overflow-hidden shadow-[0_0_0_999px_rgba(2,6,23,0.32)]">
                            {/* Razor-thin L-corner brackets */}
                            <div className={`absolute top-0 left-0 w-7 h-7 border-t-2 border-l-2 rounded-tl-xl transition-colors ${isShaking ? 'border-rose-400' : 'border-white'}`} />
                            <div className={`absolute top-0 right-0 w-7 h-7 border-t-2 border-r-2 rounded-tr-xl transition-colors ${isShaking ? 'border-rose-400' : 'border-white'}`} />
                            <div className={`absolute bottom-0 left-0 w-7 h-7 border-b-2 border-l-2 rounded-bl-xl transition-colors ${isShaking ? 'border-rose-400' : 'border-white'}`} />
                            <div className={`absolute bottom-0 right-0 w-7 h-7 border-b-2 border-r-2 rounded-br-xl transition-colors ${isShaking ? 'border-rose-400' : 'border-white'}`} />

                            {/* Single smooth scan line */}
                            <motion.div
                                initial={{ y: 8 }}
                                animate={{ y: [8, 192, 8] }}
                                transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                                className={`absolute left-3 right-3 h-[1.5px] rounded-full ${
                                    isShaking
                                        ? 'bg-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.8)]'
                                        : 'bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.8)]'
                                }`}
                            />
                        </div>

                        {/* Subtle bottom live status pill */}
                        <div className="absolute bottom-3.5 inset-x-0 flex justify-center">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/70 backdrop-blur-md border border-white/10 text-[11px] font-medium text-white">
                                <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                        isShaking ? 'bg-rose-400' : 'bg-emerald-400 animate-pulse'
                                    }`}
                                />
                                {isShaking ? 'Unrecognized code' : 'Align code within frame'}
                            </span>
                        </div>
                    </div>
                )}

                {/* Manual Code Entry overlay */}
                <AnimatePresence>
                    {isManualEntryOpen && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-white dark:bg-slate-900 p-5 flex flex-col justify-center z-30 text-left"
                        >
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                                Enter payment code
                            </h3>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 mb-3">
                                Paste a payment link, QR string, IBAN, or account number.
                            </p>

                            <form onSubmit={handleManualCodeSubmit} className="space-y-2.5">
                                <textarea
                                    rows={3}
                                    value={manualCodeInput}
                                    onChange={(e) => {
                                        setManualCodeInput(e.target.value);
                                        setManualCodeError(null);
                                    }}
                                    placeholder="Account number, IBAN, payment URL, or JSON payload"
                                    autoFocus
                                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white placeholder:text-slate-400 outline-none resize-none"
                                />
                                {manualCodeError && (
                                    <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                                        {manualCodeError}
                                    </p>
                                )}
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setIsManualEntryOpen(false)}
                                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                        <span>Verify</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Crisp Scan Success Lock-on */}
                <AnimatePresence>
                    {status === 'success' && parsedPreview && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0 }}
                            id="qr-success-animation-pane"
                            className="absolute inset-0 bg-white dark:bg-slate-900 flex flex-col items-center justify-center text-center p-5 z-40"
                        >
                            <div className="w-12 h-12 rounded-full bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950 flex items-center justify-center mb-3 shadow-sm">
                                <Check className="w-6 h-6 stroke-[2.5]" />
                            </div>
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                                Code verified
                            </h3>
                            <p className="text-xs text-slate-600 dark:text-slate-300 font-medium mt-1 truncate max-w-[230px]">
                                {parsedPreview.recipientName}
                            </p>
                            {parsedPreview.amountFormatted && (
                                <p className="text-lg font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
                                    {parsedPreview.amountFormatted}
                                </p>
                            )}
                            <p className="text-[11px] text-slate-400 mt-1 truncate max-w-[230px]">
                                {parsedPreview.bankName} · {parsedPreview.displayAccountNumber}
                            </p>

                            <div className="flex items-center gap-2 mt-4">
                                {scanResult && (
                                    <button
                                        type="button"
                                        onClick={() => downloadPdfReceipt(scanResult)}
                                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 transition-colors cursor-pointer"
                                    >
                                        <Download className="w-3 h-3" />
                                        Summary PDF
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={startScan}
                                    className="px-3 py-1.5 rounded-lg text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-colors cursor-pointer"
                                >
                                    Scan again
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Camera / Validation Error Fallback */}
                <AnimatePresence>
                    {status === 'error' && !isManualEntryOpen && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            id="qr-error-overlay-pane"
                            className="absolute inset-0 bg-slate-50 dark:bg-slate-900 flex flex-col items-center justify-center text-center p-5 z-40"
                        >
                            <div
                                className={`w-11 h-11 rounded-full flex items-center justify-center mb-3 ${
                                    errorKind === 'camera'
                                        ? 'bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                                        : 'bg-rose-100 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                }`}
                            >
                                {errorKind === 'camera' ? (
                                    <CameraOff className="w-5 h-5" />
                                ) : (
                                    <AlertCircle className="w-5 h-5" />
                                )}
                            </div>
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                                {errorKind === 'camera' ? 'Camera unavailable' : 'Scan failed'}
                            </h3>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed max-w-[240px]">
                                {error}
                            </p>
                            <div className="flex flex-wrap gap-2 mt-4 w-full max-w-[240px]">
                                <button
                                    type="button"
                                    onClick={startScan}
                                    className="flex-1 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-950 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                    Retry
                                </button>
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="flex-1 py-2 px-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                    <Upload className="w-3.5 h-3.5" />
                                    Upload
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>

            {/* Inline error toast */}
            <AnimatePresence>
                {errorToast && (
                    <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        id="qr-error-toast"
                        role="alert"
                        className="w-full max-w-[320px] rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 px-3 py-2 flex items-center justify-between gap-2 text-left"
                    >
                        <div className="flex items-center gap-2 min-w-0">
                            <AlertCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                            <span className="text-[11px] font-medium text-rose-800 dark:text-rose-200 leading-snug">
                                {errorToast}
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setErrorToast(null)}
                            aria-label="Dismiss error"
                            className="p-1 text-rose-500 hover:text-rose-700 dark:hover:text-rose-200 cursor-pointer shrink-0"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Clean action bar: Upload, Paste, Manual */}
            <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImageUpload(file);
                    e.target.value = '';
                }}
            />
            <div className="w-full max-w-[320px] grid grid-cols-3 gap-2">
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="py-2.5 px-2 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                    <Upload className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    <span>Upload</span>
                </button>
                <button
                    type="button"
                    onClick={handlePasteFromClipboard}
                    className="py-2.5 px-2 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                    <ClipboardPaste className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    <span>Paste</span>
                </button>
                <button
                    type="button"
                    onClick={() => setIsManualEntryOpen(true)}
                    className="py-2.5 px-2 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                    <Keyboard className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    <span>Manual</span>
                </button>
            </div>

            {/* Subtle collapsible Quick Test Presets */}
            <details className="w-full max-w-[320px] rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 group" id="qr-simulation-tools">
                <summary className="px-3.5 py-2.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 cursor-pointer flex items-center justify-between list-none hover:text-slate-800 dark:hover:text-slate-200 transition-colors">
                    <span className="inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        Try a sample payment QR
                    </span>
                    <span className="text-[10px] transition-transform group-open:rotate-90">▸</span>
                </summary>
                <div className="px-2.5 pb-2.5 space-y-1.5">
                    {REALISTIC_BANKING_QR_PRESETS.slice(0, 3).map((preset) => (
                        <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleProcessScannedCode(preset.payload)}
                            className="w-full text-left px-3 py-2 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70 hover:border-emerald-500/40 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                        >
                            <div className="flex items-center gap-2 min-w-0">
                                <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                                    <Building2 className="w-3.5 h-3.5" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[11px] font-semibold text-slate-900 dark:text-white truncate">
                                        {preset.beneficiary}
                                    </p>
                                    <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                        {preset.bank} · {preset.rail}
                                    </p>
                                </div>
                            </div>
                            <span className="text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                                {preset.amountStr.replace(' USD', '').replace(' EUR', '')}
                            </span>
                        </button>
                    ))}
                </div>
            </details>

            {onContactSupport && (
                <button
                    type="button"
                    onClick={() => onContactSupport('QR_SCANNER_ISSUE')}
                    className="text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                >
                    Need help scanning?
                </button>
            )}
        </div>
    );
};
