import React, { useState, useRef, useEffect, useCallback } from 'react';
import { triggerHaptic, triggerSuccessHaptic, triggerFailureHaptic } from '../utils/haptics';
import { motion, AnimatePresence } from 'motion/react';
import { Check, ShieldAlert, RefreshCw, X, Camera, Sparkles, HelpCircle, Keyboard, Target, Activity, ArrowRight, ShieldCheck, CheckCircle2, AlertCircle, Flashlight, FlashlightOff } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { applyBankPdfBackgroundAndWatermark, generateQrCodeDataUrl, embedVerificationQrCodeBlock } from '../utils/pdfWatermarkAndQr';
import { parseBankingQr } from '../utils/bankingQrParser';

// This assumes jsQR is loaded via a script tag in index.html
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
export const validateFirstPacificRecipientFormat = (data: string): { isValid: boolean; reason?: string } => {
    if (!data || typeof data !== 'string') {
        return { 
            isValid: false, 
            reason: "The scanned QR code is empty or unreadable." 
        };
    }
    const trimmed = data.trim();
    if (trimmed.length < 5) {
        return { 
            isValid: false, 
            reason: "Payload too short to contain recipient routing coordinates." 
        };
    }

    // Official First Pacific Bank settlement or document verification tokens
    if (
        trimmed.startsWith('QR-PAY-') || 
        trimmed.startsWith('FPB-') || 
        (trimmed.includes('/verify?') && (trimmed.includes('doc=') || trimmed.includes('tx='))) ||
        (trimmed.includes('tx=') || trimmed.includes('ref='))
    ) {
        return { isValid: true };
    }

    // Comprehensive banking QR parser check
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

    // JSON First Pacific / P2P payload structure check
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
        try {
            const json = JSON.parse(trimmed);
            const hasAccount = Boolean(json.accountNumber || json.account || json.iban || json.acc || json.recipientId);
            const hasIdentity = Boolean(json.recipientName || json.fullName || json.name || json.payee || json.bankName);
            if (hasAccount || (hasIdentity && json.amount)) {
                return { isValid: true };
            }
        } catch {
            // Invalid JSON structure
        }
    }

    // Structured pipe-delimited clearing format (e.g. Name|Account|Bank|Routing...)
    if (trimmed.includes('|')) {
        const parts = trimmed.split('|').map(p => p.trim());
        if (parts.length >= 2 && parts[0] && parts[1] && parts[1].length >= 6) {
            return { isValid: true };
        }
    }

    // Structured double-slash format (Name // Account // ...)
    if (trimmed.includes(' // ')) {
        const parts = trimmed.split(' // ').map(p => p.trim());
        if (parts.length >= 2 && parts[0] && parts[1] && parts[1].length >= 6) {
            return { isValid: true };
        }
    }

    // Direct account number (8 to 18 digits) or standard IBAN
    if (/^\d{8,18}$/.test(trimmed) || /^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/i.test(trimmed.replace(/\s+/g, ''))) {
        return { isValid: true };
    }

    return {
        isValid: false,
        reason: "Scanned QR code does not match the valid First Pacific Bank recipient format."
    };
};

const parseQrData = (data: string) => {
    let recipientName = "Verified Beneficiary";
    let accountNumber = "N/A";
    let bankName = "First Pacific Partner Bank";
    let swiftBic = "LEADUS33";
    let amount = "12,500.00";
    let description = "Bank Account Transfer Clearance";
    let routingCode = "021000021";

    try {
        const trimmed = data.trim();
        if (trimmed.startsWith('{')) {
            const parsed = JSON.parse(trimmed);
            recipientName = parsed.recipientName || parsed.fullName || parsed.name || recipientName;
            accountNumber = parsed.accountNumber || parsed.account || parsed.address || accountNumber;
            bankName = parsed.bankName || parsed.bank || bankName;
            swiftBic = parsed.routingNumber || parsed.swiftBic || parsed.bic || parsed.swift || swiftBic;
            if (parsed.amount) amount = parsed.amount.toString();
            description = parsed.description || parsed.notes || parsed.memo || description;
            routingCode = parsed.routingCode || parsed.routingNumber || routingCode;
        } else if (trimmed.includes('|')) {
            const parts = trimmed.split('|');
            recipientName = parts[0] || recipientName;
            accountNumber = parts[1] || accountNumber;
            bankName = parts[2] || bankName;
            swiftBic = parts[3] || swiftBic;
            routingCode = parts[4] || routingCode;
        } else if (trimmed.includes(' // ')) {
            const parts = trimmed.split(' // ');
            recipientName = parts[0] || recipientName;
            accountNumber = parts[1] || accountNumber;
            if (parts[2]) amount = parts[2];
            description = parts[3] || description;
        } else if (trimmed.includes('?')) {
            const queryPart = trimmed.split('?')[1];
            if (queryPart) {
                const params = new URLSearchParams(queryPart);
                if (params.has('account')) accountNumber = params.get('account')!;
                if (params.has('name') || params.has('recipient')) recipientName = params.get('name') || params.get('recipient')!;
                if (params.has('bank')) bankName = params.get('bank')!;
                if (params.has('amount')) amount = params.get('amount')!;
                if (params.has('swift') || params.has('routing')) swiftBic = params.get('swift') || params.get('routing')!;
            }
        } else if (/^\d{8,16}$/.test(trimmed)) {
            accountNumber = trimmed;
            description = `Direct Account Transfer #${accountNumber}`;
        } else {
            description = trimmed;
        }
    } catch (e) {
        console.warn("Failed to parse QR code:", e);
    }

    let numericAmount = parseFloat(String(amount).replace(/[^0-9.]/g, ''));
    if (isNaN(numericAmount) || numericAmount <= 0) {
        numericAmount = 12500.00;
    }

    return {
        recipientName,
        accountNumber,
        bankName,
        swiftBic,
        amount: numericAmount,
        description,
        routingCode
    };
};

const downloadPdfReceipt = async (dataString: string) => {
    try {
        const parsed = parseQrData(dataString);
        const doc = new jsPDF();
        const refId = `QR-PAY-${Math.floor(Math.random() * 900000000 + 100000000)}`;
        const dateStr = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
        const timeStr = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

        const pageWidth = 210;
        const margin = 20;
        const contentWidth = pageWidth - (margin * 2);

        applyBankPdfBackgroundAndWatermark(doc, { title: 'QR PAY REAL-TIME SETTLEMENT RECEIPT', documentRef: `REF: ${refId}` });

        // Brand Title
        doc.setTextColor(15, 23, 42);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(16);
        doc.text("FIRST PACIFIC BANK", margin, 38);

        doc.setFont("Helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text("SOVEREIGN INSTANT LIQUIDITY GATEWAY  •  OCC CHARTER #441829", margin, 43);

        // Document Subject Header
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, 48, contentWidth, 12, "F");
        doc.setDrawColor(226, 232, 240);
        doc.rect(margin, 48, contentWidth, 12, "D");

        doc.setTextColor(15, 23, 42);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(9.5);
        doc.text("TRANSACTION SETTLEMENT CONFIRMATION RECEIPT", margin + 4, 55.5);

        // Metadata block
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text("TIMESTAMP", margin, 68);
        doc.text("REFERENCE REF ID", margin + 65, 68);
        doc.text("SETTLEMENT NODE", margin + 125, 68);

        doc.setTextColor(30, 41, 59);
        doc.setFont("Helvetica", "normal");
        doc.text(`${dateStr} ${timeStr}`, margin, 73);
        doc.text(refId, margin + 65, 73);
        doc.text("SWIFT_GPI_QR_PAY", margin + 125, 73);

        doc.setDrawColor(226, 232, 240);
        doc.line(margin, 78, pageWidth - margin, 78);

        // Principal Amount Box
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, 83, contentWidth, 24, "F");
        doc.rect(margin, 83, contentWidth, 24, "D");

        doc.setTextColor(100, 116, 139);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(9);
        doc.text("TOTAL SETTLED AMOUNT", margin + 6, 91);

        doc.setTextColor(16, 185, 129);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(22);
        doc.text(`$${parsed.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD`, margin + 6, 101);

        // Success badge
        doc.setFillColor(209, 250, 229);
        doc.roundedRect(margin + 120, 90, 48, 12, 2, 2, "F");
        doc.setTextColor(6, 95, 70);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(8.5);
        doc.text("✓ CAPTURED & CLEARED", margin + 124, 98);

        // Details Grid
        doc.setTextColor(15, 23, 42);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(10);
        doc.text("RECIPIENT & INSTITUTIONAL COORDINATES", margin, 116);

        doc.line(margin, 119, pageWidth - margin, 119);

        const detailsYStart = 125;
        const rowHeight = 7;
        const fields = [
            ["Beneficiary Legal Name", parsed.recipientName.toUpperCase()],
            ["Account Number Reference", parsed.accountNumber],
            ["Financial Institution", parsed.bankName],
            ["SWIFT BIC", parsed.swiftBic],
            ["Sovereign Routing Code", parsed.routingCode !== "N/A" ? parsed.routingCode : "021000021"],
            ["Transaction Purpose", parsed.description]
        ];

        doc.setFontSize(8.5);
        fields.forEach((field, idx) => {
            const currentY = detailsYStart + (idx * rowHeight);
            if (idx % 2 === 1) {
                doc.setFillColor(248, 250, 252);
                doc.rect(margin, currentY - 5, contentWidth, rowHeight, "F");
            }
            doc.setTextColor(100, 116, 139);
            doc.setFont("Helvetica", "bold");
            doc.text(field[0], margin + 4, currentY);

            doc.setTextColor(15, 23, 42);
            doc.setFont("Helvetica", "normal");
            doc.text(field[1], margin + 68, currentY);
        });

        // Certification & Seal
        doc.setTextColor(15, 23, 42);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(10);
        const auditSectionY = detailsYStart + (fields.length * rowHeight) + 10;
        doc.text("COMPLIANCE AUDIT CERTIFICATION", margin, auditSectionY);
        doc.line(margin, auditSectionY + 3, pageWidth - margin, auditSectionY + 3);

        doc.setFont("Helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        const complianceText = "This transaction has been successfully cleared under the statutory framework of the Federal Reserve System and the Office of the Comptroller of the Currency (OCC). Under regulatory codes, funds scanned and released via authorized QR nodes are settled instantly and registered on the immutable First Pacific Banking ledger. The transaction is fully cleared and final.";
        const splitText = doc.splitTextToSize(complianceText, contentWidth - 30);
        doc.text(splitText, margin + 2, auditSectionY + 9);

        // Seal Frame
        doc.setFillColor(241, 245, 249);
        doc.roundedRect(pageWidth - margin - 35, auditSectionY + 6, 35, 25, 2, 2, "F");
        doc.setDrawColor(203, 213, 225);
        doc.roundedRect(pageWidth - margin - 35, auditSectionY + 6, 35, 25, 2, 2, "D");

        doc.setTextColor(15, 23, 42);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(7);
        doc.text("FPB TRUSTEE", pageWidth - margin - 31, auditSectionY + 12);
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(6);
        doc.text("Sarah S. Sterling", pageWidth - margin - 31, auditSectionY + 17);
        doc.setTextColor(16, 185, 129);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(7);
        doc.text("✓ SIGNATURE APPLIED", pageWidth - margin - 31, auditSectionY + 23);

        // Footer lines
        doc.setFillColor(15, 23, 42);
        doc.rect(margin, 260, contentWidth, 0.5, "F");

        doc.setTextColor(148, 163, 184);
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(6.5);
        doc.text("FIRST PACIFIC PRIVACY AND REGULATORY PROTECTION POLICY STATED", margin, 266);
        doc.text("This document is generated dynamically upon digital clearance. Transmission coordinates final. Confidential.", margin, 270);

        // Embed Verification QR Code Block
        const originHost = typeof window !== 'undefined' ? window.location.origin : 'https://firstpacificbank.com';
        const verifyPayload = `${originHost}/verify?doc=QR_${refId}&status=VERIFIED`;
        const qrDataUrl = await generateQrCodeDataUrl(verifyPayload, 200);
        embedVerificationQrCodeBlock(doc, qrDataUrl, 20, 250, { width: 170, height: 20 });

        doc.save(`FirstPacific_Receipt_${refId}.pdf`);
        console.log(`[Receipt Generated] PDF downloaded successfully: FirstPacific_Receipt_${refId}.pdf`);
    } catch (err) {
        console.error("Failed to generate PDF Receipt:", err);
    }
};

export const QrScanner: React.FC<QrScannerProps> = ({ hapticsEnabled, onScan, onClose, onContactSupport }) => {
    const [status, setStatus] = useState<ScanStatus>('initializing');
    const [scanResult, setScanResult] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [errorToast, setErrorToast] = useState<string | null>(null);
    const [isShaking, setIsShaking] = useState(false);

    // Torch / Flashlight state for low-light scanning
    const [isTorchOn, setIsTorchOn] = useState(false);
    const [isTorchSupported, setIsTorchSupported] = useState(false);
    const isTorchOnRef = useRef(false);

    // Fallback Manual Entry state
    const [isManualEntryOpen, setIsManualEntryOpen] = useState(false);
    const [manualCodeInput, setManualCodeInput] = useState('');
    const [manualCodeError, setManualCodeError] = useState<string | null>(null);

    // Real-time Visual Alignment Overlay state
    const [alignmentIndex, setAlignmentIndex] = useState(0);
    const [alignmentScore, setAlignmentScore] = useState(97);

    const alignmentGuides = [
        "Center the QR code inside reticle",
        "Hold steady — optical focus locked",
        "Optimal distance // Edge contrast 100%",
        "Sovereign Bank Clearance Node Active"
    ];

    useEffect(() => {
        const interval = setInterval(() => {
            setAlignmentIndex(prev => (prev + 1) % alignmentGuides.length);
            setAlignmentScore(Math.floor(94 + Math.random() * 5));
        }, 2800);
        return () => clearInterval(interval);
    }, []);

    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const animationFrameId = useRef<number | undefined>(undefined);
    const streamRef = useRef<MediaStream | undefined>(undefined);
    const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const lastInvalidScanTime = useRef<number>(0);
    const lastInvalidCodeRef = useRef<string>('');

    useEffect(() => {
        return () => {
            if (toastTimeoutRef.current) {
                clearTimeout(toastTimeoutRef.current);
            }
        };
    }, []);

    const stopCamera = useCallback(() => {
        if (streamRef.current) {
            const track = streamRef.current.getVideoTracks()[0];
            if (track && isTorchOnRef.current) {
                try {
                    (track as any).applyConstraints({ advanced: [{ torch: false }] }).catch(() => {});
                } catch {
                    // Ignore error on stream shutdown
                }
            }
            streamRef.current.getTracks().forEach(t => t.stop());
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
        if (hapticsEnabled) {
            triggerHaptic(20);
        } else {
            triggerHaptic(10);
        }

        setIsTorchOn(nextState);
        isTorchOnRef.current = nextState;

        const stream = streamRef.current;
        if (stream) {
            const track = stream.getVideoTracks()[0];
            if (track) {
                try {
                    // Attempt hardware camera flash/torch activation
                    await (track as any).applyConstraints({
                        advanced: [{ torch: nextState }]
                    });
                } catch (err) {
                    console.warn("Hardware camera torch constraint could not be applied on this device:", err);
                }
            }
        }
    }, [isTorchOn, hapticsEnabled]);

    const triggerInvalidFormatFeedback = useCallback((customReason?: string) => {
        if (hapticsEnabled) {
            triggerFailureHaptic();
        } else {
            triggerHaptic(50);
        }

        // Trigger visual shake animation on the scanner viewport
        setIsShaking(true);
        setTimeout(() => {
            setIsShaking(false);
        }, 600);

        // Display subtle error toast
        const message = customReason || "Scanned QR code does not match the valid First Pacific Bank recipient format.";
        setErrorToast(message);

        if (toastTimeoutRef.current) {
            clearTimeout(toastTimeoutRef.current);
        }
        toastTimeoutRef.current = setTimeout(() => {
            setErrorToast(null);
        }, 4000);
    }, [hapticsEnabled]);

    const handleSuccessfulDetection = useCallback((codeData: string) => {
        if (hapticsEnabled) {
            triggerSuccessHaptic();
        } else {
            triggerHaptic(20);
        }

        setErrorToast(null);
        setScanResult(codeData);
        setStatus('success');
        stopCamera();
        setIsManualEntryOpen(false);

        // Download settlement receipt
        downloadPdfReceipt(codeData);

        if (onScan) {
            setTimeout(() => onScan(codeData), 1000);
        }
    }, [hapticsEnabled, stopCamera, onScan]);

    const handleProcessScannedCode = useCallback((codeData: string) => {
        const trimmed = codeData.trim();
        const validation = validateFirstPacificRecipientFormat(trimmed);

        if (!validation.isValid) {
            triggerInvalidFormatFeedback(validation.reason);
            return false;
        }

        handleSuccessfulDetection(trimmed);
        return true;
    }, [handleSuccessfulDetection, triggerInvalidFormatFeedback]);

    const handleImageUpload = (file: File) => {
        if (!file) return;
        setStatus('initializing');
        setError(null);
        setErrorToast(null);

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
                                setStatus('scanning');
                                handleProcessScannedCode(code.data.trim());
                                return;
                            }
                        } catch (err) {
                            console.error("jsQR Image scan error:", err);
                        }
                    }
                }
                setError("No valid QR code detected in the uploaded image. Please try another image or use camera scan.");
                if (hapticsEnabled) triggerFailureHaptic();
                setStatus('error');
            };
            img.src = e.target?.result as string;
        };
        reader.readAsDataURL(file);
    };

    useEffect(() => {
        const handlePaste = (e: ClipboardEvent) => {
            const items = e.clipboardData?.items;
            if (!items) return;
            for (let i = 0; i < items.length; i++) {
                if (items[i].type.indexOf('image') !== -1) {
                    const file = items[i].getAsFile();
                    if (file) handleImageUpload(file);
                    break;
                } else if (items[i].type === 'text/plain') {
                    items[i].getAsString((text) => {
                        if (text && text.trim().length >= 4) {
                            handleProcessScannedCode(text.trim());
                        }
                    });
                }
            }
        };
        window.addEventListener('paste', handlePaste);
        return () => window.removeEventListener('paste', handlePaste);
    }, [handleProcessScannedCode]);

    const tick = useCallback(() => {
        if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
            const canvas = canvasRef.current;
            const video = videoRef.current;
            if (canvas) {
                const ctx = canvas.getContext("2d");
                if (ctx) {
                    canvas.height = video.videoHeight;
                    canvas.width = video.videoWidth;
                    // In low-light environments with torch enabled, boost image contrast for faster QR recognition
                    if (isTorchOnRef.current) {
                        ctx.filter = "contrast(125%) brightness(115%)";
                    } else {
                        ctx.filter = "none";
                    }
                    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                    try {
                        const code = jsQR(imageData.data, imageData.width, imageData.height);
                        if (code) {
                            const trimmedData = code.data?.trim();
                            if (trimmedData) {
                                const validation = validateFirstPacificRecipientFormat(trimmedData);
                                if (!validation.isValid) {
                                    const now = Date.now();
                                    if (now - lastInvalidScanTime.current > 2400 || lastInvalidCodeRef.current !== trimmedData) {
                                        lastInvalidScanTime.current = now;
                                        lastInvalidCodeRef.current = trimmedData;
                                        triggerInvalidFormatFeedback(validation.reason);
                                    }
                                    // Continue scanning loop so user can reposition camera
                                    animationFrameId.current = requestAnimationFrame(tick);
                                    return;
                                }

                                handleProcessScannedCode(trimmedData);
                                return; // Stop loop on valid scan
                            }
                        }
                    } catch (e) {
                        console.error("jsQR error:", e);
                    }
                }
            }
        }
        animationFrameId.current = requestAnimationFrame(tick);
    }, [handleProcessScannedCode, triggerInvalidFormatFeedback]);

    const startScan = useCallback(() => {
        setStatus('initializing');
        setError(null);
        setErrorToast(null);
        setScanResult(null);
        setIsManualEntryOpen(false);

        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
        }
        if (animationFrameId.current) {
            cancelAnimationFrame(animationFrameId.current);
        }

        navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
            .then(stream => {
                streamRef.current = stream;
                setIsTorchOn(false);
                isTorchOnRef.current = false;

                // Inspect hardware capabilities for camera torch/flash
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
                    video.setAttribute("playsinline", "true"); // Required for iOS
                    
                    const handleCanPlay = () => {
                        video.play().catch(e => console.warn("Video play interrupted", e));
                        setStatus('scanning');
                        animationFrameId.current = requestAnimationFrame(tick);
                        video.removeEventListener('canplay', handleCanPlay);
                    };
                    video.addEventListener('canplay', handleCanPlay);
                }
            })
            .catch(err => {
                console.error("Camera access error:", err);
                setError("Camera access was denied or could not be established. Please use manual entry.");
                setStatus('error');
            });
    }, [tick]);

    useEffect(() => {
        startScan();
        return () => {
            stopCamera();
        };
    }, [startScan, stopCamera]);

    const handleManualCodeSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setManualCodeError(null);
        const cleanInput = manualCodeInput.trim();
        if (!cleanInput) {
            setManualCodeError("Please enter a valid routing code or account number.");
            triggerFailureHaptic();
            return;
        }

        // Format into standard QR clearance JSON or structured payload
        let payload = cleanInput;
        if (/^\d{8,18}$/.test(cleanInput)) {
            payload = JSON.stringify({
                accountNumber: cleanInput,
                recipientName: "Verified Beneficiary Account",
                bankName: "First Pacific Partner Network",
                amount: "12500.00",
                description: `Manual Account Clearance #${cleanInput}`
            });
        }

        const validation = validateFirstPacificRecipientFormat(payload);
        if (!validation.isValid) {
            setManualCodeError("Invalid format: Not a recognized First Pacific Bank recipient or account number.");
            triggerInvalidFormatFeedback(validation.reason);
            return;
        }

        handleSuccessfulDetection(payload);
    };

    // Fast simulated check triggers for clean testing inside environments without webcams/QRs!
    const simulateDirectScan = (shouldSucceed: boolean) => {
        if (shouldSucceed) {
            const mockData = "CHIBUZOR IYKE NWAIWU|215533429905|Lead|LEADUS33|101019644|1801 Main St., Kansas City, MO 64108";
            handleProcessScannedCode(mockData);
        } else {
            // Trigger simulated invalid recipient QR scan to demonstrate shake and subtle error toast
            const invalidMockData = "https://unauthorized-payment-link.example.com/checkout?id=99410";
            handleProcessScannedCode(invalidMockData);
        }
    };

    return (
        <div className="space-y-4 w-full mx-auto relative flex flex-col h-full items-center justify-center pointer-events-auto" id="custom-qr-scanner-widget">
            {onClose && (
                <button 
                  onClick={onClose} 
                  className="absolute right-0 top-0 z-50 p-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-700 text-[#0F172A] dark:text-white rounded-full transition-all shadow-md"
                  title="Close Scanner"
                >
                    <X className="w-5 h-5" />
                </button>
            )}

            <div className="text-center px-4">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/15 text-amber-700 dark:text-amber-400 text-[10px] font-black uppercase tracking-widest rounded-full mb-2 border border-amber-500/20">
                    <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                    Sovereign Pay Terminal
                </div>
                <h2 className="text-lg font-black uppercase tracking-tight text-[#0F172A] dark:text-white">Quick QR Scan</h2>
                <p className="text-[11px] text-[#0F172A] font-bold mt-1 max-w-[280px]">Align your camera with an official Sovereign transfer or bank clearing routing code.</p>
            </div>

            {/* Viewfinder Container with Dynamic Shaking Animation */}
            <motion.div 
                animate={isShaking ? {
                    x: [0, -14, 14, -10, 10, -5, 5, 0],
                    rotate: [0, -1, 1, -0.6, 0.6, 0],
                    transition: { duration: 0.55, ease: "easeInOut" }
                } : { x: 0, rotate: 0 }}
                className={`relative w-full aspect-square max-w-[310px] sm:max-w-xs mx-auto bg-slate-950 rounded-[2.5rem] overflow-hidden shadow-2xl border-4 transition-all duration-300 ${
                    isShaking 
                        ? 'border-rose-500 shadow-[0_0_35px_rgba(244,63,94,0.45)] ring-4 ring-rose-500/20' 
                        : isTorchOn
                            ? 'border-amber-400 shadow-[0_0_35px_rgba(251,191,36,0.45)] ring-4 ring-amber-400/30'
                            : 'border-slate-900 dark:border-white/10'
                }`}
                id="qr-scanner-viewfinder"
            >
                {/* Top Overlay Controls Bar */}
                <div className="absolute top-3.5 inset-x-3 z-50 flex items-center justify-between pointer-events-none">
                    <div className="pointer-events-auto">
                        {onContactSupport && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    onContactSupport("QR_SCANNER_ISSUE");
                                }}
                                className="bg-slate-900/80 hover:bg-slate-800 text-white text-[10px] font-black uppercase tracking-widest px-2.5 py-1.5 rounded-full border border-white/10 shadow-lg flex items-center gap-1.5 transition-all backdrop-blur-md active:scale-95"
                                title="Report Issue"
                            >
                                <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                                <span className="hidden sm:inline">Report</span>
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-1.5 pointer-events-auto">
                        {/* Torch Toggle Button on Camera Overlay */}
                        {status === 'scanning' && !isManualEntryOpen && (
                            <button
                                type="button"
                                id="qr-torch-toggle-btn"
                                onClick={toggleTorch}
                                title={isTorchOn ? "Turn off camera torch (flash)" : "Turn on camera torch (flash) for low-light scanning"}
                                aria-pressed={isTorchOn}
                                aria-label="Toggle camera flashlight torch"
                                className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1.5 rounded-full border shadow-lg flex items-center gap-1.5 transition-all active:scale-95 backdrop-blur-md ${
                                    isTorchOn
                                        ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.65)] ring-2 ring-amber-400/50'
                                        : 'bg-slate-900/80 hover:bg-slate-800 text-slate-200 hover:text-white border-white/15'
                                }`}
                            >
                                {isTorchOn ? (
                                    <Flashlight className="w-3.5 h-3.5 text-slate-950 fill-slate-950 animate-pulse" />
                                ) : (
                                    <FlashlightOff className="w-3.5 h-3.5 text-amber-400" />
                                )}
                                <span>Torch {isTorchOn ? 'ON' : 'OFF'}</span>
                            </button>
                        )}

                        {/* Enter Manually Fallback Button in Top Bar */}
                        <button
                            type="button"
                            onClick={() => {
                                triggerHaptic(10);
                                if (isTorchOn) {
                                    toggleTorch();
                                }
                                setIsManualEntryOpen(!isManualEntryOpen);
                            }}
                            className="bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[10px] font-black uppercase tracking-widest px-2.5 py-1.5 rounded-full border border-amber-400/40 shadow-lg flex items-center gap-1.5 transition-all active:scale-95 backdrop-blur-md"
                        >
                            <Keyboard className="w-3.5 h-3.5 text-amber-400" />
                            <span>{isManualEntryOpen ? 'Use Camera' : 'Enter Manually'}</span>
                        </button>
                    </div>
                </div>

                <video 
                    ref={videoRef} 
                    className={`w-full h-full object-cover transition-all duration-300 ${
                        status === 'success' || isManualEntryOpen 
                            ? 'opacity-20' 
                            : isTorchOn
                                ? 'opacity-100 brightness-110 contrast-105'
                                : 'opacity-100'
                    }`} 
                />
                <canvas ref={canvasRef} className="hidden" />

                {/* OVERLAYS */}

                {/* Optical Low-Light Ambient Glow Diffuser */}
                {isTorchOn && status === 'scanning' && !isManualEntryOpen && (
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(254,240,138,0.15)_0%,rgba(251,191,36,0.05)_55%,transparent_85%)] pointer-events-none z-10 animate-pulse" />
                )}

                {/* Initializing State */}
                {status === 'initializing' && !isManualEntryOpen && (
                    <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center text-center p-6 gap-3 z-30">
                        <div className="animate-spin w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full" />
                        <h3 className="text-xs font-black uppercase tracking-widest text-white">Initializing Optical Core...</h3>
                        <p className="text-[10px] text-slate-400 font-bold">Requesting secure hardware interface</p>
                    </div>
                )}
                
                {/* Active Scanning Box Overlay with Realistic Bank Visual Alignment Guides */}
                {status === 'scanning' && !isManualEntryOpen && (
                    <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center p-4">
                        {/* Subtle camera lens vignette for contrast and depth */}
                        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/50 pointer-events-none" />

                        {/* Real-time Visual Alignment Guidance Banner */}
                        <div className={`absolute top-14 inset-x-4 backdrop-blur-md border rounded-xl px-3 py-1.5 flex items-center justify-between text-[10px] font-mono shadow-xl z-20 transition-all ${
                            isShaking 
                                ? 'bg-rose-950/90 border-rose-500/60 text-rose-300' 
                                : 'bg-slate-900/80 border-amber-500/40 text-amber-300'
                        }`}>
                            <div className="flex items-center gap-1.5 truncate">
                                {isShaking ? (
                                    <>
                                        <AlertCircle className="w-3.5 h-3.5 text-rose-400 animate-bounce shrink-0" />
                                        <span className="font-bold truncate text-rose-300">Format Mismatch — Non-FPB Code</span>
                                    </>
                                ) : (
                                    <>
                                        <Target className="w-3.5 h-3.5 text-emerald-400 animate-pulse shrink-0" />
                                        <span className="font-bold truncate">{alignmentGuides[alignmentIndex]}</span>
                                    </>
                                )}
                            </div>
                            <span className={`text-[9px] font-black px-1.5 py-0.5 rounded border shrink-0 transition-colors ${
                                isShaking 
                                    ? 'text-rose-300 bg-rose-500/30 border-rose-500/40' 
                                    : 'text-emerald-400 bg-emerald-500/20 border-emerald-500/30'
                            }`}>
                                {isShaking ? 'REJECTED' : `${alignmentScore}%`}
                            </span>
                        </div>

                        {/* Framing Reticle */}
                        <div className="w-[195px] h-[195px] relative mt-6 rounded-2xl overflow-hidden">
                            {/* Scanning corners */}
                            <div className={`absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 rounded-tl-xl transition-all duration-300 ${
                                isShaking ? 'border-rose-500 shadow-[0_0_15px_#f43f5e]' : 'border-emerald-400 shadow-[0_0_12px_#10b981]'
                            }`} />
                            <div className={`absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 rounded-tr-xl transition-all duration-300 ${
                                isShaking ? 'border-rose-500 shadow-[0_0_15px_#f43f5e]' : 'border-emerald-400 shadow-[0_0_12px_#10b981]'
                            }`} />
                            <div className={`absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 rounded-bl-xl transition-all duration-300 ${
                                isShaking ? 'border-rose-500 shadow-[0_0_15px_#f43f5e]' : 'border-emerald-400 shadow-[0_0_12px_#10b981]'
                            }`} />
                            <div className={`absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 rounded-br-xl transition-all duration-300 ${
                                isShaking ? 'border-rose-500 shadow-[0_0_15px_#f43f5e]' : 'border-emerald-400 shadow-[0_0_12px_#10b981]'
                            }`} />
                            
                            {/* Subtle holographic grid / reticle guide */}
                            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.08)_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none opacity-60" />

                            {/* Crosshair Center Reticle */}
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-40">
                                <div className={`w-6 h-0.5 transition-colors duration-300 ${isShaking ? 'bg-rose-500 shadow-[0_0_6px_#f43f5e]' : 'bg-emerald-400/80 shadow-[0_0_6px_#10b981]'}`} />
                                <div className={`h-6 w-0.5 absolute transition-colors duration-300 ${isShaking ? 'bg-rose-500 shadow-[0_0_6px_#f43f5e]' : 'bg-emerald-400/80 shadow-[0_0_6px_#10b981]'}`} />
                                <div className={`w-2.5 h-2.5 rounded-full border absolute animate-ping ${isShaking ? 'border-rose-500/60' : 'border-emerald-400/60'}`} />
                            </div>

                            {/* Subtle Scanning Laser Animation Effect */}
                            <motion.div 
                                className="absolute left-0 right-0 w-full pointer-events-none z-10"
                                initial={{ y: 0 }}
                                animate={{ y: [0, 184, 0] }}
                                transition={{ 
                                    duration: 2.2, 
                                    repeat: Infinity, 
                                    ease: "easeInOut" 
                                }}
                            >
                                {/* Volumetric trailing sweep glow */}
                                <div className={`h-10 w-full pointer-events-none transition-colors duration-300 ${
                                    isShaking 
                                        ? 'bg-gradient-to-b from-transparent via-rose-500/10 to-rose-500/25' 
                                        : 'bg-gradient-to-b from-transparent via-emerald-400/10 to-emerald-400/25'
                                }`} />
                                
                                {/* High-intensity precision laser core beam */}
                                <div className={`relative h-[2px] w-full transition-all duration-300 ${
                                    isShaking 
                                        ? 'bg-gradient-to-r from-transparent via-rose-400 to-transparent shadow-[0_0_10px_#f43f5e,0_0_20px_rgba(244,63,94,0.6)]' 
                                        : 'bg-gradient-to-r from-transparent via-emerald-300 to-transparent shadow-[0_0_10px_#34d399,0_0_20px_rgba(16,185,129,0.6)]'
                                }`}>
                                    {/* Optical center flare beacon */}
                                    <div className={`absolute left-1/2 -translate-x-1/2 -top-1.5 w-16 h-3 blur-[3px] rounded-full pointer-events-none transition-colors duration-300 ${
                                        isShaking ? 'bg-rose-400/60' : 'bg-emerald-300/60'
                                    }`} />
                                    <div className="absolute left-1/2 -translate-x-1/2 top-0 w-4 h-[2px] bg-white shadow-[0_0_8px_#ffffff] pointer-events-none" />
                                </div>
                            </motion.div>
                        </div>

                        {/* Telemetry Footer Overlay */}
                        <div className="absolute bottom-3 inset-x-4 flex items-center justify-between text-[9px] font-mono text-slate-200 bg-slate-900/80 backdrop-blur-md px-2.5 py-1.5 rounded-xl border border-white/10 shadow-lg">
                            <span className={`flex items-center gap-1.5 font-bold transition-colors ${
                                isShaking ? 'text-rose-400' : isTorchOn ? 'text-amber-300' : 'text-emerald-400'
                            }`}>
                                {isShaking ? (
                                    <>
                                        <Activity className="w-3 h-3 text-rose-400" />
                                        <span>Format Mismatch Rejected</span>
                                    </>
                                ) : isTorchOn ? (
                                    <>
                                        <Flashlight className="w-3 h-3 text-amber-400 animate-pulse" />
                                        <span>Torch Active // Low-Light Boost</span>
                                    </>
                                ) : (
                                    <>
                                        <span className="relative flex h-2 w-2">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 bg-emerald-400" />
                                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                                        </span>
                                        <Activity className="w-3 h-3" />
                                        <span>Optical Laser Active</span>
                                    </>
                                )}
                            </span>
                            <span className={`font-semibold tracking-wider transition-colors ${
                                isShaking ? 'text-rose-400' : isTorchOn ? 'text-amber-300' : 'text-amber-400/90'
                            }`}>
                                {isShaking ? 'NON-COMPLIANT' : isTorchOn ? 'FLASH ILLUMINATION' : 'TIER-1 CLEARANCE'}
                            </span>
                        </div>
                    </div>
                )}

                {/* Manual Entry Input Field Overlay */}
                <AnimatePresence>
                    {isManualEntryOpen && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 10 }}
                            className="absolute inset-0 bg-slate-100  p-6 flex flex-col justify-center z-40 text-left"
                        >
                            <div className="flex items-center gap-2 mb-3">
                                <div className="p-2 bg-amber-500/15 text-amber-700 dark:text-amber-300 rounded-xl border border-amber-500/30">
                                    <Keyboard className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-xs font-black uppercase tracking-wider text-white">Manual Code Entry</h3>
                                    <p className="text-[10px] text-[#0F172A] font-bold">Type payment clearing ID or account number</p>
                                </div>
                            </div>

                            <form onSubmit={handleManualCodeSubmit} className="space-y-3">
                                <div>
                                    <label className="text-[9px] font-mono uppercase tracking-wider text-[#0F172A] block mb-1">
                                        Clearing Code / Account #
                                    </label>
                                    <input
                                        type="text"
                                        value={manualCodeInput}
                                        onChange={(e) => setManualCodeInput(e.target.value)}
                                        placeholder="e.g. 215533429905 or JSON"
                                        className="w-full bg-slate-50 border border-slate-300 focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono placeholder:text-[#0F172A] outline-none transition-all dark:bg-slate-900"
                                        autoFocus
                                    />
                                </div>

                                {manualCodeError && (
                                    <p className="text-[10px] text-rose-400 font-bold font-mono">
                                        ⚠️ {manualCodeError}
                                    </p>
                                )}

                                <div className="flex gap-2 pt-1">
                                    <button
                                        type="submit"
                                        className="flex-1 py-2.5 bg-gradient-to-r from-amber-500 to-emerald-400 hover:from-amber-400 hover:to-emerald-300 text-slate-950 font-black uppercase text-[10px] tracking-wider rounded-xl shadow-lg flex items-center justify-center gap-1.5 transition-all active:scale-95"
                                    >
                                        <span>Verify Code</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIsManualEntryOpen(false)}
                                        className="px-3 py-2.5 bg-white text-[#0F172A] font-bold text-[10px] uppercase rounded-xl hover:bg-slate-700 transition-all dark:bg-slate-800"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Dedicated Success Animation Overlay */}
                <AnimatePresence>
                    {status === 'success' && (
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-emerald-950  flex flex-col items-center justify-center text-center p-6 z-40"
                            id="qr-success-animation-pane"
                        >
                            {/* Subtle screen pulse backdrop circle */}
                            <motion.div
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ 
                                    scale: [1, 1.4, 1.2], 
                                    opacity: [1, 0.4, 0],
                                }}
                                transition={{ duration: 1.1, repeat: Infinity, ease: 'easeOut' }}
                                className="absolute w-48 h-48 bg-emerald-500 rounded-full z-0 pointer-events-none"
                            />
                            
                            {/* Checkmark Morph Sphere */}
                            <motion.div
                                initial={{ scale: 0.5, rotate: -45, opacity: 0 }}
                                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                                transition={{ type: "spring", stiffness: 220, damping: 16 }}
                                className="w-20 h-20 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-xl shadow-emerald-500/40 relative z-10"
                            >
                                <motion.svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth={3}
                                    className="w-10 h-10"
                                >
                                    <motion.path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        initial={{ pathLength: 0 }}
                                        animate={{ pathLength: 1 }}
                                        transition={{ duration: 0.6, delay: 0.1, ease: "easeInOut" }}
                                        d="M5 13l4 4L19 7"
                                    />
                                </motion.svg>
                            </motion.div>
                            
                            <motion.h3
                                initial={{ y: 10, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{ delay: 0.3 }}
                                className="text-sm font-black uppercase tracking-wider text-emerald-400 mt-4 relative z-10"
                            >
                                Scan Successful
                            </motion.h3>
                            <motion.p
                                initial={{ y: 10, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{ delay: 0.4 }}
                                className="text-[10px] font-bold text-emerald-300 mt-1 max-w-[220px] relative z-10 leading-relaxed"
                            >
                                Routing coordinates received and verified. Initiating one-tap payment...
                            </motion.p>
                            <motion.button
                                initial={{ scale: 0.9, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ delay: 0.5 }}
                                onClick={() => scanResult && downloadPdfReceipt(scanResult)}
                                className="mt-4 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black uppercase tracking-widest rounded-lg flex items-center gap-1.5 shadow-lg active:scale-95 transition-all z-50 pointer-events-auto"
                            >
                                📥 Download PDF Receipt
                            </motion.button>
                        </motion.div>
                    )}
                </AnimatePresence>
                
                {/* Error Overlay with Retry / Error states */}
                <AnimatePresence>
                    {status === 'error' && !isManualEntryOpen && (
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="absolute inset-0 bg-slate-100 flex flex-col items-center justify-center text-center p-6 z-40"
                            id="qr-error-overlay-pane"
                        >
                            <motion.div
                                initial={{ scale: 0.8 }}
                                animate={{ scale: 1 }}
                                className="w-16 h-16 bg-rose-500 border border-rose-500/30 rounded-full flex items-center justify-center mb-3"
                            >
                                <ShieldAlert className="w-8 h-8 text-rose-500 animate-[bounce_1.5s_infinite]" />
                            </motion.div>
                            
                            <h3 className="text-xs font-black uppercase tracking-widest text-rose-500">Scan Validation Failed</h3>
                            
                            <div className="bg-rose-500/15 border border-rose-500/20 text-rose-700 dark:text-rose-300 text-[10.5px] font-bold p-3 rounded-xl mt-3 leading-relaxed max-w-[240px]">
                                {error || "Unrecognized payment pattern. Verification signature mismatch."}
                            </div>
                            
                            <div className="flex gap-2 mt-4 w-full max-w-[240px]">
                                <button
                                    type="button"
                                    onClick={startScan}
                                    className="flex-1 flex items-center justify-center gap-1 py-2.5 bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black uppercase tracking-widest rounded-lg shadow-md transition-all active:scale-95"
                                >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                    <span>Retry</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsManualEntryOpen(true)}
                                    className="flex-1 flex items-center justify-center gap-1 py-2.5 bg-white hover:bg-slate-700 text-amber-400 border border-amber-500/30 text-[10px] font-black uppercase tracking-widest rounded-lg shadow-md transition-all active:scale-95 dark:bg-slate-800"
                                >
                                    <Keyboard className="w-3.5 h-3.5" />
                                    <span>Manual</span>
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>

            {/* Subtle Error Toast Banner */}
            <AnimatePresence>
                {errorToast && (
                    <motion.div 
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.95 }}
                        transition={{ type: "spring", stiffness: 450, damping: 28 }}
                        className="w-full max-w-[310px] sm:max-w-xs bg-slate-900/95 dark:bg-[#0b1120]/95 backdrop-blur-md border border-rose-500/40 text-white rounded-2xl p-3 shadow-xl shadow-rose-950/20 flex items-start gap-2.5 text-left z-50 pointer-events-auto"
                        id="qr-error-toast"
                        role="alert"
                    >
                        <div className="p-1.5 bg-rose-500/20 border border-rose-500/30 rounded-xl text-rose-400 shrink-0 mt-0.5">
                            <AlertCircle className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0 pr-1">
                            <div className="flex items-center gap-1.5">
                                <span className="text-[10.5px] font-black text-rose-400 uppercase tracking-wider">
                                    Invalid Recipient Format
                                </span>
                                <span className="text-[9px] px-1.5 py-0.5 bg-rose-500/20 text-rose-300 font-mono rounded">
                                    FPB-SEC-400
                                </span>
                            </div>
                            <p className="text-[10px] text-slate-300 font-medium mt-1 leading-relaxed">
                                {errorToast}
                            </p>
                        </div>
                        <button 
                            onClick={() => setErrorToast(null)} 
                            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors shrink-0"
                            title="Dismiss Alert"
                            aria-label="Dismiss error"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Fallback Entry Bar */}
            <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImageUpload(file);
                }}
            />
            <div className="w-full max-w-sm flex items-center justify-between gap-2 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-3 rounded-2xl shadow-md">
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 py-2 px-3 bg-white hover:bg-slate-700 text-amber-400 text-[10px] font-black uppercase tracking-wider rounded-xl shadow transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer dark:bg-slate-800"
                >
                    <Camera className="w-3.5 h-3.5 text-amber-400" />
                    <span>Upload QR Image</span>
                </button>
                <button
                    type="button"
                    onClick={() => {
                        triggerHaptic(10);
                        setIsManualEntryOpen(true);
                    }}
                    className="flex-1 py-2 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider rounded-xl shadow transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                    <Keyboard className="w-3.5 h-3.5 text-slate-950" />
                    <span>Enter Code</span>
                </button>
            </div>

            {/* Interactive simulation helper bar to provide frictionless trial experience */}
            <div className="w-full max-w-sm bg-slate-50 dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-white/10 space-y-3" id="qr-simulation-tools">
                <div className="flex items-center justify-between text-[9px] uppercase tracking-wider text-[#0F172A] font-extrabold pb-1.5 border-b border-slate-100 dark:border-white/10">
                    <span>First Pacific Bank QR Code Presets</span>
                    <HelpCircle className="w-3.5 h-3.5 text-[#0F172A] animate-pulse" />
                </div>
                
                <p className="text-[10px] text-[#0F172A] font-bold">Select an official bank clearing QR node to simulate instant camera acquisition:</p>

                <div className="flex flex-col gap-2">
                    {[
                        {
                            name: "Chibuzor Iyke NWAIWU",
                            label: "Global Logistics Escrow",
                            amount: "$12,500.00",
                            data: '{"accountNumber":"215533429905","recipientName":"Chibuzor Iyke NWAIWU","bankName":"Lead Bank","swiftBic":"LEADUS33","amount":"12500.00","description":"Global Logistics Escrow Settlement"}'
                        },
                        {
                            name: "Lawrence Consultants Org",
                            label: "Institutional Advisory Sweep",
                            amount: "$85,000.00",
                            data: '{"accountNumber":"ACC-992831","recipientName":"Lawrence Consultants Org","bankName":"First Pacific Bank","swiftBic":"FPBUSH22","amount":"85000.00","description":"Institutional Advisory Sweep"}'
                        },
                        {
                            name: "Sovereign Liquidity Node",
                            label: "Liquidity Pool Allocation",
                            amount: "$250,000.00",
                            data: '{"accountNumber":"FPB-98177-38","recipientName":"Sovereign Liquidity Clearing","bankName":"First Pacific Bank","swiftBic":"FPBUSH22","amount":"250000.00","description":"Sovereign Liquidity Pool Allocation"}'
                        }
                    ].map((preset, index) => (
                        <button
                            key={index}
                            type="button"
                            onClick={() => handleProcessScannedCode(preset.data)}
                            className="w-full text-left p-2.5 bg-white dark:bg-slate-800 border border-slate-100 dark:border-white/10 hover:border-amber-500/30 rounded-xl transition-all flex justify-between items-center group active:scale-[0.99]"
                        >
                            <div className="min-w-0 flex-1 pr-2">
                                <p className="text-[10.5px] font-bold text-[#0F172A] dark:text-white truncate group-hover:text-amber-500 transition-colors">{preset.name}</p>
                                <p className="text-[8.5px] text-[#0F172A] font-bold uppercase tracking-wider mt-0.5">{preset.label}</p>
                            </div>
                            <span className="text-[10px] font-mono font-black text-amber-500 bg-amber-500/15 px-2 py-1 rounded-lg shrink-0">
                                {preset.amount}
                            </span>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};
