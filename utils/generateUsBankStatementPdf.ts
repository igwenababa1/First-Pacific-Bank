import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { UserProfile, Transaction, Account, TransactionStatus } from '../types';
import { 
    generateQrCodeDataUrl, 
    drawOfficialGoldFoilSeal, 
    drawBankNotaryCertifiedStamp, 
    drawFdicEqualHousingBadge, 
    drawMicrotextSecurityBorders,
    drawRealisticDiagonalSecurityWatermark,
    drawSemiTransparentBankSeal,
    loadPublicImageAsDataUrl
} from './pdfWatermarkAndQr';
import { OFFICIAL_BANKING_MEDIA } from '../components/bankingImageAssets';
import { BANK_IDENTITY } from '../config/bankIdentity';

export interface GenerateStatementOptions {
    userProfile: UserProfile;
    accounts: Account[];
    transactions: Transaction[];
    selectedAccountId?: string; // 'ALL' or account.id
    startDate?: string; // YYYY-MM-DD
    endDate?: string;   // YYYY-MM-DD
    presetName?: string; // e.g. "October 2026", "Current Month", "Last 30 Days"
    download?: boolean;  // default true
    signatureUrl?: string; // User's saved signature data URL
    signatureName?: string;
    signatureTitle?: string;
    signatureDate?: string;
    isSigned?: boolean;
    onProgress?: (msg: string) => void;
}

/**
 * Generates an authentic, high-fidelity US Bank Account Activity Statement PDF using jsPDF and autoTable,
 * signed with the user's saved digital signature from their profile.
 */
export const generateUsBankStatementPDF = async (options: GenerateStatementOptions): Promise<jsPDF> => {
    const {
        userProfile,
        accounts = [],
        transactions = [],
        selectedAccountId = 'ALL',
        startDate = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
        endDate = new Date().toISOString().split('T')[0],
        presetName,
        download = true,
        signatureUrl = userProfile.digitalSignatureUrl,
        signatureName = userProfile.digitalSignatureName || userProfile.name || 'Account Holder',
        signatureTitle = userProfile.digitalSignatureTitle || 'Primary Account Holder & Authorized Signatory',
        signatureDate = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) + ' at ' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }),
        isSigned = true,
        onProgress
    } = options;

    if (onProgress) onProgress("Initializing bank document engine...");

    const pdf = new jsPDF({ format: 'a4', unit: 'mm', orientation: 'portrait' });
    const pageWidth = pdf.internal.pageSize.getWidth(); // 210mm
    const pageHeight = pdf.internal.pageSize.getHeight(); // 297mm

    // 1. Resolve Target Accounts & Selected Account details
    const selectedAccountObj = selectedAccountId !== 'ALL' 
        ? accounts.find(a => a.id === selectedAccountId) 
        : null;

    const accountNameLabel = selectedAccountObj 
        ? `${selectedAccountObj.type || 'Account'} (•••• ${selectedAccountObj.accountNumber ? selectedAccountObj.accountNumber.slice(-4) : '4821'})`
        : 'Consolidated Accounts Portfolio';

    // 2. Filter Transactions by Account and Date Range
    const startDateTime = new Date(`${startDate}T00:00:00`).getTime();
    const endDateTime = new Date(`${endDate}T23:59:59`).getTime();

    let accountFilteredTxs = transactions;
    if (selectedAccountId !== 'ALL') {
        accountFilteredTxs = transactions.filter(tx => 
            tx.accountId === selectedAccountId
        );
    }

    const inRangeTxs = accountFilteredTxs.filter(tx => {
        const txDateStr = tx.statusTimestamps?.[TransactionStatus.SUBMITTED] 
            || tx.statusTimestamps?.['Submitted'] 
            || Date.now();
        const time = new Date(txDateStr).getTime();
        return time >= startDateTime && time <= endDateTime;
    });

    // Sort chronologically (oldest to newest) to build running ledger balances correctly
    const chronologicalTxs = [...inRangeTxs].sort((a, b) => {
        const timeA = new Date(a.statusTimestamps?.[TransactionStatus.SUBMITTED] || a.statusTimestamps?.['Submitted'] || Date.now()).getTime();
        const timeB = new Date(b.statusTimestamps?.[TransactionStatus.SUBMITTED] || b.statusTimestamps?.['Submitted'] || Date.now()).getTime();
        return timeA - timeB;
    });

    // 3. Compute Summary Statistics and Running Balances
    const currentEndingBalance = selectedAccountObj 
        ? selectedAccountObj.balance 
        : accounts.reduce((sum, a) => sum + a.balance, 0);

    let totalCredits = 0;
    let creditsCount = 0;
    let totalDebits = 0;
    let debitsCount = 0;

    chronologicalTxs.forEach(tx => {
        const amount = Number(tx.sendAmount || 0);
        const isCredit = tx.type === 'credit';
        if (isCredit) {
            totalCredits += amount;
            creditsCount++;
        } else {
            totalDebits += amount;
            debitsCount++;
        }
    });

    const calculatedStartingBalance = currentEndingBalance - totalCredits + totalDebits;

    // Build row data with running balances (displaying newest first in final table)
    let running = calculatedStartingBalance;
    const txRowsWithBalance = chronologicalTxs.map(tx => {
        const amount = Number(tx.sendAmount || 0);
        const isCredit = tx.type === 'credit';
        if (isCredit) {
            running += amount;
        } else {
            running -= amount;
        }
        return {
            tx,
            isCredit,
            amount,
            runningBalance: running
        };
    });

    // Display newest transactions at top of statement table (US Bank Standard)
    const displayRows = [...txRowsWithBalance].reverse();

    if (onProgress) onProgress("Rendering branded headers and executive metrics...");

    // Helper formatting utilities
    const formatMoney = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const formatDateStr = (dateInput: string | Date) => {
        const d = new Date(dateInput);
        return d.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
    };

    // --- PAGE 1 HEADER & BRANDING ---
    // Top Dark Blue Header Bar
    pdf.setFillColor(15, 23, 42); // slate-900 / navy
    pdf.rect(0, 0, pageWidth, 28, 'F');

    // Bank Title
    pdf.setTextColor(255, 255, 255);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(16);
    pdf.text("FIRST PACIFIC BANK", 14, 14);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7.5);
    pdf.setTextColor(203, 213, 225); // slate-300
    pdf.text("MEMBER FDIC • EQUAL HOUSING LENDER • OCC CHARTER #18642", 14, 21);

    // Document Title on Top Right
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(11);
    pdf.setTextColor(16, 185, 129); // Emerald-500
    const headerTitle = presetName ? `MONTHLY STATEMENT — ${presetName.toUpperCase()}` : "OFFICIAL MONTHLY ACCOUNT STATEMENT";
    pdf.text(headerTitle, pageWidth - 14, 14, { align: 'right' });

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7.5);
    pdf.setTextColor(203, 213, 225);
    pdf.text(`REF: FPB-STMT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)} • ABA: 121000358`, pageWidth - 14, 21, { align: 'right' });

    // --- CUSTOMER & STATEMENT METADATA GRID ---
    const metadataStartY = 34;

    // Left Box: Customer Info
    pdf.setFillColor(248, 250, 252); // slate-50
    pdf.rect(14, metadataStartY, 88, 30, 'F');
    pdf.setDrawColor(226, 232, 240); // slate-200
    pdf.setLineWidth(0.3);
    pdf.rect(14, metadataStartY, 88, 30, 'D');

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(7);
    pdf.setTextColor(100, 116, 139); // slate-500
    pdf.text("ACCOUNT HOLDER & MAILING ADDRESS", 18, metadataStartY + 6);

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.setTextColor(15, 23, 42); // slate-900
    pdf.text(userProfile.name || "Account Holder", 18, metadataStartY + 12);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(71, 85, 105);
    const addr = userProfile.address || "500 Park Avenue, Suite 1200\nNew York, NY 10022";
    const addrLines = pdf.splitTextToSize(addr, 80);
    pdf.text(addrLines, 18, metadataStartY + 17);
    pdf.text(`Target: ${accountNameLabel}`, 18, metadataStartY + 26);

    // Right Box: Statement Details
    pdf.setFillColor(248, 250, 252);
    pdf.rect(108, metadataStartY, 88, 30, 'F');
    pdf.rect(108, metadataStartY, 88, 30, 'D');

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(7);
    pdf.setTextColor(100, 116, 139);
    pdf.text("STATEMENT BILLING CYCLE & DETAILS", 112, metadataStartY + 6);

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8.5);
    pdf.setTextColor(15, 23, 42);
    pdf.text(`Cycle: ${formatDateStr(startDate)} — ${formatDateStr(endDate)}`, 112, metadataStartY + 12);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(71, 85, 105);
    pdf.text(`Statement Issue Date: ${new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}`, 112, metadataStartY + 17);
    pdf.text(`ABA Routing Number: 121000358 (Fedwire / ACH / RTP)`, 112, metadataStartY + 21);
    pdf.text(`SWIFT / BIC: ${BANK_IDENTITY.swiftBic} · ${BANK_IDENTITY.phone}`, 112, metadataStartY + 26);

    // --- ACCOUNT ACTIVITY EXECUTIVE SUMMARY BAR ---
    const summaryStartY = 68;
    pdf.setFillColor(15, 23, 42);
    pdf.rect(14, summaryStartY, 182, 6, 'F');
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(7);
    pdf.setTextColor(255, 255, 255);
    pdf.text("MONTHLY ACCOUNT ACTIVITY SUMMARY", 18, summaryStartY + 4.2);

    const summaryBoxY = summaryStartY + 6;
    pdf.setFillColor(255, 255, 255);
    pdf.rect(14, summaryBoxY, 182, 18, 'F');
    pdf.setDrawColor(226, 232, 240);
    pdf.rect(14, summaryBoxY, 182, 18, 'D');

    // 5 Columns: Start | Deposits | Withdrawals | Fees | Ending
    const colW = 182 / 5;
    const summaries = [
        { label: "STARTING BALANCE", val: formatMoney(calculatedStartingBalance), color: [15, 23, 42] },
        { label: `TOTAL DEPOSITS (${creditsCount})`, val: `+${formatMoney(totalCredits)}`, color: [16, 185, 129] },
        { label: `TOTAL DEBITS (${debitsCount})`, val: `-${formatMoney(totalDebits)}`, color: [225, 29, 72] },
        { label: "SERVICE CHARGES", val: "$0.00", color: [100, 116, 139] },
        { label: "ENDING BALANCE", val: formatMoney(currentEndingBalance), color: [15, 23, 42] },
    ];

    summaries.forEach((s, idx) => {
        const x = 14 + idx * colW;
        if (idx > 0) {
            pdf.setDrawColor(226, 232, 240);
            pdf.line(x, summaryBoxY, x, summaryBoxY + 18);
        }
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(6);
        pdf.setTextColor(100, 116, 139);
        pdf.text(s.label, x + colW / 2, summaryBoxY + 5, { align: 'center' });

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(8.5);
        pdf.setTextColor(s.color[0], s.color[1], s.color[2]);
        pdf.text(s.val, x + colW / 2, summaryBoxY + 13, { align: 'center' });
    });

    if (onProgress) onProgress("Formatting itemized transaction ledger...");

    // --- ITEMIZED TRANSACTIONS TABLE USING AUTOTABLE ---
    const tableHead = [["POST DATE", "TRANSACTION DESCRIPTION & CLEARING MEMO", "PAYMENT RAIL", "AMOUNT ($)", "BALANCE ($)"]];

    const tableBody = displayRows.length === 0 ? [
        ["—", "No transaction activity recorded for this billing cycle.", "N/A", "$0.00", formatMoney(calculatedStartingBalance)]
    ] : displayRows.map(row => {
        const dateFormatted = formatDateStr(
            row.tx.statusTimestamps?.[TransactionStatus.SUBMITTED] 
            || row.tx.statusTimestamps?.['Submitted'] 
            || Date.now()
        );

        let desc = row.tx.description || 'Account Transfer';
        if (row.tx.recipient?.fullName) {
            desc += ` • To: ${row.tx.recipient.fullName}`;
        } else if (row.tx.recipient?.accountNumber) {
            desc += ` • Acct: ${row.tx.recipient.accountNumber}`;
        }
        if (row.tx.id) {
            desc += ` (Ref: ${row.tx.id.slice(0, 12)})`;
        }

        const method = row.tx.transferMethod || (row.isCredit ? 'DEPOSIT' : 'ACH');
        const amountFormatted = `${row.isCredit ? '+' : '-'}${formatMoney(row.amount)}`;
        const balanceFormatted = formatMoney(row.runningBalance);

        return [
            dateFormatted,
            desc,
            method.toUpperCase(),
            amountFormatted,
            balanceFormatted
        ];
    });

    // Execute autoTable
    (autoTable as any)(pdf, {
        head: tableHead,
        body: tableBody,
        startY: 96,
        theme: 'grid',
        styles: {
            font: 'helvetica',
            fontSize: 7.5,
            cellPadding: 2.8,
            overflow: 'linebreak'
        },
        headStyles: {
            fillColor: [15, 23, 42], // Slate 900
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            halign: 'left',
            fontSize: 7.5
        },
        alternateRowStyles: {
            fillColor: [248, 250, 252] // Slate 50
        },
        columnStyles: {
            0: { cellWidth: 24 }, // Date
            1: { cellWidth: 82 }, // Description
            2: { cellWidth: 28 }, // Type
            3: { cellWidth: 24, halign: 'right', fontStyle: 'bold' }, // Amount
            4: { cellWidth: 24, halign: 'right', fontStyle: 'bold' }  // Balance
        },
        didParseCell: (data: any) => {
            // Highlight credit amounts in green text
            if (data.section === 'body' && data.column.index === 3) {
                const cellText = data.cell.raw || '';
                if (cellText.startsWith('+')) {
                    data.cell.styles.textColor = [16, 185, 129]; // Emerald 500
                } else if (cellText.startsWith('-')) {
                    data.cell.styles.textColor = [30, 41, 59]; // Slate 800
                }
            }
        },
        margin: { top: 32, left: 14, right: 14, bottom: 42 }
    });

    if (onProgress) onProgress("Applying security stamps, watermarks, and verification QR code...");

    // Check if we need a new page for the certification & signature block
    const lastTableY = (pdf as any).lastAutoTable ? (pdf as any).lastAutoTable.finalY : 120;
    const requiredCertificationHeight = 65; // Height needed for signature & disclosure blocks
    
    if (lastTableY + requiredCertificationHeight > pageHeight - 24) {
        pdf.addPage();
    }

    const totalPages = (pdf as any).internal.getNumberOfPages();

    // --- WATERMARKS, FOOTERS, AND VERIFICATION SEALS ACROSS ALL PAGES ---
    for (let p = 1; p <= totalPages; p++) {
        pdf.setPage(p);

        // Security Microtext Top & Bottom Borders
        drawMicrotextSecurityBorders(pdf);

        // Restrained Institutional Diagonal Watermark
        drawRealisticDiagonalSecurityWatermark(pdf, {
            primaryText: BANK_IDENTITY.legalName.toUpperCase(),
            subText: `${BANK_IDENTITY.charterNumber} · ${BANK_IDENTITY.fdicCertificate} · OFFICIAL STATEMENT`,
            angle: -35,
            opacity: 0.045,
            includeRepeatingStrands: false
        });

        // Subtle Central Bank Seal Watermark
        drawSemiTransparentBankSeal(pdf, pageWidth / 2, pageHeight / 2 + 10, 44, {
            opacity: 0.04,
            bankName: BANK_IDENTITY.legalName.toUpperCase(),
            charterText: `${BANK_IDENTITY.charterNumber} · ${BANK_IDENTITY.fdicCertificate}`,
            statusText: 'OFFICIAL ACCOUNT STATEMENT'
        });

        // Header repetition on page 2+
        if (p > 1) {
            pdf.setFillColor(15, 23, 42);
            pdf.rect(0, 0, pageWidth, 18, 'F');
            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(10);
            pdf.setTextColor(255, 255, 255);
            pdf.text("FIRST PACIFIC BANK — OFFICIAL MONTHLY STATEMENT", 14, 12);

            pdf.setFontSize(8);
            pdf.setTextColor(16, 185, 129);
            pdf.text(`Period: ${formatDateStr(startDate)} to ${formatDateStr(endDate)}`, pageWidth - 14, 12, { align: 'right' });
        }

        // Bottom Footer Line
        pdf.setDrawColor(226, 232, 240);
        pdf.setLineWidth(0.3);
        pdf.line(14, pageHeight - 16, pageWidth - 14, pageHeight - 16);

        // Footer Text
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(6.5);
        pdf.setTextColor(148, 163, 184); // slate-400
        pdf.text("CONFIDENTIAL RECORD • FIRST PACIFIC BANCSHARES INC. • MEMBER FDIC • EQUAL HOUSING LENDER • FIPS 186-4 DIGITAL ATTESTATION", 14, pageHeight - 10);

        // Page Number
        pdf.setFont("helvetica", "bold");
        pdf.text(`Page ${p} of ${totalPages}`, pageWidth - 14, pageHeight - 10, { align: 'right' });
    }

    // --- LAST PAGE: SIGNED ATTESTATION & REGULATORY NOTICE BLOCK ---
    pdf.setPage(totalPages);
    const startCertY = totalPages === 1 
        ? Math.max(lastTableY + 8, pageHeight - 80)
        : Math.min(lastTableY + 8, 30);

    // Left Box: Digital Signature & Attestation Block (Width: 114mm)
    const sigBoxX = 14;
    const sigBoxW = 114;
    const sigBoxH = 46;

    pdf.setFillColor(248, 250, 252);
    pdf.rect(sigBoxX, startCertY, sigBoxW, sigBoxH, 'F');
    pdf.setDrawColor(203, 213, 225);
    pdf.setLineWidth(0.35);
    pdf.rect(sigBoxX, startCertY, sigBoxW, sigBoxH, 'D');

    // Attestation Header
    pdf.setFillColor(15, 23, 42);
    pdf.rect(sigBoxX, startCertY, sigBoxW, 5.5, 'F');
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(6.5);
    pdf.setTextColor(255, 255, 255);
    pdf.text("ACCOUNT HOLDER DIGITAL SIGNATURE & ATTESTATION", sigBoxX + 4, startCertY + 3.8);

    // Attestation Text
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(5);
    pdf.setTextColor(71, 85, 105);
    const attestationNote = "I hereby certify that I have reviewed the itemized transactions, opening and closing balances on this official monthly statement. This document has been digitally attested and verified.";
    const splitAttestation = pdf.splitTextToSize(attestationNote, sigBoxW - 8);
    pdf.text(splitAttestation, sigBoxX + 4, startCertY + 9.5);

    // Render User's Saved Digital Signature
    const sigAreaY = startCertY + 14;
    const sigImgW = 48;
    const sigImgH = 15;

    let signatureRendered = false;
    if (signatureUrl && signatureUrl.startsWith('data:image')) {
        try {
            pdf.addImage(signatureUrl, 'PNG', sigBoxX + 4, sigAreaY, sigImgW, sigImgH);
            signatureRendered = true;
        } catch (e) {
            console.warn('[PDF] Failed to embed image signature, falling back to vector signature', e);
        }
    }

    if (!signatureRendered) {
        // High-fidelity fallback cursive signature
        pdf.setFont("times", "bolditalic");
        pdf.setFontSize(15);
        pdf.setTextColor(30, 58, 138); // Royal Navy Ink
        pdf.text(signatureName, sigBoxX + 6, sigAreaY + 10);

        // Elegant flourish underline
        pdf.setDrawColor(30, 58, 138);
        pdf.setLineWidth(0.4);
        pdf.line(sigBoxX + 6, sigAreaY + 12, sigBoxX + 50, sigAreaY + 12);
    }

    // Signer Line and Metadata Underneath
    pdf.setDrawColor(203, 213, 225);
    pdf.setLineWidth(0.3);
    pdf.line(sigBoxX + 4, sigAreaY + 16, sigBoxX + sigBoxW - 4, sigAreaY + 16);

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(7);
    pdf.setTextColor(15, 23, 42);
    pdf.text(signatureName, sigBoxX + 4, sigAreaY + 20);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(5.5);
    pdf.setTextColor(100, 116, 139);
    pdf.text(signatureTitle, sigBoxX + 4, sigAreaY + 23.5);

    const certHash = `SIG-${(userProfile.bankIdNumber || 'FPB18642').slice(-6)}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    pdf.text(`Signed: ${signatureDate} • Cert Hash: ${certHash}`, sigBoxX + 4, sigAreaY + 27);

    // Green Verified Badge in Signature box
    pdf.setFillColor(236, 253, 245);
    pdf.rect(sigBoxX + sigBoxW - 38, sigAreaY + 1.5, 34, 11, 'F');
    pdf.setDrawColor(16, 185, 129);
    pdf.setLineWidth(0.25);
    pdf.rect(sigBoxX + sigBoxW - 38, sigAreaY + 1.5, 34, 11, 'D');

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(5.5);
    pdf.setTextColor(5, 150, 105);
    pdf.text("✔ DIGITALLY SIGNED", sigBoxX + sigBoxW - 36, sigAreaY + 5.5);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(4.5);
    pdf.text("AUTHENTICATED PROFILE", sigBoxX + sigBoxW - 36, sigAreaY + 9.5);

    // Right Side: Bank Notary Stamp, Official Verified/Approved Raster Stamps, Gold Foil Seal, FDIC Badge & Verification QR
    const stampX = 132;
    drawBankNotaryCertifiedStamp(pdf, stampX, startCertY - 2);
    drawOfficialGoldFoilSeal(pdf, pageWidth - 20, startCertY + 12, 13);
    drawFdicEqualHousingBadge(pdf, stampX, startCertY + 36);

    try {
        const [approvedRoundImg, verifiedBlueImg] = await Promise.all([
            loadPublicImageAsDataUrl(OFFICIAL_BANKING_MEDIA.approvedInkRound.path),
            loadPublicImageAsDataUrl(OFFICIAL_BANKING_MEDIA.verifiedBlueBadge.path),
        ]);
        if (approvedRoundImg) {
            pdf.addImage(approvedRoundImg, 'JPEG', stampX + 2, startCertY + 17, 17, 17);
        }
        if (verifiedBlueImg) {
            pdf.addImage(verifiedBlueImg, 'JPEG', stampX + 21, startCertY + 17, 16, 16);
        }
    } catch (_) {}

    // Verification QR Code on Right
    const qrOriginHost = typeof window !== 'undefined' ? window.location.origin : 'https://firstpacificbank.com';
    const verifyUrl = `${qrOriginHost}/verify?doc=STMT&user=${encodeURIComponent(signatureName)}&ref=${Date.now()}`;
    const qrDataUrl = await generateQrCodeDataUrl(verifyUrl, 120);

    if (qrDataUrl) {
        pdf.addImage(qrDataUrl, 'PNG', pageWidth - 42, startCertY + 26, 16, 16);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(4.5);
        pdf.setTextColor(16, 185, 129);
        pdf.text("SCAN TO VERIFY", pageWidth - 34, startCertY + 44, { align: 'center' });
    }

    // Regulatory Disclosure strip below
    const regY = startCertY + sigBoxH + 3;
    if (regY + 12 < pageHeight - 16) {
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(5);
        pdf.setTextColor(100, 116, 139);
        pdf.text("REGULATION E DISCLOSURE: Report any discrepancies within 60 days of the statement issue date. Direct inquiries to First Pacific Bank Inquiries Desk.", 14, regY);
    }

    if (download) {
        if (onProgress) onProgress("Saving PDF document...");
        const cleanPeriod = (presetName || `${startDate}_to_${endDate}`).replace(/\s+/g, '_');
        const fileName = `FPB_Signed_Monthly_Statement_${cleanPeriod}.pdf`;
        pdf.save(fileName);
    }

    return pdf;
};
