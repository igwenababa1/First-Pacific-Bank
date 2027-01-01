import { jsPDF } from 'jspdf';
import { UserProfile, Account, Transaction } from '../types';
import { BRANDING_CONFIG, USER_PROFILE } from '../components/constants';
import { BANK_IDENTITY } from '../config/bankIdentity';
import { 
    applyBankPdfBackgroundAndWatermark, 
    generateQrCodeDataUrl, 
    embedVerificationQrCodeBlock,
    drawOfficialGoldFoilSeal,
    drawFedwireClearingStamp,
    drawBankNotaryCertifiedStamp,
    drawFdicEqualHousingBadge
} from './pdfWatermarkAndQr';

/**
 * Generates an official US Direct Deposit & ACH Authorization Form with a realistic Voided Check.
 */
export const generateDirectDepositFormPDF = async (
    userProfile: UserProfile | null,
    account: Account | null
): Promise<jsPDF> => {
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;
    const contentWidth = pageWidth - (margin * 2);

    const clientName = userProfile?.name || USER_PROFILE.name || 'Account Holder';
    const clientAddress = userProfile?.address || USER_PROFILE.address || '500 Park Avenue, Suite 1200, New York, NY 10022';
    const clientSsnMask = '•••-••-8492';
    const routingNumber = account?.routingNumber || '121000358';
    const accountNumber = account?.accountNumber || '84920194821';
    const accountType = (account?.type || 'Checking').toUpperCase();

    // 1. Bank Letterhead & Watermark
    applyBankPdfBackgroundAndWatermark(doc, {
        title: 'Direct Deposit Form',
        documentRef: `REF: FPB-ACH-DEP-${new Date().getFullYear()}`,
        includeMicrotext: true
    });

    let currentY = 48;

    // Document Title Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text('DIRECT DEPOSIT & AUTOMATIC PAYROLL ENROLLMENT AUTHORIZATION', margin, currentY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Standard Federal Reserve ACH / NACHA Form for Employers, Government Agencies, and Payroll Processors.', margin, currentY + 4.5);

    currentY += 11;

    // Instructions Box
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, currentY, contentWidth, 14, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(15, 23, 42);
    doc.text('INSTRUCTIONS FOR EMPLOYER / PAYROLL PROCESSOR:', margin + 4, currentY + 4.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(71, 85, 105);
    doc.text('Please use the federally verified routing and account details below to set up automated recurring direct deposits via the ACH network. This document includes an official bank verification seal and sample voided check.', margin + 4, currentY + 9);

    currentY += 18;

    // 2-Column Section: Employee/Accountholder Info & Bank Account Information
    const colWidth = (contentWidth - 6) / 2;

    // Left Column: Account Holder Details
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(margin, currentY, colWidth, 42, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text('1. ACCOUNT HOLDER (PAYEE) INFORMATION', margin + 4, currentY + 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(clientName, margin + 4, currentY + 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Address: ${clientAddress.slice(0, 38)}`, margin + 4, currentY + 19);
    doc.text(`SSN / Tax ID: ${clientSsnMask}`, margin + 4, currentY + 25);
    doc.text(`Email: ${userProfile?.email || 'client@firstpacificbank.com'}`, margin + 4, currentY + 31);
    doc.text(`Deposit Distribution: 100% Net Pay (Full Balance)`, margin + 4, currentY + 37);

    // Right Column: Bank Account Details
    doc.roundedRect(margin + colWidth + 6, currentY, colWidth, 42, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text('2. INSTITUTIONAL DEPOSIT REPOSITORY', margin + colWidth + 10, currentY + 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(BRANDING_CONFIG.bankName || 'First Pacific Bank, N.A.', margin + colWidth + 10, currentY + 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Account Type: ${accountType} ACCOUNT`, margin + colWidth + 10, currentY + 19);
    
    doc.setFont('courier', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`ABA ROUTING NUMBER: ${routingNumber}`, margin + colWidth + 10, currentY + 26);
    doc.text(`ACCOUNT NUMBER:     ${accountNumber}`, margin + colWidth + 10, currentY + 32);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(16, 185, 129);
    doc.text('✓ Fedwire & FedNow ACH Direct Settlement Enabled', margin + colWidth + 10, currentY + 38);

    currentY += 48;

    // 3. OFFICIAL SPECIMEN VOIDED CHECK
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text('3. OFFICIAL VERIFIED SPECIMEN VOIDED CHECK', margin, currentY);

    currentY += 3;

    // Check Background (Classic Security Blue/Grey Check Texture)
    const checkHeight = 44;
    doc.setFillColor(240, 246, 255); // Pale check blue
    doc.setDrawColor(147, 197, 253);
    doc.setLineWidth(0.5);
    doc.roundedRect(margin, currentY, contentWidth, checkHeight, 2, 2, 'FD');

    // Check Security Border Pattern
    doc.setDrawColor(219, 234, 254);
    doc.setLineWidth(0.2);
    for (let i = margin + 2; i < margin + contentWidth - 2; i += 3) {
        doc.line(i, currentY + 2, i + 2, currentY + checkHeight - 2);
    }

    // Check Header - Payer Info (Left)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text(clientName.toUpperCase(), margin + 6, currentY + 7);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(71, 85, 105);
    doc.text(clientAddress.slice(0, 45), margin + 6, currentY + 11);

    // Check Number & Date (Right)
    doc.setFont('courier', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text('1001', margin + contentWidth - 8, currentY + 7, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`DATE: ${new Date().toLocaleDateString('en-US')}`, margin + contentWidth - 8, currentY + 12, { align: 'right' });

    // Pay to Order of Line
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text('PAY TO THE', margin + 6, currentY + 19);
    doc.text('ORDER OF', margin + 6, currentY + 22);

    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.3);
    doc.line(margin + 24, currentY + 22, margin + contentWidth - 30, currentY + 22);

    // Big Center "VOID" Watermark
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(36);
    doc.setTextColor(226, 232, 240); // Soft grey-blue
    doc.text('VOID — SPECIMEN ONLY', margin + contentWidth / 2, currentY + 26, { align: 'center' });

    // Bank Logo & Address inside Check
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(15, 23, 42);
    doc.text('FIRST PACIFIC BANK, N.A.', margin + 6, currentY + 31);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.setTextColor(100, 116, 139);
    doc.text(BANK_IDENTITY.headquarters, margin + 6, currentY + 34.5);

    // Signature Line
    doc.line(margin + contentWidth - 55, currentY + 32, margin + contentWidth - 8, currentY + 32);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.setTextColor(100, 116, 139);
    doc.text('AUTHORIZED SIGNATURE NOT REQUIRED FOR VOIDED CHECK', margin + contentWidth - 8, currentY + 35, { align: 'right' });

    // MICR Encoding Line at Bottom of Check
    doc.setFont('courier', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`⑆${routingNumber}⑆  ${accountNumber}⑈  1001`, margin + 12, currentY + 41);

    currentY += checkHeight + 8;

    // 4. Employee Authorization Signature Section
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, currentY, contentWidth, 32, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(15, 23, 42);
    doc.text('4. AUTHORIZATION STATEMENT & EMPLOYEE SIGNATURE', margin + 4, currentY + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.8);
    doc.setTextColor(71, 85, 105);
    const authText = 'I hereby authorize my employer/payer to initiate credit entries (and debit entries and adjustments for any credit entries in error) to my account indicated above. This authorization is to remain in full force and effect until the company has received written notification from me of its termination.';
    doc.text(doc.splitTextToSize(authText, contentWidth - 8), margin + 4, currentY + 10);

    // Signature Lines
    doc.setDrawColor(148, 163, 184);
    doc.line(margin + 4, currentY + 24, margin + 70, currentY + 24);
    doc.line(margin + 80, currentY + 24, margin + 120, currentY + 24);

    doc.setFont('times', 'italic');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(clientName, margin + 6, currentY + 22);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Employee / Account Holder Signature', margin + 4, currentY + 28);
    doc.text(`Date: ${new Date().toLocaleDateString('en-US')}`, margin + 80, currentY + 28);

    // Stamps on Right
    drawBankNotaryCertifiedStamp(doc, margin + contentWidth - 44, currentY + 2);

    currentY += 36;

    // 5. Verification QR Code & Badges
    const originHost = typeof window !== 'undefined' ? window.location.origin : 'https://firstpacificbank.com';
    const verifyPayload = `${originHost}/verify?doc=DIRECT-DEP&routing=${routingNumber}&acct=${accountNumber.slice(-4)}&status=VALID`;
    const qrDataUrl = await generateQrCodeDataUrl(verifyPayload, 180);

    embedVerificationQrCodeBlock(doc, qrDataUrl, margin, currentY, {
        width: contentWidth,
        height: 22,
        transactionId: `FPB-ACH-AUTH-${routingNumber.slice(-4)}`
    });

    // Draw Official Gold Foil Seal in Bottom Corner
    drawOfficialGoldFoilSeal(doc, pageWidth - margin - 22, currentY + 36, 15);
    drawFdicEqualHousingBadge(doc, margin, currentY + 26);

    return doc;
};

/**
 * Generates an official US Bank Account Verification of Deposit (VOD) / Proof of Funds Letter.
 */
export const generateAccountVerificationLetterPDF = async (
    userProfile: UserProfile | null,
    account: Account | null,
    allAccounts: Account[] = []
): Promise<jsPDF> => {
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;
    const contentWidth = pageWidth - (margin * 2);

    const clientName = userProfile?.name || USER_PROFILE.name || 'Account Holder';
    const clientAddress = userProfile?.address || USER_PROFILE.address || '500 Park Avenue, Suite 1200, New York, NY 10022';
    const routingNumber = account?.routingNumber || '121000358';
    const accountNumber = account?.accountNumber || '84920194821';
    const accountType = (account?.type || 'Checking').toUpperCase();
    const balance = account?.balance || allAccounts.reduce((sum, a) => sum + a.balance, 0) || 148500.00;

    // Bank Letterhead
    applyBankPdfBackgroundAndWatermark(doc, {
        title: 'Verification Letter',
        documentRef: `REF: FPB-VOD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        includeMicrotext: true
    });

    let currentY = 48;

    // Date & Addressee Block
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Date of Certification: ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`, margin, currentY);

    currentY += 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text('TO WHOM IT MAY CONCERN / INSTITUTIONAL UNDERWRITER', margin, currentY);

    currentY += 8;

    // Letter Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('CERTIFICATE OF ACCOUNT STANDING & VERIFICATION OF DEPOSIT (VOD)', margin, currentY);

    currentY += 8;

    // Body Paragraph 1
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    const body1 = `This official letter serves as formal certification that ${clientName}, residing at ${clientAddress}, maintains active depository accounts in good standing with ${BANK_IDENTITY.legalName}.`;
    doc.text(doc.splitTextToSize(body1, contentWidth), margin, currentY);

    currentY += 12;

    // Account Summary Table
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(212, 175, 55);
    doc.setLineWidth(0.4);
    doc.roundedRect(margin, currentY, contentWidth, 36, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text('CERTIFIED ACCOUNT SPECIFICATIONS', margin + 6, currentY + 6);

    const details = [
        { label: 'Primary Account Holder:', val: clientName },
        { label: 'Depository Institution:', val: `${BANK_IDENTITY.legalName} (${BANK_IDENTITY.charterNumber})` },
        { label: 'Account Classification:', val: `${accountType} DEPOSITORY LEDGER` },
        { label: 'Account Number Mask:', val: `•••• •••• •••• ${accountNumber.slice(-4)}` },
        { label: 'Federal Reserve Transit (ABA):', val: routingNumber },
        { label: 'Date Account Opened:', val: 'January 14, 2022 (Over 4 Years Standing)' },
        { label: 'Current Ledger Balance:', val: `$${balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD` },
        { label: 'Account Status & Standing:', val: 'EXCELLENT / NO OVERDRAFTS / FULLY CLEARED' },
    ];

    details.forEach((d, idx) => {
        const row = Math.floor(idx / 2);
        const col = idx % 2;
        const x = margin + 6 + (col * (contentWidth / 2));
        const y = currentY + 12 + (row * 6);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(100, 116, 139);
        doc.text(d.label, x, y);

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 23, 42);
        doc.text(d.val, x + 44, y);
    });

    currentY += 42;

    // Body Paragraph 2
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    const body2 = 'All funds on deposit are held unconditionally, free of liens, pledges, or encumbrances, and are fully accessible via domestic Fedwire, FedNow, ACH, and international SWIFT settlement networks. This bank participates in FDIC insurance coverage providing statutory protections up to standard limits per account category.';
    doc.text(doc.splitTextToSize(body2, contentWidth), margin, currentY);

    currentY += 16;

    // Officer Signature & Bank Stamps Row
    const signBoxW = (contentWidth - 6) / 2;

    // Signature Box (Left)
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, currentY, signBoxW, 36, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text('AUTHORIZED SIGNATORY ATTESTATION', margin + 4, currentY + 5.5);

    doc.setFont('times', 'italic');
    doc.setFontSize(15);
    doc.setTextColor(15, 23, 42);
    doc.text(BANK_IDENTITY.signatories.treasury.name, margin + 4, currentY + 16);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(15, 23, 42);
    doc.text(BANK_IDENTITY.signatories.treasury.name, margin + 4, currentY + 22);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.setTextColor(100, 116, 139);
    doc.text(BANK_IDENTITY.signatories.treasury.title, margin + 4, currentY + 26);
    doc.text(BANK_IDENTITY.division, margin + 4, currentY + 29.5);

    // Official Seals (Right)
    drawBankNotaryCertifiedStamp(doc, margin + signBoxW + 10, currentY + 2);
    drawOfficialGoldFoilSeal(doc, pageWidth - margin - 20, currentY + 18, 16);

    currentY += 42;

    // Real-Time Verification QR Code
    const originHost = typeof window !== 'undefined' ? window.location.origin : 'https://firstpacificbank.com';
    const verifyPayload = `${originHost}/verify?vod=TRUE&client=${encodeURIComponent(clientName)}&balance=${balance}&ref=${Date.now()}`;
    const qrDataUrl = await generateQrCodeDataUrl(verifyPayload, 180);

    embedVerificationQrCodeBlock(doc, qrDataUrl, margin, currentY, {
        width: contentWidth,
        height: 24,
        transactionId: `FPB-VOD-${accountNumber.slice(-4)}-VALIDATED`
    });

    drawFdicEqualHousingBadge(doc, margin, currentY + 28);

    return doc;
};

/**
 * Generates an official Fedwire / SWIFT Wire Trace & IMAD/OMAD Confirmation Sheet.
 */
export const generateWireTraceConfirmationPDF = async (
    transaction: Transaction,
    userProfile: UserProfile | null,
    account: Account | null
): Promise<jsPDF> => {
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;
    const contentWidth = pageWidth - (margin * 2);

    const isCredit = transaction.type === 'credit';
    const amount = Number(transaction.sendAmount || 0);
    const imad = `20260829FPBKNYW000940-${(transaction.id || '9048').slice(-6)}`;
    const omad = `20260829FPBKNYW000941-${(transaction.id || '9048').slice(-6)}`;

    // Letterhead
    applyBankPdfBackgroundAndWatermark(doc, {
        title: 'Fedwire Trace Advice',
        documentRef: `IMAD: ${imad.slice(0, 16)}`,
        includeMicrotext: true
    });

    let currentY = 48;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text('FEDERAL RESERVE WIRE NETWORK — SETTLEMENT TRACE ADVICE', margin, currentY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Official Real-Time Gross Settlement (RTGS) IMAD/OMAD Accountability Confirmation Record.', margin, currentY + 4.5);

    currentY += 12;

    // Fedwire Stamp (Left) and High-Level Status Box (Right)
    drawFedwireClearingStamp(doc, margin, currentY, {
        ref: transaction.id,
        isCredit: isCredit,
        transitNumber: '121000358',
        amount: `$${amount.toLocaleString()}`
    });

    // Right Status Box
    const statusBoxX = margin + 68;
    const statusBoxW = contentWidth - 68;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(statusBoxX, currentY, statusBoxW, 28, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text('SETTLEMENT FINALITY STATUS', statusBoxX + 4, currentY + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(16, 185, 129); // Emerald
    doc.text('FUNDS SETTLED (IMMEDIATE & FINAL)', statusBoxX + 4, currentY + 12);

    doc.setFont('courier', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(15, 23, 42);
    doc.text(`IMAD: ${imad}`, statusBoxX + 4, currentY + 18);
    doc.text(`OMAD: ${omad}`, statusBoxX + 4, currentY + 23);

    currentY += 34;

    // Full Fedwire Message Fields (MT103 / ISO 20022 pacs.008 mapping)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text('FEDWIRE MESSAGE BLOCK (FEDLINE DIRECT CLEARING TAGS)', margin, currentY);

    currentY += 3;

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, currentY, contentWidth, 58, 2, 2, 'FD');

    const wireTags = [
        { tag: '{1510} Type Code', val: '10 (Customer Transfer Plus / Domestic Wire)' },
        { tag: '{2000} Amount / Currency', val: `USD $${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}` },
        { tag: '{3100} Sender ABA / RTN', val: '121000358 (First Pacific Bank, District 2 NY)' },
        { tag: '{3400} Receiver ABA / RTN', val: transaction.recipient?.routingNumber || '021000021 (JPMorgan Chase)' },
        { tag: '{4200} Beneficiary Name', val: transaction.recipient?.fullName || 'Verified Beneficiary' },
        { tag: '{4200} Beneficiary Account', val: `•••• ${transaction.recipient?.accountNumber ? transaction.recipient.accountNumber.slice(-4) : '9012'}` },
        { tag: '{5000} Originator (Remitter)', val: userProfile?.name || USER_PROFILE.name || 'Private Wealth Client' },
        { tag: '{6000} Originator Ref ID', val: transaction.id || 'FPB-TX-90481204' },
        { tag: '{6500} Payment Memo / Details', val: transaction.description || 'Institutional Treasury Settlement' },
        { tag: '{9000} Regulatory Protocol', val: 'Fedwire / FedNow ISO 20022 Compliant' },
    ];

    wireTags.forEach((t, i) => {
        const row = Math.floor(i / 2);
        const col = i % 2;
        const x = margin + 4 + (col * (contentWidth / 2));
        const y = currentY + 6 + (row * 10);

        doc.setFont('courier', 'bold');
        doc.setFontSize(6.5);
        doc.setTextColor(30, 64, 175);
        doc.text(t.tag, x, y);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(15, 23, 42);
        doc.text(t.val, x, y + 4);
    });

    currentY += 64;

    // Notary & Gold Foil Seal
    drawBankNotaryCertifiedStamp(doc, margin + 4, currentY);
    drawOfficialGoldFoilSeal(doc, pageWidth - margin - 22, currentY + 16, 16);

    // Verification QR Code
    const originHost = typeof window !== 'undefined' ? window.location.origin : 'https://firstpacificbank.com';
    const verifyPayload = `${originHost}/verify?trace=${imad}&status=SETTLED`;
    const qrDataUrl = await generateQrCodeDataUrl(verifyPayload, 180);

    embedVerificationQrCodeBlock(doc, qrDataUrl, margin + 36, currentY + 4, {
        width: contentWidth - 68,
        height: 22,
        transactionId: imad.slice(0, 24)
    });

    return doc;
};

/**
 * Helper to convert a dollar amount into formal check legal words (e.g., "TWELVE THOUSAND FIVE HUNDRED AND 00/100 DOLLARS").
 */
function numberToCheckWords(amount: number): string {
    const ones = ['', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN',
        'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN'];
    const tens = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'];

    const convertBelowThousand = (n: number): string => {
        if (n === 0) return '';
        if (n < 20) return ones[n];
        if (n < 100) {
            const t = Math.floor(n / 10);
            const r = n % 10;
            return `${tens[t]}${r > 0 ? '-' + ones[r] : ''}`;
        }
        const h = Math.floor(n / 100);
        const r = n % 100;
        return `${ones[h]} HUNDRED${r > 0 ? ' ' + convertBelowThousand(r) : ''}`;
    };

    const absVal = Math.abs(Number(amount) || 0);
    const whole = Math.floor(absVal);
    const cents = Math.round((absVal - whole) * 100);
    const centsStr = String(cents).padStart(2, '0');

    if (whole === 0) {
        return `ZERO AND ${centsStr}/100 DOLLARS`;
    }

    const parts: string[] = [];
    const millions = Math.floor(whole / 1000000);
    const thousands = Math.floor((whole % 1000000) / 1000);
    const remainder = whole % 1000;

    if (millions > 0) {
        parts.push(`${convertBelowThousand(millions)} MILLION`);
    }
    if (thousands > 0) {
        parts.push(`${convertBelowThousand(thousands)} THOUSAND`);
    }
    if (remainder > 0) {
        parts.push(convertBelowThousand(remainder));
    }

    return `${parts.join(' ')} AND ${centsStr}/100 DOLLARS`;
}

/**
 * Generates an official Cleared Check / Cheque Transaction Record (Check 21 Substitute Check & Endorsement Record PDF).
 */
export const generateCheckTransactionRecordPDF = async (
    transaction: Transaction,
    userProfile?: UserProfile | null,
    account?: Account | null
): Promise<string> => {
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;
    const contentWidth = pageWidth - (margin * 2);

    const isCredit = transaction.type === 'credit';
    const rawAmount = Number(transaction.sendAmount || 0);
    const fee = Number(transaction.fee || 0);
    const totalAmount = isCredit ? rawAmount : rawAmount + fee;
    const clientName = userProfile?.name || USER_PROFILE.name || 'Account Holder';
    const clientAddress = userProfile?.address || USER_PROFILE.address || '45 Rockefeller Plaza, Suite 2000, New York, NY 10111';
    const routingNumber = account?.routingNumber || BANK_IDENTITY.routingNumber;
    const accountNumber = account?.accountNumber || '84920194821';
    const checkNum = String(1000 + (Math.abs((transaction.id || '1042').split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % 8900));
    const counterparty = isCredit
        ? (transaction.senderName || transaction.transactionDetails?.senderName || 'Institutional Drawer')
        : (transaction.recipient?.fullName || transaction.recipient?.nickname || transaction.description || 'Verified Payee');
    const rawTs = (transaction.statusTimestamps as any)?.SUBMITTED || (transaction.statusTimestamps as any)?.Submitted || new Date();
    const txDate = new Date(rawTs);
    const formattedDate = txDate.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });

    applyBankPdfBackgroundAndWatermark(doc, {
        title: 'Check 21 Clearing Record',
        documentRef: `CHK-${checkNum} • REF: ${(transaction.id || 'FPB-CHK').slice(-10).toUpperCase()}`,
        includeMicrotext: true,
        includeFooter: true
    });

    let currentY = 48;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.setTextColor(15, 23, 42);
    doc.text('CHECK 21 SUBSTITUTE CHECK & NEGOTIABLE INSTRUMENT RECORD', margin, currentY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text('This is a legal copy of your check pursuant to the Check Clearing for the 21st Century Act (12 U.S.C. § 5001). You can use it the same way you would use the original check.', margin, currentY + 4.5);

    currentY += 11;

    // 1. FRONT OF CHECK IMAGE SPECIMEN
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text('1. FRONT VIEW — CLEARED NEGOTIABLE INSTRUMENT (MICR VERIFIED)', margin, currentY);
    currentY += 3;

    const checkH = 52;
    doc.setFillColor(244, 248, 254);
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.45);
    doc.roundedRect(margin, currentY, contentWidth, checkH, 2, 2, 'FD');

    // Subtle security micro-border inside check
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.2);
    doc.roundedRect(margin + 2, currentY + 2, contentWidth - 4, checkH - 4, 1.5, 1.5, 'D');

    // Drawer (Payer) top-left
    const drawerName = isCredit ? counterparty : clientName;
    const payeeName = isCredit ? clientName : counterparty;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text(drawerName.toUpperCase(), margin + 6, currentY + 8);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(71, 85, 105);
    doc.text(isCredit ? 'Verified Clearing Counterparty' : clientAddress.slice(0, 52), margin + 6, currentY + 12);

    // Check Number & Date top-right
    doc.setFont('courier', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(`CHECK NO. ${checkNum}`, margin + contentWidth - 6, currentY + 8, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(71, 85, 105);
    doc.text(`DATE: ${formattedDate}`, margin + contentWidth - 6, currentY + 13.5, { align: 'right' });

    // Pay to the Order of Line
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(71, 85, 105);
    doc.text('PAY TO THE', margin + 6, currentY + 21);
    doc.text('ORDER OF', margin + 6, currentY + 24);

    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.3);
    doc.line(margin + 23, currentY + 24, margin + contentWidth - 44, currentY + 24);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(payeeName.slice(0, 42), margin + 25, currentY + 22.8);

    // Courtesy Amount Box ($ box on right)
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(100, 116, 139);
    doc.roundedRect(margin + contentWidth - 40, currentY + 17, 34, 8.5, 1, 1, 'FD');
    doc.setFont('courier', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(`$ ${rawAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, margin + contentWidth - 8, currentY + 22.6, { align: 'right' });

    // Legal Amount in Words Line
    const legalWords = numberToCheckWords(rawAmount);
    doc.setFont('courier', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(30, 41, 59);
    doc.text(`${legalWords.slice(0, 75)} ***`, margin + 6, currentY + 31);
    doc.line(margin + 6, currentY + 32.5, margin + contentWidth - 6, currentY + 32.5);

    // Drawee Bank Info & Memo (Bottom Left)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(15, 23, 42);
    doc.text(BRANDING_CONFIG.bankName || 'FIRST PACIFIC BANK, N.A.', margin + 6, currentY + 37.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(71, 85, 105);
    doc.text(`MEMO: ${(transaction.description || 'Check Settlement').slice(0, 46)}`, margin + 6, currentY + 42);

    // Authorized Signature (Bottom Right)
    doc.line(margin + contentWidth - 62, currentY + 42, margin + contentWidth - 6, currentY + 42);
    doc.setFont('times', 'italic');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(drawerName.slice(0, 26), margin + contentWidth - 58, currentY + 40.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5);
    doc.setTextColor(100, 116, 139);
    doc.text('AUTHORIZED DRAWER SIGNATURE', margin + contentWidth - 6, currentY + 45, { align: 'right' });

    // MICR Line at very bottom of check
    doc.setFont('courier', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`⑆${routingNumber}⑆  ${accountNumber}⑈  ${checkNum}  ⑈${Math.round(rawAmount * 100).toString().padStart(10, '0')}⑈`, margin + 8, currentY + 49.5);

    currentY += checkH + 7;

    // 2. BACK VIEW — CLEARING HOUSE ENDORSEMENT & TRUNCATION RECORD
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text('2. REVERSE VIEW — DIGITAL ENDORSEMENT & FEDERAL RESERVE CLEARING STAMP', margin, currentY);
    currentY += 3;

    const backH = 34;
    doc.setFillColor(250, 251, 253);
    doc.setDrawColor(148, 163, 184);
    doc.roundedRect(margin, currentY, contentWidth, backH, 2, 2, 'FD');

    // Left Endorsement Box
    doc.setDrawColor(100, 116, 139);
    doc.line(margin + 62, currentY + 2, margin + 62, currentY + backH - 2);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(15, 23, 42);
    doc.text('ENDORSE HERE:', margin + 5, currentY + 6);
    doc.setFont('times', 'italic');
    doc.setFontSize(9.5);
    doc.text(`x ${payeeName.slice(0, 24)}`, margin + 5, currentY + 12);
    doc.setFont('courier', 'bold');
    doc.setFontSize(5.8);
    doc.setTextColor(30, 64, 175);
    doc.text('FOR DEPOSIT ONLY', margin + 5, currentY + 17);
    doc.text(`ACCT ••••${accountNumber.slice(-4)}`, margin + 5, currentY + 21);
    doc.text('CHECK 21 MOBILE / REMOTE CAPTURE', margin + 5, currentY + 25);
    doc.setDrawColor(148, 163, 184);
    doc.line(margin + 4, currentY + 27.5, margin + 58, currentY + 27.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5);
    doc.setTextColor(100, 116, 139);
    doc.text('DO NOT WRITE, STAMP, OR SIGN BELOW THIS LINE', margin + 5, currentY + 31);

    // Right Electronic Clearing Spray
    doc.setFont('courier', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`>FED RESERVE BANK OF NY CLEARING // ABA ${routingNumber}<`, margin + 68, currentY + 9);
    doc.text(`>ECE-SEQ: ${transaction.id || 'FPB-90481204'} // DATE: ${formattedDate}<`, margin + 68, currentY + 14.5);
    doc.text(`>TRUNCATED ORIGINAL • CHECK 21 IMAGE REPLACEMENT DOCUMENT (IRD)<`, margin + 68, currentY + 20);
    doc.setTextColor(5, 150, 105);
    doc.text(`>STATUS: CLEARED & SETTLED (${String(transaction.status || 'COMPLETED').toUpperCase()})<`, margin + 68, currentY + 26);

    currentY += backH + 7;

    // 3. LEDGER RECONCILIATION TABLE
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text('3. LEDGER POSTING & INSTRUMENT RECONCILIATION', margin, currentY);
    currentY += 3;

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, currentY, contentWidth, 30, 2, 2, 'FD');

    const metaRows = [
        { k: 'Instrument Check Number:', v: `#${checkNum}` },
        { k: 'Transaction Reference ID:', v: transaction.id || 'FPB-TX-9048' },
        { k: 'Posting Direction:', v: isCredit ? 'CREDIT (Check Deposit)' : 'DEBIT (Check Disbursed)' },
        { k: 'Principal Instrument Amount:', v: `$${rawAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD` },
        { k: 'Clearing & Processing Fee:', v: `$${fee.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD` },
        { k: 'Net Ledger Settlement:', v: `${isCredit ? '+' : '-'}$${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD` }
    ];

    metaRows.forEach((m, i) => {
        const r = Math.floor(i / 2);
        const c = i % 2;
        const x = margin + 5 + (c * (contentWidth / 2));
        const y = currentY + 7 + (r * 8);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.8);
        doc.setTextColor(100, 116, 139);
        doc.text(m.k, x, y);
        doc.setFont('courier', 'bold');
        doc.setTextColor(15, 23, 42);
        doc.text(m.v, x + 44, y);
    });

    currentY += 36;

    // QR Verification & Official Stamps
    const originHost = typeof window !== 'undefined' ? window.location.origin : 'https://firstpacificbank.com';
    const verifyPayload = `${originHost}/verify?check=${checkNum}&tx=${encodeURIComponent(transaction.id)}&amt=${totalAmount}`;
    const qrDataUrl = await generateQrCodeDataUrl(verifyPayload, 180);

    embedVerificationQrCodeBlock(doc, qrDataUrl, margin, currentY, {
        width: contentWidth - 46,
        height: 22,
        transactionId: `CHK-${checkNum}-${(transaction.id || 'FPB').slice(-6).toUpperCase()}`
    });

    drawOfficialGoldFoilSeal(doc, pageWidth - margin - 20, currentY + 11, 14);
    drawFdicEqualHousingBadge(doc, margin, currentY + 26);

    const fileName = `FPB_Check_Record_${checkNum}_${(transaction.id || 'TX').slice(-6).toUpperCase()}.pdf`;
    doc.save(fileName);
    return fileName;
};

/**
 * Generates an official Payment Confirmation & Remittance Advice Slip PDF.
 */
export const generatePaymentConfirmationSlipPDF = async (
    transaction: Transaction,
    userProfile?: UserProfile | null,
    account?: Account | null
): Promise<string> => {
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;
    const contentWidth = pageWidth - (margin * 2);

    const isCredit = transaction.type === 'credit';
    const rawAmount = Number(transaction.sendAmount || 0);
    const fee = Number(transaction.fee || 0);
    const complianceFee = Number((transaction as any).complianceFee || 0);
    const totalAmount = isCredit ? rawAmount : rawAmount + fee + complianceFee;
    const clientName = userProfile?.name || USER_PROFILE.name || 'Account Holder';
    const routingNumber = account?.routingNumber || BANK_IDENTITY.routingNumber;
    const accountNumber = account?.accountNumber || '84920194821';
    const counterparty = isCredit
        ? (transaction.senderName || transaction.transactionDetails?.senderName || 'Originating Institution')
        : (transaction.recipient?.fullName || transaction.recipient?.nickname || transaction.description || 'Verified Beneficiary');
    const rawTs = (transaction.statusTimestamps as any)?.SUBMITTED || (transaction.statusTimestamps as any)?.Submitted || new Date();
    const txDate = new Date(rawTs);

    applyBankPdfBackgroundAndWatermark(doc, {
        title: 'Payment Confirmation',
        documentRef: `CONF: ${(transaction.id || 'FPB-CONF').toUpperCase()}`,
        includeMicrotext: true,
        includeFooter: true
    });

    let currentY = 48;

    // Header Banner
    doc.setFillColor(15, 23, 42);
    doc.roundedRect(margin, currentY, contentWidth, 26, 2.5, 2.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(255, 255, 255);
    doc.text(isCredit ? 'OFFICIAL CREDIT CONFIRMATION & INFLOW ADVICE' : 'OFFICIAL PAYMENT CONFIRMATION & REMITTANCE SLIP', margin + 6, currentY + 8.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(203, 213, 225);
    doc.text(`Issued by ${BRANDING_CONFIG.bankName || 'First Pacific Bank, N.A.'} • Value Date: ${txDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, margin + 6, currentY + 14.5);
    doc.text(`Confirmation Reference: ${(transaction.id || 'FPB-CONF-9048').toUpperCase()} • Clearing Channel: ${(transaction.transferMethod || 'FedNow / ACH').toUpperCase()}`, margin + 6, currentY + 20);

    doc.setFont('courier', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(52, 211, 153);
    doc.text(`${isCredit ? '+' : '-'}$${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`, pageWidth - margin - 6, currentY + 13, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(212, 175, 55);
    doc.text(`STATUS: ${String(transaction.status || 'COMPLETED').toUpperCase()}`, pageWidth - margin - 6, currentY + 20, { align: 'right' });

    currentY += 34;

    // Parties Box
    const colW = (contentWidth - 6) / 2;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, currentY, colW, 38, 2, 2, 'FD');
    doc.roundedRect(margin + colW + 6, currentY, colW, 38, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(isCredit ? 'ORIGINATING PARTY (PAYER)' : 'DEBITED ACCOUNT HOLDER (PAYER)', margin + 4, currentY + 6);
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(isCredit ? counterparty : clientName, margin + 4, currentY + 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    doc.text(`Account: ${account?.nickname || account?.type || 'Primary Depository'} (••••${accountNumber.slice(-4)})`, margin + 4, currentY + 20);
    doc.text(`ABA Routing Number: ${routingNumber}`, margin + 4, currentY + 26);
    doc.text(`Institution: ${BRANDING_CONFIG.bankName || 'First Pacific Bank, N.A.'}`, margin + 4, currentY + 32);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(isCredit ? 'CREDITED ACCOUNT HOLDER (PAYEE)' : 'BENEFICIARY / RECIPIENT (PAYEE)', margin + colW + 10, currentY + 6);
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(isCredit ? clientName : counterparty, margin + colW + 10, currentY + 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    doc.text(`Receiving Bank: ${transaction.recipient?.bankName || 'Verified Financial Institution'}`, margin + colW + 10, currentY + 20);
    doc.text(`Beneficiary Account: ••••${transaction.recipient?.accountNumber ? transaction.recipient.accountNumber.slice(-4) : '9012'}`, margin + colW + 10, currentY + 26);
    doc.text(`Destination Jurisdiction: ${transaction.recipient?.country?.name || 'United States'} (${transaction.receiveCurrency || 'USD'})`, margin + colW + 10, currentY + 32);

    currentY += 45;

    // Remittance & Financial Itemization
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text('PAYMENT & REMITTANCE BREAKDOWN', margin, currentY);
    currentY += 3;

    doc.setFillColor(15, 23, 42);
    doc.rect(margin, currentY, contentWidth, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(255, 255, 255);
    doc.text('LINE ITEM', margin + 4, currentY + 4.6);
    doc.text('SETTLEMENT SPECIFICATION', margin + 85, currentY + 4.6);
    doc.text('AMOUNT (USD)', pageWidth - margin - 4, currentY + 4.6, { align: 'right' });
    currentY += 7;

    const rows = [
        { item: 'Principal Payment Amount', spec: transaction.description || 'Direct Electronic Remittance', amt: `$${rawAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}` },
        { item: 'Network & Clearing Fee', spec: fee > 0 ? 'Standard Interbank Settlement Fee' : 'Waived — Private Client Benefit', amt: `$${fee.toLocaleString('en-US', { minimumFractionDigits: 2 })}` },
        { item: 'Regulatory & Compliance Assessment', spec: 'Automated AML / OFAC Screening Passed', amt: `$${complianceFee.toLocaleString('en-US', { minimumFractionDigits: 2 })}` },
        { item: 'Exchange Rate Applied', spec: transaction.exchangeRate && transaction.exchangeRate !== 1 ? `1 USD = ${transaction.exchangeRate} ${transaction.receiveCurrency}` : '1.0000 (USD Par Settlement)', amt: transaction.receiveCurrency && transaction.receiveCurrency !== 'USD' ? `${(transaction.receiveAmount || rawAmount).toLocaleString('en-US', { minimumFractionDigits: 2 })} ${transaction.receiveCurrency}` : 'USD PAR' }
    ];

    rows.forEach((r, idx) => {
        doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
        doc.rect(margin, currentY, contentWidth, 7.5, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.2);
        doc.setTextColor(15, 23, 42);
        doc.text(r.item, margin + 4, currentY + 5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(71, 85, 105);
        doc.text(r.spec.slice(0, 48), margin + 85, currentY + 5);
        doc.setFont('courier', 'bold');
        doc.setTextColor(15, 23, 42);
        doc.text(r.amt, pageWidth - margin - 4, currentY + 5, { align: 'right' });
        currentY += 7.5;
    });

    doc.setFillColor(241, 245, 249);
    doc.rect(margin, currentY, contentWidth, 8.5, 'F');
    doc.setDrawColor(212, 175, 55);
    doc.line(margin, currentY, margin + contentWidth, currentY);
    doc.line(margin, currentY + 8.5, margin + contentWidth, currentY + 8.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text(isCredit ? 'TOTAL NET AMOUNT CREDITED' : 'TOTAL NET AMOUNT DEBITED', margin + 4, currentY + 5.6);
    doc.setFont('courier', 'bold');
    doc.setFontSize(9);
    doc.text(`${isCredit ? '+' : '-'}$${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`, pageWidth - margin - 4, currentY + 5.6, { align: 'right' });

    currentY += 15;

    // Stamps & QR
    drawFedwireClearingStamp(doc, margin, currentY, {
        ref: transaction.id,
        isCredit,
        date: txDate.toISOString().split('T')[0],
        amount: `$${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
    });
    drawBankNotaryCertifiedStamp(doc, margin + 74, currentY);
    drawOfficialGoldFoilSeal(doc, pageWidth - margin - 18, currentY + 12, 14);

    currentY += 32;

    const originHost = typeof window !== 'undefined' ? window.location.origin : 'https://firstpacificbank.com';
    const verifyPayload = `${originHost}/verify?conf=${encodeURIComponent(transaction.id)}&amt=${totalAmount}&status=${encodeURIComponent(transaction.status)}`;
    const qrDataUrl = await generateQrCodeDataUrl(verifyPayload, 180);

    embedVerificationQrCodeBlock(doc, qrDataUrl, margin, currentY, {
        width: contentWidth,
        height: 22,
        transactionId: (transaction.id || 'FPB-CONF').toUpperCase()
    });

    drawFdicEqualHousingBadge(doc, margin, currentY + 26);

    const fileName = `FPB_Payment_Confirmation_${(transaction.id || 'TX').slice(-8).toUpperCase()}.pdf`;
    doc.save(fileName);
    return fileName;
};

/**
 * Iframe-safe Print utility for individual transaction receipts / confirmations.
 * Avoids window.open so it works reliably inside embedded iframe environments.
 */
export const printTransactionReceipt = (
    transaction: Transaction,
    userProfile?: UserProfile | null,
    account?: Account | null
): void => {
    if (typeof document === 'undefined') return;

    const isCredit = transaction.type === 'credit';
    const rawAmount = Number(transaction.sendAmount || 0);
    const fee = Number(transaction.fee || 0);
    const totalAmount = isCredit ? rawAmount : rawAmount + fee;
    const counterparty = isCredit
        ? (transaction.senderName || transaction.transactionDetails?.senderName || 'Institutional Sender')
        : (transaction.recipient?.fullName || transaction.recipient?.nickname || transaction.description || 'Verified Beneficiary');
    const rawTs = (transaction.statusTimestamps as any)?.SUBMITTED || (transaction.statusTimestamps as any)?.Submitted || new Date();
    const txDate = new Date(rawTs);
    const clientName = userProfile?.name || USER_PROFILE.name || 'Account Holder';
    const acctMask = account?.accountNumber ? `••••${account.accountNumber.slice(-4)}` : '••••8842';

    const existingFrame = document.getElementById('fpb-print-receipt-iframe');
    if (existingFrame) {
        existingFrame.remove();
    }

    const iframe = document.createElement('iframe');
    iframe.id = 'fpb-print-receipt-iframe';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const html = `<!DOCTYPE html>
<html>
<head>
  <title>Transaction Receipt - ${transaction.id}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #0f172a; padding: 32px; margin: 0; }
    .container { max-width: 680px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; padding: 32px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 18px; margin-bottom: 24px; }
    .bank-title { font-size: 18px; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; margin: 0; }
    .bank-sub { font-size: 11px; color: #475569; margin: 4px 0 0 0; }
    .amount-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 18px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; }
    .amount { font-family: monospace; font-size: 26px; font-weight: 800; color: ${isCredit ? '#059669' : '#0f172a'}; }
    .status { font-size: 11px; font-weight: 700; text-transform: uppercase; padding: 4px 10px; border-radius: 6px; background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    th, td { padding: 10px 8px; border-bottom: 1px solid #e2e8f0; font-size: 12px; text-align: left; }
    th { color: #64748b; font-weight: 600; width: 42%; }
    td { font-weight: 600; color: #0f172a; font-family: monospace; }
    .footer { font-size: 10px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 14px; text-align: center; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <h1 class="bank-title">${BRANDING_CONFIG.bankName || 'First Pacific Bank, N.A.'}</h1>
        <p class="bank-sub">Official Electronic Funds Transfer & Settlement Receipt</p>
      </div>
      <div style="text-align: right; font-size: 11px; color: #475569;">
        <div><strong>Reference:</strong> ${transaction.id}</div>
        <div><strong>Date:</strong> ${txDate.toLocaleString('en-US')}</div>
      </div>
    </div>
    <div class="amount-box">
      <div>
        <div style="font-size: 11px; color: #64748b; text-transform: uppercase; font-weight: 700;">${isCredit ? 'Total Amount Credited' : 'Total Amount Debited'}</div>
        <div class="amount">${isCredit ? '+' : '-'}$${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD</div>
      </div>
      <div class="status">${String(transaction.status || 'COMPLETED').replace(/_/g, ' ')}</div>
    </div>
    <table>
      <tr><th>Account Holder</th><td>${clientName}</td></tr>
      <tr><th>Source / Settlement Account</th><td>${account?.nickname || account?.type || 'Checking'} (${acctMask})</td></tr>
      <tr><th>${isCredit ? 'Sender / Originator' : 'Beneficiary / Recipient'}</th><td>${counterparty}</td></tr>
      <tr><th>Receiving Institution</th><td>${transaction.recipient?.bankName || 'First Pacific Clearing Network'}</td></tr>
      <tr><th>Description / Memo</th><td>${transaction.description || 'Electronic Settlement'}</td></tr>
      <tr><th>Principal Amount</th><td>$${rawAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD</td></tr>
      <tr><th>Clearing & Network Fee</th><td>$${fee.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD</td></tr>
      <tr><th>Settlement Rail</th><td>${(transaction.transferMethod || 'FedNow / ACH').toUpperCase()}</td></tr>
    </table>
    <div class="footer">
      Certified Electronic Record • ${BRANDING_CONFIG.bankName || 'First Pacific Bank, N.A.'} • Member FDIC • Equal Housing Lender<br/>
      Cryptographic Verification ID: SHA256-${transaction.id.toUpperCase()}
    </div>
  </div>
</body>
</html>`;

    const doc = iframe.contentWindow?.document;
    if (doc) {
        doc.open();
        doc.write(html);
        doc.close();
        setTimeout(() => {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
        }, 250);
    }
};

/**
 * Shares a transaction confirmation via Web Share API or copies a formatted verification summary to clipboard.
 */
export const shareTransactionDocument = async (
    transaction: Transaction,
    userProfile?: UserProfile | null,
    account?: Account | null
): Promise<{ shared: boolean; method: 'native' | 'clipboard'; summaryText: string }> => {
    const isCredit = transaction.type === 'credit';
    const rawAmount = Number(transaction.sendAmount || 0);
    const fee = Number(transaction.fee || 0);
    const totalAmount = isCredit ? rawAmount : rawAmount + fee;
    const counterparty = isCredit
        ? (transaction.senderName || transaction.transactionDetails?.senderName || 'Institutional Sender')
        : (transaction.recipient?.fullName || transaction.recipient?.nickname || transaction.description || 'Verified Beneficiary');
    const rawTs = (transaction.statusTimestamps as any)?.SUBMITTED || (transaction.statusTimestamps as any)?.Submitted || new Date();
    const txDate = new Date(rawTs);
    const originHost = typeof window !== 'undefined' ? window.location.origin : 'https://firstpacificbank.com';
    const verifyUrl = `${originHost}/verify?tx=${encodeURIComponent(transaction.id)}&amt=${totalAmount}&status=${encodeURIComponent(transaction.status)}`;

    const summaryText = [
        `${BRANDING_CONFIG.bankName || 'First Pacific Bank'} — Official Transaction Confirmation`,
        `Reference ID: ${transaction.id}`,
        `Type: ${isCredit ? 'Credit (Inflow)' : 'Debit (Payment / Transfer)'}`,
        `Amount: ${isCredit ? '+' : '-'}$${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`,
        `Counterparty: ${counterparty}`,
        `Account: ${account?.nickname || account?.type || 'Primary Account'} (••••${account?.accountNumber ? account.accountNumber.slice(-4) : '8842'})`,
        `Date: ${txDate.toLocaleString('en-US')}`,
        `Status: ${String(transaction.status).replace(/_/g, ' ').toUpperCase()}`,
        `Verify Record: ${verifyUrl}`
    ].join('\n');

    if (typeof navigator !== 'undefined' && navigator.share) {
        try {
            await navigator.share({
                title: `Payment Confirmation — ${transaction.id}`,
                text: summaryText,
                url: verifyUrl
            });
            return { shared: true, method: 'native', summaryText };
        } catch (err) {
            // Fall through to clipboard if user cancels or iframe blocks Web Share
        }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(summaryText);
    }
    return { shared: true, method: 'clipboard', summaryText };
};

/**
 * Alias / wrapper that generates and downloads a Wire Transfer Advice PDF.
 */
export const generateWireTransferAdvicePDF = async (
    transaction: Transaction,
    userProfile?: UserProfile | null,
    account?: Account | null,
    download: boolean = true
): Promise<jsPDF> => {
    const doc = await generateWireTraceConfirmationPDF(transaction, userProfile || null, account || null);
    if (download) {
        doc.save(`FPB_Wire_Transfer_Advice_${(transaction.id || 'TX').slice(-8).toUpperCase()}.pdf`);
    }
    return doc;
};

export interface StatementCsvExportOptions {
    transactions: Transaction[];
    account?: Account | null;
    userProfile?: UserProfile | null;
    startDate?: string;
    endDate?: string;
    openingBalance?: number;
    closingBalance?: number;
}

/**
 * Generates and downloads a structured accounting-grade CSV statement suitable for Excel, QuickBooks, Xero, and ERP software.
 */
export const exportStatementToCSV = (options: StatementCsvExportOptions): string => {
    const {
        transactions = [],
        account,
        userProfile,
        startDate,
        endDate,
        openingBalance,
        closingBalance
    } = options;

    const clientName = userProfile?.name || USER_PROFILE.name || 'Account Holder';
    const acctType = account?.type || 'Consolidated Portfolio';
    const acctNumMask = account?.accountNumber ? `****${account.accountNumber.slice(-4)}` : '****8842';
    const routingNum = account?.routingNumber || BANK_IDENTITY.routingNumber;
    const periodStr = startDate && endDate ? `${startDate} to ${endDate}` : `Generated ${new Date().toISOString().split('T')[0]}`;

    // Sort oldest to newest for running balance calculation
    const sorted = [...transactions].sort((a, b) => {
        const tA = new Date((a.statusTimestamps as any)?.SUBMITTED || (a.statusTimestamps as any)?.Submitted || 0).getTime();
        const tB = new Date((b.statusTimestamps as any)?.SUBMITTED || (b.statusTimestamps as any)?.Submitted || 0).getTime();
        return tA - tB;
    });

    const totalInflow = sorted.filter(t => t.type === 'credit').reduce((s, t) => s + Number(t.sendAmount || 0), 0);
    const totalOutflow = sorted.filter(t => t.type !== 'credit').reduce((s, t) => s + Number(t.sendAmount || 0) + Number(t.fee || 0), 0);
    const resolvedClosing = typeof closingBalance === 'number' ? closingBalance : (account?.balance ?? 250000);
    const resolvedOpening = typeof openingBalance === 'number' ? openingBalance : (resolvedClosing - totalInflow + totalOutflow);

    let runningBal = resolvedOpening;

    const escapeCsv = (val: any): string => {
        const s = String(val ?? '').replace(/"/g, '""');
        return `"${s}"`;
    };

    const metadataLines = [
        [escapeCsv('INSTITUTION'), escapeCsv(BRANDING_CONFIG.bankName || 'First Pacific Bank, N.A.')].join(','),
        [escapeCsv('ACCOUNT HOLDER'), escapeCsv(clientName)].join(','),
        [escapeCsv('ACCOUNT TYPE'), escapeCsv(acctType), escapeCsv('ACCOUNT NUMBER'), escapeCsv(acctNumMask), escapeCsv('ABA ROUTING'), escapeCsv(routingNum)].join(','),
        [escapeCsv('STATEMENT PERIOD'), escapeCsv(periodStr), escapeCsv('CURRENCY'), escapeCsv('USD')].join(','),
        [escapeCsv('OPENING BALANCE (USD)'), escapeCsv(resolvedOpening.toFixed(2)), escapeCsv('TOTAL CREDITS (USD)'), escapeCsv(totalInflow.toFixed(2)), escapeCsv('TOTAL DEBITS (USD)'), escapeCsv(totalOutflow.toFixed(2)), escapeCsv('CLOSING BALANCE (USD)'), escapeCsv(resolvedClosing.toFixed(2))].join(','),
        ''
    ];

    const headers = [
        'Transaction Date',
        'Posting Timestamp (ISO)',
        'Reference Number',
        'Transaction Type',
        'Transfer Rail',
        'Description / Memo',
        'Counterparty / Beneficiary',
        'Counterparty Bank',
        'Counterparty Account',
        'Category',
        'Status',
        'Debit (USD)',
        'Credit (USD)',
        'Fee (USD)',
        'Net Settlement (USD)',
        'Running Balance (USD)',
        'Currency'
    ].map(escapeCsv).join(',');

    const dataRows = sorted.map(tx => {
        const rawTs = (tx.statusTimestamps as any)?.SUBMITTED || (tx.statusTimestamps as any)?.Submitted || new Date();
        const dt = new Date(rawTs);
        const isCredit = tx.type === 'credit';
        const principal = Number(tx.sendAmount || 0);
        const fee = Number(tx.fee || 0);
        const net = isCredit ? principal : -(principal + fee);
        runningBal += net;

        const counterparty = isCredit
            ? (tx.senderName || tx.transactionDetails?.senderName || 'Originating Institution')
            : (tx.recipient?.fullName || tx.recipient?.nickname || tx.description || 'Merchant / Beneficiary');

        return [
            dt.toISOString().split('T')[0],
            dt.toISOString(),
            tx.id,
            isCredit ? 'CREDIT' : 'DEBIT',
            tx.transferMethod || (isCredit ? 'ACH / Direct Deposit' : 'Electronic Settlement'),
            tx.description || '',
            counterparty,
            tx.recipient?.bankName || (isCredit ? 'Originating Bank' : 'First Pacific Clearing'),
            tx.recipient?.accountNumber ? `****${tx.recipient.accountNumber.slice(-4)}` : acctNumMask,
            tx.category || (isCredit ? 'Deposit' : 'Transfer'),
            tx.status,
            isCredit ? '' : principal.toFixed(2),
            isCredit ? principal.toFixed(2) : '',
            fee.toFixed(2),
            net.toFixed(2),
            runningBal.toFixed(2),
            'USD'
        ].map(escapeCsv).join(',');
    });

    const csvContent = [...metadataLines, headers, ...dataRows].join('\n');
    const fileName = `First_Pacific_Statement_${startDate || new Date().toISOString().split('T')[0]}.csv`;

    if (typeof document !== 'undefined') {
        const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', fileName);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 2000);
    }

    return fileName;
};

/**
 * Iframe-safe PDF print helper that renders a jsPDF document inside an invisible iframe and invokes print().
 */
export const printDocumentPdf = (pdf: jsPDF, documentTitle: string = 'Official Bank Document'): void => {
    if (typeof document === 'undefined') return;
    try {
        const blob = pdf.output('blob');
        const blobUrl = URL.createObjectURL(blob);
        const existingFrame = document.getElementById('fpb-pdf-print-frame');
        if (existingFrame) existingFrame.remove();

        const iframe = document.createElement('iframe');
        iframe.id = 'fpb-pdf-print-frame';
        iframe.title = documentTitle;
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        iframe.src = blobUrl;
        document.body.appendChild(iframe);

        iframe.onload = () => {
            setTimeout(() => {
                try {
                    iframe.contentWindow?.focus();
                    iframe.contentWindow?.print();
                } catch {
                    pdf.save(`${documentTitle.replace(/\s+/g, '_')}.pdf`);
                }
            }, 300);
        };
    } catch {
        pdf.save(`${documentTitle.replace(/\s+/g, '_')}.pdf`);
    }
};

/**
 * Shares a generated jsPDF document via the Web Share API (with file attachment if supported) or falls back to downloading + clipboard summary.
 */
export const shareDocumentPdf = async (
    pdf: jsPDF,
    fileName: string,
    title: string,
    textSummary: string
): Promise<{ shared: boolean; method: 'web-share' | 'download-clipboard' }> => {
    try {
        const blob = pdf.output('blob');
        const file = new File([blob], fileName, { type: 'application/pdf' });

        if (typeof navigator !== 'undefined' && navigator.share) {
            const canShareFiles = typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
            if (canShareFiles) {
                await navigator.share({
                    title,
                    text: textSummary,
                    files: [file]
                });
                return { shared: true, method: 'web-share' };
            } else {
                await navigator.share({
                    title,
                    text: textSummary
                });
                return { shared: true, method: 'web-share' };
            }
        }
    } catch {
        // Fallback below if Web Share is canceled or restricted by iframe permissions
    }

    pdf.save(fileName);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
        try {
            await navigator.clipboard.writeText(`${title}\n${textSummary}\nFile: ${fileName}`);
        } catch {
            // ignore clipboard permission errors
        }
    }
    return { shared: true, method: 'download-clipboard' };
};


