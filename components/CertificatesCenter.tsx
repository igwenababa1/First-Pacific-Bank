import React, { useEffect, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  Award,
  FileCheck,
  Printer,
  Mail,
  Loader2,
  Plus,
  Download,
  AlertCircle,
  CheckCircle2,
  X,
  ShieldCheck,
} from 'lucide-react';
import {
  sendEmail,
  generateCertificateEmail,
  generateCreditCertificateEmail,
} from '../services/emailService';
import { Account, UserProfile } from '../types';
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
import {
  applyBankPdfBackgroundAndWatermark,
  drawOfficialGoldFoilSeal,
  embedVerificationQrCodeBlock,
  generateQrCodeDataUrl,
} from '../utils/pdfWatermarkAndQr';

interface Certificate {
  id: string;
  serialNumber: string;
  type: 'deposit' | 'credit';
  title: string;
  fullName: string;
  accountName: string;
  accountLastFour: string;
  amount: number;
  apy: number;
  issueDate: string;
  maturityDate: string;
  status: 'ACTIVE' | 'MATURED' | 'PENDING';
  hashSignature: string;
  insuranceLimit: string;
  creditLimit?: number;
  collateralValue?: number;
  creditScore?: number;
}

interface CertificatesCenterProps {
  accounts: Account[];
  userProfile: UserProfile;
  addNotification: (type: any, title: string, message: string) => void;
}

type FeedbackState = { kind: 'success' | 'error'; message: string } | null;

const STORAGE_PREFIX = 'fpb_certs_v2_';

function formatMoney(amount: number): string {
  return `$${Number(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const CertificatesCenter: React.FC<CertificatesCenterProps> = ({
  accounts,
  userProfile,
  addNotification,
}) => {
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [activeTab, setActiveTab] = useState<'all' | 'deposit' | 'credit' | 'issue'>('all');
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);
  const [previewQr, setPreviewQr] = useState<string>('');
  const [previewDigest, setPreviewDigest] = useState<string>('');

  // Issuing form state
  const [wizardType, setWizardType] = useState<'deposit' | 'credit'>('deposit');
  const [wizardAccount, setWizardAccount] = useState<string>('');
  const [wizardAmount, setWizardAmount] = useState<string>('');
  const [wizardTerm, setWizardTerm] = useState<string>('12');
  const [isIssuing, setIsIssuing] = useState(false);
  const [isEmailing, setIsEmailing] = useState<string | null>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState>(null);

  const storageKey = `${STORAGE_PREFIX}${userProfile.email || 'default'}`;

  useEffect(() => {
    const legacyKey = `certs_${userProfile.email}`;
    const saved = localStorage.getItem(storageKey) || localStorage.getItem(legacyKey);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Certificate[];
        const cleaned = parsed.map((c) => ({
          ...c,
          title: c.title
            .replace(/Sovereign Solvency Enclave Credit Certificate/gi, 'Line of Credit & Solvency Certificate')
            .replace(/Sovereign Credit Certificate/gi, 'Line of Credit & Solvency Certificate')
            .replace(/Premium Certificate of Deposit/gi, 'Certificate of Deposit'),
          insuranceLimit: c.insuranceLimit
            .replace(/FDIC OCC Guarded/gi, `${BANK_IDENTITY.fdicCertificate} · Standard Coverage`)
            .replace(/Fully Backed Custodial Asset Collar/gi, 'Collateralized Credit Facility'),
        }));
        setCertificates(cleaned);
        return;
      } catch {
        // Fall through to seed
      }
    }

    const mainAccount = accounts[0];
    const mainName = mainAccount?.nickname || 'Primary Checking';
    const mainLastFour = mainAccount?.accountNumber
      ? mainAccount.accountNumber.slice(-4)
      : '8829';
    const holder = userProfile.name || 'Account Holder';

    const seed: Certificate[] = [
      {
        id: 'cert_cd_default',
        serialNumber: formatDocumentReference('CD', `${userProfile.email}|cd|250000`, new Date('2026-01-15')),
        type: 'deposit',
        title: 'Certificate of Deposit',
        fullName: holder,
        accountName: mainName,
        accountLastFour: mainLastFour,
        amount: 250000,
        apy: 5.45,
        issueDate: '2026-01-15',
        maturityDate: '2027-01-15',
        status: 'ACTIVE',
        hashSignature: '',
        insuranceLimit: `Up to $250,000.00 (${BANK_IDENTITY.fdicCertificate})`,
      },
      {
        id: 'cert_cr_default',
        serialNumber: formatDocumentReference('LOC', `${userProfile.email}|cr|500000`, new Date('2026-03-10')),
        type: 'credit',
        title: 'Line of Credit & Solvency Certificate',
        fullName: holder,
        accountName: 'Private Banking Reserve',
        accountLastFour: '4018',
        amount: 500000,
        apy: 0,
        issueDate: '2026-03-10',
        maturityDate: '2028-03-10',
        status: 'ACTIVE',
        hashSignature: '',
        insuranceLimit: 'Collateralized Credit Facility',
        creditLimit: 500000,
        collateralValue: 1250000,
        creditScore: 812,
      },
    ];

    (async () => {
      const hydrated = await Promise.all(
        seed.map(async (cert) => {
          const digest = await computeDocumentDigest(
            `${BANK_IDENTITY.legalName}|${cert.serialNumber}|${cert.fullName}|${cert.amount.toFixed(2)}|${cert.issueDate}|${cert.maturityDate}`
          );
          return { ...cert, hashSignature: digest };
        })
      );
      setCertificates(hydrated);
      localStorage.setItem(storageKey, JSON.stringify(hydrated));
    })();
  }, [userProfile.email, userProfile.name, accounts, storageKey]);

  useEffect(() => {
    if (!selectedCert) {
      setPreviewQr('');
      setPreviewDigest('');
      return;
    }
    let cancelled = false;
    (async () => {
      const digest =
        selectedCert.hashSignature && selectedCert.hashSignature.length === 64
          ? selectedCert.hashSignature
          : await computeDocumentDigest(
              `${BANK_IDENTITY.legalName}|${selectedCert.serialNumber}|${selectedCert.fullName}|${selectedCert.amount.toFixed(2)}|${selectedCert.issueDate}|${selectedCert.maturityDate}`
            );
      if (cancelled) return;
      setPreviewDigest(digest);
      const url = buildDocumentVerifyUrl({
        ref: selectedCert.serialNumber,
        docType: selectedCert.type === 'deposit' ? 'certificate_of_deposit' : 'credit_solvency',
        digest,
      });
      try {
        const qr = await generateQrCodeDataUrl(url, 160);
        if (!cancelled) setPreviewQr(qr);
      } catch {
        if (!cancelled) setPreviewQr('');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedCert]);

  const saveCertificates = (certs: Certificate[]) => {
    setCertificates(certs);
    localStorage.setItem(storageKey, JSON.stringify(certs));
  };

  const handleIssueCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const amt = parseFloat(wizardAmount);
    if (!Number.isFinite(amt) || amt < 1000) {
      setFeedback({ kind: 'error', message: 'Minimum certificate amount is $1,000.00 USD.' });
      return;
    }

    const matchedAccount = accounts.find((a) => a.id === wizardAccount) || accounts[0];
    if (!matchedAccount) {
      setFeedback({ kind: 'error', message: 'Please select a funding account before issuing a certificate.' });
      return;
    }

    if ((matchedAccount.balance || 0) < amt) {
      setFeedback({
        kind: 'error',
        message: `Insufficient available balance in ${matchedAccount.nickname || matchedAccount.type}. Available: ${formatMoney(matchedAccount.balance || 0)}.`,
      });
      return;
    }

    setIsIssuing(true);
    try {
      const months = parseInt(wizardTerm, 10) || 12;
      const apyRate = months === 6 ? 4.95 : months === 12 ? 5.45 : months === 36 ? 5.85 : 5.15;

      const today = new Date();
      const issueDateStr = today.toISOString().split('T')[0];
      const maturityDate = new Date(today);
      maturityDate.setMonth(today.getMonth() + months);
      const maturityDateStr = maturityDate.toISOString().split('T')[0];

      const serialNumber = formatDocumentReference(
        wizardType === 'deposit' ? 'CD' : 'LOC',
        `${userProfile.email}|${matchedAccount.id}|${amt}|${Date.now()}`,
        today
      );
      const digest = await computeDocumentDigest(
        `${BANK_IDENTITY.legalName}|${serialNumber}|${userProfile.name}|${amt.toFixed(2)}|${issueDateStr}|${maturityDateStr}`
      );

      const mNickname = matchedAccount.nickname || matchedAccount.type;
      const mLastFour = matchedAccount.accountNumber
        ? matchedAccount.accountNumber.slice(-4)
        : '0000';

      const newCert: Certificate =
        wizardType === 'deposit'
          ? {
              id: `cert_${Date.now()}`,
              serialNumber,
              type: 'deposit',
              title: 'Certificate of Deposit',
              fullName: userProfile.name,
              accountName: mNickname,
              accountLastFour: mLastFour,
              amount: amt,
              apy: apyRate,
              issueDate: issueDateStr,
              maturityDate: maturityDateStr,
              status: 'ACTIVE',
              hashSignature: digest,
              insuranceLimit: `Up to $250,000.00 (${BANK_IDENTITY.fdicCertificate})`,
            }
          : {
              id: `cert_${Date.now()}`,
              serialNumber,
              type: 'credit',
              title: 'Line of Credit & Solvency Certificate',
              fullName: userProfile.name,
              accountName: mNickname,
              accountLastFour: mLastFour,
              amount: amt,
              apy: 0,
              issueDate: issueDateStr,
              maturityDate: maturityDateStr,
              status: 'ACTIVE',
              hashSignature: digest,
              insuranceLimit: 'Collateralized Credit Facility',
              creditLimit: amt,
              collateralValue: Math.round(amt * 2.5),
              creditScore: 810,
            };

      saveCertificates([newCert, ...certificates]);
      addNotification(
        'GENERAL',
        'Certificate Issued',
        `Official ${newCert.title} (${newCert.serialNumber}) has been registered.`
      );
      setWizardAmount('');
      setSelectedCert(newCert);
      setFeedback({
        kind: 'success',
        message: `Issued ${newCert.title} ${newCert.serialNumber}.`,
      });
    } catch (err: any) {
      setFeedback({
        kind: 'error',
        message: err?.message || 'Unable to issue certificate. Please try again.',
      });
    } finally {
      setIsIssuing(false);
    }
  };

  const handleDownloadPdf = async (cert: Certificate) => {
    setIsDownloadingPdf(true);
    setFeedback(null);
    try {
      const digest =
        cert.hashSignature && cert.hashSignature.length === 64
          ? cert.hashSignature
          : await computeDocumentDigest(
              `${BANK_IDENTITY.legalName}|${cert.serialNumber}|${cert.fullName}|${cert.amount.toFixed(2)}|${cert.issueDate}|${cert.maturityDate}`
            );

      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();
      const margin = 16;

      applyBankPdfBackgroundAndWatermark(doc, {
        title: cert.type === 'deposit' ? 'CERTIFICATE OF DEPOSIT' : 'CERTIFICATE OF CREDIT & SOLVENCY',
        subtitle: `${BANK_IDENTITY.legalName} · ${BANK_IDENTITY.division}`,
        documentRef: cert.serialNumber,
        includeGoldSeal: false,
        includeFedwireStamp: false,
        includeNotaryStamp: false,
        includeFdicBadge: true,
        includeDiagonalWatermark: true,
        diagonalWatermarkText: BANK_IDENTITY.legalName.toUpperCase(),
      });

      // Double hairline certificate frame
      doc.setDrawColor(11, 31, 58);
      doc.setLineWidth(0.6);
      doc.rect(10, 10, pageW - 20, 277, 'S');
      doc.setDrawColor(154, 123, 62);
      doc.setLineWidth(0.25);
      doc.rect(12, 12, pageW - 24, 273, 'S');

      // Title block
      let y = 52;
      doc.setFont('times', 'bold');
      doc.setFontSize(20);
      doc.setTextColor(11, 31, 58);
      doc.text(cert.title.toUpperCase(), pageW / 2, y, { align: 'center' });
      y += 6;
      doc.setFont('courier', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(107, 114, 128);
      doc.text(`REFERENCE: ${cert.serialNumber}  ·  ${BANK_IDENTITY.charterNumber}  ·  ${BANK_IDENTITY.fdicCertificate}`, pageW / 2, y, { align: 'center' });

      y += 10;
      doc.setDrawColor(154, 123, 62);
      doc.setLineWidth(0.35);
      doc.line(margin + 25, y, pageW - margin - 25, y);

      // Formal declaration
      y += 12;
      doc.setFont('times', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(17, 24, 39);
      const statement =
        cert.type === 'deposit'
          ? `This is to certify that ${cert.fullName} maintains a fixed-term Certificate of Deposit with ${BANK_IDENTITY.legalName} in the principal amount of ${formatMoney(cert.amount)} USD, linked to account ${cert.accountName} (ending in ${cert.accountLastFour}). Interest accrues at an annual percentage yield of ${cert.apy.toFixed(2)}% until the scheduled maturity date.`
          : `This is to certify that ${cert.fullName} holds an approved collateralized credit facility with ${BANK_IDENTITY.legalName} with an authorized limit of ${formatMoney(cert.creditLimit ?? cert.amount)} USD, supported by pledged institutional assets valued at ${formatMoney(cert.collateralValue ?? cert.amount * 2.5)} USD as of the date of issuance.`;
      const wrapped = doc.splitTextToSize(statement, pageW - margin * 2 - 8);
      doc.text(wrapped, pageW / 2, y, { align: 'center' });
      y += wrapped.length * 6 + 10;

      // Key particulars table
      const rows: [string, string][] = [
        ['Certified Account Holder', cert.fullName],
        ['Reference / Serial Number', cert.serialNumber],
        ['Linked Account', `${cert.accountName} (•••• ${cert.accountLastFour})`],
        [
          cert.type === 'deposit' ? 'Principal Deposit Amount' : 'Approved Facility Limit',
          `${formatMoney(cert.amount)} USD`,
        ],
        [
          cert.type === 'deposit' ? 'Annual Percentage Yield' : 'Collateral Valuation',
          cert.type === 'deposit'
            ? `${cert.apy.toFixed(2)}% APY`
            : `${formatMoney(cert.collateralValue ?? cert.amount * 2.5)} USD`,
        ],
        ['Issue Date', cert.issueDate],
        ['Maturity / Review Date', cert.maturityDate],
        ['Status', cert.status],
        ['Coverage / Backing', cert.insuranceLimit],
      ];

      doc.setDrawColor(216, 222, 230);
      doc.setLineWidth(0.25);
      for (const [label, value] of rows) {
        doc.setFillColor(248, 249, 251);
        doc.rect(margin, y, 66, 9, 'FD');
        doc.setFillColor(255, 255, 255);
        doc.rect(margin + 66, y, pageW - margin * 2 - 66, 9, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.2);
        doc.setTextColor(75, 85, 99);
        doc.text(label, margin + 3, y + 5.8);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.8);
        doc.setTextColor(17, 24, 39);
        doc.text(value, margin + 70, y + 5.8);
        y += 9;
      }

      // Integrity digest
      y += 8;
      doc.setFillColor(248, 249, 251);
      doc.setDrawColor(216, 222, 230);
      doc.rect(margin, y, pageW - margin * 2, 13, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(11, 31, 58);
      doc.text('SHA-256 DOCUMENT INTEGRITY DIGEST', margin + 3, y + 4.8);
      doc.setFont('courier', 'normal');
      doc.setFontSize(6.6);
      doc.setTextColor(75, 85, 99);
      doc.text(digest, margin + 3, y + 9.8);
      y += 22;

      // Dual signatories + engraved seal
      doc.setDrawColor(156, 163, 175);
      doc.setLineWidth(0.3);
      doc.line(margin, y + 14, margin + 62, y + 14);
      doc.line(margin + 72, y + 14, margin + 134, y + 14);

      doc.setFont('times', 'italic');
      doc.setFontSize(13);
      doc.setTextColor(11, 31, 58);
      doc.text(BANK_IDENTITY.signatories.treasury.name, margin, y + 11.5);
      doc.text(BANK_IDENTITY.signatories.compliance.name, margin + 72, y + 11.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(17, 24, 39);
      doc.text(BANK_IDENTITY.signatories.treasury.name, margin, y + 18);
      doc.text(BANK_IDENTITY.signatories.compliance.name, margin + 72, y + 18);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(75, 85, 99);
      doc.text(BANK_IDENTITY.signatories.treasury.title, margin, y + 22);
      doc.text(BANK_IDENTITY.signatories.compliance.title, margin + 72, y + 22);

      drawOfficialGoldFoilSeal(doc, pageW - margin - 18, y + 10, 15, {
        title: BANK_IDENTITY.legalName.toUpperCase(),
        subtitle: 'OFFICIAL SEAL',
      });

      // Real QR verification block
      const verifyUrl = buildDocumentVerifyUrl({
        ref: cert.serialNumber,
        docType: cert.type === 'deposit' ? 'certificate_of_deposit' : 'credit_solvency',
        digest,
      });
      const qrData = await generateQrCodeDataUrl(verifyUrl, 180);
      embedVerificationQrCodeBlock(doc, qrData, margin, y + 32, {
        width: pageW - margin * 2,
        height: 24,
        transactionId: cert.serialNumber,
        verificationUrl: verifyUrl,
      });

      doc.save(`${cert.serialNumber}.pdf`);
      setFeedback({ kind: 'success', message: `Downloaded ${cert.serialNumber}.pdf.` });
    } catch (err: any) {
      setFeedback({ kind: 'error', message: err?.message || 'PDF download failed.' });
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleSendEmail = async (cert: Certificate) => {
    setIsEmailing(cert.id);
    setFeedback(null);

    const subject = `Official ${cert.title} — ${cert.serialNumber} | ${BANK_IDENTITY.legalName}`;
    const emailHtml =
      cert.type === 'deposit'
        ? generateCertificateEmail({
            fullName: cert.fullName,
            accountLastFour: cert.accountLastFour,
            accountName: cert.accountName,
            serialNumber: cert.serialNumber,
            amount: cert.amount.toLocaleString('en-US', { minimumFractionDigits: 2 }),
            apy: cert.apy.toFixed(2),
            issueDate: cert.issueDate,
            maturityDate: cert.maturityDate,
            hashSignature: cert.hashSignature,
            insuranceLimit: cert.insuranceLimit,
          })
        : generateCreditCertificateEmail({
            fullName: cert.fullName,
            accountLastFour: cert.accountLastFour,
            serialNumber: cert.serialNumber,
            creditLimit: (cert.creditLimit ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 }),
            collateralValue: (cert.collateralValue ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 }),
            creditScore: String(cert.creditScore ?? 810),
            status: cert.status,
            issueDate: cert.issueDate,
            hashSignature: cert.hashSignature,
          });

    try {
      const res = await sendEmail(userProfile.email, subject, emailHtml);
      if (res.success) {
        addNotification(
          'GENERAL',
          'Certificate Sent',
          `Official ${cert.title} (${cert.serialNumber}) was emailed to ${userProfile.email}.`
        );
        setFeedback({
          kind: 'success',
          message: `Certified copy sent to ${userProfile.email}.`,
        });
      } else {
        setFeedback({
          kind: 'error',
          message: `Email delivery unavailable (${res.error || 'unknown error'}). You can still download the PDF or print directly.`,
        });
      }
    } catch (e: any) {
      setFeedback({
        kind: 'error',
        message: `Email delivery error: ${e?.message || 'network failure'}.`,
      });
    } finally {
      setIsEmailing(null);
    }
  };

  const filteredCerts = useMemo(
    () => certificates.filter((c) => activeTab === 'all' || c.type === activeTab),
    [certificates, activeTab]
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-24" id="certificates-center-portal">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-200 dark:border-white/10">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900 dark:text-white tracking-tight font-serif">
            Official Certificates
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Certificates of deposit and collateralized credit letters issued by {BANK_IDENTITY.legalName}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-900 p-1 rounded-lg border border-slate-200 dark:border-white/10">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'deposit', label: 'Deposits (CD)' },
              { id: 'credit', label: 'Credit Letters' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setActiveTab('issue')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'issue'
                ? 'bg-[#0B1F3A] text-white shadow-sm'
                : 'text-[#0B1F3A] dark:text-amber-300 hover:bg-white dark:hover:bg-slate-800'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Issue Certificate</span>
          </button>
        </div>
      </div>

      {/* Inline Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-xs font-medium ${
            feedback.kind === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-500/30 dark:text-emerald-200'
              : 'bg-red-50 border-red-200 text-red-900 dark:bg-red-950/40 dark:border-red-500/30 dark:text-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.kind === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Certificate List or Issue Form */}
      {activeTab !== 'issue' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCerts.map((cert) => (
            <article
              key={cert.id}
              className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-white/10 p-5 flex flex-col justify-between shadow-sm hover:border-[#9A7B3E]/50 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-white/10">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center border shrink-0 ${
                        cert.type === 'deposit'
                          ? 'bg-[#FCFBF7] border-[#9A7B3E]/40 text-[#8C6E32] dark:bg-amber-950/30 dark:text-amber-300'
                          : 'bg-slate-50 border-slate-300 text-[#0B1F3A] dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200'
                      }`}
                    >
                      {cert.type === 'deposit' ? (
                        <Award className="w-5 h-5" />
                      ) : (
                        <FileCheck className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400 block">
                        {cert.type === 'deposit' ? 'Fixed-Term Deposit' : 'Credit Facility'}
                      </span>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate font-serif">
                        {cert.title}
                      </h3>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-[3px] text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-500/30 shrink-0">
                    {cert.status}
                  </span>
                </div>

                <div className="py-4 flex items-baseline justify-between gap-2">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {cert.type === 'deposit' ? 'Principal Amount' : 'Facility Limit'}
                    </p>
                    <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                      {formatMoney(cert.amount)}
                    </p>
                  </div>
                  {cert.apy > 0 && (
                    <span className="px-2 py-1 rounded bg-[#FCFBF7] border border-[#9A7B3E]/35 text-[11px] font-mono font-semibold text-[#8C6E32] dark:bg-amber-950/30 dark:text-amber-300">
                      {cert.apy.toFixed(2)}% APY
                    </span>
                  )}
                </div>

                <dl className="space-y-1.5 text-xs border-t border-slate-100 dark:border-white/10 pt-3">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500 dark:text-slate-400">Reference</dt>
                    <dd className="font-mono text-slate-800 dark:text-slate-200 truncate">
                      {cert.serialNumber}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500 dark:text-slate-400">Account</dt>
                    <dd className="font-mono text-slate-800 dark:text-slate-200 truncate">
                      {cert.accountName} (•••• {cert.accountLastFour})
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500 dark:text-slate-400">Issued / Maturity</dt>
                    <dd className="font-mono text-slate-800 dark:text-slate-200">
                      {cert.issueDate} → {cert.maturityDate}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="flex items-center gap-2 mt-5 pt-3 border-t border-slate-100 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setSelectedCert(cert)}
                  className="flex-1 py-2 px-3 bg-[#0B1F3A] hover:bg-[#16325C] text-white rounded-md text-xs font-medium transition-colors cursor-pointer"
                >
                  View Certificate
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadPdf(cert)}
                  disabled={isDownloadingPdf}
                  title="Download PDF"
                  className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-md transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={isEmailing !== null}
                  onClick={() => handleSendEmail(cert)}
                  title="Email certified copy"
                  className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-md transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isEmailing === cert.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Mail className="w-4 h-4" />
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-white/10 shadow-sm p-6 md:p-8 max-w-2xl mx-auto">
          <div className="pb-4 mb-6 border-b border-slate-200 dark:border-white/10">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white font-serif">
              Issue a New Official Certificate
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Select a certificate type and funding account to generate a verifiable institutional document.
            </p>
          </div>

          <form onSubmit={handleIssueCertificate} className="space-y-5">
            <div>
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2 block">
                Certificate Type
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setWizardType('deposit')}
                  className={`p-4 rounded-lg border text-left transition-colors cursor-pointer ${
                    wizardType === 'deposit'
                      ? 'border-[#0B1F3A] bg-[#F8F9FB] dark:bg-slate-800 dark:border-amber-400'
                      : 'border-slate-200 dark:border-white/10 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5 mb-1">
                    <Award className="w-4 h-4 text-[#9A7B3E]" />
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      Certificate of Deposit
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Fixed-term deposit with guaranteed APY and FDIC coverage up to $250,000.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setWizardType('credit')}
                  className={`p-4 rounded-lg border text-left transition-colors cursor-pointer ${
                    wizardType === 'credit'
                      ? 'border-[#0B1F3A] bg-[#F8F9FB] dark:bg-slate-800 dark:border-amber-400'
                      : 'border-slate-200 dark:border-white/10 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5 mb-1">
                    <FileCheck className="w-4 h-4 text-[#0B1F3A] dark:text-slate-300" />
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      Credit & Solvency Letter
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Formal verification of collateralized credit capacity for underwriting.
                  </p>
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5 block">
                Funding / Backing Account
              </label>
              <select
                required
                value={wizardAccount}
                onChange={(e) => setWizardAccount(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-white/15 rounded-lg text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/20 focus:border-[#0B1F3A]"
              >
                <option value="">Select an account…</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {(acc.nickname || acc.type)} (•••• {acc.accountNumber?.slice(-4) || '0000'}) — Available: {formatMoney(acc.balance || 0)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5 block">
                Amount (USD)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-slate-500 text-sm">
                  $
                </span>
                <input
                  required
                  type="number"
                  min="1000"
                  step="0.01"
                  placeholder="25000.00"
                  value={wizardAmount}
                  onChange={(e) => setWizardAmount(e.target.value)}
                  className="w-full pl-8 pr-28 py-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-white/15 rounded-lg text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/20 focus:border-[#0B1F3A]"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono text-slate-500">
                  Min $1,000
                </span>
              </div>
            </div>

            {wizardType === 'deposit' && (
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2 block">
                  Term & Fixed Rate
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { months: '6', label: '6 Months', apy: '4.95% APY' },
                    { months: '12', label: '12 Months', apy: '5.45% APY' },
                    { months: '36', label: '36 Months', apy: '5.85% APY' },
                  ].map((opt) => (
                    <button
                      key={opt.months}
                      type="button"
                      onClick={() => setWizardTerm(opt.months)}
                      className={`p-3 rounded-lg border text-center transition-colors cursor-pointer ${
                        wizardTerm === opt.months
                          ? 'bg-[#0B1F3A] border-[#0B1F3A] text-white'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white hover:border-slate-300'
                      }`}
                    >
                      <p className="text-xs font-semibold">{opt.label}</p>
                      <p
                        className={`text-[11px] font-mono mt-0.5 ${
                          wizardTerm === opt.months ? 'text-amber-300' : 'text-[#8C6E32] dark:text-amber-300'
                        }`}
                      >
                        {opt.apy}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-slate-50 dark:bg-slate-800/70 p-3.5 rounded-lg border border-slate-200 dark:border-white/10 flex gap-2.5 text-xs text-slate-600 dark:text-slate-300">
              <AlertCircle className="w-4 h-4 text-[#0B1F3A] dark:text-amber-300 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Issued under {BANK_IDENTITY.legalName} ({BANK_IDENTITY.charterNumber}, {BANK_IDENTITY.fdicCertificate}).
                A verified PDF copy can be downloaded immediately or delivered to{' '}
                <strong className="text-slate-900 dark:text-white">{userProfile.email}</strong>.
              </p>
            </div>

            <button
              type="submit"
              disabled={isIssuing}
              className="w-full py-3 bg-[#0B1F3A] hover:bg-[#16325C] text-white font-medium text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isIssuing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Registering Certificate…</span>
                </>
              ) : (
                <>
                  <FileCheck className="w-4 h-4" />
                  <span>Issue Official Certificate</span>
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* Formal White Cotton-Bond Certificate Preview Modal */}
      {selectedCert && (
        <div
          className="fixed inset-0 z-[150] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto print:p-0 print:bg-white"
          onClick={() => setSelectedCert(null)}
        >
          <div
            className="w-full max-w-3xl bg-slate-100 rounded-xl shadow-2xl border border-slate-300 overflow-hidden my-4 flex flex-col max-h-[92vh] print:max-h-none print:border-none print:shadow-none print:rounded-none print:bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Preview Toolbar */}
            <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between gap-3 print:hidden">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0B1F3A] truncate">
                  {selectedCert.title}
                </p>
                <p className="text-[11px] font-mono text-slate-500">{selectedCert.serialNumber}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadPdf(selectedCert)}
                  disabled={isDownloadingPdf}
                  className="px-3 py-1.5 bg-[#0B1F3A] hover:bg-[#16325C] text-white text-xs font-medium rounded-md flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isDownloadingPdf ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs font-medium rounded-md flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCert(null)}
                  aria-label="Close certificate preview"
                  className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Paper Document Body */}
            <div className="overflow-y-auto p-4 sm:p-8 print:p-0">
              <div
                data-keep-light="true"
                className="bg-white text-[#111827] border-2 border-[#0B1F3A] p-2 shadow-sm print:shadow-none"
              >
                <div className="border border-[#9A7B3E]/70 p-6 sm:p-10 space-y-6">
                  <OfficialBankLetterhead
                    documentTitle={selectedCert.type === 'deposit' ? 'Certificate of Deposit' : 'Credit & Solvency'}
                    referenceNumber={selectedCert.serialNumber}
                    issuedDate={selectedCert.issueDate}
                  />

                  <div className="text-center space-y-1.5 py-2">
                    <p className="text-[10px] uppercase tracking-[0.22em] text-[#9A7B3E] font-semibold">
                      Official Banking Instrument
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-semibold text-[#0B1F3A] font-serif tracking-tight">
                      {selectedCert.title}
                    </h2>
                    <div className="w-24 h-[1px] bg-[#9A7B3E] mx-auto mt-2" />
                  </div>

                  <p className="text-sm text-[#374151] leading-relaxed text-center max-w-xl mx-auto font-serif">
                    This certifies that{' '}
                    <strong className="text-[#0B1F3A] font-semibold">{selectedCert.fullName}</strong>{' '}
                    {selectedCert.type === 'deposit' ? (
                      <>
                        maintains a fixed-term deposit with {BANK_IDENTITY.legalName} in the principal
                        amount of{' '}
                        <strong className="text-[#0B1F3A] font-mono">
                          {formatMoney(selectedCert.amount)}
                        </strong>{' '}
                        USD, maturing on{' '}
                        <strong className="text-[#0B1F3A]">{selectedCert.maturityDate}</strong>.
                      </>
                    ) : (
                      <>
                        holds an approved collateralized credit facility with {BANK_IDENTITY.legalName}{' '}
                        with an authorized limit of{' '}
                        <strong className="text-[#0B1F3A] font-mono">
                          {formatMoney(selectedCert.creditLimit ?? selectedCert.amount)}
                        </strong>{' '}
                        USD, verified as of{' '}
                        <strong className="text-[#0B1F3A]">{selectedCert.issueDate}</strong>.
                      </>
                    )}
                  </p>

                  {/* Particulars Grid */}
                  <div className="border border-[#D8DEE6] rounded-[2px] overflow-hidden text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#D8DEE6] border-b border-[#D8DEE6]">
                      <div className="p-3.5 bg-[#F8F9FB]">
                        <span className="text-[10px] uppercase tracking-wider text-[#6B7280] block">
                          Certified Holder
                        </span>
                        <span className="font-semibold text-[#0B1F3A] text-sm mt-0.5 block">
                          {selectedCert.fullName}
                        </span>
                      </div>
                      <div className="p-3.5 bg-[#F8F9FB]">
                        <span className="text-[10px] uppercase tracking-wider text-[#6B7280] block">
                          Reference Number
                        </span>
                        <span className="font-mono font-semibold text-[#0B1F3A] text-sm mt-0.5 block tabular-nums">
                          {selectedCert.serialNumber}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#D8DEE6] border-b border-[#D8DEE6]">
                      <div className="p-3.5">
                        <span className="text-[10px] uppercase tracking-wider text-[#6B7280] block">
                          {selectedCert.type === 'deposit' ? 'Principal Amount' : 'Facility Limit'}
                        </span>
                        <span className="font-mono font-bold text-[#0B1F3A] text-lg mt-0.5 block tabular-nums">
                          {formatMoney(selectedCert.amount)} USD
                        </span>
                      </div>
                      <div className="p-3.5">
                        <span className="text-[10px] uppercase tracking-wider text-[#6B7280] block">
                          {selectedCert.type === 'deposit' ? 'Fixed Annual Yield' : 'Collateral Value'}
                        </span>
                        <span className="font-mono font-semibold text-[#065F46] text-lg mt-0.5 block tabular-nums">
                          {selectedCert.apy > 0
                            ? `${selectedCert.apy.toFixed(2)}% APY`
                            : `${formatMoney(selectedCert.collateralValue ?? selectedCert.amount * 2.5)} USD`}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#D8DEE6] border-b border-[#D8DEE6]">
                      <div className="p-3.5">
                        <span className="text-[10px] uppercase tracking-wider text-[#6B7280] block">
                          Issue Date
                        </span>
                        <span className="font-mono text-[#111827] mt-0.5 block">
                          {selectedCert.issueDate}
                        </span>
                      </div>
                      <div className="p-3.5">
                        <span className="text-[10px] uppercase tracking-wider text-[#6B7280] block">
                          Maturity / Review
                        </span>
                        <span className="font-mono text-[#111827] mt-0.5 block">
                          {selectedCert.maturityDate}
                        </span>
                      </div>
                      <div className="p-3.5">
                        <span className="text-[10px] uppercase tracking-wider text-[#6B7280] block">
                          Linked Account
                        </span>
                        <span className="font-mono text-[#111827] mt-0.5 block">
                          {selectedCert.accountName} (•••• {selectedCert.accountLastFour})
                        </span>
                      </div>
                    </div>

                    <div className="p-3.5 bg-[#F8F9FB]">
                      <span className="text-[10px] uppercase tracking-wider text-[#6B7280] block">
                        SHA-256 Document Integrity Digest
                      </span>
                      <span className="font-mono text-[10px] text-[#374151] break-all select-all mt-0.5 block">
                        {previewDigest || selectedCert.hashSignature || 'Computing…'}
                      </span>
                    </div>
                  </div>

                  {/* Signatories, Seal & QR */}
                  <div className="pt-4 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6">
                    <div className="flex flex-wrap gap-8">
                      <OfficialSignatureBlock
                        name={BANK_IDENTITY.signatories.treasury.name}
                        title={BANK_IDENTITY.signatories.treasury.title}
                        date={selectedCert.issueDate}
                      />
                      <OfficialSignatureBlock
                        name={BANK_IDENTITY.signatories.compliance.name}
                        title={BANK_IDENTITY.signatories.compliance.title}
                        date={selectedCert.issueDate}
                      />
                    </div>
                    <OfficialGoldNotarySeal size={98} subtitle="OFFICIAL SEAL" />
                  </div>

                  <div className="pt-4 border-t border-[#E5E7EB] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      {previewQr ? (
                        <img
                          src={previewQr}
                          alt={`QR verification code for ${selectedCert.serialNumber}`}
                          className="w-14 h-14 border border-[#D8DEE6] bg-white p-0.5 shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 border border-[#D8DEE6] bg-[#F8F9FB] flex items-center justify-center shrink-0">
                          <ShieldCheck className="w-5 h-5 text-[#0B1F3A]" />
                        </div>
                      )}
                      <div className="text-[10.5px] text-[#4B5563] leading-snug">
                        <p className="font-semibold text-[#0B1F3A]">Independent Verification</p>
                        <p>Scan to confirm issuance, coverage, and current standing.</p>
                        <p className="font-mono text-[9.5px] text-[#6B7280]">{selectedCert.insuranceLimit}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="px-4 py-3 bg-white border-t border-slate-200 flex items-center justify-between gap-3 print:hidden">
              <span className="text-[11px] text-slate-500 hidden sm:inline">
                {BANK_IDENTITY.legalName} · {BANK_IDENTITY.charterNumber} · {BANK_IDENTITY.fdicCertificate}
              </span>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => handleSendEmail(selectedCert)}
                  disabled={isEmailing !== null}
                  className="flex-1 sm:flex-none px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isEmailing === selectedCert.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Mail className="w-3.5 h-3.5" />
                  )}
                  <span>Email Certified Copy</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
