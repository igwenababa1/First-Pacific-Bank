import React, { useEffect, useState, useRef, useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { NotificationType, PushNotification } from '../types';
import { useNavigate } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import { applyBankPdfBackgroundAndWatermark, generateQrCodeDataUrl, embedVerificationQrCodeBlock } from '../utils/pdfWatermarkAndQr';
import { Haptics, triggerSuccessHaptic } from '../utils/haptics';
import { BankingSuccessToastSeal } from './BankingSuccessToastSeal';
import {
  PremiumReservedBankLogo,
  XIcon,
  ClipboardDocumentIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
  MessageSquareIcon,
  ArrowDownTrayIcon,
  MegaphoneIcon,
  AlertTriangleIcon,
  ArrowRightIcon
} from './Icons';

interface PushNotificationToastProps {
  notification: PushNotification;
  onClose: () => void;
  code?: string; // Optional code to copy
}

export const PushNotificationToast: React.FC<PushNotificationToastProps> = ({ notification, onClose, code }) => {
  const [isCopied, setIsCopied] = useState(false);
  const [progress, setProgress] = useState(100);
  const [isPaused, setIsPaused] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const navigate = useNavigate();

  const cat = notification.category?.toLowerCase();
  const typeStr = String(notification.type || '').toLowerCase();

  const isBudgetWarning = Boolean(
    notification.isBudgetWarning ||
    cat === 'budget' ||
    cat === 'smart_budget' ||
    notification.title?.toLowerCase().includes('budget') ||
    notification.message?.toLowerCase().includes('budget')
  );

  const isSecurityOrFailure = Boolean(
    !notification.isQrPay &&
    !notification.isTransactionSuccess &&
    (
      typeStr === NotificationType.SECURITY ||
      cat === 'security' ||
      /blocked|halted|flagged|freeze|frozen|suspend|banned|failed|insufficient|revoked|cancelled/i.test(notification.title || '')
    )
  );

  const isTransactionSuccessToast = Boolean(
    !isBudgetWarning &&
    !isSecurityOrFailure &&
    (
      notification.isTransactionSuccess ||
      typeStr === NotificationType.TRANSACTION ||
      cat === 'transactional' ||
      cat === 'transfer' ||
      /funds sent|transaction settled|wire remittance|transfer dispatched|payment cleared|trade paid|settlement succeeded/i.test(notification.title || '')
    )
  );

  const duration = notification.isQrPay
    ? 15000
    : isBudgetWarning
      ? 12000
      : isTransactionSuccessToast
        ? 8500
        : 10000;

  // Track countdown smoothly while supporting pause-on-hover/focus
  const remainingRef = useRef<number>(duration);
  const lastTickRef = useRef<number>(Date.now());

  useEffect(() => {
    remainingRef.current = duration;
    lastTickRef.current = Date.now();
    setProgress(100);
  }, [notification.id, duration]);

  useEffect(() => {
    if (isBudgetWarning) {
      try {
        Haptics.warning();
      } catch {
        // Ignore haptics errors
      }
    } else if (notification.isQrPay || isTransactionSuccessToast) {
      try {
        triggerSuccessHaptic(75);
      } catch {
        // Ignore haptics errors
      }
    }
  }, [isBudgetWarning, notification.isQrPay, isTransactionSuccessToast, notification.id]);

  useEffect(() => {
    lastTickRef.current = Date.now();
    if (isPaused) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;
      remainingRef.current = Math.max(0, remainingRef.current - delta);
      const pct = (remainingRef.current / duration) * 100;
      setProgress(pct);

      if (remainingRef.current <= 0) {
        clearInterval(interval);
        onClose();
      }
    }, 40);

    return () => clearInterval(interval);
  }, [onClose, duration, isPaused]);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (code) {
      navigator.clipboard.writeText(code);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  const handleViewReceipt = (e: React.MouseEvent) => {
    e.stopPropagation();
    onClose();
    navigate(notification.isQrPay ? '/inbox' : '/history');
  };

  const handleDownloadPdf = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const amountStr = notification.amount ? notification.amount.toFixed(2) : '0.00';
      const merchantName = notification.merchantName || 'FPB Direct Merchant Node';
      const txnId = notification.transactionId || `TXN-${Math.floor(Math.random() * 900000 + 100000)}`;
      const dateText = notification.date || new Date().toLocaleString();

      applyBankPdfBackgroundAndWatermark(doc, { title: 'IMMUTABLE CLEARING HANDSHAKE RECORD', documentRef: `REF: ${txnId}` });

      doc.setFillColor(240, 243, 248);
      doc.rect(15, 48, 180, 28, 'F');

      doc.setTextColor(51, 65, 85);
      doc.setFontSize(9);
      doc.setFont('Helvetica', 'bold');
      doc.text('STATEMENT PROTOCOL:', 20, 56);
      doc.setFont('Helvetica', 'normal');
      doc.text('DIRECT QR SWAP COMPLIANCE ADVICE', 62, 56);

      doc.setFont('Helvetica', 'bold');
      doc.text('TRANSACTION REFERENCE:', 20, 62);
      doc.setFont('Courier', 'bold');
      doc.setTextColor(14, 197, 242);
      doc.text(txnId, 62, 62);

      doc.setFont('Helvetica', 'bold');
      doc.setTextColor(51, 65, 85);
      doc.text('CLEARANCE TIMELOCK:', 20, 68);
      doc.setFont('Helvetica', 'normal');
      doc.text(dateText, 62, 68);

      doc.setFontSize(11);
      doc.setFont('Helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text('CLEARING HOUSE PROTOCOL METADATA', 15, 92);

      doc.setLineWidth(0.3);
      doc.setDrawColor(226, 232, 240);
      doc.line(15, 95, 195, 95);

      const labels = [
        ['Interledger Originating Node', 'First Pacific Core API Exchange'],
        ['Counterparty Routing Address', merchantName],
        ['Sovereign Clearance Status', 'TIMELOCK CLEARED // ZERO-GAS SETTLED'],
        ['Transfer Category Code', 'QR Instant Liquidity Swap (P2P)'],
        ['Clearing Network Cost', '$0.00 USD (Sovereign Exemption Code)']
      ];

      labels.forEach((row, i) => {
        const y = 104 + i * 10;
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text(row[0], 18, y);
        doc.setFont('Helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(row[1], 100, y);
        doc.line(15, y + 3, 195, y + 3);
      });

      const highlightY = 162;
      doc.setFillColor(11, 16, 28);
      doc.rect(15, highlightY, 180, 26, 'F');

      doc.setFillColor(14, 197, 242);
      doc.rect(15, highlightY, 180, 1.5, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9);
      doc.text('GROSS LIQUID BALANCE TRANSFERRED', 25, highlightY + 11);

      doc.setTextColor(14, 197, 242);
      doc.setFont('Courier', 'bold');
      doc.setFontSize(16);
      doc.text(`$${parseFloat(amountStr).toFixed(2)} USD`, 25, highlightY + 20);

      doc.setDrawColor(34, 197, 94);
      doc.setLineWidth(0.8);
      doc.circle(165, highlightY + 12, 10);
      doc.setTextColor(34, 197, 94);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(5);
      doc.text('VERIFIED', 158.5, highlightY + 11.5);
      doc.text('SETTLED', 159, highlightY + 14.5);

      doc.setFontSize(7.5);
      doc.setFont('Helvetica', 'normal');
      doc.setTextColor(148, 163, 184);
      const complianceText =
        'This statement represents an automated decentralized bookkeeping trace of assets authorized securely from internal private account assets. First Pacific Bank operates as a licensed Sovereign Asset Settlement Desk. Values transacted are committed dynamically to standard compliance indices.';
      const splitText = doc.splitTextToSize(complianceText, 175);
      doc.text(splitText, 15, 205);

      doc.line(15, 248, 85, 248);
      doc.text('Sovereign Node Integrity Seal', 15, 253);
      doc.line(125, 248, 195, 248);
      doc.text('Authorized Clearing Officer Handshake', 125, 253);

      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.setFont('Courier', 'italic');
      doc.text(`FIRST-PABA-CRYPTO-STAMP-TRACE-${txnId}`, 15, 282);

      const originHost = typeof window !== 'undefined' ? window.location.origin : 'https://firstpacificbank.com';
      const verifyPayload = `${originHost}/verify?doc=TX_${txnId}&status=VERIFIED`;
      const qrDataUrl = await generateQrCodeDataUrl(verifyPayload, 200);
      embedVerificationQrCodeBlock(doc, qrDataUrl, 15, 250, { width: 180, height: 26 });

      doc.save(`First_Paba_Receipt_${txnId}.pdf`);
    } catch (err) {
      console.error(err);
    }
  };

  // Extract formatted monetary value if notification carries numeric amount or embedded currency string
  const formattedAmountDisplay = useMemo(() => {
    if (typeof notification.amount === 'number' && !isNaN(notification.amount)) {
      const curr = notification.currency || 'USD';
      const formatted = notification.amount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      return `$${formatted} ${curr}`;
    }
    const match = (notification.message || '').match(/(\$[\d,]+(?:\.\d{2})?)/);
    return match ? match[1] : null;
  }, [notification.amount, notification.currency, notification.message]);

  const txReferenceLabel = useMemo(() => {
    if (notification.transactionId) {
      return notification.transactionId.slice(-10).toUpperCase();
    }
    const refMatch = (notification.message || '').match(/(?:Ref(?:erence)?(?:\s*ID)?[:#\s]+)([A-Z0-9-]+)/i);
    return refMatch ? refMatch[1].slice(-10).toUpperCase() : null;
  }, [notification.transactionId, notification.message]);

  const railBadge = useMemo(() => {
    if (notification.rail) return notification.rail.replace(/_/g, ' ');
    if (/wire/i.test(notification.title || '') || /wire/i.test(notification.message || '')) return 'FEDWIRE RTGS';
    if (/qr/i.test(notification.title || '')) return 'QR ATOMIC';
    if (/fx|trade|exchange/i.test(notification.title || '')) return 'FX DESK';
    return 'FEDNOW INSTANT';
  }, [notification.rail, notification.title, notification.message]);

  const isSms = !isBudgetWarning && !isTransactionSuccessToast && (notification.message.includes('FPB') || notification.title.toLowerCase().includes('message'));

  // 1. CUSTOM SOVEREIGN QR SWAP SUCCESS TOAST WITH BANKING ANIMATION SEQUENCE
  if (notification.isQrPay) {
    return (
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { y: -72, opacity: 0, scale: 0.94 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={prefersReducedMotion ? { opacity: 0 } : { y: -48, opacity: 0, scale: 0.95 }}
        transition={{
          type: 'spring',
          stiffness: 410,
          damping: 30,
          mass: 0.8,
        }}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="fixed top-4 inset-x-0 mx-auto w-[92%] max-w-[448px] z-[999999] cursor-pointer"
        role="alert"
        aria-live="polite"
        onClick={onClose}
      >
        <div className="relative bg-[#F0F0F0]/95 dark:bg-[#252729]/95 backdrop-blur-xl border border-[#D8D8E2] dark:border-[#96B3CA]/30 rounded-3xl shadow-[0_24px_60px_-14px_rgba(37,39,41,0.32),0_0_28px_-6px_rgba(16,185,129,0.28)] overflow-hidden transition-transform duration-300 hover:scale-[1.01] active:scale-[0.985]">
          {/* Diagonal Metallic Specular Sweep */}
          {!prefersReducedMotion && (
            <motion.div
              initial={{ x: '-140%' }}
              animate={{ x: '260%' }}
              transition={{ duration: 1.05, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 dark:via-[#CDD1F6]/15 to-transparent z-20"
            />
          )}

          {/* Top Edge Platinum-Emerald Hairline Highlight */}
          <div className="h-[2px] w-full bg-gradient-to-r from-[#96B3CA] via-emerald-400 to-[#CDD1F6]" />

          {/* GPU Countdown Bar */}
          <div
            className="absolute bottom-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#96B3CA] via-emerald-500 to-emerald-400 origin-left transition-transform duration-[40ms] ease-linear"
            style={{ transform: `scaleX(${progress / 100})` }}
          />

          <div className="p-5 space-y-4 relative z-10">
            <div className="flex gap-3.5 items-start">
              <BankingSuccessToastSeal variant="qr_settled" size="lg" />

              <div className="flex-1 min-w-0 text-left">
                <div className="flex justify-between items-center gap-2 mb-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
                    <p className="text-[10px] font-black uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-400 truncate">
                      Sovereign QR Swap Success
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onClose();
                    }}
                    aria-label="Dismiss notification"
                    className="p-1 rounded-lg text-[#656565] hover:text-[#000000] dark:text-[#969FB3] dark:hover:text-[#F0F0F0] transition-colors"
                  >
                    <XIcon className="w-3.5 h-3.5" />
                  </button>
                </div>

                <motion.h4
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.18 }}
                  className="text-[15px] font-black text-[#000000] dark:text-[#F0F0F0] uppercase tracking-tight"
                >
                  Funds Sent — Transaction Settled
                </motion.h4>

                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.38, delay: 0.28 }}
                  className="text-xs mt-2.5 space-y-1.5 bg-[#E6E6EE]/90 dark:bg-[#1e2022]/90 border border-[#D8D8E2] dark:border-white/10 p-3 rounded-2xl"
                >
                  <div>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-[#656565] dark:text-[#969FB3] block">
                      Merchant Counterparty
                    </span>
                    <span className="text-[#000000] dark:text-[#F0F0F0] font-bold">{notification.merchantName}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-[#D8D8E2] dark:border-white/10">
                    <div>
                      <span className="text-[9px] font-bold uppercase tracking-wider text-[#656565] dark:text-[#969FB3] block">
                        Settled Amount
                      </span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-mono tabular-nums font-black text-sm">
                        ${notification.amount?.toFixed(2)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[9px] font-bold uppercase tracking-wider text-[#656565] dark:text-[#969FB3] block">
                        Clearing Timestamp
                      </span>
                      <span className="text-[#545657] dark:text-[#CDD1F6] text-[10px] truncate block font-mono tabular-nums">
                        {notification.date}
                      </span>
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.36 }}
              className="flex gap-2.5 pt-0.5"
            >
              <button
                type="button"
                onClick={handleViewReceipt}
                className="flex-1 py-2.5 text-[10px] font-black uppercase tracking-wider rounded-xl bg-[#E6E6EE] hover:bg-[#CDD1F6]/60 text-[#252729] border border-[#D8D8E2] dark:bg-[#2e3134] dark:hover:bg-[#35383c] dark:text-[#F0F0F0] dark:border-white/10 transition-all active:scale-[0.97] cursor-pointer"
              >
                View Receipt
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="flex-1 py-2.5 text-[10px] font-black uppercase tracking-wider rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition-all flex items-center justify-center gap-1.5 shadow-md shadow-emerald-950/20 active:scale-[0.97] cursor-pointer"
              >
                <ArrowDownTrayIcon className="w-3.5 h-3.5" />
                Download PDF
              </button>
            </motion.div>
          </div>
        </div>
      </motion.div>
    );
  }

  // 2. DEDICATED ADVANCED BANKING SUCCESS SEQUENCE FOR TRANSACTION COMPLETION ("FUNDS SENT")
  if (isTransactionSuccessToast) {
    const isWire = /wire/i.test(notification.title || '') || /wire/i.test(railBadge);

    return (
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { y: -74, opacity: 0, scale: 0.93 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={prefersReducedMotion ? { opacity: 0 } : { y: -48, opacity: 0, scale: 0.95 }}
        transition={{
          type: 'spring',
          stiffness: 420,
          damping: 29,
          mass: 0.78,
        }}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="fixed top-4 inset-x-0 mx-auto w-[92%] max-w-[440px] z-[999999] cursor-pointer"
        role="alert"
        aria-live="polite"
        onClick={onClose}
      >
        <div className="relative bg-[#F0F0F0]/95 dark:bg-[#252729]/95 backdrop-blur-xl border border-[#D8D8E2] dark:border-[#96B3CA]/35 rounded-3xl shadow-[0_24px_60px_-14px_rgba(37,39,41,0.28),0_0_26px_-6px_rgba(16,185,129,0.22)] overflow-hidden transition-transform duration-300 hover:scale-[1.01] active:scale-[0.985]">
          {/* Stage 1: Diagonal Brushed-Metal Specular Light Sweep */}
          {!prefersReducedMotion && (
            <motion.div
              initial={{ x: '-140%' }}
              animate={{ x: '260%' }}
              transition={{ duration: 1.0, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/45 dark:via-[#CDD1F6]/15 to-transparent z-20"
            />
          )}

          {/* Top Edge Platinum-Emerald Hairline Accent */}
          <div className="h-[2px] w-full bg-gradient-to-r from-[#96B3CA] via-emerald-400 to-[#CDD1F6]" />

          {/* GPU-Accelerated Auto-Dismiss Countdown Track */}
          <div
            className="absolute bottom-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#96B3CA] via-emerald-500 to-[#CDD1F6] origin-left transition-transform duration-[40ms] ease-linear"
            style={{ transform: `scaleX(${progress / 100})` }}
          />

          <div className="p-4 sm:p-4.5 space-y-3 relative z-10">
            <div className="flex gap-3.5 items-start">
              {/* Multi-stage Animated Banking Vault Seal */}
              <BankingSuccessToastSeal
                variant={isWire ? 'wire_dispatched' : 'funds_sent'}
                size="md"
              />

              <div className="flex-1 min-w-0 text-left">
                {/* Eyebrow Telemetry Row */}
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="relative flex h-2 w-2 flex-shrink-0">
                      {!prefersReducedMotion && (
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      )}
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-[0.16em] text-[#545657] dark:text-[#96B3CA] truncate font-mono">
                      {railBadge} // SETTLED
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <motion.span
                      initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.3, delay: 0.38 }}
                      className="text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                    >
                      CONFIRMED
                    </motion.span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onClose();
                      }}
                      aria-label="Dismiss confirmation"
                      className="p-0.5 rounded-md text-[#656565] hover:text-[#000000] dark:text-[#969FB3] dark:hover:text-[#F0F0F0] transition-colors"
                    >
                      <XIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Stage 4: Heading + Tabular Principal Amount Roll-In */}
                <div className="flex items-baseline justify-between gap-2 flex-wrap">
                  <motion.h4
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.32, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="text-[15px] font-black text-[#000000] dark:text-[#F0F0F0] tracking-tight"
                  >
                    {notification.title || 'Funds Sent'}
                  </motion.h4>

                  {formattedAmountDisplay && (
                    <motion.span
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 8, scale: 0.94 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.38, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="text-[14px] font-mono tabular-nums font-black text-emerald-700 dark:text-emerald-400"
                    >
                      {formattedAmountDisplay}
                    </motion.span>
                  )}
                </div>

                {/* Confirmation Body Copy */}
                <motion.p
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.34, delay: 0.24 }}
                  className="text-[12.5px] font-medium text-[#545657] dark:text-[#CDD1F6]/90 leading-snug mt-0.5"
                >
                  {notification.message}
                </motion.p>
              </div>
            </div>

            {/* Stage 3: Recessed Micro Clearing-Rail Telemetry Strip */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.34 }}
              className="flex items-center justify-between gap-2.5 px-3 py-1.5 rounded-xl bg-[#E6E6EE]/90 dark:bg-[#1e2022]/90 border border-[#D8D8E2] dark:border-[#96B3CA]/15"
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                {/* Animated Liquidity Clearing Packet along 1px Rail */}
                <div className="flex items-center gap-1.5 w-16 flex-shrink-0" aria-hidden="true">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#96B3CA]" />
                  <div className="relative flex-1 h-[2px] rounded-full bg-[#D8D8E2] dark:bg-[#3d4145] overflow-hidden">
                    {!prefersReducedMotion ? (
                      <motion.div
                        initial={{ x: '-100%' }}
                        animate={{ x: '0%' }}
                        transition={{ duration: 0.6, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute inset-0 bg-gradient-to-r from-[#96B3CA] to-emerald-500"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-emerald-500" />
                    )}
                  </div>
                  <motion.span
                    initial={prefersReducedMotion ? false : { scale: 0.6, backgroundColor: '#96B3CA' }}
                    animate={{ scale: 1, backgroundColor: '#10B981' }}
                    transition={{ duration: 0.25, delay: 0.65 }}
                    className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.75)]"
                  />
                </div>

                <span className="text-[10px] font-mono tabular-nums font-bold text-[#545657] dark:text-[#969FB3] truncate">
                  {notification.merchantName
                    ? `To ${notification.merchantName}${txReferenceLabel ? ` · #${txReferenceLabel}` : ''}`
                    : txReferenceLabel
                      ? `Ledger Ref #${txReferenceLabel}`
                      : 'Ledger Reconciled'}
                </span>
              </div>

              <button
                type="button"
                onClick={handleViewReceipt}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F0F0F0] hover:bg-[#CDD1F6]/60 dark:bg-[#2e3134] dark:hover:bg-[#35383c] text-[#252729] dark:text-[#F0F0F0] border border-[#D8D8E2] dark:border-white/10 text-[10px] font-bold uppercase tracking-wider transition-colors flex-shrink-0 cursor-pointer"
              >
                <span>Receipt</span>
                <ArrowRightIcon className="w-3 h-3" />
              </button>
            </motion.div>
          </div>
        </div>
      </motion.div>
    );
  }

  // 3. STANDARD / BUDGET / SECURITY / PROMOTIONAL / SMS TOAST LAYOUT
  let cardBorderClass = 'border-[#D8D8E2] dark:border-white/15';
  let progressBgClass = 'bg-[#96B3CA]';
  let iconBgClass = isSms
    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
    : 'bg-[#252729] border-[#96B3CA]/30 text-[#F0F0F0]';
  let pulseAnimClass = 'animate-standard-toast-pulse';
  let badgeColorClass = 'text-[#545657] dark:text-[#CDD1F6]';
  let dotColorClass = 'bg-[#96B3CA]';

  if (isBudgetWarning) {
    cardBorderClass = 'border-amber-500/80 dark:border-amber-400/80 ring-1 ring-amber-500/30';
    progressBgClass = 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500';
    iconBgClass = 'bg-gradient-to-br from-amber-500/25 via-orange-500/20 to-rose-500/20 border-amber-500/40 text-amber-600 dark:text-amber-400 shadow-inner';
    pulseAnimClass = 'animate-budget-toast-pulse animate-budget-toast-shake';
    badgeColorClass = 'text-amber-700 dark:text-amber-400 font-black tracking-wider';
    dotColorClass = 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.9)]';
  } else if (isSecurityOrFailure || cat === 'security') {
    cardBorderClass = 'border-rose-500/45 dark:border-rose-500/40';
    progressBgClass = 'bg-rose-500';
    iconBgClass = 'bg-rose-500/15 border-rose-500/30 text-rose-600 dark:text-rose-400';
    pulseAnimClass = 'animate-security-toast-pulse';
    badgeColorClass = 'text-rose-700 dark:text-rose-400 font-extrabold';
    dotColorClass = 'bg-rose-500';
  } else if (cat === 'promotional') {
    cardBorderClass = 'border-purple-500/40 dark:border-purple-500/30';
    progressBgClass = 'bg-purple-500';
    iconBgClass = 'bg-purple-500/15 border-purple-500/30 text-purple-600 dark:text-purple-400';
    pulseAnimClass = 'animate-promo-toast-pulse';
    badgeColorClass = 'text-purple-700 dark:text-purple-400 font-extrabold';
    dotColorClass = 'bg-purple-500';
  }

  const getIcon = () => {
    if (isBudgetWarning) {
      return <AlertTriangleIcon className="w-6 h-6 text-amber-500 dark:text-amber-400 animate-pulse" />;
    }
    if (isSms) {
      return <MessageSquareIcon className="w-6 h-6 text-emerald-600 dark:text-emerald-400 fill-current" />;
    }
    if (code) {
      return <ShieldCheckIcon className="w-6 h-6 text-emerald-500 dark:text-emerald-400" />;
    }
    if (isSecurityOrFailure || cat === 'security') {
      return <ShieldCheckIcon className="w-6 h-6 text-rose-600 dark:text-rose-400" />;
    }
    if (cat === 'promotional') {
      return <MegaphoneIcon className="w-5 h-5 text-purple-600 dark:text-purple-400" />;
    }
    return <PremiumReservedBankLogo className="w-7 h-7" />;
  };

  const getTitle = () => {
    if (isBudgetWarning) return 'Smart Budget Alert';
    if (isSms) return 'Messages';
    if (notification.category && notification.category.toLowerCase() !== 'budget') {
      return notification.title || notification.category;
    }
    return notification.title;
  };

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 0 } : { y: -80, opacity: 0, scale: 0.95 }}
      animate={
        isBudgetWarning && !prefersReducedMotion
          ? {
              y: 0,
              x: [0, -5, 5, -4, 4, -2, 2, 0],
              opacity: 1,
              scale: [0.95, 1.025, 0.99, 1.015, 1],
            }
          : { y: 0, opacity: 1, scale: 1 }
      }
      exit={prefersReducedMotion ? { opacity: 0 } : { y: -60, opacity: 0, scale: 0.95 }}
      transition={{
        y: { type: 'spring', stiffness: 420, damping: 28, mass: 0.75 },
        x: isBudgetWarning ? { duration: 0.65, delay: 0.12, ease: 'easeInOut' } : undefined,
        scale: isBudgetWarning ? { duration: 0.75, times: [0, 0.25, 0.5, 0.75, 1], ease: 'easeOut' } : undefined,
        opacity: { duration: 0.2 },
      }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="fixed top-4 inset-x-0 mx-auto w-[92%] max-w-[420px] z-[999999] cursor-pointer"
      role="alert"
      onClick={onClose}
    >
      <div className={`relative bg-[#F0F0F0]/95 dark:bg-[#252729]/95 backdrop-blur-xl border rounded-3xl shadow-[0_24px_50px_-12px_rgba(37,39,41,0.35)] overflow-hidden transition-all duration-300 hover:scale-[1.01] active:scale-[0.98] ${cardBorderClass} ${prefersReducedMotion ? '' : pulseAnimClass}`}>
        {/* Progress Bar */}
        <div
          className={`absolute bottom-0 left-0 right-0 h-[2.5px] origin-left transition-transform duration-[40ms] ease-linear ${progressBgClass}`}
          style={{ transform: `scaleX(${progress / 100})` }}
        />

        <div className="p-4 flex gap-3">
          <div className="flex-shrink-0">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-sm border ${iconBgClass}`}>
              {getIcon()}
            </div>
          </div>

          <div className="flex-1 min-w-0 py-0.5 text-left">
            <div className="flex justify-between items-center mb-0.5">
              <div className="flex items-center gap-1.5 min-w-0">
                {isBudgetWarning && (
                  <span className="relative flex h-2 w-2 flex-shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                  </span>
                )}
                <p className={`text-[11px] font-bold uppercase tracking-widest truncate ${badgeColorClass}`}>
                  {getTitle()}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                {notification.tag && (
                  <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 font-mono">
                    #{notification.tag}
                  </span>
                )}
                <span className="text-[10px] text-[#656565] dark:text-[#969FB3] font-bold">now</span>
              </div>
            </div>
            <p className="text-[13px] font-semibold text-[#000000] dark:text-[#F0F0F0] leading-snug tracking-tight">
              {isSms && <span className="text-[#545657] dark:text-[#CDD1F6] font-bold mr-1">FPB:</span>}
              {notification.message}
            </p>

            {isBudgetWarning && (
              <div className="mt-2.5 flex items-center justify-between pt-2 border-t border-amber-500/20">
                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  Urgent Proactive Cap Warning
                </span>
                <span className="text-[9px] font-bold text-[#656565] dark:text-[#969FB3] uppercase tracking-widest font-mono">
                  Tap to dismiss
                </span>
              </div>
            )}

            {code && (
              <div className="mt-2.5 flex items-center gap-2">
                <div className="bg-[#E6E6EE] dark:bg-[#1e2022] px-3 py-1 rounded-lg border border-[#D8D8E2] dark:border-white/10 text-xs font-mono font-bold text-[#000000] dark:text-[#F0F0F0] tracking-widest">
                  {code}
                </div>
                <button
                  onClick={handleCopy}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all border ${
                    isCopied
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
                      : 'bg-[#E6E6EE] dark:bg-[#2e3134] text-[#000000] dark:text-[#F0F0F0] border-[#D8D8E2] dark:border-white/10 hover:bg-[#CDD1F6]/50'
                  }`}
                >
                  {isCopied ? <CheckCircleIcon className="w-3 h-3" /> : <ClipboardDocumentIcon className="w-3 h-3" />}
                  {isCopied ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-col justify-start">
            <div className={`w-1.5 h-1.5 rounded-full animate-pulse mt-1 ${dotColorClass}`}></div>
          </div>
        </div>
      </div>
      <style>{`
        @media (prefers-reduced-motion: reduce) {
          .animate-standard-toast-pulse,
          .animate-security-toast-pulse,
          .animate-promo-toast-pulse,
          .animate-budget-toast-shake,
          .animate-budget-toast-pulse {
            animation: none !important;
          }
        }
        .animate-standard-toast-pulse {
          animation: standard-toast-pulse 3s ease-in-out infinite alternate;
        }
        @keyframes standard-toast-pulse {
          0%, 100% { box-shadow: 0 24px 50px -12px rgba(37,39,41,0.32); }
          50% { box-shadow: 0 25px 55px -10px rgba(150, 179, 202, 0.38); }
        }
        @keyframes security-toast-pulse {
          0%, 100% { box-shadow: 0 24px 50px -12px rgba(37,39,41,0.35); border-color: rgba(244, 63, 94, 0.35); }
          50% { box-shadow: 0 25px 55px -10px rgba(244, 63, 94, 0.45); border-color: rgba(244, 63, 94, 0.65); }
        }
        .animate-security-toast-pulse {
          animation: security-toast-pulse 3s ease-in-out infinite alternate;
        }
        @keyframes promo-toast-pulse {
          0%, 100% { box-shadow: 0 24px 50px -12px rgba(37,39,41,0.32); border-color: rgba(168, 85, 247, 0.25); }
          50% { box-shadow: 0 25px 55px -10px rgba(168, 85, 247, 0.38); border-color: rgba(168, 85, 247, 0.55); }
        }
        .animate-promo-toast-pulse {
          animation: promo-toast-pulse 3s ease-in-out infinite alternate;
        }
        .animate-budget-toast-shake {
          animation: budget-toast-shake 0.7s cubic-bezier(0.36, 0.07, 0.19, 0.97) both, budget-toast-periodic 4.5s ease-in-out infinite;
        }
        @keyframes budget-toast-shake {
          10%, 90% { transform: translate3d(-2px, 0, 0) rotate(-0.5deg); }
          20%, 80% { transform: translate3d(3px, 0, 0) rotate(0.5deg); }
          30%, 50%, 70% { transform: translate3d(-3.5px, 0, 0) rotate(-0.75deg); }
          40%, 60% { transform: translate3d(3.5px, 0, 0) rotate(0.75deg); }
        }
        @keyframes budget-toast-periodic {
          0%, 82%, 100% { transform: translateX(0); }
          85% { transform: translateX(-2.5px); }
          88% { transform: translateX(2.5px); }
          91% { transform: translateX(-2px); }
          94% { transform: translateX(1.5px); }
        }
        .animate-budget-toast-pulse {
          animation: budget-toast-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        @keyframes budget-toast-pulse {
          0%, 100% {
            box-shadow: 0 20px 45px -10px rgba(245, 158, 11, 0.35), 0 0 0 0 rgba(245, 158, 11, 0.4);
            border-color: rgba(245, 158, 11, 0.5);
          }
          50% {
            box-shadow: 0 25px 60px -8px rgba(245, 158, 11, 0.6), 0 0 22px 4px rgba(245, 158, 11, 0.35);
            border-color: rgba(245, 158, 11, 0.95);
          }
        }
      `}</style>
    </motion.div>
  );
};
