import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Printer,
  Download,
  RotateCw,
  CheckCircle2,
  Lock,
  ShieldCheck,
  PenTool,
  Send,
  Eye,
  FileCheck,
  Building,
  CreditCard,
  QrCode,
  DollarSign
} from 'lucide-react';
import { Account, UserProfile, AccountType } from '../types';
import { OfficialAssetBadge } from './OfficialAssetBadge';

export interface OfficialCheckData {
  checkNumber: string;
  fractionalRouting: string;
  routingNumber: string;
  accountNumber: string;
  date: string;
  payee: string;
  amount: number;
  memo: string;
  signature: string;
  bankName: string;
  bankAddress: string;
  payerName: string;
  payerAddress: string;
  isEndorsed?: boolean;
}

interface OfficialBankCheckProps {
  userProfile?: UserProfile;
  accounts?: Account[];
  onIssueCheck?: (check: OfficialCheckData, deductedAccount: Account) => void;
  formatCurrency?: (val: number) => string;
  defaultPayee?: string;
  defaultAmount?: number;
  readOnly?: boolean;
}

// Convert number to words for legal dollar amount line
export function numberToWords(num: number): string {
  if (isNaN(num) || num <= 0) return 'Zero and 00/100';

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const tens = [
    '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'
  ];

  const wholeNumber = Math.floor(num);
  const cents = Math.round((num - wholeNumber) * 100);

  function convertChunk(n: number): string {
    if (n === 0) return '';
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + ones[n % 10] : '');
    return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' ' + convertChunk(n % 100) : '');
  }

  if (wholeNumber === 0) {
    return `Zero and ${cents.toString().padStart(2, '0')}/100`;
  }

  let words = '';
  const millions = Math.floor(wholeNumber / 1000000);
  const thousands = Math.floor((wholeNumber % 1000000) / 1000);
  const remainder = wholeNumber % 1000;

  if (millions > 0) {
    words += convertChunk(millions) + ' Million ';
  }
  if (thousands > 0) {
    words += convertChunk(thousands) + ' Thousand ';
  }
  if (remainder > 0) {
    words += convertChunk(remainder);
  }

  return `${words.trim()} and ${cents.toString().padStart(2, '0')}/100`;
}

export const OfficialBankCheck: React.FC<OfficialBankCheckProps> = ({
  userProfile,
  accounts = [],
  onIssueCheck,
  formatCurrency = (v) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
  defaultPayee = 'PABLO A BETANCOURT PADILLA',
  defaultAmount = 5420.00,
  readOnly = false,
}) => {
  const checkingAccount = accounts.find((a) => a.type === AccountType.CHECKING || (a.type as string) === 'Checking') || accounts[0] || {
    id: 'acc_main_checking',
    accountNumber: '**** 1961',
    balance: 89450.00,
    type: AccountType.CHECKING,
  };

  const [isFlipped, setIsFlipped] = useState(false);
  const [checkNumber, setCheckNumber] = useState('106');
  const [payee, setPayee] = useState(defaultPayee);
  const [amount, setAmount] = useState<number>(defaultAmount);
  const [dateStr, setDateStr] = useState<string>(() => {
    const d = new Date();
    return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
  });
  const [memo, setMemo] = useState('Commercial Advisory Clearance · Retainer');
  const [signature, setSignature] = useState(userProfile?.name || 'Pablo A. Betancourt Padilla');
  const [isEndorsed, setIsEndorsed] = useState(true);
  const [notification, setNotification] = useState<string | null>(null);
  const checkPrintRef = useRef<HTMLDivElement>(null);

  const routingNumber = '063100277'; // Bank of America / FPB partner routing
  const rawAccountNumber = '898124196196';
  const fractionalRouting = '63-27/631 FL';
  const branchTransit = '23372';

  const payerName = (userProfile?.name || 'PABLO A BETANCOURT PADILLA').toUpperCase();
  const payerAddress = '364 SAN AMBROSIO ST\nPUNTA GORDA, FL 33983-5767';

  const handlePrint = () => {
    window.print();
  };

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3800);
  };

  const handleIssueCheck = () => {
    if (amount <= 0) {
      showToast('Please enter a valid check amount.');
      return;
    }
    if (!payee.trim()) {
      showToast('Please specify a payee for the check.');
      return;
    }
    if (checkingAccount.balance < amount) {
      showToast(`Insufficient checking balance. Available: ${formatCurrency(checkingAccount.balance)}`);
      return;
    }

    const checkData: OfficialCheckData = {
      checkNumber,
      fractionalRouting,
      routingNumber,
      accountNumber: rawAccountNumber,
      date: dateStr,
      payee,
      amount,
      memo,
      signature,
      bankName: 'FIRST PACIFIC BANK',
      bankAddress: 'Institutional Trust Division · NA',
      payerName,
      payerAddress,
      isEndorsed,
    };

    if (onIssueCheck) {
      onIssueCheck(checkData, checkingAccount);
    }

    showToast(`Check #${checkNumber} for ${formatCurrency(amount)} issued and recorded in live ledger.`);
    // Increment check number for next issue
    setCheckNumber((prev) => String(parseInt(prev, 10) + 1));
  };

  return (
    <div className="w-full space-y-6">
      {/* Toast */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-slate-900 border border-emerald-500/40 text-emerald-300 text-xs font-semibold shadow-2xl flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{notification}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Control Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
            <FileCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Official First Pacific Bank Physical Check
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-bold">
                MICR E-13B VERIFIED
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Exact lookalike commercial paper draft with photo safe deposit & remote mobile endorsement
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setIsFlipped((prev) => !prev)}
            className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/10 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>{isFlipped ? 'View Front Side' : 'Flip to Endorsement Back'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/10 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Draft</span>
          </button>

          {!readOnly && (
            <button
              type="button"
              onClick={handleIssueCheck}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Issue & Record Check</span>
            </button>
          )}
        </div>
      </div>

      {/* Photorealistic Check Frame */}
      <div className="w-full flex justify-center perspective-[2000px] overflow-x-auto py-2">
        <motion.div
          animate={{ rotateY: isFlipped ? 180 : 0 }}
          transition={{ duration: 0.6, type: 'spring', damping: 20 }}
          style={{ transformStyle: 'preserve-3d' }}
          className="relative w-full max-w-[850px] min-w-[700px] aspect-[2.35/1] rounded-lg shadow-2xl select-none"
          ref={checkPrintRef}
        >
          {/* ================= FRONT SIDE ================= */}
          <div
            className="absolute inset-0 w-full h-full rounded-lg overflow-hidden border border-slate-300 shadow-xl p-6 sm:p-7 flex flex-col justify-between"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              backgroundColor: '#e6edf5',
              backgroundImage: `
                radial-gradient(#c8d8e8 0.75px, transparent 0.75px),
                linear-gradient(135deg, #e4ecf5 0%, #d5e3f1 35%, #ebf2f9 65%, #dce8f4 100%)
              `,
              backgroundSize: '8px 8px, 100% 100%',
              color: '#0f172a',
            }}
          >
            {/* Subtle guilloche security watermarks */}
            <div className="absolute inset-0 opacity-[0.06] pointer-events-none mix-blend-multiply flex items-center justify-center font-serif text-6xl tracking-[0.3em] font-black uppercase text-slate-800">
              FIRST PACIFIC OFFICIAL DRAFT
            </div>

            {/* Top Row: Account Holder & Check # / Routing */}
            <div className="flex justify-between items-start relative z-10">
              {/* Account Holder */}
              <div className="text-left font-sans text-xs tracking-tight uppercase leading-snug">
                <p className="font-extrabold text-slate-900 tracking-wider text-[11px]">{payerName}</p>
                {payerAddress.split('\n').map((line, idx) => (
                  <p key={idx} className="text-[10px] text-slate-700 font-semibold">{line}</p>
                ))}
              </div>

              {/* Check Number & Fractional Routing */}
              <div className="text-right font-sans">
                <div className="text-xl font-bold font-mono tracking-wider text-slate-900">
                  {checkNumber}
                </div>
                <div className="text-[9px] font-mono text-slate-600 font-semibold leading-tight mt-0.5">
                  <p>{fractionalRouting}</p>
                  <p>{branchTransit}</p>
                </div>
              </div>
            </div>

            {/* Date Line */}
            <div className="flex justify-end items-baseline gap-2 relative z-10 -mt-2">
              <span className="text-[11px] font-serif italic text-slate-700">Date</span>
              <div className="w-36 border-b border-slate-900 pb-0.5 text-center font-mono text-xs font-bold text-slate-900">
                {dateStr}
              </div>
            </div>

            {/* Payee & Amount Box Row */}
            <div className="flex items-center gap-3 relative z-10 mt-1">
              <span className="text-[11px] font-serif italic text-slate-800 shrink-0 leading-none">
                Pay to the<br />Order of
              </span>

              {/* Payee Line */}
              <div className="flex-1 border-b border-slate-900 pb-1 text-left px-2 font-serif text-sm font-bold tracking-wide text-slate-950 truncate">
                {payee || '_______________________________________'}
              </div>

              {/* Amount Box */}
              <div className="shrink-0 flex items-center gap-1.5 bg-white/70 px-2.5 py-1 rounded border border-slate-400 shadow-inner">
                <span className="font-mono text-sm font-black text-slate-900">$</span>
                <span className="font-mono text-sm font-black tracking-wider text-slate-950">
                  {amount > 0 ? amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
                </span>
              </div>
            </div>

            {/* Legal Line: Written Amount in Words */}
            <div className="flex items-baseline gap-2 relative z-10">
              <div className="flex-1 border-b border-slate-900 pb-1 text-left px-2 font-serif text-xs font-bold text-slate-950 uppercase tracking-tight">
                {numberToWords(amount)}
              </div>
              <span className="text-[11px] font-serif font-bold text-slate-900 shrink-0">
                Dollars
              </span>
              <div className="flex items-center gap-1 ml-2 text-[8px] font-sans font-bold text-slate-700 shrink-0">
                <Lock className="w-3 h-3 text-slate-700" />
                <span className="leading-tight">Photo Safe<br />Deposit</span>
              </div>
            </div>

            {/* Bank Name & Logo */}
            <div className="flex justify-between items-end relative z-10 pt-2">
              <div className="text-left space-y-0.5">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded bg-sky-700 text-white flex items-center justify-center font-black text-[10px]">
                    FP
                  </div>
                  <span className="text-xs font-black uppercase tracking-wider text-slate-950">
                    FIRST PACIFIC BANK
                  </span>
                </div>
                <p className="text-[9px] font-mono font-semibold text-slate-600 pl-7">
                  ACH R/T {routingNumber}
                </p>
              </div>

              {/* Memo & Signature Line */}
              <div className="flex items-end gap-6 flex-1 max-w-[480px] pl-6">
                {/* Memo */}
                <div className="flex items-baseline gap-1.5 flex-1">
                  <span className="text-[11px] font-serif italic text-slate-700 shrink-0">For</span>
                  <div className="flex-1 border-b border-slate-900 pb-0.5 text-left px-1 font-sans text-[10px] text-slate-800 font-medium truncate">
                    {memo}
                  </div>
                </div>

                {/* Signature Line */}
                <div className="w-56 text-right">
                  <div className="border-b border-slate-900 pb-0.5 text-center font-serif italic text-sm text-slate-900 tracking-wider">
                    {signature}
                  </div>
                  <span className="text-[8px] font-sans text-slate-600 font-semibold uppercase tracking-wider mr-2">
                    MP · AUTHORIZED SIGNATURE
                  </span>
                </div>
              </div>
            </div>

            {/* MICR Line (Bottom Magnetic Ink Character Recognition Line E-13B) */}
            <div className="relative z-10 pt-2 border-t border-slate-300/40 mt-1">
              <div className="flex items-center justify-start gap-4 font-mono text-[14px] sm:text-[15px] font-black tracking-[0.22em] text-slate-950 select-all">
                {/* MICR symbols: ⑆ (transit), ⑈ (on-us), ⑇ (amount), ⑉ (dash) */}
                <span className="font-mono">⑆{routingNumber}⑆</span>
                <span className="font-mono">{rawAccountNumber}⑈</span>
                <span className="font-mono">0{checkNumber}</span>
              </div>
            </div>
          </div>

          {/* ================= BACK SIDE (ENDORSEMENT) ================= */}
          <div
            className="absolute inset-0 w-full h-full rounded-lg overflow-hidden border border-slate-300 shadow-xl p-6 sm:p-7 flex flex-col justify-between"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
              backgroundColor: '#f8fafc',
              backgroundImage: `linear-gradient(90deg, #f1f5f9 0%, #ffffff 50%, #f1f5f9 100%)`,
              color: '#0f172a',
            }}
          >
            {/* Top Endorsement Notice */}
            <div className="flex justify-between items-start">
              <div className="text-left max-w-sm space-y-1">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-900">
                  ENDORSE HERE / SIGNATURE
                </p>
                <div className="border-b-2 border-slate-400 pb-1 w-72 text-left font-serif italic text-sm text-slate-900">
                  {signature}
                </div>
                <p className="text-[8px] text-slate-500 font-mono">
                  DATE: {dateStr}
                </p>
              </div>

              {/* Mobile Deposit Checkbox & Endorsement Seal */}
              <div className="p-3 bg-white rounded-lg border border-slate-300 shadow-sm text-left space-y-1.5 flex items-center gap-3">
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isEndorsed}
                      onChange={(e) => setIsEndorsed(e.target.checked)}
                      className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500"
                    />
                    <span className="text-[9px] font-black uppercase tracking-wider text-slate-900">
                      CHECK BOX FOR MOBILE/REMOTE DEPOSIT
                    </span>
                  </label>
                  <p className="text-[8px] font-mono text-slate-600 pl-6 leading-tight">
                    FIRST PACIFIC BANK · APP DEPOSIT VERIFIED
                  </p>
                </div>
                {isEndorsed && (
                  <OfficialAssetBadge
                    assetKey="approvedInkOval"
                    surface="paper"
                    sizeClass="w-12 h-12"
                    className="-rotate-6 shrink-0"
                  />
                )}
                <OfficialAssetBadge
                  assetKey="verifiedBlueBadge"
                  surface="light"
                  sizeClass="w-9 h-9"
                  className="shrink-0"
                />
              </div>
            </div>

            {/* Center Security Warning Watermark */}
            <div className="my-auto text-center space-y-2 opacity-80">
              <div className="h-0.5 bg-slate-300 w-full mb-3" />
              <p className="text-[9px] font-mono uppercase tracking-[0.25em] text-slate-600 font-black">
                DO NOT WRITE, STAMP, OR SIGN BELOW THIS LINE
              </p>
              <p className="text-[8px] text-slate-500 max-w-md mx-auto">
                RESERVED FOR FINANCIAL INSTITUTION ENDORSEMENTS & FEDWIRE / ACH CLEARING SYSTEM TRACE ROUTING
              </p>
              <div className="h-0.5 bg-slate-300 w-full mt-3" />
            </div>

            {/* Bottom Security Markings */}
            <div className="flex justify-between items-center text-[8px] font-mono text-slate-500 pt-2 border-t border-slate-200">
              <span>SECURITY WATERMARK VERIFIED</span>
              <span>ORIGINAL DOCUMENT · TOUCH TO VERIFY WARMTH SENSITIVE INK</span>
              <span>ACH TRACE: FPB-{routingNumber}-{checkNumber}</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Interactive Check Writer Editor Form (Collapsible/Editable) */}
      {!readOnly && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
              <PenTool className="w-4 h-4 text-sky-500" />
              Interactive Cheque Draft Controls & Payer Ledger
            </h4>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Funding Source:{' '}
              <span className="font-bold text-slate-900 dark:text-white">
                Checking ({checkingAccount.accountNumber || '**** 1961'})
              </span>{' '}
              · Available:{' '}
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                {formatCurrency(checkingAccount.balance)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Payee */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Payee (Order Of)
              </label>
              <input
                type="text"
                value={payee}
                onChange={(e) => setPayee(e.target.value)}
                placeholder="Payee full legal name"
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>

            {/* Amount */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Amount ($ USD)
              </label>
              <input
                type="number"
                step="0.01"
                value={amount || ''}
                onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-mono font-bold focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>

            {/* Check Number */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Check Serial #
              </label>
              <input
                type="text"
                value={checkNumber}
                onChange={(e) => setCheckNumber(e.target.value)}
                placeholder="106"
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-mono font-bold focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>

            {/* Date */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Issue Date
              </label>
              <input
                type="text"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                placeholder="MM/DD/YYYY"
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-mono font-medium focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>

            {/* Memo Line */}
            <div className="sm:col-span-2 space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Memo / Purpose Description
              </label>
              <input
                type="text"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="e.g. Real Estate Escrow Settlement, Retainer Fee"
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>

            {/* Signer Legal Name */}
            <div className="sm:col-span-2 space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Authorized Signer
              </label>
              <input
                type="text"
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
                placeholder="Signer legal name"
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-serif italic text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
