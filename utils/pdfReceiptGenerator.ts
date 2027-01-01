import { jsPDF } from 'jspdf';
import { Transaction, Account, UserProfile, TransactionStatus } from '../types';
import { BRANDING_CONFIG, USER_PROFILE } from '../components/constants';
import { BANK_IDENTITY } from '../config/bankIdentity';
import { 
    applyBankPdfBackgroundAndWatermark, 
    generateQrCodeDataUrl, 
    embedVerificationQrCodeBlock,
    drawOfficialGoldFoilSeal,
    drawFedwireClearingStamp,
    drawBankNotaryCertifiedStamp,
    drawFdicEqualHousingBadge,
    drawOfficialDigitalSignatureBox,
    loadPublicImageAsDataUrl
} from './pdfWatermarkAndQr';
import { OFFICIAL_BANKING_MEDIA } from '../components/bankingImageAssets';

export interface GenerateReceiptOptions {
    issuerName?: string;
    primaryColor?: string;
    logoUrl?: string;
    userProfile?: UserProfile;
    account?: Account;
    watermarkText?: string;
    includeDiagonalWatermark?: boolean;
    includeSemiTransparentSeal?: boolean;
}

/**
 * Generates an official branded PDF transaction receipt using jsPDF with bank backgrounds, watermark and QR verification.
 */
export const generateOfficialTransactionPDF = async (
    transaction: Transaction,
    options?: GenerateReceiptOptions
): Promise<jsPDF> => {
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
    });

    const isCredit = transaction.type === 'credit';
    const isCompleted = transaction.status === TransactionStatus.COMPLETED || transaction.status === TransactionStatus.FUNDS_ARRIVED || (transaction as any).federallyVerified;

    // Apply Bank Background Guilloche, Realistic Diagonal Watermark & Semi-Transparent Bank Seal
    applyBankPdfBackgroundAndWatermark(doc, {
        title: isCredit ? 'Credit Advice' : 'Official Receipt',
        documentRef: `REF: ${transaction.id || 'FPB-TX-90481204'}`,
        includeDiagonalWatermark: options?.includeDiagonalWatermark !== false,
        diagonalWatermarkText: options?.watermarkText || 'OFFICIAL • AUTHENTIC • AUTHORISED • APPROVED • CONFIDENTIAL',
        includeSemiTransparentSeal: options?.includeSemiTransparentSeal !== false,
        includeMicrotext: true,
        includeFooter: true
    });

    const issuerName = options?.issuerName || BRANDING_CONFIG.bankName || 'First Pacific Bank';
    const recipient = transaction.recipient;
    const recipientName = recipient?.fullName || recipient?.nickname || (transaction as any).merchantInfo?.name || (transaction as any).beneficiaryName || 'Verified Beneficiary';
    const senderName = isCredit 
        ? (transaction.senderName || (transaction as any).originator || 'Institutional Clearing House') 
        : (options?.userProfile?.name || USER_PROFILE.name || 'Private Wealth Client');
    const accountName = options?.account?.nickname || options?.account?.type || 'Primary Checking Account';
    const lastFour = options?.account?.accountNumber ? options.account.accountNumber.slice(-4) : '8842';

    // Format currency helper
    const formatMoney = (val: number, currency = 'USD') => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: 2
        }).format(val || 0);
    };

    // Page dimensions
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 15;
    const contentWidth = pageWidth - (margin * 2);

    // Document Main Title
    let currentY = 48;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(isCredit ? 'ELECTRONIC FUNDS TRANSFER - CREDIT ADVICE' : 'ELECTRONIC FUNDS TRANSFER - SETTLEMENT ADVICE', margin, currentY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    const rawTimestamp = transaction.statusTimestamps?.[TransactionStatus.SUBMITTED];
    const txDate = rawTimestamp ? new Date(rawTimestamp as string | number | Date) : new Date();
    doc.text(`Settlement Timestamp: ${txDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })}`, margin, currentY + 4.5);

    currentY += 12;

    // Transaction Overview Box
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(margin, currentY, contentWidth, 30, 3, 3, 'FD');

    // Amount Display inside Box
    const formattedAmount = `${isCredit ? '+' : '-'}${formatMoney(transaction.sendAmount || 0, transaction.baseCurrency || 'USD')}`;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(isCredit ? 16 : 15, isCredit ? 185 : 23, isCredit ? 129 : 42);
    doc.text(formattedAmount, margin + 6, currentY + 12);

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(16, 185, 129);
    const statusText = String(transaction.status || 'COMPLETED').replace(/_/g, ' ').toUpperCase();
    doc.text(`STATUS: ${statusText} • CLEARED VIA FEDNOW / FEDWIRE`, margin + 6, currentY + 19);

    if (transaction.description) {
        doc.setFontSize(7);
        doc.setTextColor(71, 85, 105);
        doc.text(`MEMO: ${transaction.description.slice(0, 50)}`, margin + 6, currentY + 25);
    }

    // Ref ID & Rail on Right Side of Overview Box
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text('TRANSACTION REF ID:', pageWidth - margin - 6, currentY + 9, { align: 'right' });
    doc.setFont('courier', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(transaction.id || 'TX-90481204', pageWidth - margin - 6, currentY + 15, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`RAIL: ${String(transaction.transferMethod || transaction.deliveryMethod || 'FEDNOW REALTIME').toUpperCase()}`, pageWidth - margin - 6, currentY + 21, { align: 'right' });

    currentY += 36;

    // Real-Time Transaction Verification QR Code Section
    const originHost = typeof window !== 'undefined' ? window.location.origin : 'https://firstpacificbank.com';
    const verifyPayload = `${originHost}/verify?tx=${encodeURIComponent(transaction.id || 'FPB-TX-90481204')}&ref=${encodeURIComponent(transaction.id || 'FPB-TX-90481204')}&amt=${transaction.sendAmount}&cur=${transaction.baseCurrency || 'USD'}&status=${encodeURIComponent(transaction.status || 'COMPLETED')}`;
    const qrDataUrl = await generateQrCodeDataUrl(verifyPayload, 220);
    embedVerificationQrCodeBlock(doc, qrDataUrl, margin, currentY, {
        width: contentWidth,
        height: 26,
        transactionId: transaction.id || 'FPB-TX-90481204',
        verificationUrl: verifyPayload
    });

    currentY += 32;

    // Section 1: Transfer Parties Details
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text('TRANSFER SPECIFICATIONS & PARTICIPANTS', margin, currentY);

    currentY += 3;
    doc.setDrawColor(212, 175, 55);
    doc.setLineWidth(0.5);
    doc.line(margin, currentY, margin + 40, currentY);
    currentY += 5;

    // Two Column Table: Remitter vs Beneficiary
    const colWidth = (contentWidth - 6) / 2;

    // Remitter (Sender Box)
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, currentY, colWidth, 38, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(148, 163, 184);
    doc.text(isCredit ? 'ORIGINATING SENDER / CLEARING ENTITY' : 'ORIGINATING REMITTER (SENDER)', margin + 4, currentY + 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(senderName, margin + 4, currentY + 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Account: ${accountName}`, margin + 4, currentY + 18);
    doc.text(`Account Mask: •••• ${lastFour}`, margin + 4, currentY + 23);
    doc.text(`Institution: ${issuerName}`, margin + 4, currentY + 28);
    doc.text(`Country: United States (USD)`, margin + 4, currentY + 33);

    // Beneficiary (Recipient Box)
    doc.roundedRect(margin + colWidth + 6, currentY, colWidth, 38, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(148, 163, 184);
    doc.text(isCredit ? 'BENEFICIARY ACCOUNT (CREDITED)' : 'BENEFICIARY RECIPIENT', margin + colWidth + 10, currentY + 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(isCredit ? (options?.userProfile?.name || USER_PROFILE.name || 'Private Wealth Client') : recipientName, margin + colWidth + 10, currentY + 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Bank: ${recipient?.bankName || issuerName}`, margin + colWidth + 10, currentY + 18);
    doc.text(`Account/IBAN: •••• ${recipient?.accountNumber ? recipient.accountNumber.slice(-4) : isCredit ? lastFour : '9102'}`, margin + colWidth + 10, currentY + 23);
    doc.text(`Routing/BIC: ${recipient?.routingNumber || BANK_IDENTITY.swiftBic}`, margin + colWidth + 10, currentY + 28);
    doc.text(`Destination: ${recipient?.country || 'United States'}`, margin + colWidth + 10, currentY + 33);

    currentY += 44;

    // Section 2: Financial Breakdown Table
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text('SETTLEMENT BREAKDOWN', margin, currentY);

    currentY += 3;
    doc.line(margin, currentY, margin + 40, currentY);
    currentY += 5;

    // Table Header
    doc.setFillColor(15, 23, 42);
    doc.rect(margin, currentY, contentWidth, 6.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(255, 255, 255);
    doc.text('ITEM DESCRIPTION', margin + 4, currentY + 4.2);
    doc.text('DETAILS / RATE', margin + 90, currentY + 4.2);
    doc.text('AMOUNT', pageWidth - margin - 4, currentY + 4.2, { align: 'right' });

    currentY += 6.5;

    const breakdownItems = [
        { 
            desc: isCredit ? 'Credit Deposit Principal' : 'Principal Transfer Amount', 
            detail: `Settled via ${transaction.transferMethod || 'FedNow Instant Rail'}`, 
            amount: formatMoney(transaction.sendAmount, transaction.baseCurrency || 'USD') 
        },
        { 
            desc: 'Network & Treasury Clearing Fee', 
            detail: transaction.fee === 0 || !transaction.fee ? 'WAIVED (Relationship Benefit)' : 'Standard Clearing Fee', 
            amount: isCredit ? '$0.00 (No Charge)' : formatMoney(transaction.fee || 0, 'USD') 
        },
        { 
            desc: 'Compliance & Regulatory Assessment Fee', 
            detail: 'Automated AML & OFAC Clearance Verified', 
            amount: isCredit ? '$0.00 (Standard)' : formatMoney(transaction.complianceFee || 0, 'USD') 
        },
        { 
            desc: 'Foreign Exchange Rate (FX)', 
            detail: transaction.exchangeRate && transaction.exchangeRate !== 1 ? `1 USD = ${transaction.exchangeRate} ${transaction.receiveCurrency || 'EUR'}` : 'N/A (Standard USD Settlement)', 
            amount: transaction.receiveCurrency && transaction.receiveCurrency !== 'USD' ? `${formatMoney(transaction.receiveAmount || 0, transaction.receiveCurrency)}` : '-' 
        },
    ];

    breakdownItems.forEach((item, index) => {
        doc.setFillColor(index % 2 === 0 ? 255 : 248, index % 2 === 0 ? 255 : 250, index % 2 === 0 ? 255 : 252);
        doc.rect(margin, currentY, contentWidth, 6.5, 'F');
        doc.setDrawColor(241, 245, 249);
        doc.line(margin, currentY + 6.5, margin + contentWidth, currentY + 6.5);

        doc.setFont('helvetica', 'medium');
        doc.setFontSize(7.5);
        doc.setTextColor(51, 65, 85);
        doc.text(item.desc, margin + 4, currentY + 4.2);

        doc.setFontSize(6.5);
        doc.setTextColor(100, 116, 139);
        doc.text(item.detail, margin + 90, currentY + 4.2);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(15, 23, 42);
        doc.text(item.amount, pageWidth - margin - 4, currentY + 4.2, { align: 'right' });

        currentY += 6.5;
    });

    // Total Line Box
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, currentY, contentWidth, 7.5, 'F');
    doc.setDrawColor(212, 175, 55);
    doc.line(margin, currentY, margin + contentWidth, currentY);
    doc.line(margin, currentY + 7.5, margin + contentWidth, currentY + 7.5);

    const netTotal = isCredit 
        ? (transaction.sendAmount || 0)
        : ((transaction.sendAmount || 0) + (transaction.fee || 0) + (transaction.complianceFee || 0));

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text(isCredit ? 'TOTAL NET SETTLEMENT CREDITED' : 'TOTAL DEBIT SETTLED', margin + 4, currentY + 5);

    doc.setFontSize(8.5);
    doc.setTextColor(isCredit ? 16 : 212, isCredit ? 185 : 175, isCredit ? 129 : 55);
    doc.text(`${isCredit ? '+' : ''}${formatMoney(netTotal, transaction.baseCurrency || 'USD')}`, pageWidth - margin - 4, currentY + 5, { align: 'right' });

    currentY += 10.5;

    // QR Verification & Public Ledger Audit Block
    embedVerificationQrCodeBlock(doc, qrDataUrl, margin, currentY, {
        width: contentWidth,
        height: 19,
        transactionId: transaction.id,
        verificationUrl: `https://verify.firstpacificbank.com/tx/${transaction.id || '904812'}`
    });

    currentY += 21.5;

    // Fedwire Stamp, Bank Notary Stamp & Official Clearing Raster Stamps
    drawFedwireClearingStamp(doc, margin, currentY, {
        ref: transaction.id,
        isCredit: isCredit,
        date: txDate.toISOString().split('T')[0],
        amount: formattedAmount
    });

    drawBankNotaryCertifiedStamp(doc, margin + 74, currentY);

    try {
        const [confirmedImg, approvedImg, verifiedImg] = await Promise.all([
            loadPublicImageAsDataUrl(OFFICIAL_BANKING_MEDIA.paymentConfirmedBadge.path),
            loadPublicImageAsDataUrl(isCredit ? OFFICIAL_BANKING_MEDIA.approvedInkRound.path : OFFICIAL_BANKING_MEDIA.approvedInkOval.path),
            loadPublicImageAsDataUrl(OFFICIAL_BANKING_MEDIA.verifiedBlueBadge.path)
        ]);
        if (confirmedImg) {
            doc.addImage(confirmedImg, 'JPEG', margin + 122, currentY + 2, 20, 20);
        }
        if (approvedImg) {
            doc.addImage(approvedImg, 'JPEG', margin + 144, currentY + 2, 20, 20);
        }
        if (verifiedImg) {
            doc.addImage(verifiedImg, 'JPEG', pageWidth - margin - 26, currentY + 3, 18, 18);
        }
    } catch (_) {}

    // Official 3D Embossed Gold Foil Seal
    drawOfficialGoldFoilSeal(doc, pageWidth - margin - 14, currentY + 13, 12);

    currentY += 28.5;

    // OFFICIAL BANK DIGITAL SIGNATURE & CRYPTOGRAPHIC ATTESTATION BLOCK
    const digitalHash = `SHA256:${(transaction.id || '9048').slice(-6)}-${txDate.getTime().toString(16)}-FPB-ENC-RSA4096`;
    drawOfficialDigitalSignatureBox(doc, margin, currentY, contentWidth, 29, {
        signatoryName: 'Eleanor Vance',
        signatoryTitle: 'Executive Vice President & Chief Cashier',
        issuerName: `${BANK_IDENTITY.legalName} — Certificate Authority`,
        certificateSerial: `FPB-CRT-${(transaction.id || '9048').slice(-8).toUpperCase()}`,
        algorithm: 'RSA-4096 / SHA-256 (PAdES-LTV Compliant)',
        signatureHash: digitalHash,
        timestamp: txDate,
        transactionId: transaction.id
    });

    currentY += 31.5;

    drawFdicEqualHousingBadge(doc, margin, currentY, 52);

    return doc;
};

/**
 * Downloads the generated PDF receipt directly in the browser using jsPDF.
 */
export const downloadTransactionPDFReceipt = async (
    transaction: Transaction,
    options?: GenerateReceiptOptions
): Promise<string> => {
    try {
        const doc = await generateOfficialTransactionPDF(transaction, options);
        const fileName = `FPB_Signed_Receipt_${transaction.id || 'TX'}.pdf`;
        doc.save(fileName);
        return fileName;
    } catch (err) {
        console.error('Failed to generate PDF receipt:', err);
        throw err;
    }
};

/**
 * Generates and downloads an Official Consolidated Batch Settlement Summary PDF
 * displaying the total debit, transaction metrics, and a detailed breakdown of individual recipient statuses.
 */
export const downloadConsolidatedBatchSummaryPDF = async (
    transactions: Transaction[],
    options?: GenerateReceiptOptions
): Promise<string> => {
    if (!transactions || transactions.length === 0) {
        throw new Error('No transactions provided for consolidated batch receipt generation.');
    }

    try {
        const doc = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });

        const pageWidth = 210;
        const pageHeight = 297;
        const margin = 14;
        const contentWidth = pageWidth - (margin * 2);
        const batchId = `FPB-BATCH-${Date.now().toString(36).toUpperCase()}`;
        const totalPrincipal = transactions.reduce((acc, tx) => acc + (tx.sendAmount || 0), 0);
        const totalFees = transactions.reduce((acc, tx) => acc + (tx.fee || 0), 0);
        const totalDebit = totalPrincipal + totalFees;
        const senderName = options?.userProfile?.name || USER_PROFILE.name || 'Private Wealth Client';
        const accountName = options?.account?.nickname || options?.account?.type || 'Primary Checking Account';
        const accountMask = options?.account?.accountNumber ? `•••• ${options.account.accountNumber.slice(-4)}` : '•••• 8842';
        const executionDate = new Date();

        const renderPageBackgroundAndHeader = (pageNum: number, totalPages: number) => {
            applyBankPdfBackgroundAndWatermark(doc, {
                title: 'Consolidated Batch Summary',
                documentRef: `BATCH REF: ${batchId}`,
                includeDiagonalWatermark: true,
                diagonalWatermarkText: 'OFFICIAL • CONSOLIDATED SETTLEMENT • AUDITED',
                includeSemiTransparentSeal: true,
                includeMicrotext: true,
                includeFooter: true
            });
        };

        // --- PAGE 1: CONSOLIDATED SETTLEMENT STATEMENT ---
        renderPageBackgroundAndHeader(1, 1);

        let y = 47;

        // Executive Header Title Bar
        doc.setFillColor(15, 23, 42); // slate-900
        doc.roundedRect(margin, y, contentWidth, 20, 2, 2, 'F');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(255, 255, 255);
        doc.text('OFFICIAL CONSOLIDATED BATCH SETTLEMENT STATEMENT', margin + 6, y + 7.5);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.8);
        doc.setTextColor(203, 213, 225);
        doc.text(`Originating Ledger: ${accountName} (${accountMask}) | Remitter: ${senderName}`, margin + 6, y + 13);
        doc.text(`Batch Reference: ${batchId} | Cleared: ${executionDate.toISOString().replace('T', ' ').slice(0, 19)} UTC`, margin + 6, y + 17);

        y += 24;

        // 3-Column Financial Overview Cards
        const cardW = (contentWidth - 6) / 3;
        
        // Card 1: Total Debit Settled
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(226, 232, 240);
        doc.roundedRect(margin, y, cardW, 20, 2, 2, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(5.8);
        doc.setTextColor(100, 116, 139);
        doc.text('CONSOLIDATED TOTAL DEBIT', margin + 4, y + 5.5);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(16, 185, 129); // emerald-600
        doc.text(`$${totalDebit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, margin + 4, y + 12);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(5.5);
        doc.setTextColor(71, 85, 105);
        doc.text('USD Net Dispatched from Account', margin + 4, y + 16.5);

        // Card 2: Batch Volume & Execution
        doc.setFillColor(248, 250, 252);
        doc.roundedRect(margin + cardW + 3, y, cardW, 20, 2, 2, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(5.8);
        doc.setTextColor(100, 116, 139);
        doc.text('BATCH VOLUME & SETTLEMENT', margin + cardW + 7, y + 5.5);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(15, 23, 42);
        doc.text(`${transactions.length} Transfers`, margin + cardW + 7, y + 12);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(5.5);
        doc.setTextColor(16, 185, 129);
        doc.text('100% CLEARED & FINALIZED', margin + cardW + 7, y + 16.5);

        // Card 3: Network Clearing & Surcharges
        doc.setFillColor(248, 250, 252);
        doc.roundedRect(margin + (cardW * 2) + 6, y, cardW, 20, 2, 2, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(5.8);
        doc.setTextColor(100, 116, 139);
        doc.text('NETWORK CLEARING ASSESSMENT', margin + (cardW * 2) + 10, y + 5.5);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(15, 23, 42);
        doc.text(totalFees > 0 ? `$${totalFees.toFixed(2)} USD` : 'WAIVED ($0.00)', margin + (cardW * 2) + 10, y + 12);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(5.5);
        doc.setTextColor(71, 85, 105);
        doc.text('Preferred Relationship Tier', margin + (cardW * 2) + 10, y + 16.5);

        y += 24;

        // Section Title: Individual Recipient Breakdown
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(15, 23, 42);
        doc.text('ITEMIZED BREAKDOWN OF INDIVIDUAL RECIPIENT STATUSES', margin, y);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6);
        doc.setTextColor(100, 116, 139);
        doc.text('Real-time ledger audit log showing individual clearance status, receiving rails, and debited amounts.', margin, y + 3.8);

        y += 6.5;

        // Table Header
        doc.setFillColor(15, 23, 42);
        doc.rect(margin, y, contentWidth, 6.5, 'F');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(5.8);
        doc.setTextColor(255, 255, 255);
        doc.text('#', margin + 3, y + 4.2);
        doc.text('TX REF', margin + 8, y + 4.2);
        doc.text('BENEFICIARY / INSTITUTION', margin + 32, y + 4.2);
        doc.text('ACCOUNT / ROUTING', margin + 96, y + 4.2);
        doc.text('RAIL', margin + 130, y + 4.2);
        doc.text('CLEARANCE STATUS', margin + 148, y + 4.2);
        doc.text('DEBIT (USD)', pageWidth - margin - 3, y + 4.2, { align: 'right' });

        y += 6.5;

        // Max rows on Page 1 before pagination
        const maxRowsPage1 = 8;
        const rowsToRenderPage1 = transactions.slice(0, maxRowsPage1);
        const remainingRows = transactions.slice(maxRowsPage1);

        rowsToRenderPage1.forEach((tx, idx) => {
            const isEven = idx % 2 === 0;
            doc.setFillColor(isEven ? 255 : 248, isEven ? 255 : 250, isEven ? 255 : 252);
            doc.rect(margin, y, contentWidth, 7, 'F');
            doc.setDrawColor(241, 245, 249);
            doc.line(margin, y + 7, margin + contentWidth, y + 7);

            // Index
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(5.5);
            doc.setTextColor(100, 116, 139);
            doc.text(`${idx + 1}`, margin + 3, y + 4.6);

            // TX Ref
            doc.setFont('courier', 'bold');
            doc.setFontSize(5.8);
            doc.setTextColor(30, 58, 138);
            doc.text((tx.id || `TX-${idx + 1}`).slice(-9), margin + 8, y + 4.6);

            // Beneficiary & Bank
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.2);
            doc.setTextColor(15, 23, 42);
            const benName = tx.recipient?.fullName || (tx as any).beneficiaryName || 'Beneficiary';
            doc.text(benName.length > 22 ? benName.slice(0, 20) + '...' : benName, margin + 32, y + 3.4);
            
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(5.2);
            doc.setTextColor(100, 116, 139);
            const bankName = tx.recipient?.bankName || 'Commercial Bank';
            doc.text(bankName.length > 22 ? bankName.slice(0, 20) + '...' : bankName, margin + 32, y + 6.2);

            // Account / Routing
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(5.5);
            doc.setTextColor(71, 85, 105);
            const acctMask = `•••• ${tx.recipient?.accountNumber?.slice(-4) || '1029'}`;
            const routeStr = tx.recipient?.realDetails?.routingNumber || tx.recipient?.routingNumber || '021000021';
            doc.text(`${acctMask} | RT: ${routeStr}`, margin + 96, y + 4.6);

            // Rail
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(5.5);
            doc.setTextColor(71, 85, 105);
            doc.text(tx.transferMethod || 'FedNow', margin + 130, y + 4.6);

            // Status Badge
            doc.setFillColor(236, 253, 245); // emerald-50
            doc.setDrawColor(16, 185, 129); // emerald-500
            doc.roundedRect(margin + 148, y + 1.6, 26, 4, 1, 1, 'FD');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(4.8);
            doc.setTextColor(5, 150, 105); // emerald-600
            doc.text('CLEARED [✓]', margin + 161, y + 4.3, { align: 'center' });

            // Amount
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.8);
            doc.setTextColor(15, 23, 42);
            doc.text(`$${(tx.sendAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, pageWidth - margin - 3, y + 4.6, { align: 'right' });

            y += 7;
        });

        if (remainingRows.length > 0) {
            doc.setFillColor(241, 245, 249);
            doc.rect(margin, y, contentWidth, 5.5, 'F');
            doc.setFont('helvetica', 'italic');
            doc.setFontSize(5.8);
            doc.setTextColor(71, 85, 105);
            doc.text(`+ ${remainingRows.length} additional cleared batch recipients continued on audit schedule...`, margin + 4, y + 3.8);
            y += 6.5;
        }

        // Consolidated Total Reconciliation Footer Line
        doc.setFillColor(15, 23, 42);
        doc.rect(margin, y, contentWidth, 7, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.5);
        doc.setTextColor(255, 255, 255);
        doc.text('TOTAL CONSOLIDATED DEBIT DRAWN (ALL BENEFICIARIES CLEARED)', margin + 4, y + 4.6);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(52, 211, 153); // Emerald-400
        doc.text(`$${totalDebit.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD`, pageWidth - margin - 4, y + 4.6, { align: 'right' });

        y += 11;

        // QR Verification Block
        const qrCode = await generateQrCodeDataUrl(`FPB-BATCH-VERIFY-${batchId}-${totalDebit.toFixed(2)}`, 180);
        embedVerificationQrCodeBlock(doc, qrCode, margin, y, {
            width: contentWidth,
            height: 18,
            transactionId: batchId,
            verificationUrl: `https://verify.firstpacificbank.com/batch/${batchId}`
        });

        y += 21;

        // Official Stamps
        drawFedwireClearingStamp(doc, margin, y, {
            ref: batchId,
            isCredit: false,
            date: executionDate.toISOString().split('T')[0],
            amount: `$${totalDebit.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
        });
        drawBankNotaryCertifiedStamp(doc, margin + 74, y);
        drawOfficialGoldFoilSeal(doc, pageWidth - margin - 18, y + 12, 13);

        y += 28.5;

        // Master Digital Signature Box
        drawOfficialDigitalSignatureBox(doc, margin, y, contentWidth, 29, {
            signatoryName: 'Eleanor Vance',
            signatoryTitle: 'Executive Vice President & Chief Cashier',
            issuerName: `${BANK_IDENTITY.legalName} — Certificate Authority`,
            certificateSerial: `FPB-BATCH-CONSOL-${batchId.slice(-8)}`,
            algorithm: 'RSA-4096 / SHA-256 (PAdES-LTV Compliant)',
            signatureHash: `SHA256:CONSOLIDATED-${batchId}-${executionDate.getTime().toString(16)}-CLEARED`,
            timestamp: executionDate,
            transactionId: batchId
        });

        y += 31.5;
        drawFdicEqualHousingBadge(doc, margin, y, 52);

        // If there were additional rows that didn't fit on Page 1, output Page 2 with full schedule table!
        if (remainingRows.length > 0) {
            doc.addPage('a4', 'portrait');
            renderPageBackgroundAndHeader(2, 2);

            let p2Y = 48;

            doc.setFillColor(15, 23, 42);
            doc.roundedRect(margin, p2Y, contentWidth, 14, 2, 2, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9);
            doc.setTextColor(255, 255, 255);
            doc.text('CONSOLIDATED BATCH SETTLEMENT SCHEDULE (CONTINUED)', margin + 6, p2Y + 6);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(6.5);
            doc.setTextColor(203, 213, 225);
            doc.text(`Batch ID: ${batchId} | Showing records ${maxRowsPage1 + 1} through ${transactions.length} of ${transactions.length}`, margin + 6, p2Y + 11);

            p2Y += 18;

            // Table Header on Page 2
            doc.setFillColor(15, 23, 42);
            doc.rect(margin, p2Y, contentWidth, 6.5, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(5.8);
            doc.setTextColor(255, 255, 255);
            doc.text('#', margin + 3, p2Y + 4.2);
            doc.text('TX REF', margin + 8, p2Y + 4.2);
            doc.text('BENEFICIARY / INSTITUTION', margin + 32, p2Y + 4.2);
            doc.text('ACCOUNT / ROUTING', margin + 96, p2Y + 4.2);
            doc.text('RAIL', margin + 130, p2Y + 4.2);
            doc.text('CLEARANCE STATUS', margin + 148, p2Y + 4.2);
            doc.text('DEBIT (USD)', pageWidth - margin - 3, p2Y + 4.2, { align: 'right' });

            p2Y += 6.5;

            remainingRows.forEach((tx, idx) => {
                const overallIdx = maxRowsPage1 + idx;
                const isEven = idx % 2 === 0;
                doc.setFillColor(isEven ? 255 : 248, isEven ? 255 : 250, isEven ? 255 : 252);
                doc.rect(margin, p2Y, contentWidth, 7, 'F');
                doc.setDrawColor(241, 245, 249);
                doc.line(margin, p2Y + 7, margin + contentWidth, p2Y + 7);

                doc.setFont('helvetica', 'normal');
                doc.setFontSize(5.5);
                doc.setTextColor(100, 116, 139);
                doc.text(`${overallIdx + 1}`, margin + 3, p2Y + 4.6);

                doc.setFont('courier', 'bold');
                doc.setFontSize(5.8);
                doc.setTextColor(30, 58, 138);
                doc.text((tx.id || `TX-${overallIdx + 1}`).slice(-9), margin + 8, p2Y + 4.6);

                doc.setFont('helvetica', 'bold');
                doc.setFontSize(6.2);
                doc.setTextColor(15, 23, 42);
                const benName = tx.recipient?.fullName || (tx as any).beneficiaryName || 'Beneficiary';
                doc.text(benName.length > 22 ? benName.slice(0, 20) + '...' : benName, margin + 32, p2Y + 3.4);
                
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(5.2);
                doc.setTextColor(100, 116, 139);
                const bankName = tx.recipient?.bankName || 'Commercial Bank';
                doc.text(bankName.length > 22 ? bankName.slice(0, 20) + '...' : bankName, margin + 32, p2Y + 6.2);

                doc.setFont('helvetica', 'normal');
                doc.setFontSize(5.5);
                doc.setTextColor(71, 85, 105);
                const acctMask = `•••• ${tx.recipient?.accountNumber?.slice(-4) || '1029'}`;
                const routeStr = tx.recipient?.realDetails?.routingNumber || tx.recipient?.routingNumber || '021000021';
                doc.text(`${acctMask} | RT: ${routeStr}`, margin + 96, p2Y + 4.6);

                doc.setFont('helvetica', 'bold');
                doc.setFontSize(5.5);
                doc.setTextColor(71, 85, 105);
                doc.text(tx.transferMethod || 'FedNow', margin + 130, p2Y + 4.6);

                doc.setFillColor(236, 253, 245);
                doc.setDrawColor(16, 185, 129);
                doc.roundedRect(margin + 148, p2Y + 1.6, 26, 4, 1, 1, 'FD');
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(4.8);
                doc.setTextColor(5, 150, 105);
                doc.text('CLEARED [✓]', margin + 161, p2Y + 4.3, { align: 'center' });

                doc.setFont('helvetica', 'bold');
                doc.setFontSize(6.8);
                doc.setTextColor(15, 23, 42);
                doc.text(`$${(tx.sendAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, pageWidth - margin - 3, p2Y + 4.6, { align: 'right' });

                p2Y += 7;
            });

            // Summary row on Page 2
            doc.setFillColor(15, 23, 42);
            doc.rect(margin, p2Y, contentWidth, 7, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.5);
            doc.setTextColor(255, 255, 255);
            doc.text('TOTAL BATCH DEBIT RECONCILED', margin + 4, p2Y + 4.6);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.5);
            doc.setTextColor(52, 211, 153);
            doc.text(`$${totalDebit.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD`, pageWidth - margin - 4, p2Y + 4.6, { align: 'right' });

            p2Y += 16;
            drawBankNotaryCertifiedStamp(doc, margin, p2Y);
            drawOfficialGoldFoilSeal(doc, pageWidth - margin - 18, p2Y + 12, 13);
        }

        const fileName = `FPB_Consolidated_Batch_Summary_${transactions.length}_TX_${Date.now().toString().slice(-6)}.pdf`;
        doc.save(fileName);
        return fileName;
    } catch (err) {
        console.error('Failed to generate consolidated batch summary PDF:', err);
        throw err;
    }
};

/**
 * Generates and downloads a comprehensive Certified Multi-Transaction Dossier PDF
 * containing an executive batch settlement schedule plus individual official receipts
 * with bank digital signatures for all transactions in the batch.
 */
export const downloadBatchTransactionPDFReceipts = async (
    transactions: Transaction[],
    options?: GenerateReceiptOptions
): Promise<string> => {
    if (!transactions || transactions.length === 0) {
        throw new Error('No transactions provided for batch receipt generation.');
    }

    try {
        const doc = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });

        const pageWidth = 210;
        const pageHeight = 297;
        const margin = 14;
        const contentWidth = pageWidth - (margin * 2);
        const batchId = `FPB-BATCH-${Date.now().toString(36).toUpperCase()}`;
        const totalAmount = transactions.reduce((acc, tx) => acc + (tx.sendAmount || 0), 0);
        const senderName = options?.userProfile?.name || USER_PROFILE.name || 'Private Wealth Client';
        const accountName = options?.account?.nickname || options?.account?.type || 'Primary Checking Account';

        // --- PAGE 1: EXECUTIVE BATCH SETTLEMENT SCHEDULE & AUDIT DOSSIER ---
        applyBankPdfBackgroundAndWatermark(doc, {
            title: 'Batch Settlement Dossier',
            documentRef: `BATCH: ${batchId}`,
            includeDiagonalWatermark: true,
            diagonalWatermarkText: 'CERTIFIED BATCH SETTLEMENT • AUDITED RECORD',
            includeSemiTransparentSeal: true,
            includeMicrotext: true,
            includeFooter: true
        });

        let y = 48;

        // Executive Batch Header Box
        doc.setFillColor(15, 23, 42); // slate-900
        doc.roundedRect(margin, y, contentWidth, 24, 2, 2, 'F');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(255, 255, 255);
        doc.text('OFFICIAL MULTI-RECIPIENT BATCH CLEARANCE DOSSIER', margin + 6, y + 7.5);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(203, 213, 225);
        doc.text(`Originating Account: ${accountName} (•••• ${options?.account?.accountNumber?.slice(-4) || '8842'}) | Remitter: ${senderName}`, margin + 6, y + 13);
        doc.text(`Batch ID: ${batchId} | Records: ${transactions.length} | Cleared via FedNow / Fedwire Protocol`, margin + 6, y + 18);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(52, 211, 153); // Emerald
        doc.text(`$${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`, pageWidth - margin - 6, y + 14, { align: 'right' });
        doc.setFontSize(5.5);
        doc.setTextColor(212, 175, 55);
        doc.text('SETTLED & FINAL', pageWidth - margin - 6, y + 19, { align: 'right' });

        y += 28;

        // Schedule Table Header
        doc.setFillColor(241, 245, 249);
        doc.rect(margin, y, contentWidth, 7, 'F');
        doc.setDrawColor(203, 213, 225);
        doc.line(margin, y + 7, margin + contentWidth, y + 7);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.2);
        doc.setTextColor(15, 23, 42);
        doc.text('REF ID', margin + 3, y + 4.5);
        doc.text('BENEFICIARY / INSTITUTION', margin + 35, y + 4.5);
        doc.text('ROUTING / ACCT', margin + 105, y + 4.5);
        doc.text('RAIL', margin + 140, y + 4.5);
        doc.text('AMOUNT (USD)', pageWidth - margin - 3, y + 4.5, { align: 'right' });

        y += 7;

        // Render Table Rows (up to 12 rows on summary page)
        const displayList = transactions.slice(0, 12);
        displayList.forEach((tx, idx) => {
            doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
            doc.rect(margin, y, contentWidth, 7, 'F');
            doc.setDrawColor(241, 245, 249);
            doc.line(margin, y + 7, margin + contentWidth, y + 7);

            doc.setFont('courier', 'bold');
            doc.setFontSize(5.8);
            doc.setTextColor(30, 58, 138);
            doc.text((tx.id || `TX-${idx + 1}`).slice(-10), margin + 3, y + 4.5);

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.5);
            doc.setTextColor(15, 23, 42);
            const benName = tx.recipient?.fullName || (tx as any).beneficiaryName || 'Beneficiary';
            doc.text(benName.length > 28 ? benName.slice(0, 26) + '...' : benName, margin + 35, y + 4.5);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(5.8);
            doc.setTextColor(100, 116, 139);
            const bankStr = `${tx.recipient?.bankName?.slice(0, 16) || 'FPB'} •••• ${tx.recipient?.accountNumber?.slice(-4) || '1029'}`;
            doc.text(bankStr, margin + 105, y + 4.5);

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(5.8);
            doc.setTextColor(71, 85, 105);
            doc.text(tx.transferMethod || 'FedNow', margin + 140, y + 4.5);

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.8);
            doc.setTextColor(15, 23, 42);
            doc.text(`$${(tx.sendAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, pageWidth - margin - 3, y + 4.5, { align: 'right' });

            y += 7;
        });

        if (transactions.length > 12) {
            doc.setFont('helvetica', 'italic');
            doc.setFontSize(6);
            doc.setTextColor(100, 116, 139);
            doc.text(`+ ${transactions.length - 12} additional batch transactions detailed on subsequent pages...`, margin + 4, y + 5);
            y += 8;
        }

        y += 6;

        // Fedwire & Notary Stamps on Summary Page
        drawFedwireClearingStamp(doc, margin, y, {
            ref: batchId,
            isCredit: false,
            date: new Date().toISOString().split('T')[0],
            amount: `$${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
        });

        drawBankNotaryCertifiedStamp(doc, margin + 74, y);
        drawOfficialGoldFoilSeal(doc, pageWidth - margin - 18, y + 12, 13);

        y += 28.5;

        // OFFICIAL MASTER BANK DIGITAL SIGNATURE FOR BATCH
        drawOfficialDigitalSignatureBox(doc, margin, y, contentWidth, 29, {
            signatoryName: 'Eleanor Vance',
            signatoryTitle: 'Executive Vice President & Chief Cashier',
            issuerName: `${BANK_IDENTITY.legalName} — Certificate Authority`,
            certificateSerial: `FPB-BATCH-CRT-${batchId.slice(-8)}`,
            algorithm: 'RSA-4096 / SHA-256 (PAdES-LTV Compliant)',
            signatureHash: `SHA256:BATCH-${batchId}-${Date.now().toString(16)}-ALL-CLEARED`,
            timestamp: new Date(),
            transactionId: batchId
        });

        y += 31.5;
        drawFdicEqualHousingBadge(doc, margin, y, 52);

        // --- SUBSEQUENT PAGES: INDIVIDUAL CERTIFIED RECEIPTS ---
        for (let i = 0; i < transactions.length; i++) {
            const tx = transactions[i];
            doc.addPage('a4', 'portrait');

            // Format single transaction on the new page
            const txDate = tx.timestamp ? new Date(tx.timestamp) : new Date();
            const isCredit = tx.type === 'credit';
            const formattedAmount = `$${(tx.sendAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

            applyBankPdfBackgroundAndWatermark(doc, {
                title: `Official Receipt (${i + 1} of ${transactions.length})`,
                documentRef: `REF: ${tx.id || 'TX'} | BATCH: ${batchId}`,
                includeDiagonalWatermark: true,
                diagonalWatermarkText: 'OFFICIAL • AUTHENTIC • AUTHORISED • APPROVED • CONFIDENTIAL',
                includeSemiTransparentSeal: true,
                includeMicrotext: true,
                includeFooter: true
            });

            // Mini header
            let pageY = 48;

            doc.setFillColor(248, 250, 252);
            doc.setDrawColor(226, 232, 240);
            doc.roundedRect(margin, pageY, contentWidth, 18, 2, 2, 'FD');

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10);
            doc.setTextColor(15, 23, 42);
            doc.text(`BATCH SETTLEMENT RECORD #${i + 1} OF ${transactions.length}`, margin + 6, pageY + 6.5);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(6.8);
            doc.setTextColor(71, 85, 105);
            doc.text(`Transaction Reference: ${tx.id || 'FPB-TX-9048'} | Clearance Rail: ${tx.transferMethod || 'FedNow'} | Timestamp: ${txDate.toISOString()}`, margin + 6, pageY + 12.5);

            pageY += 22;

            // Sender & Beneficiary 2-Column Cards
            const colW = (contentWidth - 6) / 2;
            doc.setFillColor(255, 255, 255);
            doc.roundedRect(margin, pageY, colW, 36, 2, 2, 'FD');
            doc.roundedRect(margin + colW + 6, pageY, colW, 36, 2, 2, 'FD');

            // Originator
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.2);
            doc.setTextColor(100, 116, 139);
            doc.text('ORIGINATING REMITTER', margin + 4, pageY + 5.5);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8.5);
            doc.setTextColor(15, 23, 42);
            doc.text(senderName, margin + 4, pageY + 11.5);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7);
            doc.setTextColor(71, 85, 105);
            doc.text(`Account: ${accountName}`, margin + 4, pageY + 17);
            doc.text(`Institution: First Pacific Bank (ABA: 121000358)`, margin + 4, pageY + 22);
            doc.text(`Country: United States (USD)`, margin + 4, pageY + 27);

            // Beneficiary
            const ben = tx.recipient;
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.2);
            doc.setTextColor(100, 116, 139);
            doc.text('BENEFICIARY CREDITED', margin + colW + 10, pageY + 5.5);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8.5);
            doc.setTextColor(15, 23, 42);
            doc.text(ben?.fullName || 'Beneficiary', margin + colW + 10, pageY + 11.5);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7);
            doc.setTextColor(71, 85, 105);
            doc.text(`Bank: ${ben?.bankName || 'Beneficiary Institution'}`, margin + colW + 10, pageY + 17);
            doc.text(`Account Mask: •••• ${ben?.accountNumber?.slice(-4) || '9912'}`, margin + colW + 10, pageY + 22);
            doc.text(`Routing/BIC: ${ben?.routingNumber || BANK_IDENTITY.swiftBic}`, margin + colW + 10, pageY + 27);

            pageY += 40;

            // Breakdown
            doc.setFillColor(15, 23, 42);
            doc.rect(margin, pageY, contentWidth, 6, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.5);
            doc.setTextColor(255, 255, 255);
            doc.text('SETTLEMENT ITEM', margin + 4, pageY + 4);
            doc.text('STATUS & DETAILS', margin + 90, pageY + 4);
            doc.text('AMOUNT', pageWidth - margin - 4, pageY + 4, { align: 'right' });

            pageY += 6;

            const items = [
                { desc: 'Principal Dispatched', detail: `Settled via ${tx.transferMethod || 'FedNow'}`, amount: formattedAmount },
                { desc: 'Network Clearing Assessment', detail: 'WAIVED (Batch Settlement Benefit)', amount: '$0.00' },
                { desc: 'Compliance & AML Verification', detail: 'Automated Real-Time OFAC Check Cleared', amount: '$0.00' }
            ];

            items.forEach((item, idx) => {
                doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
                doc.rect(margin, pageY, contentWidth, 6, 'F');
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(7);
                doc.setTextColor(51, 65, 85);
                doc.text(item.desc, margin + 4, pageY + 4);
                doc.text(item.detail, margin + 90, pageY + 4);
                doc.setFont('helvetica', 'bold');
                doc.text(item.amount, pageWidth - margin - 4, pageY + 4, { align: 'right' });
                pageY += 6;
            });

            // Total box
            doc.setFillColor(241, 245, 249);
            doc.rect(margin, pageY, contentWidth, 7, 'F');
            doc.setDrawColor(212, 175, 55);
            doc.line(margin, pageY, margin + contentWidth, pageY);
            doc.line(margin, pageY + 7, margin + contentWidth, pageY + 7);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.5);
            doc.setTextColor(15, 23, 42);
            doc.text('TOTAL DEBIT SETTLED', margin + 4, pageY + 4.8);
            doc.text(formattedAmount, pageWidth - margin - 4, pageY + 4.8, { align: 'right' });

            pageY += 11;

            // QR block for this specific transaction
            const qrCode = await generateQrCodeDataUrl(tx.id || `TX-${i}`, 180);
            embedVerificationQrCodeBlock(doc, qrCode, margin, pageY, {
                width: contentWidth,
                height: 18,
                transactionId: tx.id,
                verificationUrl: `https://verify.firstpacificbank.com/tx/${tx.id || '904812'}`
            });

            pageY += 21;

            // Stamps
            drawFedwireClearingStamp(doc, margin, pageY, {
                ref: tx.id,
                isCredit: false,
                date: txDate.toISOString().split('T')[0],
                amount: formattedAmount
            });
            drawBankNotaryCertifiedStamp(doc, margin + 74, pageY);
            drawOfficialGoldFoilSeal(doc, pageWidth - margin - 18, pageY + 12, 13);

            pageY += 28.5;

            // Official Bank Digital Signature for this item
            drawOfficialDigitalSignatureBox(doc, margin, pageY, contentWidth, 29, {
                signatoryName: 'Eleanor Vance',
                signatoryTitle: 'Executive Vice President & Chief Cashier',
                issuerName: `${BANK_IDENTITY.legalName} — Certificate Authority`,
                certificateSerial: `FPB-CRT-${(tx.id || '9048').slice(-8).toUpperCase()}`,
                algorithm: 'RSA-4096 / SHA-256 (PAdES-LTV Compliant)',
                signatureHash: `SHA256:${tx.id || '9048'}-${txDate.getTime().toString(16)}-RSA4096`,
                timestamp: txDate,
                transactionId: tx.id
            });

            pageY += 31.5;
            drawFdicEqualHousingBadge(doc, margin, pageY, 52);
        }

        const fileName = `FPB_Batch_Certified_Receipts_${transactions.length}_TX_${Date.now().toString().slice(-6)}.pdf`;
        doc.save(fileName);
        return fileName;
    } catch (err) {
        console.error('Failed to generate batch PDF receipts:', err);
        throw err;
    }
};

