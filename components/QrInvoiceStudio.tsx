import React, { useState, useMemo } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import {
  ShieldCheck,
  Download,
  FileText,
  Copy,
  Check,
  Stamp,
  Palette,
  Building2,
  Sparkles,
  Lock,
  Eye,
  RefreshCw,
} from 'lucide-react';
import { OfficialGoldNotarySeal, OfficialClearingStamp } from './OfficialBankSeal';
import {
  generateQrCodeDataUrl,
  drawOfficialGoldFoilSeal,
  drawFedwireClearingStamp,
  drawBankNotaryCertifiedStamp,
  drawMicrotextSecurityBorders,
  drawRealisticDiagonalSecurityWatermark,
  embedVerificationQrCodeBlock,
} from '../utils/pdfWatermarkAndQr';
import { Account } from '../types';

export type QrInvoiceBrandTheme = 'charcoal' | 'surface' | 'lavender' | 'heritage';
export type BankSealStyle = 'gold_notary' | 'fedwire_stamp' | 'dual_official';
export type BankSealPlacement = 'bottom_right' | 'header_crest' | 'center_watermark';

export interface QrInvoiceBrandingConfig {
  theme: QrInvoiceBrandTheme;
  divisionLabel: string;
  invoiceNumber: string;
  clientOrBillerName: string;
  paymentTerms: string;
  signatoryName: string;
  showMicroSecurityBorder: boolean;
  showRoutingCoordinates: boolean;
  attachBankSeal: boolean;
  sealStyle: BankSealStyle;
  sealPlacement: BankSealPlacement;
  sealInscription: string;
}

export const BANK_BRAND_THEMES: Record<
  QrInvoiceBrandTheme,
  {
    id: QrInvoiceBrandTheme;
    name: string;
    swatch: string;
    cardBgClass: string;
    headerBgClass: string;
    headerTextClass: string;
    bodyTextClass: string;
    mutedTextClass: string;
    borderClass: string;
    subPanelClass: string;
    accentPillClass: string;
    qrFgColor: string;
    pdfHeaderRgb: [number, number, number];
    pdfBgRgb: [number, number, number];
    pdfAccentRgb: [number, number, number];
    pdfTextRgb: [number, number, number];
  }
> = {
  charcoal: {
    id: 'charcoal',
    name: 'Sovereign Charcoal',
    swatch: '#252729',
    cardBgClass: 'bg-[#252729] text-[#F0F0F0]',
    headerBgClass: 'bg-[#1B1D1F] border-b border-[#545657]/60',
    headerTextClass: 'text-[#F0F0F0]',
    bodyTextClass: 'text-[#F0F0F0]',
    mutedTextClass: 'text-[#96B3CA]',
    borderClass: 'border-[#545657]',
    subPanelClass: 'bg-[#1D1F21] border border-[#545657]/60',
    accentPillClass: 'bg-[#96B3CA]/15 text-[#96B3CA] border border-[#96B3CA]/40',
    qrFgColor: '#252729',
    pdfHeaderRgb: [37, 39, 41],
    pdfBgRgb: [255, 255, 255],
    pdfAccentRgb: [150, 179, 202],
    pdfTextRgb: [37, 39, 41],
  },
  surface: {
    id: 'surface',
    name: 'Platinum Surface',
    swatch: '#F0F0F0',
    cardBgClass: 'bg-[#F0F0F0] text-[#000000]',
    headerBgClass: 'bg-[#252729] border-b border-[#D8D8E2]',
    headerTextClass: 'text-[#F0F0F0]',
    bodyTextClass: 'text-[#000000]',
    mutedTextClass: 'text-[#545657]',
    borderClass: 'border-[#D8D8E2]',
    subPanelClass: 'bg-[#E6E6EE] border border-[#D8D8E2]',
    accentPillClass: 'bg-[#96B3CA]/20 text-[#252729] border border-[#96B3CA]/50',
    qrFgColor: '#252729',
    pdfHeaderRgb: [37, 39, 41],
    pdfBgRgb: [240, 240, 240],
    pdfAccentRgb: [150, 179, 202],
    pdfTextRgb: [0, 0, 0],
  },
  lavender: {
    id: 'lavender',
    name: 'Lavender Reserve',
    swatch: '#CDD1F6',
    cardBgClass: 'bg-[#E6E6EE] text-[#000000]',
    headerBgClass: 'bg-[#CDD1F6] border-b border-[#969FB3]/50',
    headerTextClass: 'text-[#252729]',
    bodyTextClass: 'text-[#000000]',
    mutedTextClass: 'text-[#545657]',
    borderClass: 'border-[#D8D8E2]',
    subPanelClass: 'bg-[#F0F0F0] border border-[#D8D8E2]',
    accentPillClass: 'bg-[#252729] text-[#F0F0F0] border border-[#545657]',
    qrFgColor: '#252729',
    pdfHeaderRgb: [205, 209, 246],
    pdfBgRgb: [230, 230, 238],
    pdfAccentRgb: [84, 86, 87],
    pdfTextRgb: [0, 0, 0],
  },
  heritage: {
    id: 'heritage',
    name: 'Federal Heritage',
    swatch: '#96B3CA',
    cardBgClass: 'bg-white text-[#252729]',
    headerBgClass: 'bg-[#252729] border-b-2 border-[#D4AF37]',
    headerTextClass: 'text-white',
    bodyTextClass: 'text-[#252729]',
    mutedTextClass: 'text-[#656565]',
    borderClass: 'border-[#D8D8E2]',
    subPanelClass: 'bg-[#F0F0F0] border border-[#D8D8E2]',
    accentPillClass: 'bg-[#D4AF37]/15 text-[#7A5200] border border-[#D4AF37]/50',
    qrFgColor: '#0F172A',
    pdfHeaderRgb: [37, 39, 41],
    pdfBgRgb: [255, 255, 255],
    pdfAccentRgb: [212, 175, 55],
    pdfTextRgb: [37, 39, 41],
  },
};

export const BANK_DIVISIONS = [
  'Global Private Banking',
  'Treasury & Commercial Clearing',
  'Merchant Settlement Desk',
  'Sovereign Wealth Advisory',
];

export const SEAL_INSCRIPTIONS = [
  'OFFICIAL BANK SEAL',
  'CERTIFIED INVOICE',
  'TREASURY VERIFIED',
  'AUTHORIZED & CLEARED',
];

export const PAYMENT_TERMS_OPTIONS = [
  'Due on Receipt',
  'Instant Atomic Clearance',
  'Net 15 Days',
  'Net 30 Days',
];

export const createDefaultBrandingConfig = (signatoryName = 'Authorized Treasury Desk'): QrInvoiceBrandingConfig => ({
  theme: 'charcoal',
  divisionLabel: BANK_DIVISIONS[0],
  invoiceNumber: `FPB-INV-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 8999))}`,
  clientOrBillerName: signatoryName,
  paymentTerms: PAYMENT_TERMS_OPTIONS[0],
  signatoryName,
  showMicroSecurityBorder: true,
  showRoutingCoordinates: true,
  attachBankSeal: true,
  sealStyle: 'gold_notary',
  sealPlacement: 'bottom_right',
  sealInscription: SEAL_INSCRIPTIONS[0],
});

/**
 * Vector emblem crest for First Pacific Bank invoices
 */
const FirstPacificCrestMini: React.FC<{ dark?: boolean }> = ({ dark = false }) => (
  <svg viewBox="0 0 36 36" className="w-7 h-7 shrink-0" aria-hidden="true">
    <circle
      cx="18"
      cy="18"
      r="16.5"
      fill={dark ? '#252729' : '#F0F0F0'}
      stroke="#96B3CA"
      strokeWidth="1.5"
    />
    <circle cx="18" cy="18" r="13" fill="none" stroke="#96B3CA" strokeOpacity="0.45" strokeWidth="0.75" />
    <path d="M10 14L18 9L26 14H10Z" fill="#96B3CA" />
    <rect x="11.5" y="15.5" width="2.2" height="7.5" fill={dark ? '#F0F0F0' : '#252729'} />
    <rect x="15.4" y="15.5" width="2.2" height="7.5" fill={dark ? '#F0F0F0' : '#252729'} />
    <rect x="19.3" y="15.5" width="2.2" height="7.5" fill={dark ? '#F0F0F0' : '#252729'} />
    <rect x="23.2" y="15.5" width="2.2" height="7.5" fill={dark ? '#F0F0F0' : '#252729'} />
    <rect x="10" y="24" width="16" height="2" rx="0.5" fill="#96B3CA" />
  </svg>
);

/**
 * Live Digital Bank Seal Stamp visual attached to invoice preview cards
 */
export const AttachedDigitalBankSeal: React.FC<{
  style: BankSealStyle;
  inscription: string;
  invoiceNumber: string;
  compact?: boolean;
  watermark?: boolean;
}> = ({ style, inscription, invoiceNumber, compact = false, watermark = false }) => {
  const size = watermark ? 136 : compact ? 74 : 92;

  if (style === 'fedwire_stamp') {
    return (
      <div
        className={`pointer-events-none select-none ${watermark ? 'opacity-25' : 'opacity-95'}`}
        style={{ transform: 'rotate(-4deg)' }}
      >
        <OfficialClearingStamp
          refNumber={invoiceNumber}
          isCredit={true}
          className={compact ? 'scale-[0.76] origin-bottom-right' : 'scale-[0.86] origin-bottom-right'}
        />
      </div>
    );
  }

  if (style === 'dual_official') {
    return (
      <div className={`pointer-events-none select-none flex items-end gap-2 ${watermark ? 'opacity-20' : 'opacity-95'}`}>
        <div style={{ transform: 'rotate(-5deg)' }} className="hidden sm:block">
          <div className="border-2 border-[#96B3CA] bg-[#252729]/90 text-[#F0F0F0] px-2.5 py-1.5 rounded-lg font-mono text-left shadow-md">
            <div className="text-[7px] font-black tracking-widest uppercase text-[#96B3CA]">FPB · OCC CHARTER</div>
            <div className="text-[8px] font-black tracking-wider uppercase text-white">{inscription}</div>
            <div className="text-[7px] text-[#96B3CA] tabular-nums">{invoiceNumber}</div>
          </div>
        </div>
        <OfficialGoldNotarySeal
          size={compact ? 68 : 82}
          title="FIRST PACIFIC BANK • OCC #18642"
          subtitle={inscription}
        />
      </div>
    );
  }

  return (
    <div
      className={`pointer-events-none select-none ${watermark ? 'opacity-20' : 'opacity-95'}`}
      style={{ transform: watermark ? 'rotate(-10deg)' : 'rotate(-4deg)' }}
    >
      <OfficialGoldNotarySeal
        size={size}
        title="FIRST PACIFIC BANK • N.A."
        subtitle={inscription}
      />
    </div>
  );
};

interface BrandedQrInvoiceCardProps {
  cardId?: string;
  qrValue: string;
  recipientName: string;
  account: Pick<Account, 'accountNumber' | 'routingNumber' | 'nickname' | 'type'>;
  amount?: string | number;
  memo?: string;
  branding: QrInvoiceBrandingConfig;
  compact?: boolean;
}

export const BrandedQrInvoiceCard: React.FC<BrandedQrInvoiceCardProps> = ({
  cardId = 'qr-share-card',
  qrValue,
  recipientName,
  account,
  amount,
  memo,
  branding,
  compact = false,
}) => {
  const theme = BANK_BRAND_THEMES[branding.theme];
  const parsedAmt = typeof amount === 'number' ? amount : parseFloat(String(amount || ''));
  const hasValidAmount = !isNaN(parsedAmt) && parsedAmt > 0;
  const issueDate = useMemo(
    () => new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
    []
  );
  const isDarkSurface = branding.theme === 'charcoal';

  return (
    <div
      id={cardId}
      className={`relative w-full ${compact ? 'max-w-[360px]' : 'max-w-[400px]'} rounded-[1.75rem] border ${theme.borderClass} ${theme.cardBgClass} shadow-[0_20px_50px_rgba(37,39,41,0.22)] overflow-hidden text-left select-none`}
    >
      {/* Microtext security band */}
      {branding.showMicroSecurityBorder && (
        <div className="bg-[#252729] text-[#96B3CA] text-[6.5px] font-mono tracking-[0.22em] uppercase py-1 px-3 text-center truncate border-b border-[#545657]/50">
          FIRST PACIFIC BANK • OFFICIAL QR INVOICE • OCC CHARTER #121000358 • ISO-20022 CLEARING
        </div>
      )}

      {/* Bank Letterhead Header */}
      <div className={`${theme.headerBgClass} px-5 py-4 flex items-center justify-between gap-3 relative z-10`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <FirstPacificCrestMini dark={branding.theme !== 'lavender'} />
          <div className="min-w-0">
            <div className={`text-xs font-black tracking-[0.14em] uppercase truncate ${theme.headerTextClass}`}>
              First Pacific Bank
            </div>
            <div
              className={`text-[9px] font-semibold uppercase tracking-wider truncate ${
                branding.theme === 'lavender' ? 'text-[#545657]' : 'text-[#96B3CA]'
              }`}
            >
              {branding.divisionLabel}
            </div>
          </div>
        </div>

        <div className="text-right shrink-0">
          {branding.attachBankSeal && branding.sealPlacement === 'header_crest' ? (
            <AttachedDigitalBankSeal
              style={branding.sealStyle}
              inscription={branding.sealInscription}
              invoiceNumber={branding.invoiceNumber}
              compact
            />
          ) : (
            <div className={`px-2 py-1 rounded-lg text-[8px] font-mono font-bold uppercase tracking-wider ${theme.accentPillClass}`}>
              QR INVOICE
            </div>
          )}
        </div>
      </div>

      {/* Optional Center Watermark Seal */}
      {branding.attachBankSeal && branding.sealPlacement === 'center_watermark' && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
          <AttachedDigitalBankSeal
            style={branding.sealStyle}
            inscription={branding.sealInscription}
            invoiceNumber={branding.invoiceNumber}
            watermark
          />
        </div>
      )}

      {/* Body Content */}
      <div className="p-5 space-y-4 relative z-10">
        {/* Invoice Ref + Issue Date + Terms */}
        <div className="flex items-start justify-between gap-3 text-[10px]">
          <div>
            <span className={`block uppercase font-mono tracking-wider text-[8.5px] ${theme.mutedTextClass}`}>
              Billed By / Payee
            </span>
            <span className={`font-black text-sm uppercase tracking-tight block mt-0.5 ${theme.bodyTextClass}`}>
              {branding.clientOrBillerName || recipientName}
            </span>
            <span className={`text-[9px] font-mono block ${theme.mutedTextClass}`}>
              {branding.paymentTerms}
            </span>
          </div>
          <div className="text-right font-mono tabular-nums">
            <span className={`block uppercase tracking-wider text-[8.5px] ${theme.mutedTextClass}`}>
              Invoice No.
            </span>
            <span className={`font-bold text-[11px] block mt-0.5 ${theme.bodyTextClass}`}>
              {branding.invoiceNumber}
            </span>
            <span className={`text-[9px] block ${theme.mutedTextClass}`}>{issueDate}</span>
          </div>
        </div>

        {/* Center QR Block */}
        <div className="flex flex-col items-center justify-center py-1">
          <div className="relative p-3.5 bg-white rounded-2xl border border-[#D8D8E2] shadow-md">
            <QRCodeSVG
              value={qrValue}
              size={compact ? 144 : 164}
              level="H"
              includeMargin={false}
              bgColor="#FFFFFF"
              fgColor={theme.qrFgColor}
            />
            <div className="absolute inset-0 m-auto w-9 h-9 rounded-lg bg-[#252729] border-2 border-white flex items-center justify-center shadow">
              <span className="text-[10px] font-black tracking-tight text-[#F0F0F0]">FPB</span>
            </div>
          </div>
          <span className={`text-[8.5px] font-mono uppercase tracking-widest mt-2 ${theme.mutedTextClass}`}>
            Scan via First Pacific QR Pay Terminal
          </span>
        </div>

        {/* Amount Summary Box */}
        <div className={`${theme.subPanelClass} rounded-2xl p-3.5 flex items-center justify-between gap-3`}>
          <div className="min-w-0">
            <span className={`block text-[8.5px] font-mono uppercase tracking-wider ${theme.mutedTextClass}`}>
              Invoice Memo
            </span>
            <span className={`text-xs font-bold block truncate mt-0.5 ${theme.bodyTextClass}`}>
              {memo || 'Institutional QR Invoice Settlement'}
            </span>
          </div>
          <div className="text-right shrink-0">
            <span className={`block text-[8.5px] font-mono uppercase tracking-wider ${theme.mutedTextClass}`}>
              Amount Due
            </span>
            <span className={`text-lg font-black font-mono tabular-nums block ${isDarkSurface ? 'text-[#CDD1F6]' : 'text-[#252729]'}`}>
              {hasValidAmount
                ? `$${parsedAmt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                : 'Open Sum'}
            </span>
          </div>
        </div>

        {/* Optional Routing & Account Coordinates */}
        {branding.showRoutingCoordinates && (
          <div className={`${theme.subPanelClass} rounded-xl px-3.5 py-2.5 space-y-1 font-mono text-[9.5px] tabular-nums`}>
            <div className="flex justify-between gap-2">
              <span className={theme.mutedTextClass}>SETTLEMENT ACCT</span>
              <span className={`font-bold ${theme.bodyTextClass}`}>
                {account.nickname || account.type} · ****{(account.accountNumber || '0000').slice(-4)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className={theme.mutedTextClass}>ABA / ROUTING</span>
              <span className={`font-bold ${theme.bodyTextClass}`}>{account.routingNumber || '121000358'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className={theme.mutedTextClass}>SWIFT / BIC</span>
              <span className={`font-bold ${theme.bodyTextClass}`}>FPACUS33XXX</span>
            </div>
          </div>
        )}

        {/* Footer Signatory + Bottom-Right Attached Digital Bank Seal Stamp */}
        <div className="pt-2 border-t border-current/10 flex items-end justify-between gap-3 min-h-[58px]">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#96B3CA]" />
              <span className={`text-[9px] font-bold uppercase tracking-wider ${theme.bodyTextClass}`}>
                {branding.attachBankSeal ? 'Bank Seal Attached' : 'Standard QR Invoice'}
              </span>
            </div>
            <p className={`text-[9px] font-mono ${theme.mutedTextClass}`}>
              Signatory: {branding.signatoryName || 'Treasury Desk'}
            </p>
            <p className={`text-[8px] ${theme.mutedTextClass}`}>
              Member FDIC · OCC Regulated · Zero-Gas QR Rail
            </p>
          </div>

          {branding.attachBankSeal && branding.sealPlacement === 'bottom_right' && (
            <div className="-mt-3 -mb-1 shrink-0">
              <AttachedDigitalBankSeal
                style={branding.sealStyle}
                inscription={branding.sealInscription}
                invoiceNumber={branding.invoiceNumber}
                compact
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Exports the branded QR Invoice as PNG using html2canvas
 */
export async function exportBrandedQrInvoicePng(
  elementId: string,
  filename: string,
  theme: QrInvoiceBrandTheme
): Promise<boolean> {
  const el = document.getElementById(elementId);
  if (!el) return false;
  const bg = BANK_BRAND_THEMES[theme].swatch;
  const canvas = await html2canvas(el, {
    backgroundColor: bg,
    scale: 3,
    logging: false,
    useCORS: true,
  });
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  link.click();
  return true;
}

/**
 * Exports a First Pacific Bank certified PDF QR invoice complete with customizable branding
 * and optional official digital Bank Seal stamp(s).
 */
export async function exportBrandedQrInvoicePdf(params: {
  qrPayload: string;
  recipientName: string;
  account: Pick<Account, 'accountNumber' | 'routingNumber' | 'nickname' | 'type'>;
  amount?: string | number;
  memo?: string;
  branding: QrInvoiceBrandingConfig;
}): Promise<void> {
  const { qrPayload, recipientName, account, amount, memo, branding } = params;
  const theme = BANK_BRAND_THEMES[branding.theme];
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const parsedAmt = typeof amount === 'number' ? amount : parseFloat(String(amount || ''));
  const hasValidAmount = !isNaN(parsedAmt) && parsedAmt > 0;
  const formattedAmt = hasValidAmount
    ? `$${parsedAmt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`
    : 'Open / Variable Settlement Amount';

  // Background fill matching chosen Surface theme
  doc.setFillColor(...theme.pdfBgRgb);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  if (branding.showMicroSecurityBorder) {
    drawMicrotextSecurityBorders(doc);
  }

  if (branding.attachBankSeal && branding.sealPlacement === 'center_watermark') {
    drawRealisticDiagonalSecurityWatermark(doc, {
      primaryText: `FIRST PACIFIC BANK • ${branding.sealInscription}`,
      subText: `${branding.divisionLabel.toUpperCase()} ★ ${branding.invoiceNumber}`,
      opacity: 0.08,
      includeRepeatingStrands: true,
    });
  }

  // Branded Top Letterhead Banner
  doc.setFillColor(...theme.pdfHeaderRgb);
  doc.rect(0, 0, pageWidth, 42, 'F');
  doc.setFillColor(...theme.pdfAccentRgb);
  doc.rect(0, 42, pageWidth, 1.8, 'F');

  const isLavenderHeader = branding.theme === 'lavender';
  doc.setTextColor(isLavenderHeader ? 37 : 240, isLavenderHeader ? 39 : 240, isLavenderHeader ? 41 : 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('FIRST PACIFIC BANK', 18, 18);

  doc.setFontSize(9);
  doc.setTextColor(isLavenderHeader ? 84 : 150, isLavenderHeader ? 86 : 179, isLavenderHeader ? 87 : 202);
  doc.text(branding.divisionLabel.toUpperCase(), 18, 25);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('100 FIRST PACIFIC PLAZA, SUITE 4200, SAN FRANCISCO, CA 94105  |  SWIFT: FPACUS33XXX  |  FDIC #28491', 18, 32);

  // Invoice badge in header
  doc.setFillColor(240, 240, 240);
  doc.setDrawColor(...theme.pdfAccentRgb);
  doc.roundedRect(pageWidth - 74, 10, 56, 22, 2, 2, 'FD');
  doc.setTextColor(37, 39, 41);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('QR PAYMENT INVOICE', pageWidth - 46, 17, { align: 'center' });
  doc.setFont('courier', 'bold');
  doc.setFontSize(7.5);
  doc.text(branding.invoiceNumber, pageWidth - 46, 23, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.text(branding.paymentTerms.toUpperCase(), pageWidth - 46, 28.5, { align: 'center' });

  // Optional header seal placement
  if (branding.attachBankSeal && branding.sealPlacement === 'header_crest') {
    drawOfficialGoldFoilSeal(doc, pageWidth - 90, 21, 11, {
      title: 'FIRST PACIFIC',
      subtitle: branding.sealInscription,
    });
  }

  // Details Card
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(216, 216, 226);
  doc.setLineWidth(0.5);
  doc.roundedRect(16, 54, pageWidth - 32, 68, 3, 3, 'FD');

  doc.setTextColor(101, 101, 101);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('BILLED BY / BENEFICIARY', 22, 64);
  doc.text('ISSUE DATE & TERMS', 120, 64);

  doc.setTextColor(37, 39, 41);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(branding.clientOrBillerName || recipientName, 22, 71);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, 120, 71);
  doc.setFontSize(8.5);
  doc.setTextColor(84, 86, 87);
  doc.text(`Terms: ${branding.paymentTerms}`, 120, 77);
  doc.text(`Settlement Account: ${account.nickname || account.type}`, 22, 78);

  doc.setDrawColor(216, 216, 226);
  doc.line(22, 84, pageWidth - 22, 84);

  doc.setFont('courier', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(37, 39, 41);
  doc.text(`ACCOUNT NO: ${account.accountNumber}`, 22, 92);
  doc.text(`ABA ROUTING: ${account.routingNumber || '121000358'}`, 120, 92);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(84, 86, 87);
  doc.text(`Invoice Memo: ${memo || 'Institutional QR Settlement Request'}`, 22, 101);

  doc.setFillColor(230, 230, 238);
  doc.roundedRect(22, 106, pageWidth - 44, 12, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(37, 39, 41);
  doc.text('TOTAL INVOICE AMOUNT DUE', 27, 114);
  doc.setFont('courier', 'bold');
  doc.setFontSize(12);
  doc.text(formattedAmt, pageWidth - 27, 114, { align: 'right' });

  // Scannable QR Payment Block
  const qrDataUrl = await generateQrCodeDataUrl(qrPayload, 260);
  embedVerificationQrCodeBlock(doc, qrDataUrl, 16, 130, {
    width: pageWidth - 32,
    height: 44,
    transactionId: branding.invoiceNumber,
    verificationUrl: 'firstpacificbank.com/qr-pay',
  });

  // Signatory & Authorized Attestation Box
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(216, 216, 226);
  doc.roundedRect(16, 184, pageWidth - 32, 48, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(84, 86, 87);
  doc.text('AUTHORIZED BANK SIGNATORY & COMPLIANCE NOTICE', 22, 193);

  doc.setFont('times', 'italic');
  doc.setFontSize(16);
  doc.setTextColor(37, 39, 41);
  doc.text(branding.signatoryName || 'First Pacific Treasury Desk', 22, 206);
  doc.setDrawColor(150, 159, 179);
  doc.line(22, 209, 98, 209);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(101, 101, 101);
  doc.text(`${branding.divisionLabel} • First Pacific Bank N.A.`, 22, 215);
  doc.text('Scan the cryptographic QR code above using any First Pacific Bank scanner', 22, 221);
  doc.text('or Quick QR Pay portal to execute zero-latency verified settlement.', 22, 226);

  // Attach Digital Bank Seal Stamp onto PDF if toggled ON!
  if (branding.attachBankSeal) {
    if (branding.sealStyle === 'gold_notary') {
      drawOfficialGoldFoilSeal(doc, pageWidth - 42, 208, 17, {
        title: 'FIRST PACIFIC BANK',
        subtitle: branding.sealInscription,
        year: 'OCC #18642 • FDIC #28491',
      });
    } else if (branding.sealStyle === 'fedwire_stamp') {
      drawFedwireClearingStamp(doc, pageWidth - 84, 194, {
        ref: branding.invoiceNumber,
        amount: formattedAmt,
        isCredit: true,
      });
    } else if (branding.sealStyle === 'dual_official') {
      drawFedwireClearingStamp(doc, 16, 240, {
        ref: branding.invoiceNumber,
        amount: formattedAmt,
        isCredit: true,
      });
      drawBankNotaryCertifiedStamp(doc, pageWidth - 82, 238, {
        commissionNo: branding.invoiceNumber,
      });
      drawOfficialGoldFoilSeal(doc, pageWidth - 36, 208, 16, {
        title: 'FIRST PACIFIC BANK',
        subtitle: branding.sealInscription,
      });
    }
  }

  // Footer
  doc.setDrawColor(...theme.pdfAccentRgb);
  doc.line(16, pageHeight - 22, pageWidth - 16, pageHeight - 22);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(101, 101, 101);
  doc.text(
    `First Pacific Bank N.A. • ${branding.invoiceNumber} • Bank Seal: ${branding.attachBankSeal ? `ATTACHED (${branding.sealInscription})` : 'NOT ATTACHED'}`,
    pageWidth / 2,
    pageHeight - 15,
    { align: 'center' }
  );

  doc.save(`${branding.invoiceNumber}_FirstPacificBank.pdf`);
}

interface QrInvoiceCustomizerControlsProps {
  branding: QrInvoiceBrandingConfig;
  onChange: (next: QrInvoiceBrandingConfig) => void;
  accounts: Account[];
  selectedAccountId: string;
  onSelectAccount: (accId: string) => void;
  amount: string;
  onAmountChange: (val: string) => void;
  memo: string;
  onMemoChange: (val: string) => void;
}

export const QrInvoiceCustomizerControls: React.FC<QrInvoiceCustomizerControlsProps> = ({
  branding,
  onChange,
  accounts,
  selectedAccountId,
  onSelectAccount,
  amount,
  onAmountChange,
  memo,
  onMemoChange,
}) => {
  const update = (patch: Partial<QrInvoiceBrandingConfig>) => onChange({ ...branding, ...patch });

  return (
    <div className="space-y-4 text-left">
      {/* Invoice Core Details */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#545657] dark:text-[#96B3CA] mb-1.5">
            Settlement Account
          </label>
          <select
            value={selectedAccountId}
            onChange={(e) => onSelectAccount(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F0F0F0] dark:bg-[#1D1F21] border border-[#D8D8E2] dark:border-[#545657] text-xs font-semibold text-[#000000] dark:text-[#F0F0F0] outline-none focus:border-[#96B3CA]"
          >
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.nickname || acc.type} (****{acc.accountNumber.slice(-4)}) — $
                {acc.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#545657] dark:text-[#96B3CA] mb-1.5">
            Invoice Amount (USD)
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-[#656565]">
              $
            </span>
            <input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => onAmountChange(e.target.value)}
              placeholder="0.00 (Optional)"
              className="w-full pl-7 pr-3.5 py-2.5 rounded-xl bg-[#F0F0F0] dark:bg-[#1D1F21] border border-[#D8D8E2] dark:border-[#545657] text-xs font-mono font-bold text-[#000000] dark:text-[#F0F0F0] outline-none focus:border-[#96B3CA] tabular-nums"
            />
          </div>
        </div>
      </div>

      {/* Quick Amount Presets */}
      <div className="flex flex-wrap gap-1.5">
        {['150', '500', '1250', '5000'].map((val) => (
          <button
            key={val}
            type="button"
            onClick={() => onAmountChange(val)}
            className={`px-3 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all tabular-nums ${
              amount === val
                ? 'bg-[#252729] text-[#F0F0F0] border-[#252729]'
                : 'bg-[#F0F0F0] dark:bg-[#1D1F21] text-[#252729] dark:text-[#F0F0F0] border-[#D8D8E2] dark:border-[#545657] hover:border-[#96B3CA]'
            }`}
          >
            ${Number(val).toLocaleString()}
          </button>
        ))}
        {amount && (
          <button
            type="button"
            onClick={() => onAmountChange('')}
            className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-[#704C4A] bg-[#704C4A]/10 border border-[#704C4A]/30"
          >
            Clear
          </button>
        )}
      </div>

      {/* First Pacific Bank Branding Presets */}
      <div className="p-4 rounded-2xl bg-[#E6E6EE] dark:bg-[#1D1F21] border border-[#D8D8E2] dark:border-[#545657] space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black uppercase tracking-wider text-[#252729] dark:text-[#F0F0F0] flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-[#545657] dark:text-[#96B3CA]" />
            First Pacific Bank Brand Theme
          </span>
          <span className="text-[9px] font-mono text-[#656565] dark:text-[#96B3CA]">Live Brand Sync</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(Object.keys(BANK_BRAND_THEMES) as QrInvoiceBrandTheme[]).map((key) => {
            const item = BANK_BRAND_THEMES[key];
            const active = branding.theme === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => update({ theme: key })}
                className={`p-2 rounded-xl border text-left transition-all flex items-center gap-2 ${
                  active
                    ? 'bg-[#252729] text-[#F0F0F0] border-[#96B3CA] ring-1 ring-[#96B3CA]'
                    : 'bg-[#F0F0F0] dark:bg-[#252729] text-[#252729] dark:text-[#F0F0F0] border-[#D8D8E2] dark:border-[#545657]'
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-md border border-black/15 shrink-0"
                  style={{ backgroundColor: item.swatch }}
                />
                <span className="text-[10px] font-bold leading-tight truncate">{item.name}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <label className="block text-[9.5px] font-bold uppercase tracking-wider text-[#545657] dark:text-[#96B3CA] mb-1">
              Issuing Division
            </label>
            <select
              value={branding.divisionLabel}
              onChange={(e) => update({ divisionLabel: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#252729] border border-[#D8D8E2] dark:border-[#545657] text-xs font-semibold text-[#000000] dark:text-[#F0F0F0] outline-none"
            >
              {BANK_DIVISIONS.map((div) => (
                <option key={div} value={div}>
                  {div}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[9.5px] font-bold uppercase tracking-wider text-[#545657] dark:text-[#96B3CA] mb-1">
              Payment Terms
            </label>
            <select
              value={branding.paymentTerms}
              onChange={(e) => update({ paymentTerms: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#252729] border border-[#D8D8E2] dark:border-[#545657] text-xs font-semibold text-[#000000] dark:text-[#F0F0F0] outline-none"
            >
              {PAYMENT_TERMS_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[9.5px] font-bold uppercase tracking-wider text-[#545657] dark:text-[#96B3CA] mb-1">
              Invoice Reference #
            </label>
            <input
              type="text"
              value={branding.invoiceNumber}
              onChange={(e) => update({ invoiceNumber: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#252729] border border-[#D8D8E2] dark:border-[#545657] text-xs font-mono font-bold text-[#000000] dark:text-[#F0F0F0] outline-none"
            />
          </div>

          <div>
            <label className="block text-[9.5px] font-bold uppercase tracking-wider text-[#545657] dark:text-[#96B3CA] mb-1">
              Authorized Signatory
            </label>
            <input
              type="text"
              value={branding.signatoryName}
              onChange={(e) => update({ signatoryName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#252729] border border-[#D8D8E2] dark:border-[#545657] text-xs font-semibold text-[#000000] dark:text-[#F0F0F0] outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-[9.5px] font-bold uppercase tracking-wider text-[#545657] dark:text-[#96B3CA] mb-1">
            Invoice Memo / Purpose
          </label>
          <input
            type="text"
            value={memo}
            onChange={(e) => onMemoChange(e.target.value)}
            placeholder="e.g. Private Client Retainer — Q4 Advisory"
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#252729] border border-[#D8D8E2] dark:border-[#545657] text-xs font-medium text-[#000000] dark:text-[#F0F0F0] outline-none"
          />
        </div>
      </div>

      {/* Digital Bank Seal Stamp Attachment Module */}
      <div className="p-4 rounded-2xl bg-[#F0F0F0] dark:bg-[#1D1F21] border border-[#96B3CA]/60 dark:border-[#545657] space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#252729] text-[#96B3CA] flex items-center justify-center shrink-0">
              <Stamp className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-wide text-[#252729] dark:text-[#F0F0F0]">
                Attach Digital &apos;Bank Seal&apos; Stamp
              </h4>
              <p className="text-[10px] text-[#656565] dark:text-[#96B3CA]">
                Embeds an official First Pacific Bank charter seal &amp; clearing impression onto generated PNG/PDF invoices.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={branding.attachBankSeal}
            id="toggle-digital-bank-seal"
            onClick={() => update({ attachBankSeal: !branding.attachBankSeal })}
            className={`w-11 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer ${
              branding.attachBankSeal ? 'bg-[#252729] dark:bg-[#96B3CA]' : 'bg-[#D8D8E2] dark:bg-[#545657]'
            }`}
          >
            <span
              className={`block w-4 h-4 rounded-full bg-white dark:bg-[#252729] transition-transform ${
                branding.attachBankSeal ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {branding.attachBankSeal && (
          <div className="pt-2 border-t border-[#D8D8E2] dark:border-[#545657] space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'gold_notary' as BankSealStyle, label: 'Treasury Seal', desc: 'Embossed Crest' },
                { id: 'fedwire_stamp' as BankSealStyle, label: 'Clearing Stamp', desc: 'Fedwire RTGS' },
                { id: 'dual_official' as BankSealStyle, label: 'Dual Seal + Stamp', desc: 'Full Notarized' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => update({ sealStyle: s.id })}
                  className={`p-2 rounded-xl border text-left transition-all ${
                    branding.sealStyle === s.id
                      ? 'bg-[#252729] text-[#F0F0F0] border-[#96B3CA]'
                      : 'bg-white dark:bg-[#252729] text-[#252729] dark:text-[#F0F0F0] border-[#D8D8E2] dark:border-[#545657]'
                  }`}
                >
                  <span className="text-[10px] font-bold block">{s.label}</span>
                  <span className="text-[8.5px] opacity-75 font-mono block">{s.desc}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[9.5px] font-bold uppercase tracking-wider text-[#545657] dark:text-[#96B3CA] mb-1">
                  Seal Placement
                </label>
                <select
                  value={branding.sealPlacement}
                  onChange={(e) => update({ sealPlacement: e.target.value as BankSealPlacement })}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#252729] border border-[#D8D8E2] dark:border-[#545657] text-xs font-semibold text-[#000000] dark:text-[#F0F0F0] outline-none"
                >
                  <option value="bottom_right">Bottom-Right Footer Stamp</option>
                  <option value="header_crest">Header Crest Stamp</option>
                  <option value="center_watermark">Center Watermark Overlay</option>
                </select>
              </div>

              <div>
                <label className="block text-[9.5px] font-bold uppercase tracking-wider text-[#545657] dark:text-[#96B3CA] mb-1">
                  Seal Inscription
                </label>
                <select
                  value={branding.sealInscription}
                  onChange={(e) => update({ sealInscription: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#252729] border border-[#D8D8E2] dark:border-[#545657] text-xs font-semibold text-[#000000] dark:text-[#F0F0F0] outline-none"
                >
                  {SEAL_INSCRIPTIONS.map((ins) => (
                    <option key={ins} value={ins}>
                      {ins}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Display Checkboxes */}
        <div className="flex flex-wrap gap-4 pt-1 text-[11px] font-semibold text-[#252729] dark:text-[#F0F0F0]">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={branding.showMicroSecurityBorder}
              onChange={(e) => update({ showMicroSecurityBorder: e.target.checked })}
              className="rounded accent-[#252729]"
            />
            <span>Show Bank Micro-Security Band</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={branding.showRoutingCoordinates}
              onChange={(e) => update({ showRoutingCoordinates: e.target.checked })}
              className="rounded accent-[#252729]"
            />
            <span>Include Routing &amp; SWIFT Coordinates</span>
          </label>
        </div>
      </div>
    </div>
  );
};
