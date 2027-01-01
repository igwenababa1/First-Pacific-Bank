import React, { useState } from 'react';
import { 
  FileText, 
  Download, 
  Eye, 
  ShieldCheck, 
  Paperclip,
  CheckCircle2,
  Lock
} from 'lucide-react';
import { PaymentSlipData, downloadRealisticPaymentSlipPdf } from '../utils/generateRealisticPaymentSlipPdf';
import { PaymentSlipModal } from './PaymentSlipModal';
import { UserProfile, Account } from '../types';

export interface PaymentSlipAttachmentCardProps {
  slipData: PaymentSlipData;
  userProfile?: UserProfile;
  account?: Account;
  className?: string;
}

export const PaymentSlipAttachmentCard: React.FC<PaymentSlipAttachmentCardProps> = ({
  slipData,
  userProfile,
  account,
  className = '',
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const isCredit = slipData.type === 'credit';
  const fileName = `First_Pacific_${isCredit ? 'Credit' : 'Debit'}_Advice_${(slipData.referenceNumber || slipData.transactionId).slice(0, 14)}.pdf`;

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDownloading(true);
    try {
      await downloadRealisticPaymentSlipPdf(slipData, userProfile, account);
    } catch (err) {
      console.error('Download slip error:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <>
      <div 
        className={`w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/90 p-4 transition-all hover:border-emerald-500/40 shadow-sm ${className}`}
      >
        <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-200/60 dark:border-white/5">
          <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Paperclip className="w-3.5 h-3.5 text-primary" />
            <span>Official Encrypted Attachment (1 file)</span>
          </div>
          <span className="inline-flex items-center gap-1 text-[8px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <ShieldCheck className="w-3 h-3" />
            VERIFIED BANK SLIP
          </span>
        </div>

        {/* Attachment Card Row */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* Red PDF File Icon */}
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex flex-col items-center justify-center text-rose-500 shrink-0">
              <FileText className="w-5 h-5" />
              <span className="text-[6.5px] font-black tracking-tighter leading-none mt-0.5">PDF</span>
            </div>

            <div className="min-w-0">
              <p className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200 truncate">
                {fileName}
              </p>
              <div className="flex items-center gap-2 text-[9.5px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                <span>142 KB</span>
                <span>•</span>
                <span>ISO 20022 Advice</span>
                <span>•</span>
                <span className="text-emerald-500 flex items-center gap-0.5">
                  <CheckCircle2 className="w-3 h-3" />
                  SHA-256 Signed
                </span>
              </div>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={isDownloading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isDownloading ? 'Saving...' : 'Download'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Slip Viewer Modal */}
      <PaymentSlipModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        slipData={slipData}
        userProfile={userProfile}
        account={account}
      />
    </>
  );
};
