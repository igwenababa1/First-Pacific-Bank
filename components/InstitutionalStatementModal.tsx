import React, { useEffect, useMemo, useState } from 'react';
import { X, Download, Printer, FileText, ShieldCheck, Calendar, CheckCircle2 } from 'lucide-react';
import { Account, Transaction, UserProfile, TransactionStatus } from '../types';
import { generateUsBankStatementPDF } from '../utils/generateUsBankStatementPdf';
import { generateQrCodeDataUrl } from '../utils/pdfWatermarkAndQr';
import {
  BANK_IDENTITY,
  buildDocumentVerifyUrl,
  computeDocumentDigest,
  formatDocumentReference,
} from '../config/bankIdentity';
import {
  OfficialBankLetterhead,
  OfficialGoldNotarySeal,
  OfficialSignatureBlock,
} from './OfficialBankSeal';

export interface InstitutionalStatementModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts?: Account[];
  account?: Account;
  transactions?: Transaction[];
  userProfile?: UserProfile;
  totalNetWorth?: number;
  formatCurrency?: (amountInUSD: number, currencyCode?: string) => string;
}

type PeriodKey = 'current_month' | 'last_30' | 'last_quarter' | 'ytd';

const PERIOD_OPTIONS: { key: PeriodKey; label: string }[] = [
  { key: 'current_month', label: 'Current Month' },
  { key: 'last_30', label: 'Last 30 Days' },
  { key: 'last_quarter', label: 'Last 90 Days' },
  { key: 'ytd', label: 'Year to Date' },
];

function getPeriodRange(period: PeriodKey): { start: Date; end: Date; label: string } {
  const end = new Date();
  let start: Date;
  let label: string;
  switch (period) {
    case 'last_30':
      start = new Date(end.getTime() - 30 * 86400000);
      label = 'Last 30 Days';
      break;
    case 'last_quarter':
      start = new Date(end.getTime() - 90 * 86400000);
      label = 'Last 90 Days';
      break;
    case 'ytd':
      start = new Date(end.getFullYear(), 0, 1);
      label = `Year to Date (${end.getFullYear()})`;
      break;
    case 'current_month':
    default:
      start = new Date(end.getFullYear(), end.getMonth(), 1);
      label = end.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      break;
  }
  return { start, end, label };
}

function getTxDate(tx: Transaction): Date {
  const raw =
    tx.statusTimestamps?.[TransactionStatus.SUBMITTED] ??
    (tx as any).date ??
    (tx as any).timestamp ??
    tx.estimatedArrival;
  const parsed = raw ? new Date(raw) : new Date();
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function getTxSignedAmount(tx: Transaction): number {
  const rawAmount = Number((tx as any).sendAmount ?? (tx as any).amount ?? 0);
  const txType = String((tx as any).type || '').toLowerCase();
  if (rawAmount < 0) return rawAmount;
  if (txType === 'credit' || txType === 'deposit' || txType === 'refund' || txType === 'incoming') {
    return Math.abs(rawAmount);
  }
  return -Math.abs(rawAmount);
}

export const InstitutionalStatementModal: React.FC<InstitutionalStatementModalProps> = ({
  isOpen,
  onClose,
  accounts = [],
  account,
  transactions = [],
  userProfile,
  totalNetWorth,
  formatCurrency,
}) => {
  const [statementPeriod, setStatementPeriod] = useState<PeriodKey>('current_month');
  const [isGenerating, setIsGenerating] = useState(false);
  const [digest, setDigest] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  const displayAccounts = useMemo(
    () => (accounts.length > 0 ? accounts : account ? [account] : []),
    [accounts, account]
  );

  const calculatedNetWorth = useMemo(
    () => totalNetWorth ?? displayAccounts.reduce((acc, a) => acc + (a.balance || 0), 0),
    [totalNetWorth, displayAccounts]
  );

  const periodRange = useMemo(() => getPeriodRange(statementPeriod), [statementPeriod]);

  const filteredTransactions = useMemo(() => {
    const startMs = new Date(periodRange.start.toISOString().split('T')[0]).getTime();
    const endMs = periodRange.end.getTime() + 86400000;
    return transactions
      .filter((tx) => {
        if (account && (tx as any).accountId && (tx as any).accountId !== account.id) {
          return false;
        }
        const t = getTxDate(tx).getTime();
        return t >= startMs && t <= endMs;
      })
      .sort((a, b) => getTxDate(b).getTime() - getTxDate(a).getTime());
  }, [transactions, account, periodRange]);

  const totals = useMemo(() => {
    let inflows = 0;
    let outflows = 0;
    for (const tx of filteredTransactions) {
      const amt = getTxSignedAmount(tx);
      if (amt >= 0) inflows += amt;
      else outflows += Math.abs(amt);
    }
    const opening = calculatedNetWorth - inflows + outflows;
    return { opening, inflows, outflows, closing: calculatedNetWorth };
  }, [filteredTransactions, calculatedNetWorth]);

  const holderName = userProfile?.name || 'Authorized Account Holder';
  const holderEmail = userProfile?.email || BANK_IDENTITY.email;
  const holderAddress = userProfile?.address || 'Address on File';
  const memberId = userProfile?.bankIdNumber || formatDocumentReference('MBR', holderEmail).slice(0, 14);

  const statementRef = useMemo(
    () =>
      formatDocumentReference(
        'STMT',
        `${holderEmail}|${account?.id || 'ALL'}|${statementPeriod}|${periodRange.start.toISOString().slice(0, 7)}`,
        periodRange.end
      ),
    [holderEmail, account?.id, statementPeriod, periodRange.start, periodRange.end]
  );

  const currentDate = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
    []
  );

  const periodRangeDisplay = useMemo(
    () =>
      `${periodRange.start.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })} – ${periodRange.end.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })}`,
    [periodRange]
  );

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const payload = [
      BANK_IDENTITY.legalName,
      BANK_IDENTITY.charterNumber,
      statementRef,
      holderEmail,
      periodRange.start.toISOString().slice(0, 10),
      periodRange.end.toISOString().slice(0, 10),
      calculatedNetWorth.toFixed(2),
      filteredTransactions.length,
    ].join('|');

    (async () => {
      const hash = await computeDocumentDigest(payload);
      if (cancelled) return;
      setDigest(hash);
      const verifyUrl = buildDocumentVerifyUrl({
        ref: statementRef,
        docType: 'statement',
        digest: hash,
      });
      try {
        const qr = await generateQrCodeDataUrl(verifyUrl, 160);
        if (!cancelled) setQrDataUrl(qr);
      } catch {
        if (!cancelled) setQrDataUrl('');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, statementRef, holderEmail, periodRange, calculatedNetWorth, filteredTransactions.length]);

  if (!isOpen) return null;

  const fmt = (val: number, currency?: string) =>
    formatCurrency
      ? formatCurrency(val, currency)
      : `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = async () => {
    setIsGenerating(true);
    setDownloadNotice(null);
    try {
      const targetUser: UserProfile =
        userProfile || {
          name: holderName,
          email: holderEmail,
          profilePictureUrl: '',
          lastLogin: { date: new Date(), from: 'San Francisco, CA' },
        };

      await generateUsBankStatementPDF({
        userProfile: targetUser,
        accounts: displayAccounts,
        transactions: filteredTransactions.length > 0 ? filteredTransactions : transactions,
        selectedAccountId: account?.id || 'ALL',
        startDate: periodRange.start.toISOString().split('T')[0],
        endDate: periodRange.end.toISOString().split('T')[0],
        presetName: periodRange.label,
        download: true,
        signatureUrl: targetUser.digitalSignatureUrl,
        signatureName: targetUser.digitalSignatureName || targetUser.name,
        signatureTitle: targetUser.digitalSignatureTitle || 'Authorized Account Holder',
        isSigned: true,
      });
      setDownloadNotice(`Downloaded statement PDF (${periodRange.label}).`);
    } catch (e) {
      console.error('[InstitutionalStatementModal] PDF generation error:', e);
      window.print();
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-sm animate-fade-in print:p-0 print:bg-white"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-slate-100 border border-slate-300 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] print:max-h-none print:border-none print:shadow-none print:rounded-none print:bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Toolbar (Hidden in Print) */}
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white print:hidden">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md bg-[#0B1F3A] text-white flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold tracking-tight text-[#0B1F3A] truncate">
                Official Account Statement
              </h2>
              <p className="text-[11px] font-mono text-slate-500 truncate">{statementRef}</p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <label className="relative inline-flex items-center">
              <Calendar className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 pointer-events-none" />
              <select
                value={statementPeriod}
                onChange={(e) => setStatementPeriod(e.target.value as PeriodKey)}
                aria-label="Statement period"
                className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-md text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/20 focus:border-[#0B1F3A]"
              >
                {PERIOD_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-300 text-xs font-medium rounded-md flex items-center gap-1.5 transition-colors text-slate-800 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={isGenerating}
              className="px-3.5 py-1.5 bg-[#0B1F3A] hover:bg-[#16325C] text-white text-xs font-medium rounded-md flex items-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isGenerating ? 'Preparing PDF...' : 'Download PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close statement"
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {downloadNotice && (
          <div className="px-5 py-2 bg-emerald-50 border-b border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 print:hidden">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{downloadNotice}</span>
          </div>
        )}

        {/* Cotton-Bond White Stationery Sheet */}
        <div className="overflow-y-auto p-4 sm:p-8 print:p-0">
          <div
            data-keep-light="true"
            className="mx-auto max-w-[816px] bg-white text-[#111827] border border-[#D8DEE6] shadow-sm rounded-[2px] p-7 sm:p-11 space-y-7 print:border-none print:shadow-none print:p-6"
          >
            {/* Letterhead */}
            <OfficialBankLetterhead
              documentTitle="Statement of Account"
              referenceNumber={statementRef}
              issuedDate={currentDate}
            />

            {/* Recipient & Summary Grid */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 text-xs">
              <div className="md:col-span-6 space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6B7280]">
                  Account Holder
                </p>
                <p className="text-sm font-semibold text-[#0B1F3A]">{holderName}</p>
                <p className="text-[#4B5563]">{holderAddress}</p>
                <p className="text-[#4B5563]">{holderEmail}</p>
                <p className="text-[11px] font-mono text-[#6B7280] pt-1">
                  Client ID: {memberId}
                </p>
              </div>

              <div className="md:col-span-6 bg-[#F8F9FB] border border-[#D8DEE6] rounded-[3px] p-4 space-y-2">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#6B7280] font-semibold border-b border-[#E5E7EB] pb-1.5">
                  <span>Statement Period</span>
                  <span className="font-mono text-[#0B1F3A] tracking-normal normal-case">
                    {periodRangeDisplay}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
                  <span className="text-[#4B5563]">Opening Balance</span>
                  <span className="text-right font-mono tabular-nums text-[#111827]">
                    {fmt(totals.opening)}
                  </span>
                  <span className="text-[#4B5563]">Total Credits / Deposits</span>
                  <span className="text-right font-mono tabular-nums text-[#065F46]">
                    +{fmt(totals.inflows)}
                  </span>
                  <span className="text-[#4B5563]">Total Debits / Withdrawals</span>
                  <span className="text-right font-mono tabular-nums text-[#111827]">
                    -{fmt(totals.outflows)}
                  </span>
                  <div className="col-span-2 border-t border-[#D8DEE6] pt-1.5 mt-0.5 flex items-baseline justify-between">
                    <span className="font-semibold text-[#0B1F3A]">Closing Balance</span>
                    <span className="text-base font-bold font-mono tabular-nums text-[#0B1F3A]">
                      {fmt(totals.closing)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Account Summary Table */}
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-[#0B1F3A]/20 pb-1">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0B1F3A]">
                  Summary of Deposit Accounts
                </h3>
                <span className="text-[10px] font-mono text-[#6B7280]">
                  {displayAccounts.length} {displayAccounts.length === 1 ? 'Account' : 'Accounts'}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#F8F9FB] border-y border-[#D8DEE6] text-[10px] uppercase tracking-wider text-[#4B5563]">
                      <th className="py-2 px-3 font-semibold">Account Description</th>
                      <th className="py-2 px-3 font-semibold">Account Number</th>
                      <th className="py-2 px-3 font-semibold">ABA Routing</th>
                      <th className="py-2 px-3 font-semibold text-right">Available Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {displayAccounts.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-4 px-3 text-center text-[#6B7280]">
                          No linked accounts available for this statement.
                        </td>
                      </tr>
                    ) : (
                      displayAccounts.map((acc) => (
                        <tr key={acc.id}>
                          <td className="py-2.5 px-3 font-medium text-[#111827]">
                            {acc.nickname || acc.type}
                            <span className="block text-[10px] text-[#6B7280] font-normal">
                              {acc.type} · {acc.currency || 'USD'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-[#374151]">
                            {acc.accountNumber}
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-[#374151]">
                            {acc.routingNumber || BANK_IDENTITY.routingNumber}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-[#0B1F3A]">
                            {fmt(acc.balance || 0, acc.currency)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Transaction Ledger */}
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-[#0B1F3A]/20 pb-1">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0B1F3A]">
                  Account Activity Detail
                </h3>
                <span className="text-[10px] font-mono text-[#6B7280]">
                  {filteredTransactions.length} Posted{' '}
                  {filteredTransactions.length === 1 ? 'Entry' : 'Entries'}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#F8F9FB] border-y border-[#D8DEE6] text-[10px] uppercase tracking-wider text-[#4B5563]">
                      <th className="py-2 px-3 font-semibold whitespace-nowrap">Date</th>
                      <th className="py-2 px-3 font-semibold">Description</th>
                      <th className="py-2 px-3 font-semibold">Status</th>
                      <th className="py-2 px-3 font-semibold text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {filteredTransactions.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-5 px-3 text-center text-[#6B7280]">
                          No posted transactions during {periodRange.label}.
                        </td>
                      </tr>
                    ) : (
                      filteredTransactions.slice(0, 12).map((tx) => {
                        const signed = getTxSignedAmount(tx);
                        const txDate = getTxDate(tx);
                        return (
                          <tr key={tx.id}>
                            <td className="py-2 px-3 font-mono tabular-nums text-[11px] text-[#4B5563] whitespace-nowrap">
                              {txDate.toLocaleDateString('en-US', {
                                month: '2-digit',
                                day: '2-digit',
                                year: 'numeric',
                              })}
                            </td>
                            <td className="py-2 px-3 text-[#111827]">
                              {tx.description || `Transfer to ${tx.recipient?.fullName || 'Recipient'}`}
                            </td>
                            <td className="py-2 px-3">
                              <span className="inline-block px-1.5 py-0.5 rounded-[2px] border border-[#D8DEE6] bg-[#F8F9FB] text-[10px] font-medium text-[#374151]">
                                {tx.status}
                              </span>
                            </td>
                            <td
                              className={`py-2 px-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                                signed >= 0 ? 'text-[#065F46]' : 'text-[#111827]'
                              }`}
                            >
                              {signed >= 0 ? '+' : '-'}
                              {fmt(Math.abs(signed))}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
                {filteredTransactions.length > 12 && (
                  <p className="text-[11px] text-[#6B7280] pt-2 px-3">
                    Showing the 12 most recent entries. Download the PDF statement for the complete ledger of {filteredTransactions.length} transactions.
                  </p>
                )}
              </div>
            </div>

            {/* Signatory, Seal & Verification Footer */}
            <div className="pt-5 border-t border-[#D8DEE6] flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
              <div className="flex flex-wrap items-end gap-6">
                <OfficialSignatureBlock
                  name={BANK_IDENTITY.signatories.treasury.name}
                  title={BANK_IDENTITY.signatories.treasury.title}
                  division={BANK_IDENTITY.signatories.treasury.division}
                  date={currentDate}
                />
                <OfficialGoldNotarySeal size={96} subtitle="CERTIFIED STATEMENT" />
              </div>

              <div className="flex items-center gap-3 p-2.5 bg-[#F8F9FB] border border-[#D8DEE6] rounded-[3px] max-w-[290px]">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR verification code for ${statementRef}`}
                    className="w-16 h-16 border border-[#D8DEE6] bg-white p-0.5 shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 border border-[#D8DEE6] bg-white flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-6 h-6 text-[#0B1F3A]" />
                  </div>
                )}
                <div className="min-w-0 space-y-0.5 text-[10px] leading-snug text-[#4B5563]">
                  <p className="font-semibold text-[#0B1F3A] uppercase tracking-wider">
                    Document Verification
                  </p>
                  <p>Scan to verify record integrity with {BANK_IDENTITY.shortName}.</p>
                  <p className="font-mono text-[9.5px] text-[#6B7280] break-all">
                    SHA-256: {digest ? `${digest.slice(0, 20)}…${digest.slice(-8)}` : 'Computing…'}
                  </p>
                </div>
              </div>
            </div>

            {/* Legal Disclosures */}
            <div className="pt-3 border-t border-[#E5E7EB] text-[9.5px] leading-relaxed text-[#6B7280]">
              <p>
                {BANK_IDENTITY.legalName} · {BANK_IDENTITY.charterNumber} · {BANK_IDENTITY.fdicCertificate} ·{' '}
                {BANK_IDENTITY.nmlsId}. Deposits are insured by the FDIC up to $250,000 per depositor, per ownership
                category. Please review this statement promptly and report any unauthorized item or discrepancy within
                60 days by calling {BANK_IDENTITY.phone} or writing to {BANK_IDENTITY.mailingAddress}.
              </p>
            </div>
          </div>
        </div>

        {/* Modal Footer (Hidden in Print) */}
        <div className="px-5 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 print:hidden">
          <span>Suitable for mortgage underwriting, tax preparation, visa, and audit verification.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md font-medium transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
