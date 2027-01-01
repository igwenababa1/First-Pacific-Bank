import React, { useMemo } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ShieldCheck } from 'lucide-react';
import { formatQrCurrency } from '../../utils/bankingQrParser';

/**
 * Self-contained inline SVG crest for First Pacific Bank.
 * Encoded as a data URL so QR codes render crisply offline and export cleanly
 * to PNG/PDF without CORS tainting or external image failures.
 */
export const FPB_QR_CREST_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect x="2" y="2" width="60" height="60" rx="16" fill="#0F172A" stroke="#FFFFFF" stroke-width="4"/>
  <path d="M16 25L32 14L48 25H16Z" fill="#10B981"/>
  <rect x="19" y="28" width="4.5" height="16" rx="1" fill="#FFFFFF"/>
  <rect x="26.2" y="28" width="4.5" height="16" rx="1" fill="#FFFFFF"/>
  <rect x="33.3" y="28" width="4.5" height="16" rx="1" fill="#FFFFFF"/>
  <rect x="40.5" y="28" width="4.5" height="16" rx="1" fill="#FFFFFF"/>
  <rect x="16" y="46.5" width="32" height="3.5" rx="1.5" fill="#10B981"/>
</svg>`;

export const FPB_QR_CREST_DATA_URL = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(FPB_QR_CREST_SVG)}`;

export interface BrandedQrCodeProps {
  value: string;
  size?: number;
  fgColor?: string;
  showEmblem?: boolean;
  showFooter?: boolean;
  footerLabel?: string;
  showFrame?: boolean;
  className?: string;
  id?: string;
  title?: string;
  onClick?: () => void;
}

/**
 * Minimal, institutional QR code component.
 * ALWAYS enforces a crisp #FFFFFF quiet-zone background in both light and dark
 * themes so physical phone cameras and banking terminals scan reliably.
 */
export const BrandedQrCode: React.FC<BrandedQrCodeProps> = ({
  value,
  size = 196,
  fgColor = '#0F172A',
  showEmblem = true,
  showFooter = false,
  footerLabel = 'First Pacific · Verified',
  showFrame = true,
  className = '',
  id,
  title,
  onClick,
}) => {
  const emblemSize = Math.max(28, Math.round(size * 0.2));

  const imageSettings = useMemo(
    () =>
      showEmblem
        ? {
            src: FPB_QR_CREST_DATA_URL,
            height: emblemSize,
            width: emblemSize,
            excavate: true,
          }
        : undefined,
    [showEmblem, emblemSize]
  );

  return (
    <div
      id={id}
      title={title}
      onClick={onClick}
      data-keep-light="true"
      className={`inline-flex flex-col items-center select-none ${
        showFrame
          ? 'bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-[0_8px_30px_rgba(15,23,42,0.08)]'
          : 'bg-white rounded-2xl p-2'
      } ${onClick ? 'cursor-pointer transition-transform active:scale-[0.98]' : ''} ${className}`}
      style={{ backgroundColor: '#FFFFFF' }}
    >
      <div className="relative flex items-center justify-center rounded-xl bg-white" style={{ backgroundColor: '#FFFFFF' }}>
        <QRCodeSVG
          value={value || 'https://firstpacific.bank'}
          size={size}
          level="H"
          includeMargin={false}
          bgColor="#FFFFFF"
          fgColor={fgColor}
          imageSettings={imageSettings}
        />
      </div>

      {showFooter && (
        <div className="mt-3 pt-2.5 border-t border-slate-100 w-full flex items-center justify-center gap-1.5 text-[10px] font-semibold tracking-wide text-slate-600">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span className="truncate">{footerLabel}</span>
        </div>
      )}
    </div>
  );
};

export interface ExportBrandedQrPngOptions {
  qrPayload: string;
  recipientName: string;
  accountNumber: string;
  routingNumber?: string;
  bankName?: string;
  amount?: number;
  currency?: string;
  memo?: string;
  filename?: string;
}

/**
 * Draws a crisp, print-ready institutional PNG payment card with embedded QR
 * code, First Pacific crest, account metadata, and optional requested amount.
 * Uses the `qrcode` package directly so it NEVER suffers from CORS tainting.
 */
export async function exportBrandedQrPng({
  qrPayload,
  recipientName,
  accountNumber,
  routingNumber,
  bankName = 'First Pacific Bank, N.A.',
  amount,
  currency = 'USD',
  memo,
  filename,
}: ExportBrandedQrPngOptions): Promise<string> {
  const QRCodeModule = await import('qrcode');
  const QRCode = QRCodeModule.default || QRCodeModule;

  const width = 900;
  const height = 1180;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // Subtle architectural background
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, width, height);

  // Outer white card with subtle border
  const pad = 48;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;
  drawRoundedRect(ctx, pad, pad, cardW, cardH, 40);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Minimal emerald top bar
  ctx.save();
  drawRoundedRect(ctx, pad, pad, cardW, 12, 6);
  ctx.clip();
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(pad, pad, cardW, 12);
  ctx.fillStyle = '#059669';
  ctx.fillRect(pad, pad, cardW * 0.35, 12);
  ctx.restore();

  // Bank header
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 28px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(bankName.toUpperCase(), width / 2, 134);

  ctx.fillStyle = '#059669';
  ctx.font = '600 18px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('SCAN TO PAY  •  VERIFIED ACCOUNT', width / 2, 168);

  // Divider
  ctx.strokeStyle = '#F1F5F9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(120, 200);
  ctx.lineTo(width - 120, 200);
  ctx.stroke();

  // Account holder name
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 38px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(truncateText(recipientName || 'Account Holder', 28), width / 2, 266);

  // Optional requested amount badge
  let qrTopY = 320;
  if (typeof amount === 'number' && amount > 0) {
    const amtText = `${formatQrCurrency(amount, currency)} ${currency}`;
    ctx.fillStyle = '#ECFDF5';
    drawRoundedRect(ctx, width / 2 - 175, 290, 350, 56, 28);
    ctx.fill();
    ctx.strokeStyle = '#A7F3D0';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#065F46';
    ctx.font = '700 28px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(amtText, width / 2, 328);
    qrTopY = 376;
  }

  // Generate razor-sharp QR data URL directly onto canvas
  const qrSize = 460;
  const qrDataUrl: string = await QRCode.toDataURL(qrPayload, {
    width: qrSize,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#0F172A',
      light: '#FFFFFF',
    },
  });

  const qrImg = await loadImage(qrDataUrl);
  const qrFramePad = 24;
  const qrX = (width - qrSize) / 2;
  drawRoundedRect(
    ctx,
    qrX - qrFramePad,
    qrTopY - qrFramePad,
    qrSize + qrFramePad * 2,
    qrSize + qrFramePad * 2,
    32
  );
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.drawImage(qrImg, qrX, qrTopY, qrSize, qrSize);

  // Draw inline crest center emblem safely
  try {
    const crestImg = await loadImage(FPB_QR_CREST_DATA_URL);
    const crestSize = 86;
    ctx.drawImage(
      crestImg,
      width / 2 - crestSize / 2,
      qrTopY + qrSize / 2 - crestSize / 2,
      crestSize,
      crestSize
    );
  } catch {
    // Proceed without center crest if SVG image loading is blocked
  }

  // Account details box
  const metaY = qrTopY + qrSize + 72;
  drawRoundedRect(ctx, 110, metaY, width - 220, memo ? 132 : 98, 20);
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const maskedAcc =
    accountNumber && accountNumber.length > 4
      ? `•••• ${accountNumber.slice(-4)}`
      : accountNumber || '—';

  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748B';
  ctx.font = '600 18px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('ACCOUNT', 146, metaY + 40);
  if (routingNumber) {
    ctx.fillText('ROUTING', 146, metaY + 76);
  }
  if (memo) {
    ctx.fillText('MEMO', 146, metaY + 110);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(maskedAcc, width - 146, metaY + 40);
  if (routingNumber) {
    ctx.fillText(routingNumber, width - 146, metaY + 76);
  }
  if (memo) {
    ctx.font = '600 19px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(truncateText(memo, 32), width - 146, metaY + 110);
  }

  // Subtle footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 16px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('Point any banking app or phone camera at this code to pay securely.', width / 2, height - 86);

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  const safeName = (recipientName || 'FPB_Account').replace(/[^a-zA-Z0-9]+/g, '_');
  link.download = filename || `FPB_QR_${safeName}.png`;
  link.href = dataUrl;
  link.click();
  return dataUrl;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function truncateText(text: string, maxLen: number): string {
  if (!text) return '';
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}
