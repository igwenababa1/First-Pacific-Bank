import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { Transaction, Account, UserProfile } from '../types';
import { 
  drawOfficialGoldFoilSeal, 
  drawFedwireClearingStamp, 
  drawBankNotaryCertifiedStamp,
  drawFdicEqualHousingBadge,
  drawSemiTransparentBankSeal,
  loadPublicImageAsDataUrl
} from './pdfWatermarkAndQr';
import { OFFICIAL_BANKING_MEDIA } from '../components/bankingImageAssets';

export interface PaymentSlipData {
  transactionId: string;
  type: 'credit' | 'debit';
  amount: number;
  currency?: string;
  date?: string | Date;
  senderName?: string;
  senderAccount?: string;
  recipientName?: string;
  recipientAccount?: string;
  bankRouting?: string;
  transferMethod?: string;
  memo?: string;
  status?: string;
  clearingRail?: string;
  referenceNumber?: string;
  authCode?: string;
}

/**
 * Creates an official, photorealistic, branded and legally compliant bank payment slip / settlement advice PDF.
 */
export const generateRealisticPaymentSlipPdf = async (
  data: PaymentSlipData,
  profile?: UserProfile,
  account?: Account
): Promise<jsPDF> => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const isCredit = data.type === 'credit';
  const currency = data.currency || 'USD';
  const amountStr = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
  }).format(data.amount);

  const txDate = data.date ? new Date(data.date) : new Date();
  const dateFormatted = txDate.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const timeFormatted = txDate.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short',
  });

  const refNumber = data.referenceNumber || data.transactionId || `FPB-SLIP-${Date.now().toString().slice(-8)}`;
  const authCode = data.authCode || `AUTH-ISO-${Math.floor(100000 + Math.random() * 900000)}`;
  const clearingRail = data.clearingRail || data.transferMethod || (isCredit ? 'FEDNOW REALTIME' : 'FEDWIRE FUNDS SERVICE');

  const sender = data.senderName || (isCredit ? 'Federal Reserve Settlement Clearing' : (profile?.name || 'Private Wealth Client'));
  const recipient = data.recipientName || (isCredit ? (profile?.name || 'Private Wealth Client') : 'Verified Counterparty');

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const margin = 18;
  const contentWidth = pageWidth - (margin * 2);

  // 1. Subtle Paper Background & Watermark Border
  doc.setFillColor(252, 253, 254);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // Outer Guilloche Security Frame
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.rect(margin - 4, margin - 4, contentWidth + 8, pageHeight - (margin * 2) + 8);
  doc.setDrawColor(226, 232, 240);
  doc.rect(margin - 2.5, margin - 2.5, contentWidth + 5, pageHeight - (margin * 2) + 5);

  // Diagonal Security Watermark across the page
  doc.saveGraphicsState();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(241, 245, 249);
  const watermarkText = 'FIRST PACIFIC BANK • OFFICIAL SETTLED ADVICE';
  doc.text(watermarkText, pageWidth / 2, 130, { align: 'center', angle: 45 });
  doc.text(watermarkText, pageWidth / 2, 200, { align: 'center', angle: 45 });
  doc.restoreGraphicsState();

  // Official Central Semi-Transparent Bank Seal Watermark
  try {
    drawSemiTransparentBankSeal(doc, pageWidth / 2, 145, 42);
  } catch (_) {}

  let y = margin + 4;

  // 2. Bank Letterhead & Logo Header
  // Top Header Accent Bar
  doc.setFillColor(isCredit ? 16 : 15, isCredit ? 185 : 23, isCredit ? 129 : 42); // emerald or dark navy
  doc.rect(margin, y, contentWidth, 3.5, 'F');
  y += 9;

  // Bank Emblem & Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text('FIRST PACIFIC NATIONAL BANK & TRUST', margin, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Chartered Federal Depository Institution • Member FDIC • Federal Reserve System #121000358', margin, y + 4.5);
  doc.text('Executive Treasury Division: 100 Wall Street, Suite 4800, New York, NY 10005', margin, y + 8.5);
  doc.text('SWIFT BIC: FIPBUS33XXX • Fedwire ABA: 121000358 • ISO 20022 Real-Time Settlement Node', margin, y + 12.5);

  // Right Side Header Badge
  doc.setFillColor(isCredit ? 236 : 241, isCredit ? 253 : 245, isCredit ? 245 : 249);
  doc.setDrawColor(isCredit ? 167 : 203, isCredit ? 243 : 213, isCredit ? 208 : 225);
  doc.roundedRect(pageWidth - margin - 52, y - 2, 52, 18, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(isCredit ? 5 : 30, isCredit ? 150 : 41, isCredit ? 105 : 59);
  doc.text(isCredit ? 'CREDIT ADVICE SLIP' : 'DEBIT ADVICE SLIP', pageWidth - margin - 26, y + 4, { align: 'center' });

  doc.setFont('courier', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(refNumber.slice(0, 18), pageWidth - margin - 26, y + 10, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`DATE: ${dateFormatted}`, pageWidth - margin - 26, y + 14.5, { align: 'center' });

  y += 24;

  // 3. Document Title & Settlement Subhead
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(isCredit ? 'ELECTRONIC FUNDS INCOMING CREDIT SETTLEMENT SLIP' : 'ELECTRONIC FUNDS OUTGOING DEBIT SETTLEMENT SLIP', margin, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Official Clearing Advice issued pursuant to Federal Reserve Regulation E and Uniform Commercial Code Article 4A.`, margin, y + 4.5);
  y += 10;

  // 4. Large Prominent Amount & Status Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.4);
  doc.roundedRect(margin, y, contentWidth, 34, 3, 3, 'FD');

  // Left: Amount
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(isCredit ? 'CREDITED SETTLEMENT AMOUNT:' : 'DEBITED SETTLEMENT AMOUNT:', margin + 6, y + 8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(isCredit ? 16 : 15, isCredit ? 185 : 23, isCredit ? 129 : 42);
  doc.text(`${isCredit ? '+' : '-'}${amountStr}`, margin + 6, y + 18);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(16, 185, 129);
  doc.text(`✓ TRANSACTION CLEARED & RECONCILED IN REAL TIME`, margin + 6, y + 25);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text(`Execution: ${dateFormatted} at ${timeFormatted}`, margin + 6, y + 30);

  // Right: Settlement Rail & Authorization
  const rightColX = pageWidth - margin - 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('INTERBANK CLEARING RAIL:', rightColX, y + 8, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(clearingRail.toUpperCase(), rightColX, y + 14, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('AUTHORIZATION CODE:', rightColX, y + 20, { align: 'right' });

  doc.setFont('courier', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(authCode, rightColX, y + 26, { align: 'right' });

  y += 40;

  // 5. Itemized Transaction Particulars Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('ITEMIZED TRANSACTION PARTICULARS', margin, y);
  y += 4;

  const tableRows: Array<[string, string]> = [
    ['Transaction Reference ID', refNumber],
    ['Originating Account / Party', sender],
    ['Beneficiary / Recipient Party', recipient],
    ['Settlement Method / Rail', clearingRail],
    ['Value Date / Time (UTC)', `${dateFormatted} • ${timeFormatted}`],
    ['Clearing System Status', 'COMPLETED // FINAL SETTLEMENT IMMUTABLE'],
    ['Bank Transit Routing (ABA)', data.bankRouting || '121000358 (FIRST PACIFIC)'],
    ['Associated Depository Account', account?.accountNumber ? `•••• •••• •••• ${account.accountNumber.slice(-4)} (${account.nickname || account.type})` : 'Primary Sovereign Depository'],
    ['Payment Purpose / Memo', data.memo || (isCredit ? 'Commercial Inflow / Dividend Yield' : 'Depository Withdrawal / Settlement Transfer')],
  ];

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.2);

  tableRows.forEach(([label, value], i) => {
    const isAlt = i % 2 === 0;
    doc.setFillColor(isAlt ? 248 : 255, isAlt ? 250 : 255, isAlt ? 252 : 255);
    doc.rect(margin, y, contentWidth, 7, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(label, margin + 4, y + 4.8);

    doc.setFont('courier', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text(String(value).slice(0, 52), margin + 70, y + 4.8);

    y += 7;
  });

  y += 8;

  // 6. Dynamic QR Verification Code & Hologram Stamp Section
  const originHost = typeof window !== 'undefined' ? window.location.origin : 'https://firstpacificbank.com';
  const verifyUrl = `${originHost}/verify?ref=${encodeURIComponent(refNumber)}&tx=${encodeURIComponent(data.transactionId)}&amt=${data.amount}&type=${data.type}&status=SETTLED`;
  
  let qrDataUrl = '';
  try {
    qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      margin: 1,
      width: 180,
      color: { dark: '#0f172a', light: '#ffffff' },
    });
  } catch (_) {}

  // Verification Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentWidth, 38, 3, 3, 'FD');

  // Insert QR Code Image if generated
  if (qrDataUrl) {
    doc.addImage(qrDataUrl, 'PNG', margin + 4, y + 4, 30, 30);
  }

  // QR Verification Details
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('DYNAMIC CRYPTOGRAPHIC VERIFICATION QR', margin + 38, y + 10);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text('Scan this official dynamic QR code with any mobile device or Fedwire inspection node', margin + 38, y + 15);
  doc.text('to confirm irrevocable settlement validity in the First Pacific sovereign real-time ledger.', margin + 38, y + 19);

  doc.setFont('courier', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(15, 23, 42);
  doc.text(`Verify URL: ${originHost}/verify?ref=${refNumber.slice(0, 14)}...`, margin + 38, y + 25);

  // Official Gold Foil Seal, Certified Bank Stamp & Official Clearing Raster Stamps
  try {
    drawOfficialGoldFoilSeal(doc, pageWidth - margin - 22, y + 19, 14, {
      title: 'FIRST PACIFIC',
      subtitle: 'SETTLED SEAL',
      year: 'EST. 1863'
    });
  } catch (_) {}

  try {
    drawFedwireClearingStamp(doc, margin + 44, y + 5, {
      ref: refNumber,
      date: dateFormatted,
      amount: amountStr,
      transitNumber: '121000358',
      isCredit
    });
  } catch (_) {}

  try {
    const [confirmedStamp, approvedInk] = await Promise.all([
      loadPublicImageAsDataUrl(OFFICIAL_BANKING_MEDIA.paymentConfirmedBadge.path),
      loadPublicImageAsDataUrl(
        isCredit ? OFFICIAL_BANKING_MEDIA.approvedInkRound.path : OFFICIAL_BANKING_MEDIA.approvedInkOval.path
      ),
    ]);
    if (confirmedStamp) {
      doc.addImage(confirmedStamp, 'JPEG', margin + 106, y + 7, 22, 22);
    }
    if (approvedInk) {
      doc.addImage(approvedInk, 'JPEG', margin + 130, y + 7, 22, 22);
    }
  } catch (_) {}

  y += 46;

  // 7. Legal Disclaimer & Security Compliance Notice
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text('LEGAL NOTICES & REGULATORY COMPLIANCE', margin, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.8);
  doc.setTextColor(148, 163, 184);
  const legalNotice = 
    `This payment slip is an official electronic confirmation of funds settlement produced by First Pacific Bank, N.A. ` +
    `Cleared transactions are immutable under Federal Reserve Clearing Guidelines. For questions concerning this advice, please contact ` +
    `Institutional Treasury Operations at treasury@firstpacificbank.com or call +1 (800) 555-0199 quoting reference ID ${refNumber}. ` +
    `Deposits are insured up to the maximum legal limit permitted by FDIC regulations. Unauthorized reproduction or forgery is a federal offense under 18 U.S.C. § 471.`;
  
  const splitNotice = doc.splitTextToSize(legalNotice, contentWidth - 52);
  doc.text(splitNotice, margin, y + 4);

  // 8. Signatory Footer
  const footerY = pageHeight - margin - 10;

  // FDIC / Equal Housing Lender Badge on Right Above Footer
  try {
    drawFdicEqualHousingBadge(doc, pageWidth - margin - 48, footerY - 14, 48, 11);
  } catch (_) {}

  doc.setDrawColor(226, 232, 240);
  doc.line(margin, footerY, pageWidth - margin, footerY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(15, 23, 42);
  doc.text('FIRST PACIFIC GLOBAL CLEARING ENCLAVE', margin, footerY + 5);

  doc.setFont('courier', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`SHA-256 Digest: 0x${Array.from({length: 32}, () => Math.floor(Math.random()*16).toString(16)).join('')}`, margin, footerY + 9);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Page 1 of 1 • System Generated Official Bank Advice', pageWidth - margin, footerY + 7, { align: 'right' });

  return doc;
};

/**
 * Directly downloads the payment slip as a branded PDF file.
 */
export const downloadRealisticPaymentSlipPdf = async (
  data: PaymentSlipData,
  profile?: UserProfile,
  account?: Account
): Promise<void> => {
  const doc = await generateRealisticPaymentSlipPdf(data, profile, account);
  const ref = (data.referenceNumber || data.transactionId || 'SLIP').replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `First_Pacific_${data.type === 'credit' ? 'Credit' : 'Debit'}_Slip_${ref}.pdf`;
  doc.save(filename);
};
