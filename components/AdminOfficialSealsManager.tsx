import React, { useState } from 'react';
import {
  Award,
  Download,
  FileText,
  Printer,
  ShieldCheck,
  CheckCircle2,
  Sliders,
  Sparkles,
  Layers,
  Copy,
  Check,
  Building,
  RefreshCw
} from 'lucide-react';
import { OfficialGoldNotarySeal, OfficialClearingStamp, OfficialBankLetterhead } from './OfficialBankSeal';
import { generateRealisticPaymentSlipPdf } from '../utils/generateRealisticPaymentSlipPdf';
import { generateUsBankStatementPDF } from '../utils/generateUsBankStatementPdf';
import { UserProfile, Transaction, Account } from '../types';
import { UserRecord } from '../services/database';
import { OFFICIAL_BANKING_MEDIA_LIST } from './bankingImageAssets';
import { OfficialAssetBadge } from './OfficialAssetBadge';

interface AdminOfficialSealsManagerProps {
  allUsers?: UserRecord[];
  allTransactions?: Transaction[];
  addToast?: (type: 'success' | 'error' | 'info' | 'warning', title: string, message: string) => void;
  className?: string;
}

export const AdminOfficialSealsManager: React.FC<AdminOfficialSealsManagerProps> = ({
  allUsers = [],
  allTransactions = [],
  addToast,
  className = ''
}) => {
  // Seal Customizer State
  const [sealSize, setSealSize] = useState<number>(140);
  const [sealTitle, setSealTitle] = useState<string>('FIRST PACIFIC NATIONAL BANK');
  const [sealSubtitle, setSealSubtitle] = useState<string>('OFFICIAL TREASURY SEAL');

  // Stamp Customizer State
  const [stampRef, setStampRef] = useState<string>('FPB-RTGS-902481');
  const [stampIsCredit, setStampIsCredit] = useState<boolean>(true);

  // PDF Generator State
  const [selectedUserEmail, setSelectedUserEmail] = useState<string>(
    allUsers[0]?.email || allUsers[0]?.profile?.email || 'info@lawrenceconsultantsorg.org'
  );
  const [isGeneratingSlip, setIsGeneratingSlip] = useState<boolean>(false);
  const [isGeneratingStatement, setIsGeneratingStatement] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const selectedUser = allUsers.find(
    (u) => (u.email || u.profile?.email) === selectedUserEmail
  ) || allUsers[0];

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Generate Payment Slip PDF
  const handleGeneratePaymentSlip = async () => {
    try {
      setIsGeneratingSlip(true);
      const user = selectedUser;
      const userName = user?.profile?.name || 'Pablo B.';
      const userAcc = user?.profile?.bankAccountNumber || (user?.profile as any)?.accountNumber || '1029384756';

      await generateRealisticPaymentSlipPdf({
        transactionId: `TX-${Date.now().toString().slice(-6)}`,
        type: 'credit',
        amount: 250000.0,
        currency: 'USD',
        date: new Date().toISOString(),
        senderName: 'First Pacific National Bank Treasury',
        senderAccount: 'FPB-CENTRAL-SETTLE-001',
        recipientName: userName,
        recipientAccount: userAcc,
        bankRouting: '121000358',
        transferMethod: 'Fedwire / Central RTGS Immediate Settlement',
        referenceNumber: stampRef || 'FPB-RTGS-902481',
        clearingRail: 'Fedwire Funds Service (District 2)',
        memo: 'Authorized Treasury Clearing & Investment Settlement Slip',
        status: 'CLEARED'
      });

      if (addToast) {
        addToast('success', 'Payment Slip Generated', 'Official Payment Slip PDF compiled with 3D Gold Seal and Clearing Stamp.');
      }
    } catch (err: any) {
      console.error('[GeneratePaymentSlipFail]', err);
      if (addToast) {
        addToast('error', 'Generation Failed', err?.message || 'Could not compile payment slip PDF.');
      }
    } finally {
      setIsGeneratingSlip(false);
    }
  };

  // Generate US Bank Statement PDF
  const handleGenerateStatement = async () => {
    try {
      setIsGeneratingStatement(true);
      const user = selectedUser;
      const now = new Date();
      const past30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const profile = user?.profile || {
        name: 'Pablo B.',
        email: selectedUserEmail,
        accountNumber: '1029384756',
        address: '100 Wall Street, Suite 2400, New York, NY 10005',
        phone: '+1 (212) 555-0199',
        role: 'super_admin'
      };

      await generateUsBankStatementPDF({
        userProfile: profile as any,
        accounts: user?.accounts || [],
        transactions: allTransactions && allTransactions.length > 0 ? allTransactions.slice(0, 15) : [],
        startDate: past30.toISOString().split('T')[0],
        endDate: now.toISOString().split('T')[0],
        presetName: 'Last 30 Days (Certified)',
        download: true
      });

      if (addToast) {
        addToast('success', 'Statement PDF Generated', 'Official US Bank Statement PDF with Gold Notary Seal compiled.');
      }
    } catch (err: any) {
      console.error('[GenerateStatementFail]', err);
      if (addToast) {
        addToast('error', 'Generation Failed', err?.message || 'Could not compile statement PDF.');
      }
    } finally {
      setIsGeneratingStatement(false);
    }
  };

  return (
    <div className={`space-y-8 ${className}`}>
      {/* Top Banner */}
      <div className="p-6 rounded-3xl bg-slate-900 text-white border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-amber-400 via-emerald-400 to-sky-400" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-md">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight text-white font-serif">
                  Authorized Authentic Stamps, Seals & Letterheads Hub
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono text-[10px] font-bold border border-amber-500/30 uppercase">
                  Admin Master Assets
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Centralized executive management for official 3D embossed gold foil notary seals, certified Federal RTGS clearing stamps, sovereign bank letterheads, and automated PDF document generation.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl bg-white/10 text-white font-mono text-xs border border-white/10">
              OCC CHARTER #121000358
            </span>
          </div>
        </div>
      </div>

      {/* Official Bank Letterhead Showcase */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-100 dark:border-white/10">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Building className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Official Sovereign Bank Letterhead Component
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Vector-rendered authentic bank header with charter details, SWIFT BIC, Fedwire routing transit, and legal compliance disclosures.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleCopy('<OfficialBankLetterhead />', 'letterhead')}
            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {copiedKey === 'letterhead' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            Copy Component Tag
          </button>
        </div>

        <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-white/10">
          <OfficialBankLetterhead />
        </div>
      </div>

      {/* 2-Column: 3D Gold Notary Seal & Federal Clearing Stamp Customizer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Card 1: 3D Embossed Gold Foil Notary Seal */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-100 dark:border-white/10">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-500" />
                  3D Embossed Gold Foil Notary Seal
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Concentric starburst perimeter with metallic bullion relief.
                </p>
              </div>
              <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400 font-bold bg-amber-50 dark:bg-amber-950/40 px-2 py-1 rounded-lg border border-amber-200 dark:border-amber-700/40">
                VECTOR METALLIC
              </span>
            </div>

            {/* Seal Live Preview Display */}
            <div className="p-8 rounded-2xl bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 border border-slate-200/80 dark:border-white/10 flex items-center justify-center min-h-[220px]">
              <OfficialGoldNotarySeal
                size={sealSize}
                title={sealTitle}
                subtitle={sealSubtitle}
              />
            </div>

            {/* Interactive Controls */}
            <div className="mt-6 space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Seal Size: {sealSize}px</label>
                </div>
                <input
                  type="range"
                  min={80}
                  max={220}
                  step={10}
                  value={sealSize}
                  onChange={(e) => setSealSize(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Seal Perimeter Title</label>
                <input
                  type="text"
                  value={sealTitle}
                  onChange={(e) => setSealTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Seal Subtitle / Department</label>
                <input
                  type="text"
                  value={sealSubtitle}
                  onChange={(e) => setSealSubtitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-slate-100 dark:border-white/10 flex items-center justify-between">
            <span className="text-[11px] font-mono text-slate-400">
              Physical Notary & Treasury Authenticity Grade
            </span>
            <button
              type="button"
              onClick={() => handleCopy(`<OfficialGoldNotarySeal size={${sealSize}} title="${sealTitle}" subtitle="${sealSubtitle}" />`, 'seal')}
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedKey === 'seal' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              Copy Embed Tag
            </button>
          </div>
        </div>

        {/* Card 2: Federal RTGS Clearing Ink Stamp */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-100 dark:border-white/10">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  Federal RTGS Clearing Ink Stamp
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Distressed ink impression with ABA routing transit & settlement status.
                </p>
              </div>
              <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/40 px-2 py-1 rounded-lg border border-emerald-200 dark:border-emerald-700/40">
                DISTRESSED INK
              </span>
            </div>

            {/* Stamp Live Preview Display */}
            <div className="p-8 rounded-2xl bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 border border-slate-200/80 dark:border-white/10 flex items-center justify-center min-h-[220px]">
              <OfficialClearingStamp
                refNumber={stampRef}
                isCredit={stampIsCredit}
              />
            </div>

            {/* Interactive Controls */}
            <div className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Clearing Reference / Trace #</label>
                <input
                  type="text"
                  value={stampRef}
                  onChange={(e) => setStampRef(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Settlement Operation Direction</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setStampIsCredit(true)}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      stampIsCredit
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/5'
                    }`}
                  >
                    CREDIT SETTLED (Emerald)
                  </button>
                  <button
                    type="button"
                    onClick={() => setStampIsCredit(false)}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      !stampIsCredit
                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40 shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/5'
                    }`}
                  >
                    DEBIT PROCESSED (Rose)
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-slate-100 dark:border-white/10 flex items-center justify-between">
            <span className="text-[11px] font-mono text-slate-400">
              ABA Transit 121000358 · Irrevocable
            </span>
            <button
              type="button"
              onClick={() => handleCopy(`<OfficialClearingStamp refNumber="${stampRef}" isCredit={${stampIsCredit}} />`, 'stamp')}
              className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedKey === 'stamp' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              Copy Embed Tag
            </button>
          </div>
        </div>
      </div>

      {/* PDF Generators Suite */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 mb-6 border-b border-slate-100 dark:border-white/10">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Download className="w-4 h-4 text-primary" />
              Direct PDF Generators Suite (Embedded Seals & Letterheads)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Generate legal client-ready PDF documents featuring certified 3D gold notary seals, clearing stamps, and dynamic verification QR audit blocks.
            </p>
          </div>

          {/* Client Auto-Fill Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Target Client:</span>
            <select
              value={selectedUserEmail}
              onChange={(e) => setSelectedUserEmail(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
            >
              {allUsers.map((u) => {
                const em = u.email || u.profile?.email || 'user';
                return (
                  <option key={em} value={em}>
                    {u.profile?.name || em} ({em})
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Generator 1: Payment Slip PDF */}
          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Certified Payment Slip PDF Generator
                  </h4>
                  <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                    Includes 3D Gold Foil Seal + RTGS Stamp
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                Generates a formal payment settlement voucher with payer/payee metadata, clearing timestamps, currency breakdowns, and authorized officer countersignatures.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGeneratePaymentSlip}
              disabled={isGeneratingSlip}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              {isGeneratingSlip ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Compiling Certified Payment Slip...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Generate Certified Payment Slip PDF
                </>
              )}
            </button>
          </div>

          {/* Generator 2: Official US Bank Statement PDF */}
          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-white/10 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Official US Bank Statement PDF Generator
                  </h4>
                  <span className="text-[10px] font-mono text-sky-600 dark:text-sky-400 font-semibold">
                    Full Ledger Transcript + Notary Seal
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                Compiles multi-page institutional bank statements with account balances, interest summaries, fee disclosures, and cryptographic audit QR blocks.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGenerateStatement}
              disabled={isGeneratingStatement}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              {isGeneratingStatement ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Compiling US Bank Statement PDF...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Generate Official Bank Statement PDF
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Section 4: Institutional Stamps, Seals & Banking Visual Vault (All 15 Official Assets) */}
      <div className="p-6 md:p-8 rounded-3xl bg-white dark:bg-slate-900/95 border border-slate-200/80 dark:border-white/10 shadow-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
              Institutional Stamps, Seals &amp; Media Vault
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Moderated visual library applied across receipts, certificates, PDFs, email alerts, deposits, and onboarding portals.
            </p>
          </div>
          <span className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 tabular-nums">
            {OFFICIAL_BANKING_MEDIA_LIST.length} Active Official Assets
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
          {OFFICIAL_BANKING_MEDIA_LIST.map((item) => (
            <div
              key={item.id}
              className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-white/10 flex flex-col items-center justify-between gap-2.5 text-center"
            >
              <OfficialAssetBadge
                assetKey={item.id as any}
                surface={item.framing === 'photo-cover' || item.framing === 'stamp-parchment-crop' ? 'raw' : 'light'}
                sizeClass={item.framing === 'photo-cover' || item.framing === 'stamp-parchment-crop' ? 'w-full h-20' : 'w-16 h-16'}
              />
              <div className="w-full space-y-1">
                <p className="text-[11px] font-bold text-slate-900 dark:text-white leading-tight truncate" title={item.label}>
                  {item.label}
                </p>
                <p className="text-[9px] uppercase tracking-wider font-mono text-slate-500 dark:text-slate-400">
                  {item.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(item.path, `asset-${item.id}`)}
                className="w-full py-1.5 px-2 rounded-lg text-[10px] font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1 transition-colors cursor-pointer"
              >
                {copiedKey === `asset-${item.id}` ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-500" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    Copy Path
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
