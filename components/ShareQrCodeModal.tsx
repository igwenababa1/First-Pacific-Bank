import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Copy,
  Share2,
  Download,
  Check,
  X,
  Link2,
  ShieldCheck,
} from "lucide-react";
import { triggerHaptic, triggerSuccessHaptic } from "../utils/haptics";
import { useCurrency } from "../contexts/CurrencyContext";
import { Account, UserProfile } from "../types";
import {
  buildPaymentQrPayload,
  buildPayUrl,
  getCurrencySymbol,
} from "../utils/bankingQrParser";
import { BrandedQrCode, exportBrandedQrPng } from "./qr/BrandedQrCode";

export interface ShareQrCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  account?: Account;
  userProfile: UserProfile;
}

export const ShareQrCodeModal: React.FC<ShareQrCodeModalProps> = ({
  isOpen,
  onClose,
  account,
  userProfile,
}) => {
  const { displayCurrency } = useCurrency();
  const [requestedAmount, setRequestedAmount] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const cleanAcct =
    account?.fullAccountNumber || account?.accountNumber || "0210000891234";
  const cleanRouting = account?.routingNumber || "121000358";
  const parsedAmount = parseFloat(requestedAmount);
  const validAmount =
    Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : undefined;

  const qrPayload = useMemo(
    () =>
      buildPaymentQrPayload({
        recipientName: userProfile?.name || "First Pacific Client",
        recipientEmail: userProfile?.email,
        accountNumber: cleanAcct,
        routingNumber: cleanRouting,
        bankName: "First Pacific Bank, N.A.",
        currency: displayCurrency || "USD",
        amount: validAmount,
        description: note.trim() || "Direct Account Transfer",
        network: "FedNow",
      }),
    [userProfile?.name, userProfile?.email, cleanAcct, cleanRouting, displayCurrency, validAmount, note]
  );

  const payUrl = useMemo(() => buildPayUrl(qrPayload), [qrPayload]);

  if (!isOpen) return null;

  const copyValue = async (field: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      triggerHaptic(15);
      setTimeout(() => setCopiedField((cur) => (cur === field ? null : cur)), 2000);
    } catch {
      // Clipboard API fallback ignored silently
    }
  };

  const handleCopyDetails = () => {
    const lines = [
      `First Pacific Bank — Direct Payment Details`,
      `Name: ${userProfile?.name || "Account Holder"}`,
      `Account: ${cleanAcct}`,
      `Routing: ${cleanRouting}`,
      ...(validAmount ? [`Amount: ${validAmount.toFixed(2)} ${displayCurrency || "USD"}`] : []),
      ...(note.trim() ? [`Memo: ${note.trim()}`] : []),
      `Pay Link: ${payUrl}`,
    ];
    copyValue("details", lines.join("\n"));
    triggerSuccessHaptic(30);
  };

  const handleNativeShare = async () => {
    triggerHaptic(20);
    const shareData = {
      title: `Pay ${userProfile?.name || "Account"} — First Pacific Bank`,
      text: `Send an instant payment to ${userProfile?.name || "Account Holder"} via First Pacific Bank.`,
      url: payUrl,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // User dismissed share sheet
        return;
      }
    }
    copyValue("link", payUrl);
  };

  const handleDownloadQr = async () => {
    if (isSaving) return;
    setIsSaving(true);
    triggerHaptic(25);
    try {
      await exportBrandedQrPng({
        qrPayload,
        recipientName: userProfile?.name || "Account Holder",
        accountNumber: cleanAcct,
        routingNumber: cleanRouting,
        bankName: "First Pacific Bank, N.A.",
        amount: validAmount,
        currency: displayCurrency || "USD",
        memo: note.trim() || undefined,
      });
      triggerSuccessHaptic(40);
    } catch (err) {
      console.error("[ShareQrCodeModal] PNG export error:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const maskedAccount =
    cleanAcct.length > 4 ? `•••• ${cleanAcct.slice(-4)}` : cleanAcct;

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          id="share-qr-code-modal"
          className="relative w-full max-w-[420px] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-[0_24px_64px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)] p-6 my-auto"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                Receive via QR
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {account?.nickname || account?.type || "Primary Account"} · {maskedAccount}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close QR share dialog"
              className="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Crisp white quiet-zone QR card */}
          <div className="my-5 flex flex-col items-center">
            <BrandedQrCode
              value={qrPayload}
              size={188}
              showEmblem
              showFooter
              footerLabel={userProfile?.name || "First Pacific Client"}
            />

            <div className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Instant FedNow &amp; P2P ready</span>
            </div>
          </div>

          {/* Optional Amount + Memo */}
          <div className="grid grid-cols-2 gap-2.5 mb-4">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Amount ({displayCurrency || "USD"})
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                  {getCurrencySymbol(displayCurrency || "USD").trim()}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="Optional"
                  value={requestedAmount}
                  onChange={(e) => {
                    const next = e.target.value.replace(/[^0-9.]/g, "");
                    if ((next.match(/\./g) || []).length <= 1) setRequestedAmount(next);
                  }}
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 text-xs font-mono text-slate-900 dark:text-white placeholder:text-slate-400 outline-none transition-all"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Note
              </label>
              <input
                type="text"
                maxLength={60}
                placeholder="Optional memo"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 outline-none transition-all"
              />
            </div>
          </div>

          {/* Account Details */}
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 divide-y divide-slate-200/70 dark:divide-slate-700/60 mb-5">
            <div className="flex items-center justify-between px-3.5 py-2.5 text-xs">
              <span className="text-slate-500 dark:text-slate-400">Account</span>
              <button
                type="button"
                onClick={() => copyValue("account", cleanAcct)}
                className="inline-flex items-center gap-1.5 font-mono font-semibold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
              >
                <span>{cleanAcct}</span>
                {copiedField === "account" ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
            </div>
            <div className="flex items-center justify-between px-3.5 py-2.5 text-xs">
              <span className="text-slate-500 dark:text-slate-400">Routing</span>
              <button
                type="button"
                onClick={() => copyValue("routing", cleanRouting)}
                className="inline-flex items-center gap-1.5 font-mono font-semibold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
              >
                <span>{cleanRouting}</span>
                {copiedField === "routing" ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="grid grid-cols-2 gap-2.5 mb-2.5">
            <button
              type="button"
              onClick={() => copyValue("link", payUrl)}
              className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedField === "link" ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Link copied</span>
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300" />
                  <span>Copy link</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleNativeShare}
              className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300" />
              <span>Share</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopyDetails}
              className="py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedField === "details" ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                  <span>Copy details</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadQr}
              disabled={isSaving}
              className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isSaving ? "Saving..." : "Save PNG"}</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
