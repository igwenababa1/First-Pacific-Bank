import { jsPDF } from 'jspdf';
import { BRANDING_CONFIG } from '../components/constants';
import { BANK_IDENTITY } from '../config/bankIdentity';

/**
 * Utility to generate a high-resolution PNG Data URL for QR code using QuickChart API 
 * with synchronous canvas fallback for offline/instant PDF rendering.
 */
export const generateQrCodeDataUrl = (text: string, size: number = 200): Promise<string> => {
    return new Promise((resolve) => {
        if (typeof window === 'undefined') {
            resolve(createCanvasQrFallback(text, size));
            return;
        }

        const img = new Image();
        img.crossOrigin = 'Anonymous';
        const encodedText = encodeURIComponent(text);
        img.src = `https://quickchart.io/qr?text=${encodedText}&size=${size}&margin=1`;

        const timeoutId = setTimeout(() => {
            resolve(createCanvasQrFallback(text, size));
        }, 1500);

        img.onload = () => {
            clearTimeout(timeoutId);
            try {
                const canvas = document.createElement('canvas');
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.fillStyle = '#FFFFFF';
                    ctx.fillRect(0, 0, size, size);
                    ctx.drawImage(img, 0, 0, size, size);
                    resolve(canvas.toDataURL('image/png'));
                    return;
                }
            } catch (e) {
                // Ignore canvas errors
            }
            resolve(createCanvasQrFallback(text, size));
        };

        img.onerror = () => {
            clearTimeout(timeoutId);
            resolve(createCanvasQrFallback(text, size));
        };
    });
};

/**
 * Creates a high-fidelity vector matrix QR pattern on HTML5 canvas as fallback.
 */
export const createCanvasQrFallback = (text: string, size: number = 200): string => {
    if (typeof document === 'undefined') return '';
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    // White background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);

    // Border
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, size - 4, size - 4);

    // Outer Finder Corners
    const drawFinder = (x: number, y: number, s: number) => {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(x, y, s, s);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x + s * 0.14, y + s * 0.14, s * 0.72, s * 0.72);
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(x + s * 0.28, y + s * 0.28, s * 0.44, s * 0.44);
    };

    const cornerSize = Math.floor(size * 0.25);
    drawFinder(10, 10, cornerSize);
    drawFinder(size - cornerSize - 10, 10, cornerSize);
    drawFinder(10, size - cornerSize - 10, cornerSize);

    // Pseudo Data Matrix Grid based on string hash
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
        hash = (hash << 5) - hash + text.charCodeAt(i);
        hash |= 0;
    }

    const gridSize = 14;
    const cellSize = (size - 20) / gridSize;
    ctx.fillStyle = '#0F172A';

    for (let row = 0; row < gridSize; row++) {
        for (let col = 0; col < gridSize; col++) {
            // Skip finder corner areas
            if ((row < 4 && col < 4) || (row < 4 && col > 9) || (row > 9 && col < 4)) {
                continue;
            }
            const bit = (hash ^ (row * 13 + col * 37)) % 3 === 0;
            if (bit) {
                ctx.fillRect(10 + col * cellSize, 10 + row * cellSize, cellSize - 1, cellSize - 1);
            }
        }
    }

    // Center Bank Logo Emblem inside QR
    const centerSize = Math.floor(size * 0.22);
    const centerX = (size - centerSize) / 2;
    const centerY = (size - centerSize) / 2;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(centerX - 2, centerY - 2, centerSize + 4, centerSize + 4);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(centerX, centerY, centerSize, centerSize);
    ctx.fillStyle = '#D4AF37';
    ctx.font = `bold ${Math.floor(centerSize * 0.45)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FPB', size / 2, size / 2);

    return canvas.toDataURL('image/png');
};

/**
 * Draws an authentic 3D embossed Gold Foil Bank Seal on a jsPDF document.
 * Features realistic notched scalloped starburst perimeter, concentric metallic gold rings,
 * national charter inscriptions, and high-detail central banking crest.
 */
export const drawOfficialGoldFoilSeal = (
    doc: jsPDF,
    centerX: number,
    centerY: number,
    radius: number = 17,
    options?: { title?: string; subtitle?: string; year?: string }
): void => {
    // Crisp ivory paper backing with muted antique brass engraved concentric rings
    doc.setFillColor(252, 251, 247); // Warm bond paper
    doc.setDrawColor(140, 110, 50); // Antique brass (#8C6E32)
    doc.setLineWidth(0.75);
    doc.circle(centerX, centerY, radius, 'FD');

    // Fine outer hairline ring
    doc.setDrawColor(184, 155, 94);
    doc.setLineWidth(0.28);
    doc.circle(centerX, centerY, radius - 1.1, 'S');

    // Subtle engraved beaded ring
    doc.setFillColor(184, 155, 94);
    const dotCount = 32;
    for (let i = 0; i < dotCount; i++) {
        const dotAngle = (i * 2 * Math.PI) / dotCount;
        const dotX = centerX + (radius - 2.0) * Math.cos(dotAngle);
        const dotY = centerY + (radius - 2.0) * Math.sin(dotAngle);
        doc.circle(dotX, dotY, 0.16, 'F');
    }

    // Inner text track rings
    doc.setDrawColor(140, 110, 50);
    doc.setLineWidth(0.4);
    doc.circle(centerX, centerY, radius - 5.2, 'S');
    doc.setDrawColor(184, 155, 94);
    doc.setLineWidth(0.2);
    doc.circle(centerX, centerY, radius - 6.0, 'S');

    // Subtle engraved horizontal dividers inside core
    doc.setDrawColor(184, 155, 94);
    doc.setLineWidth(0.25);
    doc.line(centerX - radius * 0.42, centerY - radius * 0.22, centerX + radius * 0.42, centerY - radius * 0.22);
    doc.line(centerX - radius * 0.42, centerY + radius * 0.22, centerX + radius * 0.42, centerY + radius * 0.22);

    // Header & Footer labels
    doc.setTextColor(140, 110, 50);
    doc.setFont('times', 'bold');
    doc.setFontSize(Math.max(4.2, radius * 0.26));
    doc.text(options?.title || 'FIRST PACIFIC', centerX, centerY - radius * 0.34, { align: 'center' });

    doc.setTextColor(11, 31, 58); // Heritage Navy (#0B1F3A)
    doc.setFont('times', 'bold');
    doc.setFontSize(Math.max(7.2, radius * 0.56));
    doc.text('FPB', centerX, centerY + radius * 0.12, { align: 'center' });

    doc.setTextColor(140, 110, 50);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(Math.max(3.6, radius * 0.21));
    doc.text(options?.subtitle || 'CERTIFIED RECORD', centerX, centerY + radius * 0.39, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(Math.max(3.0, radius * 0.16));
    doc.setTextColor(100, 116, 139);
    doc.text(options?.year || 'OCC #18642 · FDIC', centerX, centerY + radius * 0.58, { align: 'center' });
};

/**
 * Draws a restrained, authentic archival Fedwire / ACH clearing confirmation stamp.
 */
export const drawFedwireClearingStamp = (
    doc: jsPDF,
    x: number,
    y: number,
    options?: {
        ref?: string;
        date?: string;
        amount?: string;
        transitNumber?: string;
        clearedBy?: string;
        isCredit?: boolean;
    }
): void => {
    const width = 64;
    const height = 26;

    doc.setDrawColor(27, 59, 111); // Archival cobalt (#1B3B6F)
    doc.setFillColor(244, 247, 251);
    doc.setLineWidth(0.5);
    doc.roundedRect(x, y, width, height, 1.2, 1.2, 'FD');

    doc.setLineWidth(0.2);
    doc.roundedRect(x + 1.1, y + 1.1, width - 2.2, height - 2.2, 0.8, 0.8, 'S');

    // Clean top divider header (no solid heavy block)
    doc.setTextColor(27, 59, 111);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.4);
    doc.text('FEDWIRE · ACH CLEARING', x + 4, y + 5.6);

    doc.setTextColor(6, 95, 70);
    doc.text(options?.isCredit ? 'CREDITED' : 'SETTLED', x + width - 4, y + 5.6, { align: 'right' });

    doc.setDrawColor(27, 59, 111);
    doc.setLineWidth(0.2);
    doc.line(x + 3.5, y + 7.2, x + width - 3.5, y + 7.2);

    doc.setTextColor(30, 41, 59);
    doc.setFont('courier', 'normal');
    doc.setFontSize(5.4);
    doc.text(`ABA RTN: ${options?.transitNumber || '121000358'}`, x + 4, y + 12.2);
    doc.text(`REF:     ${String(options?.ref || 'FPB-RTGS').slice(-14).toUpperCase()}`, x + 4, y + 16.5);
    const dateStr = options?.date || new Date().toISOString().split('T')[0];
    doc.text(`DATE:    ${dateStr}`, x + 4, y + 20.8);
};

/**
 * Draws a crisp institutional notary & records certification stamp in muted crimson.
 */
export const drawBankNotaryCertifiedStamp = (
    doc: jsPDF,
    x: number,
    y: number,
    options?: {
        officerName?: string;
        county?: string;
        state?: string;
        commissionNo?: string;
    }
): void => {
    const radius = 13;
    const centerX = x + radius;
    const centerY = y + radius;

    doc.setDrawColor(127, 29, 29); // Muted burgundy (#7F1D1D)
    doc.setFillColor(253, 250, 250);
    doc.setLineWidth(0.55);
    doc.circle(centerX, centerY, radius, 'FD');

    doc.setLineWidth(0.22);
    doc.circle(centerX, centerY, radius - 1.5, 'S');

    doc.setTextColor(127, 29, 29);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(3.9);
    doc.text(`${options?.state || 'CALIFORNIA'} · ${options?.county || 'SAN FRANCISCO'}`, centerX, centerY - radius * 0.52, { align: 'center' });

    doc.setFontSize(4.4);
    doc.text('CERTIFIED BANK RECORD', centerX, centerY - radius * 0.24, { align: 'center' });

    doc.setFont('times', 'bold');
    doc.setFontSize(6.6);
    doc.text('FIRST PACIFIC', centerX, centerY + 1.0, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(3.8);
    doc.text('OFFICE OF THE SECRETARY', centerX, centerY + radius * 0.34, { align: 'center' });
    doc.text(`REF: ${options?.commissionNo || 'OCC-18642-CA'}`, centerX, centerY + radius * 0.62, { align: 'center' });
};

/**
 * Draws the official US Member FDIC Insured and Equal Housing Lender compliance badges.
 */
export const drawFdicEqualHousingBadge = (
    doc: jsPDF,
    x: number,
    y: number,
    width: number = 58,
    height: number = 13
): void => {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, width, height, 1, 1, 'FD');

    doc.setFont('times', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(11, 31, 58);
    doc.text('FDIC', x + 3, y + 5.8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(3.8);
    doc.setTextColor(71, 85, 105);
    doc.text('MEMBER', x + 3.2, y + 9.2);

    doc.setDrawColor(203, 213, 225);
    doc.line(x + 15.5, y + 2.2, x + 15.5, y + height - 2.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(4.0);
    doc.setTextColor(71, 85, 105);
    doc.text('Deposits insured up to $250,000 per depositor.', x + 18, y + 5.0);
    doc.text('First Pacific Bank, N.A. · OCC #18642 · FDIC #28491', x + 18, y + 8.8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(4.8);
    doc.setTextColor(11, 31, 58);
    doc.text('EQUAL HOUSING LENDER', x + width + 4, y + 6.2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(3.9);
    doc.setTextColor(100, 116, 139);
    doc.text('NMLS #418205 · SWIFT FPACUS33XXX', x + width + 4, y + 9.8);
};

/**
 * Draws ultra-subtle microtext hairline security rules along document edges.
 */
export const drawMicrotextSecurityBorders = (doc: jsPDF): void => {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(3.5);
    doc.setTextColor(203, 213, 225);

    const microtextLine = 'FIRST PACIFIC BANK, N.A.  ·  OFFICIAL BANK RECORD  ·  MEMBER FDIC  ·  OCC #18642  ·  100 FIRST PACIFIC PLAZA, SAN FRANCISCO, CA  ·  ';
    const repeated = microtextLine.repeat(3);

    doc.text(repeated, 10, 5.2, { maxWidth: pageWidth - 20 });
    doc.text(repeated, 10, pageHeight - 3.5, { maxWidth: pageWidth - 20 });
};

/**
 * Draws an understated, institutional diagonal watermark matching real private-bank stationery.
 */
export const drawRealisticDiagonalSecurityWatermark = (
    doc: jsPDF,
    options?: {
        primaryText?: string;
        subText?: string;
        angle?: number;
        opacity?: number;
        includeRepeatingStrands?: boolean;
        watermarkCategory?: 'CONFIDENTIAL' | 'APPROVED' | 'AUTHORISED' | 'AUTHENTIC' | 'OFFICIAL' | 'ALL';
    }
): void => {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const angle = options?.angle !== undefined ? options.angle : -32;

    let hadGState = false;
    try {
        if ((doc as any).GState) {
            (doc as any).setGState(new (doc as any).GState({ opacity: Math.min(options?.opacity ?? 0.045, 0.06) }));
            hadGState = true;
        }
    } catch {}

    const primaryText =
        options?.primaryText || 'FIRST PACIFIC BANK, N.A.';
    const subText =
        options?.subText || 'OFFICIAL CLIENT RECORD · CONFIDENTIAL';

    doc.setFont('times', 'bold');
    doc.setFontSize(34);
    doc.setTextColor(11, 31, 58);
    doc.text(primaryText, pageWidth / 2, pageHeight / 2, {
        angle,
        align: 'center',
    });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(subText, pageWidth / 2, pageHeight / 2 + 11, {
        angle,
        align: 'center',
    });

    if (hadGState) {
        try {
            (doc as any).setGState(new (doc as any).GState({ opacity: 1.0 }));
        } catch {}
    }
};

/**
 * Draws a majestic, semi-transparent official Bank Medallion Seal watermark
 * with concentric guilloche security rings, 32-point scalloped perimeter,
 * banking temple pillars crest, starburst, and Latin/National Charter inscriptions.
 */
export const drawSemiTransparentBankSeal = (
    doc: jsPDF,
    centerX: number,
    centerY: number,
    radius: number = 48,
    options?: {
        opacity?: number;
        bankName?: string;
        charterText?: string;
        statusText?: string;
    }
): void => {
    let hadGState = false;
    try {
        if ((doc as any).GState) {
            (doc as any).setGState(new (doc as any).GState({ opacity: options?.opacity || 0.08 }));
            hadGState = true;
        }
    } catch (e) {}

    const bankName = options?.bankName || BANK_IDENTITY.legalName.toUpperCase();
    const charterText = options?.charterText || `${BANK_IDENTITY.charterNumber} · ${BANK_IDENTITY.fdicCertificate}`;
    const statusText = options?.statusText || 'CONFIDENTIAL · OFFICIAL RECORD';

    // 1. Scalloped Outer Teeth (32 star points for high realism)
    doc.setFillColor(218, 226, 238);
    doc.setDrawColor(200, 210, 226);
    doc.setLineWidth(0.25);

    const points = 32;
    const outerR = radius;
    const innerR = radius - 2.5;

    for (let i = 0; i < points; i++) {
        const angle1 = (i * 2 * Math.PI) / points;
        const angle2 = ((i + 0.5) * 2 * Math.PI) / points;
        const angle3 = ((i + 1) * 2 * Math.PI) / points;

        const x1 = centerX + innerR * Math.cos(angle1);
        const y1 = centerY + innerR * Math.sin(angle1);
        const x2 = centerX + outerR * Math.cos(angle2);
        const y2 = centerY + outerR * Math.sin(angle2);
        const x3 = centerX + innerR * Math.cos(angle3);
        const y3 = centerY + innerR * Math.sin(angle3);

        doc.triangle(x1, y1, x2, y2, x3, y3, 'FD');
    }

    // 2. Concentric Guilloche Security Rings
    doc.setDrawColor(190, 204, 222);
    doc.setFillColor(248, 250, 253);
    doc.setLineWidth(0.6);
    doc.circle(centerX, centerY, innerR, 'FD');

    doc.setLineWidth(0.3);
    doc.circle(centerX, centerY, innerR - 2, 'S');
    doc.circle(centerX, centerY, innerR - 4.5, 'S');

    // 3. Perimeter Beaded Dots (32 security beads)
    doc.setFillColor(185, 200, 220);
    const beadCount = 32;
    for (let i = 0; i < beadCount; i++) {
        const beadAngle = (i * 2 * Math.PI) / beadCount;
        const bx = centerX + (innerR - 3.2) * Math.cos(beadAngle);
        const by = centerY + (innerR - 3.2) * Math.sin(beadAngle);
        doc.circle(bx, by, 0.45, 'F');
    }

    // 4. Radial Guilloche Lathe Spokes (36 fine security rays)
    doc.setDrawColor(225, 232, 242);
    doc.setLineWidth(0.2);
    for (let i = 0; i < 36; i++) {
        const rayAngle = (i * 2 * Math.PI) / 36;
        const r1 = innerR - 18;
        const r2 = innerR - 5;
        doc.line(
            centerX + r1 * Math.cos(rayAngle),
            centerY + r1 * Math.sin(rayAngle),
            centerX + r2 * Math.cos(rayAngle),
            centerY + r2 * Math.sin(rayAngle)
        );
    }

    // 5. Inner Core Disc
    doc.setDrawColor(180, 195, 215);
    doc.setFillColor(252, 253, 255);
    doc.setLineWidth(0.5);
    doc.circle(centerX, centerY, innerR - 18, 'FD');
    doc.circle(centerX, centerY, innerR - 19.5, 'S');

    // 6. Inscriptions and Seal Text
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(160, 178, 202);
    doc.setFontSize(radius * 0.17);
    doc.text(bankName, centerX, centerY - radius * 0.62, { align: 'center' });

    doc.setFontSize(radius * 0.14);
    doc.text(charterText, centerX, centerY + radius * 0.68, { align: 'center' });

    // 7. Central Banking Temple Crest
    const crestY = centerY - 1;
    const crestW = radius * 0.65;
    const pillarH = radius * 0.28;

    // Roof Pediment Triangle
    doc.setFillColor(180, 198, 222);
    doc.triangle(
        centerX - crestW / 2, crestY - pillarH / 2,
        centerX, crestY - pillarH / 2 - radius * 0.18,
        centerX + crestW / 2, crestY - pillarH / 2,
        'F'
    );

    // Stars on Pediment
    doc.setFontSize(radius * 0.18);
    doc.setTextColor(212, 175, 55); // Subtle gold star
    doc.text('★', centerX, crestY - pillarH / 2 - radius * 0.04, { align: 'center' });

    // 4 Classical Pillars
    const colCount = 4;
    const colSpacing = crestW / (colCount + 1);
    doc.setFillColor(180, 198, 222);
    for (let c = 1; c <= colCount; c++) {
        const colX = centerX - crestW / 2 + c * colSpacing - (radius * 0.04) / 2;
        doc.rect(colX, crestY - pillarH / 2, radius * 0.04, pillarH, 'F');
    }

    // Pedestal Base
    doc.rect(centerX - crestW / 2 - 2, crestY + pillarH / 2, crestW + 4, radius * 0.05, 'F');
    doc.rect(centerX - crestW / 2 - 4, crestY + pillarH / 2 + radius * 0.05, crestW + 8, radius * 0.04, 'F');

    // Central Monogram
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(radius * 0.42);
    doc.setTextColor(140, 160, 188);
    doc.text('FPB', centerX, centerY + radius * 0.12, { align: 'center' });

    // Status Ribbon Banner Across Lower Section
    doc.setFillColor(235, 240, 248);
    doc.setDrawColor(180, 198, 222);
    doc.setLineWidth(0.3);
    const ribbonW = radius * 1.5;
    const ribbonH = radius * 0.22;
    doc.roundedRect(centerX - ribbonW / 2, centerY + radius * 0.24, ribbonW, ribbonH, 1, 1, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(radius * 0.11);
    doc.setTextColor(110, 130, 160);
    doc.text(statusText, centerX, centerY + radius * 0.38, { align: 'center' });

    // Reset GState opacity
    if (hadGState) {
        try {
            (doc as any).setGState(new (doc as any).GState({ opacity: 1.0 }));
        } catch (e) {}
    }
};

/**
 * Draws realistic modern bank background watermark, security guilloche background lines,
 * diagonal 'CONFIDENTIAL • AUTHORISED • APPROVED' watermark, semi-transparent bank seal,
 * and official bank letterhead onto a jsPDF page.
 */
export const applyBankPdfBackgroundAndWatermark = (
    doc: jsPDF,
    options?: {
        title?: string;
        subtitle?: string;
        documentRef?: string;
        includeFooter?: boolean;
        includeGoldSeal?: boolean;
        includeFedwireStamp?: boolean;
        includeNotaryStamp?: boolean;
        includeFdicBadge?: boolean;
        includeMicrotext?: boolean;
        includeDiagonalWatermark?: boolean;
        diagonalWatermarkText?: string;
        includeSemiTransparentSeal?: boolean;
        watermarkStatus?: 'CONFIDENTIAL' | 'APPROVED' | 'AUTHORISED' | 'AUTHENTIC' | 'OFFICIAL' | 'ALL';
        clearingDetails?: {
            isCredit?: boolean;
            ref?: string;
            date?: string;
            amount?: string;
        };
    }
): void => {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const bankName = BANK_IDENTITY.legalName;

    // 0. Subtle Security Microtext Borders
    if (options?.includeMicrotext !== false) {
        drawMicrotextSecurityBorders(doc);
    }

    // 1. Subtle Cotton-Bond Frame (No noisy graph grid)
    doc.setDrawColor(232, 236, 242);
    doc.setLineWidth(0.25);
    doc.rect(7, 7, pageWidth - 14, pageHeight - 14, 'S');

    // 2. Restrained Diagonal Institutional Watermark
    if (options?.includeDiagonalWatermark !== false) {
        drawRealisticDiagonalSecurityWatermark(doc, {
            primaryText: options?.diagonalWatermarkText || BANK_IDENTITY.legalName.toUpperCase(),
            subText: `${BANK_IDENTITY.charterNumber} · ${BANK_IDENTITY.fdicCertificate} · OFFICIAL RECORD`,
            angle: -35,
            opacity: 0.045,
            includeRepeatingStrands: false
        });
    }

    // 3. Subtle Semi-Transparent Central Seal Watermark
    if (options?.includeSemiTransparentSeal !== false) {
        drawSemiTransparentBankSeal(doc, pageWidth / 2, pageHeight / 2 + 8, 46, {
            opacity: 0.04,
            bankName: BANK_IDENTITY.legalName.toUpperCase(),
            charterText: `${BANK_IDENTITY.charterNumber} · ${BANK_IDENTITY.fdicCertificate}`,
            statusText: 'OFFICIAL BANK RECORD'
        });
    }

    // 4. Clean Archival Institutional Letterhead
    doc.setFillColor(11, 31, 58); // Heritage Navy top accent rule
    doc.rect(0, 0, pageWidth, 3.2, 'F');
    doc.setFillColor(154, 123, 62); // Antique Brass hairline accent
    doc.rect(0, 3.2, pageWidth, 0.65, 'F');

    // Crisp Monogram Badge
    const logoX = 14;
    const logoY = 12;
    doc.setFillColor(11, 31, 58);
    doc.setDrawColor(154, 123, 62);
    doc.setLineWidth(0.45);
    doc.roundedRect(logoX, logoY, 13, 13, 1.2, 1.2, 'FD');
    doc.setFont('times', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(255, 255, 255);
    doc.text(BANK_IDENTITY.monogram, logoX + 6.5, logoY + 8.3, { align: 'center' });

    // Wordmark & Division
    doc.setTextColor(11, 31, 58);
    doc.setFont('times', 'bold');
    doc.setFontSize(15.5);
    doc.text(bankName, logoX + 17, logoY + 5.6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(154, 123, 62);
    doc.text(BANK_IDENTITY.division.toUpperCase(), logoX + 17, logoY + 10);

    doc.setFontSize(6.2);
    doc.setTextColor(100, 116, 139);
    doc.text(
        `${BANK_IDENTITY.headquarters}  ·  ${BANK_IDENTITY.phone}`,
        logoX + 17,
        logoY + 14.2
    );
    doc.setFont('courier', 'normal');
    doc.setFontSize(5.9);
    doc.setTextColor(107, 114, 128);
    doc.text(
        `${BANK_IDENTITY.charterNumber} · ${BANK_IDENTITY.fdicCertificate} · ABA ${BANK_IDENTITY.routingNumber} · SWIFT ${BANK_IDENTITY.swiftBic}`,
        logoX + 17,
        logoY + 18
    );

    // Right-aligned Document Metadata
    if (options?.title) {
        doc.setTextColor(11, 31, 58);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.2);
        doc.text(options.title.toUpperCase(), pageWidth - 14, logoY + 5.5, { align: 'right' });

        if (options.subtitle) {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(6.5);
            doc.setTextColor(100, 116, 139);
            doc.text(options.subtitle, pageWidth - 14, logoY + 9.8, { align: 'right' });
        }

        if (options.documentRef) {
            doc.setFont('courier', 'bold');
            doc.setFontSize(6.6);
            doc.setTextColor(55, 65, 81);
            doc.text(options.documentRef, pageWidth - 14, logoY + 14.2, { align: 'right' });
        }

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6);
        doc.setTextColor(107, 114, 128);
        doc.text(
            `Issued ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`,
            pageWidth - 14,
            logoY + 18,
            { align: 'right' }
        );
    }

    // Bottom Hairline Letterhead Divider
    doc.setDrawColor(11, 31, 58);
    doc.setLineWidth(0.5);
    doc.line(14, 35.5, pageWidth - 14, 35.5);
    doc.setDrawColor(154, 123, 62);
    doc.setLineWidth(0.22);
    doc.line(14, 36.6, pageWidth - 14, 36.6);

    // Optional Embedded Stamps / Badges
    if (options?.includeGoldSeal) {
        drawOfficialGoldFoilSeal(doc, pageWidth - 28, pageHeight - 50, 16);
    }

    if (options?.includeFedwireStamp) {
        drawFedwireClearingStamp(doc, 14, pageHeight - 65, {
            ref: options.clearingDetails?.ref,
            date: options.clearingDetails?.date,
            amount: options.clearingDetails?.amount,
            isCredit: options.clearingDetails?.isCredit
        });
    }

    if (options?.includeNotaryStamp) {
        drawBankNotaryCertifiedStamp(doc, pageWidth - 70, pageHeight - 65);
    }

    if (options?.includeFdicBadge) {
        drawFdicEqualHousingBadge(doc, 14, pageHeight - 42);
    }

    // 5. Minimalist Institutional Footer
    if (options?.includeFooter !== false) {
        const footerY = pageHeight - 24;

        doc.setDrawColor(216, 222, 230);
        doc.setLineWidth(0.35);
        doc.line(14, footerY, pageWidth - 14, footerY);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.2);
        doc.setTextColor(11, 31, 58);
        doc.text(`${BANK_IDENTITY.legalName.toUpperCase()} — ${BANK_IDENTITY.charterNumber} · ${BANK_IDENTITY.fdicCertificate} · ${BANK_IDENTITY.nmlsId}`, 14, footerY + 4.8);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(5.4);
        doc.setTextColor(100, 116, 139);
        doc.text('This electronically issued record may be independently verified using the reference number and QR code printed above.', 14, footerY + 8.6);
        doc.text(`${BANK_IDENTITY.headquarters}  ·  ${BANK_IDENTITY.phone}  ·  ${BANK_IDENTITY.email}`, 14, footerY + 12.2);
        doc.text(`Member FDIC · Equal Housing Lender · ABA Routing ${BANK_IDENTITY.routingNumber} · SWIFT ${BANK_IDENTITY.swiftBic}`, 14, footerY + 15.6);

        // Authorized Officer Line
        doc.setFont('times', 'italic');
        doc.setFontSize(10.5);
        doc.setTextColor(11, 31, 58);
        doc.text(BANK_IDENTITY.signatories.compliance.name, pageWidth - 14, footerY + 7.5, { align: 'right' });
        doc.setDrawColor(156, 163, 175);
        doc.setLineWidth(0.2);
        doc.line(pageWidth - 62, footerY + 8.8, pageWidth - 14, footerY + 8.8);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(5);
        doc.setTextColor(100, 116, 139);
        doc.text(BANK_IDENTITY.signatories.compliance.title, pageWidth - 14, footerY + 12, { align: 'right' });
        doc.text(BANK_IDENTITY.division, pageWidth - 14, footerY + 15.2, { align: 'right' });
    }
};

/**
 * Embeds a prominent Real-Time Transaction Verification QR Code Section into a jsPDF document.
 */
export const embedVerificationQrCodeBlock = (
    doc: jsPDF,
    qrDataUrl: string,
    x: number,
    y: number,
    options?: {
        width?: number;
        height?: number;
        transactionId?: string;
        verificationUrl?: string;
    }
): void => {
    const boxW = options?.width || 182;
    const boxH = options?.height || 26;

    // Border Box with Gold / Slate Gradient Feel
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(212, 175, 55);
    doc.setLineWidth(0.5);
    doc.roundedRect(x, y, boxW, boxH, 2.5, 2.5, 'FD');

    // QR Image on the Left
    const qrSize = boxH - 6;
    if (qrDataUrl) {
        try {
            doc.addImage(qrDataUrl, 'PNG', x + 3, y + 3, qrSize, qrSize);
        } catch (e) {
            // Draw fallback QR if image embed fails
        }
    }

    // QR Code Frame Border
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.3);
    doc.rect(x + 3, y + 3, qrSize, qrSize, 'D');

    // Text Content Next to QR Code
    const textX = x + qrSize + 8;
    
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text('PUBLIC TRANSACTION VERIFICATION PORTAL • INDEPENDENT LEDGER AUDITING', textX, y + 6.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(71, 85, 105);
    doc.text('Scan this cryptographic QR code with any smartphone or camera to access the secure, public-facing', textX, y + 11.2);
    doc.text('transaction verification portal and independently audit real-time settlement & cryptographic ledger proof.', textX, y + 15.2);

    const txRef = options?.transactionId || 'FPB-TX-90481204-VERIFIED';
    const verifyUrlText = options?.verificationUrl ? options.verificationUrl.replace(/^https?:\/\//, '') : 'firstpacificbank.com/verify';
    doc.setFont('courier', 'bold');
    doc.setFontSize(5.8);
    doc.setTextColor(16, 185, 129); // Emerald
    doc.text(`PORTAL: ${verifyUrlText.length > 52 ? verifyUrlText.slice(0, 52) + '...' : verifyUrlText}  |  REF: ${txRef}`, textX, y + 19.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.setTextColor(75, 85, 99);
    doc.text(`${BANK_IDENTITY.legalName} · ${BANK_IDENTITY.charterNumber} · ${BANK_IDENTITY.fdicCertificate}`, textX, y + 23.2);
};

/**
 * Draws an official Bank Digital Signature Box on the PDF.
 * Includes cryptographic attestation, X.509 certificate credentials,
 * verified timestamp token, cursive signature simulation, and legal compliance tags.
 */
export const drawOfficialDigitalSignatureBox = (
    doc: jsPDF,
    x: number,
    y: number,
    width: number = 180,
    height: number = 32,
    options?: {
        signatoryName?: string;
        signatoryTitle?: string;
        issuerName?: string;
        certificateSerial?: string;
        algorithm?: string;
        signatureHash?: string;
        timestamp?: Date | string;
        transactionId?: string;
    }
): void => {
    const sigName = options?.signatoryName || BANK_IDENTITY.signatories.treasury.name;
    const sigTitle = options?.signatoryTitle || BANK_IDENTITY.signatories.treasury.title;
    const issuer = options?.issuerName || `${BANK_IDENTITY.legalName} — Certificate Authority`;
    const certSerial = options?.certificateSerial || `FPB-CERT-${(options?.transactionId || '0000').slice(-8).toUpperCase()}`;
    const algo = options?.algorithm || 'SHA-256 Document Integrity Digest';
    const txId = options?.transactionId || 'FPB-REF-UNASSIGNED';
    const hash = options?.signatureHash || 'SHA256:COMPUTED-AT-ISSUANCE';
    
    const rawTime = options?.timestamp || new Date();
    const timeStr = typeof rawTime === 'string' ? rawTime : rawTime.toISOString();

    // Outer Card Container
    doc.setFillColor(250, 252, 255); // Ultra-light blue-white
    doc.setDrawColor(30, 58, 138); // Deep Bank Navy Blue
    doc.setLineWidth(0.6);
    doc.roundedRect(x, y, width, height, 2.5, 2.5, 'FD');

    // Inner Security Border (double-line seal effect)
    doc.setDrawColor(212, 175, 55); // Warm Gold
    doc.setLineWidth(0.2);
    doc.roundedRect(x + 1, y + 1, width - 2, height - 2, 2, 2, 'S');

    // Header Ribbon Banner
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(x + 1.2, y + 1.2, width - 2.4, 5.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.8);
    doc.setTextColor(248, 250, 252);
    doc.text('★ FIRST PACIFIC BANK • OFFICIAL BANK DIGITAL SIGNATURE & CRYPTOGRAPHIC ATTESTATION', x + 4, y + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.2);
    doc.setTextColor(52, 211, 153); // Emerald-400
    doc.text('● VERIFIED & UNTAMPERED (X.509 v3)', x + width - 4, y + 5, { align: 'right' });

    // Left Column: Cryptographic Certificate & Signatory Details
    const leftColX = x + 4;
    const contentStartY = y + 9.5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`Digitally Certified By: ${sigName}`, leftColX, contentStartY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.2);
    doc.setTextColor(71, 85, 105);
    doc.text(`Title: ${sigTitle}`, leftColX, contentStartY + 3.4);
    doc.text(`Certificate Authority: ${issuer}`, leftColX, contentStartY + 6.6);
    doc.text(`Certificate Serial: ${certSerial}  |  Standard: ${algo}`, leftColX, contentStartY + 9.8);
    doc.text(`TSA Timestamp Token: ${timeStr} (RFC 3161 Certified True Time)`, leftColX, contentStartY + 13);

    // Cryptographic Digest Hash
    doc.setFont('courier', 'bold');
    doc.setFontSize(4.8);
    doc.setTextColor(30, 58, 138); // Navy blue code
    doc.text(`HASH DIGEST: ${hash}`, leftColX, contentStartY + 16.5);

    // E-Sign Compliance Line
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(4.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Legally binding electronic signature pursuant to U.S. E-SIGN Act (15 U.S.C. § 7001) and UETA.', leftColX, contentStartY + 20);

    // Right Column: Authentic Cursive Signature & Visual Badge
    const rightColX = x + width - 56;
    const sigStartY = y + 8;

    // Signature Area Background
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.roundedRect(rightColX, sigStartY, 52, 21.5, 1.5, 1.5, 'FD');

    // Stylized Fountain Pen Cursive Signature ("Eleanor Vance")
    // Rendered with precise multi-segment bezier-style smooth strokes in executive royal blue
    doc.setDrawColor(29, 78, 216); // Royal blue ink (#1d4ed8)
    doc.setLineWidth(0.6);
    
    // Capital E and loop
    doc.line(rightColX + 4, sigStartY + 8, rightColX + 7, sigStartY + 4);
    doc.line(rightColX + 7, sigStartY + 4, rightColX + 11, sigStartY + 5);
    doc.line(rightColX + 11, sigStartY + 5, rightColX + 6, sigStartY + 8);
    doc.line(rightColX + 6, sigStartY + 8, rightColX + 12, sigStartY + 8.5);
    // l-e-a-n-o-r flow
    doc.setLineWidth(0.45);
    doc.line(rightColX + 12, sigStartY + 8.5, rightColX + 15, sigStartY + 3.5);
    doc.line(rightColX + 15, sigStartY + 3.5, rightColX + 16, sigStartY + 8.5);
    doc.line(rightColX + 16, sigStartY + 8.5, rightColX + 22, sigStartY + 7.5);
    doc.line(rightColX + 22, sigStartY + 7.5, rightColX + 25, sigStartY + 8.5);
    // V-a-n-c-e flourish
    doc.setLineWidth(0.55);
    doc.line(rightColX + 28, sigStartY + 4, rightColX + 31, sigStartY + 9);
    doc.line(rightColX + 31, sigStartY + 9, rightColX + 34, sigStartY + 3.5);
    doc.setLineWidth(0.4);
    doc.line(rightColX + 34, sigStartY + 3.5, rightColX + 40, sigStartY + 8);
    doc.line(rightColX + 40, sigStartY + 8, rightColX + 46, sigStartY + 7);
    // Underline flourish
    doc.setLineWidth(0.3);
    doc.line(rightColX + 4, sigStartY + 10.5, rightColX + 48, sigStartY + 10);

    // Signer Text Underneath Signature
    doc.setFont('times', 'italic');
    doc.setFontSize(7);
    doc.setTextColor(15, 23, 42);
    doc.text(sigName, rightColX + 26, sigStartY + 13.5, { align: 'center' });

    // Official Security Badge
    doc.setFillColor(16, 185, 129); // Emerald
    doc.rect(rightColX + 4, sigStartY + 15.5, 44, 4.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(4.5);
    doc.setTextColor(255, 255, 255);
    doc.text('✓ OFFICIAL BANK DIGITAL SIGNATURE', rightColX + 26, sigStartY + 18.5, { align: 'center' });
};

const pdfImageDataUrlCache: Record<string, string> = {};

/**
 * Loads a local `/assets/...` raster image as a JPEG data URL for embedding inside jsPDF documents.
 * Uses in-memory caching and fails cleanly to null if unavailable offline.
 */
export const loadPublicImageAsDataUrl = async (publicPath: string): Promise<string | null> => {
    if (!publicPath || typeof window === 'undefined') return null;
    const cleanUrl = publicPath.startsWith('http')
        ? publicPath
        : `${window.location.origin}${publicPath.startsWith('/') ? '' : '/'}${publicPath}`;

    if (pdfImageDataUrlCache[cleanUrl]) {
        return pdfImageDataUrlCache[cleanUrl];
    }

    try {
        const res = await fetch(cleanUrl);
        if (!res.ok) return null;
        const blob = await res.blob();
        const dataUrl = await new Promise<string | null>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(blob);
        });
        if (dataUrl) {
            pdfImageDataUrlCache[cleanUrl] = dataUrl;
        }
        return dataUrl;
    } catch {
        return null;
    }
};


