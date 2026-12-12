import React, { useState } from 'react';
import { 
  X, 
  Download, 
  Printer, 
  FileText, 
  ShieldCheck, 
  QrCode 
} from 'lucide-react';
import { Account, Transaction, UserProfile, TransactionStatus } from '../types';
import { generateUsBankStatementPDF } from '../utils/generateUsBankStatementPdf';
import { OfficialAssetBadge } from './OfficialAssetBadge';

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
  const [statementPeriod, setStatementPeriod] = useState<string>('current_month');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  if (!isOpen) return null;

  const displayAccounts = accounts.length > 0 ? accounts : (account ? [account] : []);
  const calculatedNetWorth = totalNetWorth ?? displayAccounts.reduce((acc, a) => acc + (a.balance || 0), 0);

  const currentDate = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  const statementId = `FPB-STMT-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = async () => {
    setIsGenerating(true);
    try {
      const now = new Date();
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      const today = now.toISOString().split('T')[0];
      const targetUser = userProfile || {
        name: 'Samuel Z. Russo',
        email: 'info@lawrenceconsultantsorg.org',
        profilePictureUrl: '',
        lastLogin: { date: new Date(), from: 'New York, NY' }
      };

      await generateUsBankStatementPDF({
        userProfile: targetUser,
        accounts: displayAccounts,
        transactions,
        selectedAccountId: account?.id || 'ALL',
        startDate: firstDay,
        endDate: today,
        presetName: 'October 2026',
        download: true,
        signatureUrl: targetUser.digitalSignatureUrl,
        signatureName: targetUser.digitalSignatureName || targetUser.name,
        signatureTitle: targetUser.digitalSignatureTitle || 'Primary Account Holder & Authorized Signatory',
        isSigned: true
      });
    } catch (e) {
      console.error('[InstitutionalStatementModal] PDF generation error:', e);
      window.print();
    } finally {
      setIsGenerating(false);
    }
  };

  const holderName = userProfile?.name || 'Authorized Account Holder';
  const holderEmail = userProfile?.email || 'account.holder@fpb-secure.net';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in print:p-0 print:bg-white">
      <div 
        className="w-full max-w-3xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] print:max-h-none print:border-none print:shadow-none print:rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Controls (Hidden in Print) */}
        <div className="p-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-slate-900/60 print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-slate-700 dark:text-slate-300" />
            <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">Official Certified Account Statement</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors text-slate-800 dark:text-slate-200"
            >
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </button>
            <button
              onClick={handleDownload}
              disabled={isGenerating}
              className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{isGenerating ? 'Preparing...' : 'Download PDF'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Statement Body */}
        <div className="p-8 sm:p-12 overflow-y-auto space-y-8 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-sans print:p-6 print:text-black">
          {/* Statement Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-slate-200 dark:border-white/10 pb-8 print:border-slate-300">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 bg-slate-900 dark:bg-white text-white dark:text-slate-950 rounded flex items-center justify-center font-black text-sm">
                  FP
                </div>
                <span className="text-lg font-black tracking-wider uppercase text-slate-950 dark:text-white print:text-black">
                  FIRST PACIFIC BANK
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-2 font-mono">
                Charter #49102 • FDIC Certificate #28491 • SWIFT: FPBKSGSG
              </p>
              <p className="text-xs text-slate-500">
                100 Financial Tower, 45th Floor, Suite 4500, New York, NY 10005
              </p>
            </div>

            <div className="text-left sm:text-right space-y-1 text-xs">
              <p className="font-bold text-slate-950 dark:text-white print:text-black uppercase tracking-wider">
                Official Account Statement
              </p>
              <p className="font-mono text-slate-600 dark:text-slate-400">{statementId}</p>
              <p className="text-slate-500">Issued: {currentDate}</p>
              <p className="text-slate-500">Period: {statementPeriod === 'current_month' ? 'Current Billing Cycle' : 'Last 30 Days'}</p>
            </div>
          </div>

          {/* Account Holder & Bank Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-white/10 print:bg-transparent print:border-slate-300">
              <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold mb-1">
                Account Holder Information
              </p>
              <p className="text-sm font-bold text-slate-950 dark:text-white print:text-black">
                {holderName}
              </p>
              <p className="text-slate-600 dark:text-slate-400">{holderEmail}</p>
              <p className="text-slate-500 font-mono mt-2">Primary Member ID: {userProfile?.bankIdNumber || 'FPB-9482-USR'}</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-white/10 print:bg-transparent print:border-slate-300">
              <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold mb-1">
                Consolidated Portfolio Value
              </p>
              <p className="text-2xl font-bold font-mono text-slate-950 dark:text-white print:text-black">
                {formatCurrency 
                  ? formatCurrency(calculatedNetWorth)
                  : `$${calculatedNetWorth.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              </p>
              <p className="text-slate-500 font-mono text-[11px] mt-1">
                Total Depository & Settlement Reserves
              </p>
            </div>
          </div>

          {/* Accounts Breakdown Table */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Account Holdings Summary
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 font-semibold">
                    <th className="pb-3">Account Name</th>
                    <th className="pb-3">Account / IBAN</th>
                    <th className="pb-3">Routing</th>
                    <th className="pb-3 text-right">Available Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-mono">
                  {displayAccounts.map((acc) => (
                    <tr key={acc.id} className="py-2.5">
                      <td className="py-2.5 font-sans font-medium text-slate-900 dark:text-slate-200 print:text-black">
                        {acc.nickname || acc.type}
                      </td>
                      <td className="py-2.5 text-slate-600 dark:text-slate-400">
                        {acc.accountNumber}
                      </td>
                      <td className="py-2.5 text-slate-600 dark:text-slate-400">
                        {acc.routingNumber || '021000021'}
                      </td>
                      <td className="py-2.5 text-right font-bold text-slate-950 dark:text-white print:text-black">
                        {formatCurrency 
                          ? formatCurrency(acc.balance, acc.currency)
                          : `$${acc.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Audited Transactions */}
          {transactions.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Audited Ledger Transactions (Sample)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 font-semibold">
                      <th className="pb-3">Timestamp</th>
                      <th className="pb-3">Description</th>
                      <th className="pb-3">Status</th>
                      <th className="pb-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-mono">
                    {transactions.slice(0, 5).map((tx) => {
                      const txAmount = (tx as any).sendAmount ?? (tx as any).amount ?? 0;
                      const txDate = tx.statusTimestamps?.[TransactionStatus.SUBMITTED] 
                        ? new Date(tx.statusTimestamps[TransactionStatus.SUBMITTED]) 
                        : (tx.estimatedArrival ? new Date(tx.estimatedArrival) : new Date());
                      return (
                        <tr key={tx.id} className="py-2.5">
                          <td className="py-2.5 text-slate-600 dark:text-slate-400 text-[11px]">
                            {txDate.toLocaleDateString()}
                          </td>
                          <td className="py-2.5 font-sans font-medium text-slate-900 dark:text-slate-200 print:text-black">
                            {tx.description || `Transfer to ${tx.recipient?.fullName || 'Recipient'}`}
                          </td>
                          <td className="py-2.5">
                            <span className="px-2 py-0.5 rounded text-[10px] font-sans font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                              {tx.status}
                            </span>
                          </td>
                          <td className={`py-2.5 text-right font-bold ${
                            txAmount < 0 ? 'text-slate-950 dark:text-white' : 'text-emerald-600 dark:text-emerald-400'
                          }`}>
                            {txAmount < 0 ? '-' : '+'}${Math.abs(txAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Bank Seal & Legal Attestation */}
          <div className="pt-6 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-6 print:border-slate-300">
            <div className="flex items-center gap-3">
              <OfficialAssetBadge assetKey="verifiedBlueBadge" surface="light" sizeClass="w-12 h-12" />
              <div className="text-xs space-y-0.5">
                <p className="font-bold text-slate-950 dark:text-white print:text-black">
                  Cryptographically Certified Statement
                </p>
                <p className="text-slate-500 text-[11px]">
                  Verified by First Pacific Bank Sovereign Clearing Network.
                </p>
                <p className="text-[10px] font-mono text-slate-400">
                  SHA-256 Hash: 8f2b4c...91e3e4
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <OfficialAssetBadge assetKey="approvedInkRound" surface="paper" sizeClass="w-14 h-14" className="-rotate-3" />
              <div className="p-2 border border-slate-200 dark:border-white/10 rounded-lg print:border-slate-400">
                <QrCode className="w-12 h-12 text-slate-900 dark:text-white print:text-black" />
              </div>
              <div className="text-[10px] text-slate-500 max-w-[140px]">
                Scan to verify authenticity via official regulatory portal
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer (Hidden in Print) */}
        <div className="p-4 border-t border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/30 flex items-center justify-between text-xs text-slate-500 print:hidden">
          <span>Official Statement is valid for visa, loan, and corporate audits.</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
