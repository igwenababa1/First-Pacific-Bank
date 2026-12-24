
import { BRANDING_CONFIG } from '../components/constants';
import { OFFICIAL_BANKING_MEDIA, EMAIL_HEADER_BANNERS, getEmailBackdropForContext, getEmailBannerGalleryForContext, getSingleEmailBannerForContext, resolvePublicAssetUrl } from '../components/bankingImageAssets';
import { authFetch } from './authSession';
import { HolidayId, detectHolidayForDate, getCelebrationPreset, CelebrationWishContent } from '../utils/celebrations';

// --- SECURE CDN-HOSTED ASSET LIBRARY FOR HIGH-RESOLUTION LOGOS AND SEALS ---
export const SECURE_CDN_ASSETS = {
    BANK_LOGO: 'https://cdn.jsdelivr.net/gh/tailwindlabs/heroicons@v2.0.18/src/24/solid/academic-cap.svg',
    OFFICIAL_SEAL: 'https://cdn.jsdelivr.net/gh/tailwindlabs/heroicons@v2.0.18/src/24/solid/shield-check.svg',
    SECURITY_WATERMARK: 'https://cdn.jsdelivr.net/gh/tailwindlabs/heroicons@v2.0.18/src/24/solid/lock-closed.svg',
    LETTERHEAD_CREST: 'https://cdn.jsdelivr.net/gh/tailwindlabs/heroicons@v2.0.18/src/24/solid/globe-alt.svg'
};

const cdnAssetCache: Record<string, string> = {};

export const fetchCdnAsset = async (key: keyof typeof SECURE_CDN_ASSETS, fallbackSvg: string): Promise<string> => {
    const url = SECURE_CDN_ASSETS[key];
    if (cdnAssetCache[url]) {
        return cdnAssetCache[url];
    }
    try {
        const response = await fetch(url, { signal: AbortSignal.timeout && AbortSignal.timeout(1500) });
        if (response.ok) {
            const text = await response.text();
            if (text && text.includes('<svg')) {
                // Style and cleanse the SVG
                const cleanedSvg = text
                    .replace(/class="[^"]*"/g, '')
                    .replace(/width="[^"]*"/g, '')
                    .replace(/height="[^"]*"/g, '')
                    .replace(/fill="[^"]*"/g, 'fill="currentColor"');
                cdnAssetCache[url] = cleanedSvg;
                return cleanedSvg;
            }
        }
    } catch (error) {
        console.warn(`[CDN_ASSET] Failed to fetch CDN asset [${key}]. Falling back silently`, error);
    }
    return fallbackSvg;
};

export const getCdnAssetSync = (key: keyof typeof SECURE_CDN_ASSETS, fallbackSvg: string): string => {
    const url = SECURE_CDN_ASSETS[key];
    return cdnAssetCache[url] || fallbackSvg;
};

// Start background asset fetching triggers immediately at module load time
if (typeof window !== 'undefined' || typeof global !== 'undefined') {
    Object.keys(SECURE_CDN_ASSETS).forEach(key => {
        fetchCdnAsset(key as any, '').catch(() => {});
    });
}

export interface EmailResponse {
    success: boolean;
    messageId?: string;
    error?: string;
}

const recentlySentEmails = new Map<string, number>();
const COOLDOWN_MS = 3000; // Short duplicate-burst guard so distinct transactions always send

const LEGACY_ISSUER_REGEX = /private\s*(?:wealth|client)\s*enclave|sovereign\s*elite\s*portfolios/gi;

export const sanitizeBrandCopy = (text?: string): string => {
    if (!text) return '';
    return text.replace(LEGACY_ISSUER_REGEX, 'First Pacific Bank');
};

export const sanitizeIssuerName = (issuer?: string, fallback = 'First Pacific Bank'): string => {
    const trimmed = (issuer || '').trim();
    if (!trimmed) return fallback;
    if (/private\s*(?:wealth|client)\s*enclave|sovereign\s*elite\s*portfolios|global\s*private\s*bank/i.test(trimmed)) {
        return 'First Pacific Bank';
    }
    return trimmed;
};

/**
 * Sends a secure, HTML-formatted email via the institutional gateway.
 */
export const sendEmail = async (to: string, subject: string, htmlBody: string, attachments?: {filename: string, content: string}[]): Promise<EmailResponse> => {
    const cleanSubject = sanitizeBrandCopy(subject);
    const cleanHtmlBody = sanitizeBrandCopy(htmlBody);
    const normalizedTo = (to || '').toLowerCase().trim();
    const digest = `${(cleanHtmlBody || '').length}:${(cleanHtmlBody || '').slice(-120)}`;
    const emailKey = `${normalizedTo}:${cleanSubject}:${digest}`;
    const now = Date.now();
    const lastSent = recentlySentEmails.get(emailKey);
    
    if (lastSent && now - lastSent < COOLDOWN_MS) {
        console.warn(`[EMAIL_GATEWAY] Cooldown active for ${to} on "${subject}". Preventing duplicate dispatch.`);
        return { success: true, messageId: 'cooldown-skipped', error: 'Skipped due to duplicate burst cooldown.' };
    }
    
    recentlySentEmails.set(emailKey, now);

    try {
        console.log(`[EMAIL_GATEWAY] Dispatching to backend for: ${to}`);

        let preferredLanguage = 'en';
        if (typeof document !== 'undefined') {
            const match = document.cookie.match(/(^|;) ?googtrans=([^;]*)(;|$)/);
            if (match) {
                preferredLanguage = match[2].split('/')[2] || 'en';
            }
        }

        const response = await authFetch('/api/send-email', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ to, subject: cleanSubject, htmlBody: cleanHtmlBody, attachments, preferredLanguage })
        });

        const contentType = (response.headers.get('content-type') || '').toLowerCase();
        const responseText = await response.text();
        let data: any = null;

        if (responseText) {
            const trimmed = responseText.trim();
            const looksLikeHtml = contentType.includes('text/html') || /^<!doctype|^<html/i.test(trimmed);
            if (!looksLikeHtml) {
                try {
                    data = JSON.parse(trimmed);
                } catch {
                    data = null;
                }
            }
        } else {
            data = {};
        }

        if (data === null) {
            const statusLabel = response.status === 502 || response.status === 503 || response.status === 504
                ? `Email gateway is temporarily unavailable (HTTP ${response.status}). Please retry shortly.`
                : `Unexpected server response (HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}).`;
            console.warn(`[EMAIL-GATEWAY] Non-JSON response received (HTTP ${response.status}, content-type: ${contentType || 'unknown'}).`);
            return { success: false, error: statusLabel };
        }

        if (!response.ok) {
            console.warn('[EMAIL-GATEWAY] Backend Error:', data);
            return { success: false, error: data.error || `HTTP Error: ${response.status}` };
        }

        if (!data.success) {
            console.warn('[EMAIL-GATEWAY] API Rejected:', data.error);
            return { success: false, error: data.error };
        }

        console.log('[EMAIL-GATEWAY] Email Sent via Backend. ID:', data.messageId);
        return { success: true, messageId: data.messageId };

    } catch (error: any) {
        console.warn('[EMAIL-GATEWAY] Network transport failed:', error);
        return { success: false, error: error.message };
    }
};

// Helper to generate dynamic cryptographic checksums to establish trust
export const generateSecurityHash = (length: number): string => {
    let result = '';
    const chars = 'abcdef0123456789';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
};

// Central logo generation function returning official First Pacific Bank logo (dynamic SVG code)
export const getLogoSvgMark = (size = 52): string => `
<svg width="${size}" height="${size}" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style="display: block; margin: 0 auto;">
    <defs>
        <radialGradient id="navyBG-receipt" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
            <stop offset="0%" stop-color="#09090b" />
            <stop offset="70%" stop-color="#000000" />
            <stop offset="100%" stop-color="#03060E" />
        </radialGradient>
        <linearGradient id="goldLeft-receipt" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#BE9648" />
            <stop offset="30%" stop-color="#F3E5AB" />
            <stop offset="70%" stop-color="#9A7A35" />
            <stop offset="100%" stop-color="#5E481D" />
        </linearGradient>
        <linearGradient id="goldRight-receipt" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FFF4D0" />
            <stop offset="35%" stop-color="#D4AF37" />
            <stop offset="70%" stop-color="#AA7C11" />
            <stop offset="100%" stop-color="#896008" />
        </linearGradient>
        <linearGradient id="goldCore-receipt" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#AA7C11" />
            <stop offset="50%" stop-color="#FFF4D0" />
            <stop offset="100%" stop-color="#FFFFFF" />
        </linearGradient>
        <linearGradient id="waveGold-receipt" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#AA7C11" stop-opacity="0.1" />
            <stop offset="50%" stop-color="#FFF4D0" stop-opacity="0.6" />
            <stop offset="100%" stop-color="#AA7C11" stop-opacity="0.1" />
        </linearGradient>
    </defs>
    <circle cx="50" cy="50" r="48" fill="url(#navyBG-receipt)" stroke="url(#goldRight-receipt)" stroke-width="1.5" />
    <circle cx="50" cy="50" r="44" stroke="url(#goldLeft-receipt)" stroke-width="0.5" stroke-dasharray="2 2" opacity="0.4" />
    <line x1="50" y1="15" x2="50" y2="85" stroke="url(#goldRight-receipt)" stroke-width="0.5" opacity="0.35" />
    <line x1="15" y1="50" x2="85" y2="50" stroke="url(#goldRight-receipt)" stroke-width="0.5" opacity="0.35" />
    <circle cx="50" cy="50" r="38" stroke="url(#goldLeft-receipt)" stroke-width="0.5" stroke-dasharray="4 4" opacity="0.4" />
    <circle cx="50" cy="50" r="30" stroke="url(#goldRight-receipt)" stroke-width="0.75" opacity="0.25" />
    <path d="M50 20 L22 82 L50 67 Z" fill="url(#goldLeft-receipt)" />
    <path d="M50 20 L78 82 L50 67 Z" fill="url(#goldRight-receipt)" />
    <path d="M50 20 L50 67" stroke="#FFF4D0" stroke-width="1" stroke-linecap="round" opacity="0.55" />
    <path d="M50 32 L53 38 L50 44 L47 38 Z" fill="url(#goldCore-receipt)" />
    <path d="M28 78 Q39 74 50 78 T72 78" stroke="url(#waveGold-receipt)" stroke-width="1.2" fill="none" opacity="0.5" />
    <path d="M34 82 Q42 79 50 82 T66 82" stroke="url(#waveGold-receipt)" stroke-width="0.8" fill="none" opacity="0.3" />
</svg>
`;

export const getLogoModern = (size = 52): string => `
<svg width="${size}" height="${size}" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style="display: block; margin: 0 auto;">
    <defs>
        <radialGradient id="modBG" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#1E293B" />
            <stop offset="100%" stop-color="#0F172A" />
        </radialGradient>
        <linearGradient id="goldMod" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FFF4D0" />
            <stop offset="100%" stop-color="#BE9648" />
        </linearGradient>
    </defs>
    <polygon points="50,10 85,30 85,70 50,90 15,70 15,30" fill="url(#modBG)" stroke="url(#goldMod)" stroke-width="2" />
    <polygon points="50,18 78,34 78,66 50,82 22,66 22,34" stroke="url(#goldMod)" stroke-width="0.5" stroke-dasharray="2 2" opacity="0.5" />
    <circle cx="50" cy="50" r="16" stroke="url(#goldMod)" stroke-width="1" />
    <path d="M50,22 L50,78 M24,50 L76,50" stroke="url(#goldMod)" stroke-width="0.5" opacity="0.3" />
    <polygon points="50,38 56,50 50,62 44,50" fill="url(#goldMod)" />
</svg>
`;

export const getLogoMinimal = (size = 52): string => `
<svg width="${size}" height="${size}" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style="display: block; margin: 0 auto;">
    <circle cx="50" cy="50" r="42" stroke="#475569" stroke-width="1" />
    <circle cx="50" cy="50" r="36" stroke="#D4AF37" stroke-width="1.5" />
    <path d="M50,14 C60,14 70,25 70,50 C70,75 60,86 50,86 C40,86 30,75 30,50 C30,25 40,14 50,14 Z" stroke="#D4AF37" stroke-width="1" stroke-dasharray="3 3" opacity="0.7" />
    <line x1="18" y1="50" x2="82" y2="50" stroke="#475569" stroke-width="1" opacity="0.5" />
    <circle cx="50" cy="50" r="6" fill="#D4AF37" />
</svg>
`;

export const getLogoSvgByStyle = (style: 'classic' | 'modern' | 'minimal' = 'classic', size = 50): string => {
    const crestColor = '#0f172a';
    const goldColor = '#b45309';

    if (style === 'modern') {
        return `
        <table cellpadding="0" cellspacing="0" border="0" align="center" style="margin: 0 auto; border-collapse: collapse;">
          <tr>
            <td align="center" valign="middle">
              <div style="width: ${size}px; height: ${size}px; background-color: #ffffff; border: 2px solid #0f172a; border-radius: 10px; text-align: center; display: inline-block;">
                <table cellpadding="0" cellspacing="0" border="0" width="100%" height="100%">
                  <tr>
                    <td align="center" valign="middle" style="font-family: 'Georgia', serif; font-size: ${Math.round(size * 0.34)}px; font-weight: bold; color: #0f172a; padding: 0; line-height: ${size}px; letter-spacing: 0.5px;">
                      FPB
                    </td>
                  </tr>
                </table>
              </div>
            </td>
          </tr>
        </table>
        `;
    }

    if (style === 'minimal') {
        return `
        <table cellpadding="0" cellspacing="0" border="0" align="center" style="margin: 0 auto; border-collapse: collapse;">
          <tr>
            <td align="center" valign="middle">
              <div style="width: ${size}px; height: ${size}px; background-color: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 50%; text-align: center; display: inline-block;">
                <table cellpadding="0" cellspacing="0" border="0" width="100%" height="100%">
                  <tr>
                    <td align="center" valign="middle" style="font-family: Georgia, 'Times New Roman', serif; font-size: ${Math.round(size * 0.36)}px; font-weight: bold; color: #0f172a; padding: 0; line-height: ${size}px; letter-spacing: 0.5px;">
                      FPB
                    </td>
                  </tr>
                </table>
              </div>
            </td>
          </tr>
        </table>
        `;
    }

    return `
    <table cellpadding="0" cellspacing="0" border="0" align="center" style="margin: 0 auto; border-collapse: collapse;">
      <tr>
        <td align="center" valign="middle">
          <div style="width: ${size}px; height: ${size}px; border-radius: 50%; background-color: #ffffff; border: 2px solid ${goldColor}; text-align: center; display: inline-block;">
            <table cellpadding="0" cellspacing="0" border="0" width="100%" height="100%">
              <tr>
                <td align="center" valign="middle" style="font-family: 'Georgia', 'Times New Roman', Times, serif; font-size: ${Math.round(size * 0.34)}px; font-weight: bold; color: ${crestColor}; letter-spacing: 0.6px; padding: 0; line-height: ${size}px; text-transform: uppercase;">
                  FPB
                </td>
              </tr>
            </table>
          </div>
        </td>
      </tr>
    </table>
    `;
};

export interface BrandOptions {
    logoStyle?: 'classic' | 'modern' | 'minimal';
    primaryColor?: string;
    borderColor?: string;
    securityBadges?: string[];
    securityBadgeText?: string;
    officialSealUrl?: string;
    customDisclaimer?: string;
    customIssuer?: string;
    bannerUrl?: string;
    emailTheme?: 'classic' | 'chase' | 'bofa' | 'boe';
    celebrationHoliday?: HolidayId;
}

/**
 * Core Standardized CSS Style Guide & Email Skeleton
 */
export interface SkeletonOptions extends BrandOptions {
    referenceId?: string;
    signHash?: string;
    checkHash?: string;
    actionText?: string;
    actionUrl?: string;
    subtitle?: string;
    isReceipt?: boolean;
}

export const resolveBankingBannerUrl = (bannerUrl?: string, theme?: string, contextText?: string): string => {
    return getSingleEmailBannerForContext(contextText || '', theme || 'classic', bannerUrl);
};

export const resolveBankingBannerGallery = (bannerUrl?: string, theme?: string, contextText?: string): string[] => {
    return getEmailBannerGalleryForContext(contextText || '', theme || 'classic', bannerUrl);
};

export const getEmailVerifiedTrustBarHtml = (_darkSurface = false): string => {
    const trustedUrl = resolvePublicAssetUrl(OFFICIAL_BANKING_MEDIA.trusted100Badge.path);
    const verifiedBlueUrl = resolvePublicAssetUrl(OFFICIAL_BANKING_MEDIA.verifiedBlueBadge.path);
    const reviewsUrl = resolvePublicAssetUrl(OFFICIAL_BANKING_MEDIA.verifiedReviewsSeal.path);
    const qualityUrl = resolvePublicAssetUrl(OFFICIAL_BANKING_MEDIA.bestQualitySeal.path);

    return `
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 18px 0 6px 0; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
        <tr>
            <td align="center" style="padding: 10px 12px;">
                <table cellpadding="0" cellspacing="0" border="0" style="margin: 0 auto;">
                    <tr>
                        <td align="center" valign="middle" style="padding: 0 6px;">
                            <div style="width: 30px; height: 30px; border-radius: 50%; background-color: #ffffff; padding: 2px; border: 1px solid #e2e8f0; overflow: hidden; display: inline-block; vertical-align: middle;">
                                <img src="${verifiedBlueUrl}" alt="KYC Verified" width="26" height="26" style="width: 26px; height: 26px; object-fit: contain; display: block;" referrerpolicy="no-referrer" />
                            </div>
                        </td>
                        <td align="center" valign="middle" style="padding: 0 6px;">
                            <div style="width: 30px; height: 30px; border-radius: 50%; background-color: #ffffff; padding: 2px; border: 1px solid #e2e8f0; overflow: hidden; display: inline-block; vertical-align: middle;">
                                <img src="${trustedUrl}" alt="100% Trusted" width="26" height="26" style="width: 26px; height: 26px; object-fit: contain; display: block;" referrerpolicy="no-referrer" />
                            </div>
                        </td>
                        <td align="center" valign="middle" style="padding: 0 6px;">
                            <div style="width: 30px; height: 30px; border-radius: 50%; background-color: #ffffff; padding: 2px; border: 1px solid #e2e8f0; overflow: hidden; display: inline-block; vertical-align: middle;">
                                <img src="${reviewsUrl}" alt="Verified Reviews" width="26" height="26" style="width: 26px; height: 26px; object-fit: contain; display: block;" referrerpolicy="no-referrer" />
                            </div>
                        </td>
                        <td align="center" valign="middle" style="padding: 0 6px;">
                            <div style="width: 30px; height: 30px; border-radius: 50%; background-color: #ffffff; padding: 2px; border: 1px solid #e2e8f0; overflow: hidden; display: inline-block; vertical-align: middle;">
                                <img src="${qualityUrl}" alt="Best Quality" width="26" height="26" style="width: 26px; height: 26px; object-fit: contain; display: block;" referrerpolicy="no-referrer" />
                            </div>
                        </td>
                        <td valign="middle" style="padding-left: 10px; text-align: left;">
                            <div style="font-family: Arial, sans-serif; font-size: 9.5px; font-weight: 700; color: #334155; letter-spacing: 0.5px; text-transform: uppercase;">
                                Institutional Trust &amp; Compliance Verified
                            </div>
                            <div style="font-family: monospace; font-size: 8.5px; color: #64748b; margin-top: 2px;">
                                OCC Charter #441829 &bull; Member FDIC &bull; Customer Care Audited
                            </div>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>`;
};

const getEmailHolidayTagline = (holidayId: HolidayId): { label: string; accent: string; bg: string; symbol: string } | null => {
    switch (holidayId) {
        case 'christmas':
            return { label: 'Merry Christmas · Season’s Greetings', accent: '#991B1B', bg: '#FEF2F2', symbol: '★' };
        case 'new_year':
            return { label: 'Happy New Year · Wishes of Prosperity', accent: '#92400E', bg: '#FFFBEB', symbol: '✦' };
        case 'valentines':
            return { label: "Happy Lover's Day · Warmest Wishes", accent: '#9F1239', bg: '#FFF1F2', symbol: '♥' };
        case 'easter':
            return { label: 'Happy Easter · Wishes of Renewal & Peace', accent: '#065F46', bg: '#ECFDF5', symbol: '✿' };
        case 'womens_day':
            return { label: "International Women's Day · Celebrating Excellence", accent: '#5B21B6', bg: '#F5F3FF', symbol: '❖' };
        case 'independence':
            return { label: 'Happy Independence Day · Heritage Greetings', accent: '#1E40AF', bg: '#EFF6FF', symbol: '★' };
        case 'halloween':
            return { label: 'Festive Autumn & Halloween Greetings', accent: '#9A3412', bg: '#FFF7ED', symbol: '◐' };
        case 'thanksgiving':
            return { label: 'Happy Thanksgiving · With Gratitude', accent: '#92400E', bg: '#FFFBEB', symbol: '❦' };
        default:
            return null;
    }
};

export const getCenteredBankLogoHeaderHtml = (options?: BrandOptions, maxWidth = 600): string => {
    const logoStyle = options?.logoStyle || 'classic';
    const issuerName = sanitizeIssuerName(options?.customIssuer, 'First Pacific Bank');
    const logoHtml = getLogoSvgByStyle(logoStyle, 48);
    const activeHoliday = options?.celebrationHoliday || detectHolidayForDate(new Date());
    const holidayTag = activeHoliday !== 'none' ? getEmailHolidayTagline(activeHoliday) : null;

    return `
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; max-width: ${maxWidth}px; margin: 0 auto; background-color: #ffffff; border-bottom: 1px solid #e2e8f0; border-collapse: collapse;">
        ${holidayTag ? `
        <tr>
            <td align="center" style="padding: 8px 16px; background-color: ${holidayTag.bg}; border-bottom: 1px solid #e2e8f0; text-align: center;">
                <span style="font-family: Georgia, 'Times New Roman', serif; font-size: 11px; font-weight: 700; color: ${holidayTag.accent}; letter-spacing: 0.9px; text-transform: uppercase;">
                    ${holidayTag.symbol} &nbsp; ${holidayTag.label} &nbsp; ${holidayTag.symbol}
                </span>
            </td>
        </tr>
        ` : ''}
        <tr>
            <td align="center" style="padding: 26px 24px 20px 24px; background-color: #ffffff; text-align: center;">
                ${logoHtml}
                <div style="font-family: Georgia, 'Times New Roman', serif; font-size: 16px; font-weight: 700; color: #0f172a; letter-spacing: 1.6px; text-transform: uppercase; margin-top: 10px;">
                    ${issuerName}
                </div>
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10px; font-weight: 600; color: #64748b; letter-spacing: 1px; text-transform: uppercase; margin-top: 3px;">
                    Member FDIC &bull; OCC Chartered &bull; United States Private &amp; Commercial Banking
                </div>
            </td>
        </tr>
    </table>
    `;
};

export const getPremiumBrandedBannerHtml = (bannerUrl: string, options?: any, maxWidth = 600, noPadding = true) => {
    const primaryColor = options?.primaryColor || '#b45309';
    const theme = options?.emailTheme || 'classic';
    const contextText = options?.contextText || '';
    const singleBanner = getSingleEmailBannerForContext(contextText, theme, bannerUrl);
    const paddingStyle = noPadding ? 'padding: 0; margin: 0;' : 'padding: 12px 20px 0 20px;';
    const radiusStyle = noPadding ? 'border-radius: 0;' : 'border-radius: 8px;';

    return `
    <div style="background-color: #ffffff; ${paddingStyle}">
        ${getCenteredBankLogoHeaderHtml(options, maxWidth)}
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; max-width: ${maxWidth}px; margin: 0 auto; ${radiusStyle} overflow: hidden; background-color: #ffffff; border-bottom: 2px solid ${primaryColor}; border-collapse: collapse;">
            <tr>
                <td width="100%" valign="top" style="padding: 0; margin: 0; line-height: 0; background-color: #0f172a;">
                    <img src="${singleBanner}" alt="First Pacific Bank, N.A. — Official Banking Correspondence" width="${maxWidth}" height="196" style="width: 100%; height: 196px; object-fit: cover; display: block; border: 0; outline: none;" referrerpolicy="no-referrer" />
                </td>
            </tr>
        </table>
    </div>
    `;
};

export const getStandardEmailSkeleton = (
    title: string,
    innerHtml: string,
    options?: SkeletonOptions
) => {
    const currentYear = new Date().getFullYear();
    const referenceId = options?.referenceId || 'FPB-' + Math.random().toString(36).substring(2, 10).toUpperCase();
    const theme = options?.emailTheme || 'classic';

    let accentColor = options?.primaryColor || '#b45309';
    if (theme === 'chase') {
        accentColor = '#1d4ed8';
    } else if (theme === 'bofa') {
        accentColor = '#1e3a8a';
    } else if (theme === 'boe') {
        accentColor = '#0f172a';
    }

    const bannerContext = (options as any)?.contextText || title;
    const bannerUrl = resolveBankingBannerUrl(options?.bannerUrl, theme, bannerContext);
    const backdropUrl = getEmailBackdropForContext(bannerContext, theme);
    const issuerName = sanitizeIssuerName(options?.customIssuer, 'First Pacific Bank');

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title}</title>
        <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0f172a; margin: 0; padding: 0; -webkit-font-smoothing: antialiased; color: #1e293b; }
            .email-backdrop { width: 100%; background-color: #0f172a; background-image: linear-gradient(160deg, rgba(6, 9, 17, 0.78) 0%, rgba(15, 23, 42, 0.68) 50%, rgba(6, 9, 17, 0.84) 100%), url('${backdropUrl}'); background-size: cover; background-position: center center; background-repeat: no-repeat; padding: 36px 14px; box-sizing: border-box; }
            .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 20px 50px rgba(2, 6, 23, 0.55); border: 1px solid rgba(255, 255, 255, 0.22); }
            .content { padding: 30px 32px 34px 32px; color: #1e293b; background-color: #ffffff; }
            .content p { line-height: 1.65; font-size: 14px; color: #334155; margin-bottom: 18px; }
            .highlight-box { background-color: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid ${accentColor}; padding: 18px; border-radius: 0 8px 8px 0; margin: 22px 0; }
            .btn { display: inline-block; background-color: #0f172a; color: #ffffff !important; padding: 12px 28px; text-decoration: none !important; border-radius: 6px; font-weight: 600; font-size: 13px; text-align: center; margin-top: 18px; }
            .links-row { border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 14px 0; margin-top: 32px; text-align: center; background-color: #ffffff; }
            .links-row a { color: #1e40af; text-decoration: none; font-size: 11px; font-weight: 600; margin: 0 12px; text-transform: uppercase; letter-spacing: 0.6px; }
            .footer { background-color: #f8fafc; padding: 26px 32px; text-align: left; color: #475569; border-top: 1px solid #e2e8f0; }
            .footer p { font-size: 11px; line-height: 1.6; color: #64748b; margin: 0 0 10px 0; }
            .footer a { color: #1e40af; text-decoration: underline; }
        </style>
    </head>
    <body>
        <table width="100%" cellpadding="0" cellspacing="0" border="0" background="${backdropUrl}" style="width: 100%; background-color: #0f172a; background-image: linear-gradient(160deg, rgba(6, 9, 17, 0.78) 0%, rgba(15, 23, 42, 0.68) 50%, rgba(6, 9, 17, 0.84) 100%), url('${backdropUrl}'); background-size: cover; background-position: center center; background-repeat: no-repeat; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 36px 14px;">
        <div class="container">
            ${getPremiumBrandedBannerHtml(bannerUrl, { ...options, primaryColor: accentColor, customIssuer: issuerName, contextText: bannerContext }, 600, true)}

            <div class="content">
                ${!options?.isReceipt ? `
                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 22px; border-bottom: 1px solid #e2e8f0; padding-bottom: 14px;">
                    <tr>
                        <td align="left" valign="middle">
                            <h2 style="margin: 0; color: #0f172a; font-size: 19px; font-weight: 700; letter-spacing: -0.3px;">${title}</h2>
                        </td>
                        <td align="right" valign="middle" style="width: 130px;">
                            <div style="display: inline-block; background-color: #f0fdf4; border: 1px solid #bbf7d0; padding: 4px 10px; border-radius: 6px;">
                                <span style="color: #166534; font-size: 9px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase;">VERIFIED NOTICE</span>
                            </div>
                        </td>
                    </tr>
                </table>
                ` : ''}

                <div style="margin-top: 6px;">
                    ${innerHtml}
                </div>
                
                ${options?.actionText ? `<div style="text-align: center; margin-top: 22px;"><a href="${options.actionUrl || 'https://firstpaba.com'}" class="btn" style="color:#ffffff !important;">${options.actionText}</a></div>` : ''}

                ${getEmailVerifiedTrustBarHtml(false)}
                
                <div class="links-row">
                    <a href="https://firstpaba.com">Client Portal</a>
                    <span style="color: #cbd5e1;">|</span>
                    <a href="${BRANDING_CONFIG.supportUrl}">Customer Care</a>
                    <span style="color: #cbd5e1;">|</span>
                    <a href="https://firstpaba.com/verify">Security Center</a>
                </div>
            </div>

            <div class="footer">
                <p style="font-size: 9.5px; font-weight: 700; letter-spacing: 1px; color: #334155; text-transform: uppercase; margin-bottom: 10px;">Institutional Compliance &amp; Legal Disclosures</p>
                <p>This correspondence was securely dispatched by ${issuerName} in accordance with your account preferences. All deposit accounts are offered subject to OCC oversight and insured up to statutory FDIC limits ($250,000).</p>
                <p>Corporate Headquarters: ${BRANDING_CONFIG.address}. Never share your password, PIN, or security verification codes with anyone. For assistance contact Customer Care at ${BRANDING_CONFIG.email} or ${BRANDING_CONFIG.phone}. You may <a href="${BRANDING_CONFIG.unsubscribeUrl}">manage preferences</a> inside your profile.</p>
                <div style="margin-top: 16px; border-top: 1px solid #e2e8f0; padding-top: 14px; font-size: 8.5px; font-weight: 600; letter-spacing: 0.8px; color: #64748b; text-transform: uppercase; text-align: center;">
                    EQUAL HOUSING LENDER &bull; MEMBER FDIC &bull; REF ID: ${referenceId} &bull; &copy; ${currentYear} ${issuerName.toUpperCase()}
                </div>
            </div>
        </div>
            </td>
          </tr>
        </table>
    </body>
    </html>
    `;
};

/**
 * Generates a professional HTML email template for banking alerts.
 */
export const generateBankingEmailTemplate = (
    title: string, 
    content: string, 
    actionText?: string, 
    actionUrl?: string,
    options?: BrandOptions
) => {
    return getStandardEmailSkeleton(title, content, {
        ...options,
        actionText,
        actionUrl
    });
};

/**
 * Generates an authentic 3D embossed gold foil digital bank seal for HTML emails.
 */
export const getOfficialEmbossedSealSvg = (size = 110): string => {
    const points = 28;
    const cx = 100;
    const cy = 100;
    const outerR = 96;
    const innerR = 86;
    const starburstPoints: string[] = [];
    for (let i = 0; i < points; i++) {
        const angle1 = (i * 2 * Math.PI) / points;
        const angle2 = ((i + 0.5) * 2 * Math.PI) / points;
        const x1 = cx + innerR * Math.cos(angle1);
        const y1 = cy + innerR * Math.sin(angle1);
        const x2 = cx + outerR * Math.cos(angle2);
        const y2 = cy + outerR * Math.sin(angle2);
        starburstPoints.push(`${x1.toFixed(1)},${y1.toFixed(1)}`);
        starburstPoints.push(`${x2.toFixed(1)},${y2.toFixed(1)}`);
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 200 200" style="display:inline-block;vertical-align:middle;filter:drop-shadow(0 4px 10px rgba(180,130,20,0.35));">
      <defs>
        <linearGradient id="goldMetallicMail" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFF2A3" />
          <stop offset="25%" stop-color="#D4AF37" />
          <stop offset="50%" stop-color="#AA7C11" />
          <stop offset="75%" stop-color="#E5C158" />
          <stop offset="100%" stop-color="#996515" />
        </linearGradient>
        <radialGradient id="goldRadialDiscMail" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFF7C2" />
          <stop offset="55%" stop-color="#E6C265" />
          <stop offset="85%" stop-color="#B3861E" />
          <stop offset="100%" stop-color="#7A5200" />
        </radialGradient>
        <path id="sealTopArcMail" d="M 28,100 A 72,72 0 1,1 172,100" fill="none" />
        <path id="sealBottomArcMail" d="M 172,100 A 72,72 0 0,1 28,100" fill="none" />
      </defs>
      <polygon points="${starburstPoints.join(' ')}" fill="url(#goldMetallicMail)" stroke="#8A5A00" stroke-width="0.8" />
      <circle cx="100" cy="100" r="84" fill="url(#goldRadialDiscMail)" stroke="#7A5200" stroke-width="1.5" />
      <circle cx="100" cy="100" r="77" fill="none" stroke="#FFF2A3" stroke-width="1.2" stroke-dasharray="2,2" />
      <circle cx="100" cy="100" r="71" fill="#0B192C" stroke="#D4AF37" stroke-width="1.5" />
      <text font-size="8.2" font-weight="900" fill="#FFF2A3" font-family="serif" letter-spacing="1.5">
        <textPath href="#sealTopArcMail" startOffset="50%" text-anchor="middle">FIRST PACIFIC NATIONAL BANK</textPath>
      </text>
      <text font-size="7.2" font-weight="700" fill="#FFF2A3" font-family="serif" letter-spacing="1.2">
        <textPath href="#sealBottomArcMail" startOffset="50%" text-anchor="middle">OFFICIAL TREASURY SEAL • EST 1863</textPath>
      </text>
      <g text-anchor="middle" font-family="serif">
        <text x="100" y="78" fill="#FFD700" font-size="10" font-weight="bold">★ ★ ★</text>
        <text x="100" y="98" fill="url(#goldMetallicMail)" font-size="20" font-weight="900" letter-spacing="2">FPB</text>
        <text x="100" y="114" fill="#FFF2A3" font-size="7" font-weight="bold" letter-spacing="1.2">AUTHORIZED</text>
        <text x="100" y="126" fill="#E5C158" font-size="5.5" font-weight="600" font-family="sans-serif" letter-spacing="1">DEPOSITORY</text>
        <text x="100" y="136" fill="#D4AF37" font-size="5" font-family="monospace">OCC • FDIC #121000358</text>
      </g>
    </svg>`;
};

/**
 * Generates an authentic high-fidelity round 'Authorized' clearing stamp for HTML emails.
 */
export const getOfficialAuthorizedStampSvg = (refNumber = 'FPB-RTGS-CLEAR', isCredit = true, size = 110): string => {
    const inkColor = isCredit ? '#047857' : '#1e3a8a';
    const inkBg = isCredit ? '#ecfdf5' : '#eff6ff';
    const cleanRef = (refNumber || 'FPB-RTGS-CLEAR').toUpperCase();

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 160 160" style="display:inline-block;vertical-align:middle;transform:rotate(-3deg);filter:drop-shadow(0 2px 6px rgba(0,0,0,0.14));">
      <defs>
        <path id="stampTopArcMail" d="M 22,80 A 58,58 0 1,1 138,80" fill="none" />
        <path id="stampBottomArcMail" d="M 138,80 A 58,58 0 0,1 22,80" fill="none" />
      </defs>
      <!-- Outer Circular Border -->
      <circle cx="80" cy="80" r="74" fill="${inkBg}" stroke="${inkColor}" stroke-width="2.5" stroke-dasharray="8,2" opacity="0.95" />
      <circle cx="80" cy="80" r="69" fill="none" stroke="${inkColor}" stroke-width="1.2" opacity="0.8" />
      <circle cx="80" cy="80" r="49" fill="none" stroke="${inkColor}" stroke-width="1.2" opacity="0.75" />

      <!-- Arched Text -->
      <text font-size="7.2" font-weight="900" fill="${inkColor}" font-family="Arial, Helvetica, sans-serif" letter-spacing="1.2">
        <textPath href="#stampTopArcMail" startOffset="50%" text-anchor="middle">FEDERAL DEPOSITORY CLEARING</textPath>
      </text>
      <text font-size="6.5" font-weight="800" fill="${inkColor}" font-family="Arial, Helvetica, sans-serif" letter-spacing="1">
        <textPath href="#stampBottomArcMail" startOffset="50%" text-anchor="middle">CENTRAL SETTLEMENT • RTGS</textPath>
      </text>

      <!-- Center Box / Stamp Core -->
      <rect x="25" y="62" width="110" height="36" rx="4" fill="#ffffff" stroke="${inkColor}" stroke-width="2" />
      <text x="80" y="78" text-anchor="middle" font-size="12" font-weight="900" fill="${inkColor}" font-family="Arial, Helvetica, sans-serif" letter-spacing="1.5">
        ★ AUTHORIZED ★
      </text>
      <text x="80" y="91" text-anchor="middle" font-size="7" font-weight="800" fill="${inkColor}" font-family="monospace">
        CLEARED &amp; POSTED
      </text>

      <!-- Stars & Metadata -->
      <text x="80" y="56" text-anchor="middle" font-size="8" font-weight="bold" fill="${inkColor}">★ ★ ★</text>
      <text x="80" y="112" text-anchor="middle" font-size="6" font-weight="bold" font-family="monospace" fill="${inkColor}">
        REF: ${cleanRef.slice(-12)}
      </text>
      <text x="80" y="122" text-anchor="middle" font-size="5" font-weight="600" font-family="sans-serif" fill="${inkColor}">
        AUTHENTICATED LEDGER
      </text>
    </svg>`;
};

const generateReceiptTemplate = (params: any, type: 'Credit' | 'Debit', options?: BrandOptions) => {
    const paymentRail = params.paymentRail || (params.description?.includes('SWIFT') ? 'SWIFT' : params.description?.includes('SEPA') ? 'SEPA' : params.description?.includes('FedWire') ? 'FedWire' : 'First Pacific Clearing');
    const borderAccent = options?.primaryColor || (type === 'Credit' ? '#047857' : '#1e3a8a');
    const theme = options?.emailTheme || 'classic';

    const currencySymbol = params.currencySymbol || '$';
    const currencyCode = params.currencyCode || 'USD';

    const localBanner = resolveBankingBannerUrl(options?.bannerUrl, theme, type + ' ' + (params.description || ''));

    const dateToday = params.date || new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    const timeToday = params.time || new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });

    const rawAmountVal = Math.abs(Number(String(params.amount).replace(/[^0-9.-]+/g, ''))) || 0;
    const rawFeeVal = params.fee ? Math.abs(Number(String(params.fee).replace(/[^0-9.-]+/g, '')) || 0) : 0;
    const rawComplianceFeeVal = params.complianceFee ? Math.abs(Number(String(params.complianceFee).replace(/[^0-9.-]+/g, '')) || 0) : 0;

    let principalVal = 0;
    if (params.principalAmount) {
        principalVal = Math.abs(Number(String(params.principalAmount).replace(/[^0-9.-]+/g, ''))) || 0;
    } else if (rawAmountVal >= (rawFeeVal + rawComplianceFeeVal) && (rawFeeVal > 0 || rawComplianceFeeVal > 0)) {
        principalVal = rawAmountVal - rawFeeVal - rawComplianceFeeVal;
    } else {
        principalVal = rawAmountVal;
    }

    const computedPrincipal = principalVal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const totalSettledVal = type === 'Credit' ? rawAmountVal : (principalVal + rawFeeVal + rawComplianceFeeVal);
    const formattedAmount = totalSettledVal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const formattedFee = rawFeeVal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const formattedComplianceFee = rawComplianceFeeVal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const formattedBalance = Number(String(params.availableBalance).replace(/[^0-9.-]+/g,"")).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const innerHtml = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 22px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #f8fafc;">
                <tr>
                    <td style="padding: 12px 16px;">
                        <div style="font-size: 10.5px; font-weight: 700; color: #0f172a; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 4px;">
                            First Pacific Bank &bull; Official Customer Care Advice
                        </div>
                        <div style="font-size: 12px; color: #475569; line-height: 1.45;">
                            <strong>Account Holder:</strong> ${params.fullName} &nbsp;|&nbsp; <strong>Checking Account:</strong> *${params.accountLastFour || '9820'}
                        </div>
                    </td>
                </tr>
            </table>

            <div style="padding: 20px 16px; margin-bottom: 22px; text-align: center; border: 1px solid #cbd5e1; border-radius: 10px; background-color: #ffffff;">
                <span style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 1.2px; display: block; margin-bottom: 6px;">
                    ${type === 'Credit' ? 'Customer Care Approved Credit' : 'Settled Outbound Debit'}
                </span>
                <span style="font-size: 34px; font-weight: 800; color: ${type === 'Credit' ? '#047857' : '#0f172a'}; letter-spacing: -1px; display: block; margin-bottom: 8px; font-family: monospace;">
                    ${type === 'Credit' ? '+' : '-'}${currencySymbol}${formattedAmount} ${currencyCode}
                </span>
                <span style="font-size: 12.5px; font-weight: 600; color: #334155; display: block;">
                    ${params.description || 'Electronic Settlement Completed'}
                </span>
            </div>

            <p style="font-size: 14px; line-height: 1.6; color: #334155; margin-bottom: 22px;">
                Dear ${params.fullName},<br/><br/>
                This is an official confirmation of ${type.toLowerCase()} activity posted to your checking account ending in <strong>*${params.accountLastFour || '9820'}</strong> on ${dateToday} at ${timeToday}.
            </p>

            <div style="margin-bottom: 24px; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; background-color: #ffffff;">
                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
                    <tr style="border-bottom: 1px solid #cbd5e1; background-color: #f8fafc;">
                        <td style="padding: 11px 16px; font-size: 11px; font-weight: 700; color: #0f172a; text-transform: uppercase; letter-spacing: 0.8px;" width="48%">Transaction Detail</td>
                        <td style="padding: 11px 16px; font-size: 11px; font-weight: 700; color: #0f172a; text-transform: uppercase; letter-spacing: 0.8px; text-align: right;">Verified Record</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #e2e8f0;">
                        <td style="padding: 11px 16px; font-size: 13px; color: #475569;">Account Number</td>
                        <td style="padding: 11px 16px; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right;">Checking (*${params.accountLastFour || '9820'})</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #e2e8f0;">
                        <td style="padding: 11px 16px; font-size: 13px; color: #475569;">Reference ID</td>
                        <td style="padding: 11px 16px; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right; font-family: monospace;">${params.reference || 'FPB-LEDGER'}</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #e2e8f0;">
                        <td style="padding: 11px 16px; font-size: 13px; color: #475569;">Principal Amount</td>
                        <td style="padding: 11px 16px; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right; font-family: monospace;">${currencySymbol}${computedPrincipal} ${currencyCode}</td>
                    </tr>
                    ${rawFeeVal > 0 ? `
                    <tr style="border-bottom: 1px solid #e2e8f0;">
                        <td style="padding: 11px 16px; font-size: 13px; color: #475569;">Transfer / Clearing Fee</td>
                        <td style="padding: 11px 16px; font-size: 13px; font-weight: 700; color: #b45309; text-align: right; font-family: monospace;">${currencySymbol}${formattedFee} ${currencyCode}</td>
                    </tr>
                    ` : ''}
                    ${rawComplianceFeeVal > 0 ? `
                    <tr style="border-bottom: 1px solid #e2e8f0;">
                        <td style="padding: 11px 16px; font-size: 13px; color: #475569;">Regulatory Compliance Fee</td>
                        <td style="padding: 11px 16px; font-size: 13px; font-weight: 700; color: #dc2626; text-align: right; font-family: monospace;">${currencySymbol}${formattedComplianceFee} ${currencyCode}</td>
                    </tr>
                    ` : ''}
                    <tr style="border-bottom: 1px solid #e2e8f0; background-color: #f8fafc;">
                        <td style="padding: 13px 16px; font-size: 13px; font-weight: 700; color: #0f172a;">Total Settled Value</td>
                        <td style="padding: 13px 16px; font-size: 14.5px; font-weight: 800; color: ${type === 'Credit' ? '#047857' : '#0f172a'}; text-align: right; font-family: monospace;">${type === 'Credit' ? '+' : '-'}${currencySymbol}${formattedAmount} ${currencyCode}</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #e2e8f0;">
                        <td style="padding: 11px 16px; font-size: 13px; color: #475569;">Description</td>
                        <td style="padding: 11px 16px; font-size: 13px; font-weight: 600; color: #0f172a; text-align: right;">${params.description || 'Verified Interbank Settlement'}</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #e2e8f0;">
                        <td style="padding: 11px 16px; font-size: 13px; color: #475569;">Date &amp; Time</td>
                        <td style="padding: 11px 16px; font-size: 13px; font-weight: 600; color: #0f172a; text-align: right;">${dateToday} at ${timeToday}</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #e2e8f0;">
                        <td style="padding: 11px 16px; font-size: 13px; color: #475569;">Available Balance</td>
                        <td style="padding: 11px 16px; font-size: 13px; font-weight: 700; color: #047857; text-align: right; font-family: monospace;">${currencySymbol}${formattedBalance} ${currencyCode}</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #e2e8f0;">
                        <td style="padding: 11px 16px; font-size: 13px; color: #475569;">Clearing Rail</td>
                        <td style="padding: 11px 16px; font-size: 13px; font-weight: 600; color: #0f172a; text-align: right; text-transform: uppercase;">${paymentRail}</td>
                    </tr>
                    <tr>
                        <td style="padding: 11px 16px; font-size: 13px; color: #475569;">Status</td>
                        <td style="padding: 11px 16px; font-size: 11px; font-weight: 700; color: #047857; text-align: right; text-transform: uppercase;">Completed &amp; Reconciled</td>
                    </tr>
                </table>
            </div>

            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 22px 0; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 12px; text-align: center;">
                <tr>
                    <td align="center">
                        <table cellpadding="0" cellspacing="0" border="0" style="margin: 0 auto;">
                            <tr>
                                <td align="center" valign="middle" style="padding: 0 10px;">
                                    <img src="${resolvePublicAssetUrl(OFFICIAL_BANKING_MEDIA.paymentConfirmedBadge.path)}" alt="Payment Confirmed" width="76" height="76" style="width: 76px; height: 76px; object-fit: contain; border-radius: 8px; display: block;" referrerpolicy="no-referrer" />
                                </td>
                                <td align="center" valign="middle" style="padding: 0 10px;">
                                    <img src="${resolvePublicAssetUrl(type === 'Credit' ? OFFICIAL_BANKING_MEDIA.approvedInkRound.path : OFFICIAL_BANKING_MEDIA.approvedInkOval.path)}" alt="Approved Clearing Stamp" width="80" height="80" style="width: 80px; height: 80px; object-fit: contain; display: block;" referrerpolicy="no-referrer" />
                                </td>
                            </tr>
                        </table>
                        <div style="font-size: 10.5px; font-weight: 700; color: #0f172a; margin-top: 8px; letter-spacing: 0.6px; text-transform: uppercase;">
                            First Pacific Bank Official Settlement Attestation
                        </div>
                    </td>
                </tr>
            </table>

            <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin: 22px 0;">
                <tr>
                    <td align="center">
                        <table cellpadding="0" cellspacing="0" border="0" style="margin: 0 auto;">
                            <tr>
                                <td style="background-color: #0f172a; border-radius: 6px; text-align: center;">
                                    <a href="https://firstpaba.com" style="display: block; border: 11px solid #0f172a; border-top: 9px solid #0f172a; border-bottom: 9px solid #0f172a; font-family: Arial, sans-serif; font-size: 13px; font-weight: 600; color: #ffffff !important; text-decoration: none;">
                                        Sign In to Client Portal
                                    </a>
                                </td>
                                <td style="width: 12px;">&nbsp;</td>
                                <td style="background-color: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px; text-align: center;">
                                    <a href="https://firstpaba.com/support" style="display: block; border: 10px solid #ffffff; border-top: 8px solid #ffffff; border-bottom: 8px solid #ffffff; font-family: Arial, sans-serif; font-size: 13px; font-weight: 600; color: #0f172a !important; text-decoration: none;">
                                        Contact Customer Care
                                    </a>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            </table>

            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; margin: 20px 0 6px 0; text-align: left;">
                <span style="font-size: 11px; font-weight: 700; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px; display: block; margin-bottom: 4px;">Security Reminder</span>
                <span style="font-size: 12px; line-height: 1.5; color: #475569; display: block;">
                    First Pacific Bank will never ask for your passwords, PINs, or verification codes via email or phone. If you do not recognize this transaction, lock your card immediately and contact Customer Care.
                </span>
            </div>
        </div>
    `;

    return getStandardEmailSkeleton(
        type === 'Credit' ? 'CREDIT TRANSACTION ADVICE' : 'DEBIT TRANSACTION ADVICE',
        innerHtml,
        {
            ...options,
            bannerUrl: localBanner,
            primaryColor: borderAccent,
            isReceipt: true,
            emailTheme: theme
        }
    );
};

/**
 * Unified Payload and Template Builder Function
 * Used by all notification services, webhook simulations, and the admin system communication panel
 */
export const buildUnifiedEmailPayload = (
    templateType: 'standard' | 'credit' | 'debit' | 'security_alert' | 'account_summary' | 'certificate',
    subject: string,
    bodyTextOrHtml: string,
    brandOptions?: BrandOptions,
    metaParams?: any
): { subject: string; htmlBody: string } => {
    let finalHtml = '';
    let finalSubject = subject;

    const options: BrandOptions = {
        logoStyle: brandOptions?.logoStyle || 'classic',
        primaryColor: brandOptions?.primaryColor || '#D4AF37',
        customIssuer: sanitizeIssuerName(brandOptions?.customIssuer, 'First Pacific Bank'),
        securityBadges: brandOptions?.securityBadges || ['TLS 1.3 SECURED', 'AES 256 ENCRYPTED'],
        bannerUrl: brandOptions?.bannerUrl,
        emailTheme: brandOptions?.emailTheme || 'classic'
    };

    if (templateType === 'credit') {
        finalSubject = finalSubject || `LEDGER ALERT: USD ${metaParams?.amount || '0.00'} Cleared`;
        finalHtml = generateCreditAlertEmail({
            fullName: metaParams?.fullName || 'Client Payer',
            accountLastFour: metaParams?.accountLastFour || '9820',
            date: metaParams?.date || new Date().toISOString().split('T')[0],
            time: metaParams?.time || new Date().toLocaleTimeString(),
            amount: metaParams?.amount || '0.00',
            principalAmount: metaParams?.principalAmount,
            fee: metaParams?.fee,
            complianceFee: metaParams?.complianceFee,
            reference: metaParams?.reference || 'REF-' + Math.random().toString(36).substring(2, 8).toUpperCase(),
            description: metaParams?.description || 'Institutional Credit Settled',
            availableBalance: metaParams?.availableBalance || '0.00',
            paymentRail: metaParams?.paymentRail || 'Sovereign Clearing ID'
        } as any, options);
    } else if (templateType === 'debit') {
        finalSubject = finalSubject || `LEDGER ALERT: USD ${metaParams?.amount || '0.00'} Swept`;
        finalHtml = generateDebitAlertEmail({
            fullName: metaParams?.fullName || 'Client Payer',
            accountLastFour: metaParams?.accountLastFour || '9820',
            date: metaParams?.date || new Date().toISOString().split('T')[0],
            time: metaParams?.time || new Date().toLocaleTimeString(),
            amount: metaParams?.amount || '0.00',
            principalAmount: metaParams?.principalAmount,
            fee: metaParams?.fee,
            complianceFee: metaParams?.complianceFee,
            reference: metaParams?.reference || 'REF-' + Math.random().toString(36).substring(2, 8).toUpperCase(),
            description: metaParams?.description || 'Outward Settlement Clearance',
            availableBalance: metaParams?.availableBalance || '0.00',
            paymentRail: metaParams?.paymentRail || 'Sovereign Clearing ID'
        } as any, options);
    } else {
        // Standard template / generic system notifications or security alert
        const formattedContent = bodyTextOrHtml 
            ? bodyTextOrHtml.split('\n').filter((p: string) => p.trim() !== '').map((para: string) => `<p style="margin-bottom: 20px; font-size: 14px; line-height: 1.7; color: #334155;">${para}</p>`).join('')
            : '<p>Direct Institutional Notification</p>';
        
        finalSubject = finalSubject || "Official Direct Notification";
        finalHtml = generateBankingEmailTemplate(
            finalSubject,
            formattedContent,
            undefined,
            undefined,
            options
        );
    }

    return { subject: finalSubject, htmlBody: finalHtml };
};

/**
 * Generates a standard structure credit alert email template matching top-tier institutions.
 */
export const generateCreditAlertEmail = (params: {
    fullName: string;
    accountLastFour: string;
    date: string;
    time: string;
    amount: string;
    principalAmount?: string;
    fee?: string;
    complianceFee?: string;
    reference: string;
    description: string;
    availableBalance: string;
    bankName?: string;
    bankPhone?: string;
    currencySymbol?: string;
    currencyCode?: string;
}, options?: BrandOptions) => {
    return generateReceiptTemplate(params, 'Credit', options);
};

/**
 * Generates a standard structure debit alert email template.
 */
export const generateDebitAlertEmail = (params: {
    fullName: string;
    accountLastFour: string;
    date: string;
    time: string;
    amount: string;
    principalAmount?: string;
    fee?: string;
    complianceFee?: string;
    reference: string;
    description: string;
    availableBalance: string;
    bankName?: string;
    bankPhone?: string;
    currencySymbol?: string;
    currencyCode?: string;
}, options?: BrandOptions) => {
    return generateReceiptTemplate(params, 'Debit', options);
};

/**
 * Generates a high-fidelity Certificate of Deposit (CD) HTML email template.
 */
export const generateCertificateEmail = (params: {
    fullName: string;
    accountLastFour: string;
    accountName: string;
    serialNumber: string;
    amount: string;
    apy: string;
    issueDate: string;
    maturityDate: string;
    hashSignature: string;
    insuranceLimit: string;
}, options?: BrandOptions) => {
    const currentYear = new Date().getFullYear();
    const accentColor = options?.primaryColor || '#b45309';
    const bannerUrl = resolveBankingBannerUrl(options?.bannerUrl, options?.emailTheme, 'certificate of deposit cd vault');

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Certificate of Deposit — First Pacific Bank</title>
        <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f4f6f9; margin: 0; padding: 32px 12px; -webkit-font-smoothing: antialiased; color: #1e293b; }
            .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 10px; overflow: hidden; border: 1px solid #cbd5e1; border-top: 4px solid ${accentColor}; box-shadow: 0 2px 10px rgba(15,23,42,0.05); }
            .cert-body { padding: 32px; color: #1e293b; background-color: #ffffff; }
            .cert-title-container { border: 1px solid #e2e8f0; background-color: #f8fafc; padding: 18px; border-radius: 8px; margin-bottom: 22px; text-align: center; }
            .cert-badge { display: inline-block; padding: 4px 12px; background-color: #fefce8; border: 1px solid #fde68a; border-radius: 6px; margin-bottom: 10px; }
            .cert-badge span { color: #92400e; font-size: 9px; font-weight: 700; letter-spacing: 1.4px; text-transform: uppercase; }
            .cert-title-main { color: #0f172a !important; margin: 0; font-family: Georgia, 'Times New Roman', serif; font-size: 21px; font-weight: 700; letter-spacing: 0.6px; }
            .cert-sub { color: #64748b; margin: 4px 0 0 0; font-size: 10px; font-weight: 600; letter-spacing: 1.4px; text-transform: uppercase; }
            .cert-message { text-align: center; font-size: 13.5px; line-height: 1.7; color: #334155; margin-bottom: 24px; }
            .ledger-table { width: 100%; border-collapse: collapse; margin-bottom: 24px; background-color: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; }
            .ledger-tr { border-bottom: 1px solid #e2e8f0; }
            .ledger-label { padding: 12px 16px; font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #475569; width: 42%; text-align: left; background-color: #f8fafc; }
            .ledger-value { padding: 12px 16px; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right; }
            .gold-badge-val { color: #047857; font-family: monospace; font-size: 13.5px; font-weight: 800; }
            .seal-container { margin-top: 24px; padding-top: 20px; border-top: 1px solid #e2e8f0; }
            .sig-title { font-size: 9px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px; }
            .sig-name { font-family: Georgia, 'Times New Roman', serif; font-size: 17px; color: #0f172a; font-weight: 700; font-style: italic; margin: 0; }
            .sig-role { font-size: 9px; color: #64748b; margin-top: 3px; text-transform: uppercase; }
            .links-row { border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 14px 0; margin-top: 24px; text-align: center; background-color: #ffffff; }
            .links-row a { color: #1e40af; text-decoration: none; font-size: 11px; font-weight: 600; margin: 0 12px; text-transform: uppercase; letter-spacing: 0.6px; }
            .footer { background-color: #f8fafc; padding: 26px 32px; text-align: left; color: #475569; border-top: 1px solid #e2e8f0; }
            .footer p { font-size: 11px; line-height: 1.6; color: #64748b; margin: 0 0 10px 0; }
        </style>
    </head>
    <body>
        <div class="container">
            ${getPremiumBrandedBannerHtml(bannerUrl, { ...options, primaryColor: accentColor, contextText: 'certificate of deposit cd vault' }, 600, true)}
            <div class="cert-body">
                <div class="cert-title-container">
                    <div class="cert-badge"><span>Official Depository Certificate</span></div>
                    <h2 class="cert-title-main">Certificate of Liquid Deposit</h2>
                    <p class="cert-sub">Certified Deposit Account Dossier</p>
                </div>
                
                <p class="cert-message">
                    This certifies that <strong>${params.fullName}</strong> holds an active deposit instrument with <strong>${BRANDING_CONFIG.bankName}</strong> recorded on the official central ledger.
                </p>
                
                <table class="ledger-table" width="100%">
                    <tr class="ledger-tr">
                        <td class="ledger-label">Certificate Serial Number</td>
                        <td class="ledger-value" style="color: #1e40af; font-family: monospace;">${params.serialNumber}</td>
                    </tr>
                    <tr class="ledger-tr">
                        <td class="ledger-label">Certified Depositor</td>
                        <td class="ledger-value">${params.fullName}</td>
                    </tr>
                    <tr class="ledger-tr">
                        <td class="ledger-label">Ledger Account</td>
                        <td class="ledger-value">${params.accountName} (*${params.accountLastFour})</td>
                    </tr>
                    <tr class="ledger-tr">
                        <td class="ledger-label">Certified Principal</td>
                        <td class="ledger-value"><span class="gold-badge-val">USD $${params.amount}</span></td>
                    </tr>
                    <tr class="ledger-tr">
                        <td class="ledger-label">Annual Percentage Yield</td>
                        <td class="ledger-value" style="color: #b45309;">${params.apy}% APY</td>
                    </tr>
                    <tr class="ledger-tr">
                        <td class="ledger-label">Issue Date</td>
                        <td class="ledger-value">${params.issueDate}</td>
                    </tr>
                    <tr class="ledger-tr">
                        <td class="ledger-label">Maturity Date</td>
                        <td class="ledger-value">${params.maturityDate}</td>
                    </tr>
                    <tr class="ledger-tr" style="border-bottom:none;">
                        <td class="ledger-label">FDIC Protection Status</td>
                        <td class="ledger-value" style="color: #047857;">SECURED (Up to ${params.insuranceLimit})</td>
                    </tr>
                </table>
                
                <div class="seal-container">
                    <table width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                            <td width="35%" valign="top" align="left">
                                <p class="sig-title">Authorized Officer</p>
                                <p class="sig-name">Marilyn G. Lawrence</p>
                                <p class="sig-role">Managing Director &bull; Comptroller</p>
                            </td>
                            <td width="35%" valign="top" align="left">
                                <p class="sig-title">Custody Oversight</p>
                                <p class="sig-name">Marcus Finch</p>
                                <p class="sig-role">Director &bull; Treasury Vaults</p>
                            </td>
                            <td width="30%" valign="top" align="right">
                                <div style="display: inline-block; width: 88px; height: 64px; border-radius: 8px; overflow: hidden; border: 1px solid #cbd5e1; background-color: #ffffff;">
                                    <img src="${resolvePublicAssetUrl(OFFICIAL_BANKING_MEDIA.approvedParchmentStamp.path)}" alt="Approved Treasury Seal" style="width: 100%; height: 100%; object-fit: cover; object-position: 52% 62%; display: block;" referrerpolicy="no-referrer" />
                                </div>
                            </td>
                        </tr>
                    </table>
                    ${getEmailVerifiedTrustBarHtml(false)}
                </div>

                <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 14px 16px; border-radius: 8px; font-family: monospace; font-size: 9px; color: #475569; margin-top: 22px; word-break: break-all; line-height: 1.5; text-align: left;">
                    <div style="color: #0f172a; font-weight: bold; text-transform: uppercase; font-size: 8.5px; letter-spacing: 0.8px; margin-bottom: 5px;">Verification Attestation</div>
                    <strong>SHA-512 CERTIFICATE DIGEST:</strong> <span style="color: #047857;">${params.hashSignature}</span><br/>
                    <strong>CHARTER STATUS:</strong> OCC NATIONAL BANKING CHARTER &bull; CERTIFICATE CODE FPB-${params.serialNumber.slice(-4)}
                </div>

                <div class="links-row">
                    <a href="https://firstpaba.com/verify?cert=${params.serialNumber}">Verify Certificate</a>
                    <span style="color: #cbd5e1;">|</span>
                    <a href="https://firstpaba.com/ledger?serial=${params.serialNumber}">View Ledger</a>
                    <span style="color: #cbd5e1;">|</span>
                    <a href="${BRANDING_CONFIG.supportUrl}">Customer Care</a>
                </div>
            </div>
            
            <div class="footer">
                <div style="color: #334155; font-size: 9.5px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 10px;">Institutional Auditor Notice</div>
                <p>Depository instruments held at First Pacific Bank, N.A. are insured up to standard FDIC coverage limits ($250,000). This certificate represents a verified ledger record.</p>
                <p>${BRANDING_CONFIG.complianceDisclosure}</p>
                <div style="margin-top: 14px; border-top: 1px solid #e2e8f0; padding-top: 12px; font-size: 8.5px; font-weight: 600; letter-spacing: 0.8px; color: #64748b; text-transform: uppercase; text-align: center;">
                    CERTIFICATE ID: ${params.serialNumber} &bull; MEMBER FDIC &bull; &copy; ${currentYear} FIRST PACIFIC BANK
                </div>
            </div>
        </div>
    </body>
    </html>
    `;
};

/**
 * Generates a high-fidelity Credit Solvency Certificate HTML email template.
 */
export const generateCreditCertificateEmail = (params: {
    fullName: string;
    accountLastFour: string;
    serialNumber: string;
    creditLimit: string;
    collateralValue: string;
    creditScore: string;
    status: string;
    issueDate: string;
    hashSignature: string;
}, options?: BrandOptions) => {
    const currentYear = new Date().getFullYear();
    const bannerUrl = resolveBankingBannerUrl(options?.bannerUrl, options?.emailTheme, 'credit solvency certificate reserve');

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Credit Solvency Certificate — First Pacific Bank</title>
        <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f4f6f9; margin: 0; padding: 32px 12px; -webkit-font-smoothing: antialiased; color: #1e293b; }
            .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 10px; overflow: hidden; border: 1px solid #cbd5e1; border-top: 4px solid #047857; box-shadow: 0 2px 10px rgba(15,23,42,0.05); }
            .cert-body { padding: 32px; color: #1e293b; background-color: #ffffff; }
            .cert-title-container { border: 1px solid #e2e8f0; background-color: #f8fafc; padding: 18px; border-radius: 8px; margin-bottom: 22px; text-align: center; }
            .cert-badge { display: inline-block; padding: 4px 12px; background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; margin-bottom: 10px; }
            .cert-badge span { color: #166534; font-size: 9px; font-weight: 700; letter-spacing: 1.4px; text-transform: uppercase; }
            .cert-title-main { color: #0f172a !important; margin: 0; font-family: Georgia, 'Times New Roman', serif; font-size: 21px; font-weight: 700; letter-spacing: 0.6px; }
            .cert-sub { color: #64748b; margin: 4px 0 0 0; font-size: 10px; font-weight: 600; letter-spacing: 1.4px; text-transform: uppercase; }
            .cert-message { text-align: center; font-size: 13.5px; line-height: 1.7; color: #334155; margin-bottom: 24px; }
            .ledger-table { width: 100%; border-collapse: collapse; margin-bottom: 24px; background-color: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; }
            .ledger-tr { border-bottom: 1px solid #e2e8f0; }
            .ledger-label { padding: 12px 16px; font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #475569; width: 42%; text-align: left; background-color: #f8fafc; }
            .ledger-value { padding: 12px 16px; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right; }
            .seal-container { margin-top: 24px; padding-top: 20px; border-top: 1px solid #e2e8f0; }
            .sig-title { font-size: 9px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px; }
            .sig-name { font-family: Georgia, 'Times New Roman', serif; font-size: 17px; color: #0f172a; font-weight: 700; font-style: italic; margin: 0; }
            .sig-role { font-size: 9px; color: #64748b; margin-top: 3px; text-transform: uppercase; }
            .links-row { border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 14px 0; margin-top: 24px; text-align: center; background-color: #ffffff; }
            .links-row a { color: #1e40af; text-decoration: none; font-size: 11px; font-weight: 600; margin: 0 12px; text-transform: uppercase; letter-spacing: 0.6px; }
            .footer { background-color: #f8fafc; padding: 26px 32px; text-align: left; color: #475569; border-top: 1px solid #e2e8f0; }
            .footer p { font-size: 11px; line-height: 1.6; color: #64748b; margin: 0 0 10px 0; }
        </style>
    </head>
    <body>
        <div class="container">
            ${getPremiumBrandedBannerHtml(bannerUrl, { ...options, primaryColor: '#047857', contextText: 'credit solvency certificate reserve' }, 600, true)}
            <div class="cert-body">
                <div class="cert-title-container">
                    <div class="cert-badge"><span>Institutional Credit Underwriting</span></div>
                    <h2 class="cert-title-main">Credit Line &amp; Solvency Resolution</h2>
                    <p class="cert-sub">Certified Credit Solvency Dossier</p>
                </div>
                
                <p class="cert-message">
                    This document certifies that <strong>${params.fullName}</strong> is an approved client of <strong>${BRANDING_CONFIG.bankName}</strong> with verified liquidity backing matching credit underwriting standards.
                </p>
                
                <table class="ledger-table" width="100%">
                    <tr class="ledger-tr">
                        <td class="ledger-label">Certificate Serial Number</td>
                        <td class="ledger-value" style="color: #047857; font-family: monospace;">${params.serialNumber}</td>
                    </tr>
                    <tr class="ledger-tr">
                        <td class="ledger-label">Account Holder</td>
                        <td class="ledger-value">${params.fullName}</td>
                    </tr>
                    <tr class="ledger-tr">
                        <td class="ledger-label">Primary Account Group</td>
                        <td class="ledger-value">First Pacific Bank Private Client (*${params.accountLastFour})</td>
                    </tr>
                    <tr class="ledger-tr">
                        <td class="ledger-label">Approved Credit Limit</td>
                        <td class="ledger-value"><span style="color: #047857; font-family: monospace; font-size: 13.5px; font-weight: 800;">USD $${params.creditLimit}</span></td>
                    </tr>
                    <tr class="ledger-tr">
                        <td class="ledger-label">Collateral Value Under Custody</td>
                        <td class="ledger-value" style="font-family: monospace;">USD $${params.collateralValue}</td>
                    </tr>
                    <tr class="ledger-tr">
                        <td class="ledger-label">Institutional Credit Standing</td>
                        <td class="ledger-value" style="color: #047857; font-family: monospace;">${params.creditScore} (EXCELLENT A+)</td>
                    </tr>
                    <tr class="ledger-tr">
                        <td class="ledger-label">Issue Date</td>
                        <td class="ledger-value">${params.issueDate}</td>
                    </tr>
                    <tr class="ledger-tr" style="border-bottom:none;">
                        <td class="ledger-label">Approval Status</td>
                        <td class="ledger-value" style="color: #047857; font-family: monospace;">${params.status}</td>
                    </tr>
                </table>
                
                <div class="seal-container">
                    <table width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                            <td width="35%" valign="top" align="left">
                                <p class="sig-title">Underwriting Officer</p>
                                <p class="sig-name">Marilyn G. Lawrence</p>
                                <p class="sig-role">Managing Director &bull; Comptroller</p>
                            </td>
                            <td width="35%" valign="top" align="left">
                                <p class="sig-title">Custody Oversight</p>
                                <p class="sig-name">Marcus Finch</p>
                                <p class="sig-role">Director &bull; Treasury Vaults</p>
                            </td>
                            <td width="30%" valign="top" align="right">
                                <div style="display: inline-block; width: 88px; height: 64px; border-radius: 8px; overflow: hidden; border: 1px solid #cbd5e1; background-color: #ffffff;">
                                    <img src="${resolvePublicAssetUrl(OFFICIAL_BANKING_MEDIA.approvedParchmentStamp.path)}" alt="Approved Credit Facility Seal" style="width: 100%; height: 100%; object-fit: cover; object-position: 52% 62%; display: block;" referrerpolicy="no-referrer" />
                                </div>
                            </td>
                        </tr>
                    </table>
                    ${getEmailVerifiedTrustBarHtml(false)}
                </div>

                <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 14px 16px; border-radius: 8px; font-family: monospace; font-size: 9px; color: #475569; margin-top: 22px; word-break: break-all; line-height: 1.5; text-align: left;">
                    <div style="color: #0f172a; font-weight: bold; text-transform: uppercase; font-size: 8.5px; letter-spacing: 0.8px; margin-bottom: 5px;">Verification Attestation</div>
                    <strong>CREDIT SIGNATURE DIGEST (ED25519):</strong> <span style="color: #1e40af;">${params.hashSignature}</span><br/>
                    <strong>LEDGER CODE:</strong> FPB-CREDIT-${params.serialNumber.slice(-4)} &bull; VERIFIED RECORD
                </div>

                <div class="links-row">
                    <a href="https://firstpaba.com/verify?cert=${params.serialNumber}">Verify Credit Line</a>
                    <span style="color: #cbd5e1;">|</span>
                    <a href="https://firstpaba.com/ledger?serial=${params.serialNumber}">Audit Reserves</a>
                    <span style="color: #cbd5e1;">|</span>
                    <a href="${BRANDING_CONFIG.supportUrl}">Customer Care</a>
                </div>
            </div>
            
            <div class="footer">
                <div style="color: #334155; font-size: 9.5px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 10px;">Institutional Credit Notice</div>
                <p>First Pacific Bank Credit and Solvency certificates are issued pursuant to verified underwriting collateral ratios and OCC depository oversight guidelines.</p>
                <div style="margin-top: 14px; border-top: 1px solid #e2e8f0; padding-top: 12px; font-size: 8.5px; font-weight: 600; letter-spacing: 0.8px; color: #64748b; text-transform: uppercase; text-align: center;">
                    CERTIFICATE ID: ${params.serialNumber} &bull; MEMBER FDIC &bull; &copy; ${currentYear} FIRST PACIFIC BANK
                </div>
            </div>
        </div>
    </body>
    </html>
    `;
};

export interface ExternalPaymentInstructionParams {
    recipientName: string;
    recipientAccountNumber: string;
    recipientBankName: string;
    routingNumber: string;
    swiftBic: string;
    amount: number;
    referenceCode: string;
    customizationOptions?: {
        brandingStyle?: 'classic-gold' | 'midnight-navy' | 'swiss-minimal';
        institutionName?: string;
        priorityLevel?: string;
        complianceFooter?: string;
        showSeal?: boolean;
    };
}

/**
 * Generates a customizable, high-fidelity external payment instructions email template
 */
export const generateExternalPaymentInstructionsEmail = (params: ExternalPaymentInstructionParams): string => {
    const opts = params.customizationOptions || {};
    const style = opts.brandingStyle || 'classic-gold';
    const instName = sanitizeIssuerName(opts.institutionName, 'First Pacific Bank');
    const priority = opts.priorityLevel || 'IMMEDIATE DIRECT CORRESPONDENT';
    const footerText = opts.complianceFooter || 'This payment instruction sheet is issued under First Pacific Bank clearing controls and ISO-20022 messaging standards.';
    const showSeal = opts.showSeal !== false;

    let accentColor = '#92400e';
    if (style === 'midnight-navy') {
        accentColor = '#1e3a8a';
    } else if (style === 'swiss-minimal') {
        accentColor = '#0f172a';
    }

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>External Payment Instructions - ${instName}</title>
        <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f4f6f9; margin: 0; padding: 32px 12px; color: #1e293b; }
            .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 10px; overflow: hidden; border: 1px solid #cbd5e1; border-top: 4px solid ${accentColor}; box-shadow: 0 2px 10px rgba(15,23,42,0.05); }
            .content { padding: 30px 32px; background-color: #ffffff; }
            .table-container { margin: 22px 0; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; }
            .instruction-table { width: 100%; border-collapse: collapse; }
            .instruction-table th, .instruction-table td { padding: 12px 16px; text-align: left; border-bottom: 1px solid #e2e8f0; }
            .instruction-table th { background-color: #f8fafc; font-size: 10.5px; font-weight: 700; text-transform: uppercase; color: #0f172a; letter-spacing: 0.8px; border-bottom: 1px solid #cbd5e1; }
            .instruction-table td { font-size: 13px; color: #0f172a; }
            .label { color: #475569 !important; font-size: 11px !important; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; background-color: #f8fafc; width: 42%; }
            .amount-badge { font-size: 16px !important; font-weight: 800; color: #047857 !important; font-family: monospace; }
            .footer { padding: 24px 32px; text-align: left; font-size: 11px; border-top: 1px solid #e2e8f0; background-color: #f8fafc; color: #64748b; }
            .seal-wrapper { text-align: center; margin: 20px 0 6px 0; padding: 16px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; }
        </style>
    </head>
    <body>
        <div class="container">
            ${getPremiumBrandedBannerHtml('', { primaryColor: accentColor, customIssuer: instName, contextText: 'external wire swift correspondent' }, 600, true)}
            
            <div class="content">
                <h2 style="margin: 0 0 12px 0; font-size: 19px; font-weight: 700; color: #0f172a;">Correspondent Payment Routing Instructions</h2>
                <p style="font-size: 14px; line-height: 1.65; color: #334155; margin-bottom: 20px;">
                    Please find your verified bank clearing coordinates below. Provide these exact routing details to complete your correspondent payment settlement.
                </p>

                <div class="table-container">
                    <table class="instruction-table">
                        <thead>
                            <tr>
                                <th colspan="2">Correspondent Clearance Specifications</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td class="label">Reference ID</td>
                                <td style="font-family: monospace; font-weight: 700;">${params.referenceCode}</td>
                            </tr>
                            <tr>
                                <td class="label">Amount</td>
                                <td class="amount-badge">$${Number(params.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} USD</td>
                            </tr>
                            <tr>
                                <td class="label">Receiving Institution</td>
                                <td>${params.recipientBankName}</td>
                            </tr>
                            <tr>
                                <td class="label">Beneficiary Account</td>
                                <td style="font-family: monospace; font-weight: 700;">${params.recipientAccountNumber}</td>
                            </tr>
                            <tr>
                                <td class="label">Beneficiary Legal Name</td>
                                <td><strong>${params.recipientName}</strong></td>
                            </tr>
                            <tr>
                                <td class="label">ABA / Routing Number</td>
                                <td style="font-family: monospace; font-weight: 700;">${params.routingNumber}</td>
                            </tr>
                            <tr>
                                <td class="label">SWIFT / BIC Code</td>
                                <td style="font-family: monospace; font-weight: 700;">${params.swiftBic}</td>
                            </tr>
                            <tr>
                                <td class="label">Clearance Channel</td>
                                <td style="font-weight: 700; color: ${accentColor};">${priority}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                ${showSeal ? `
                <div class="seal-wrapper">
                    <table cellpadding="0" cellspacing="0" border="0" style="margin: 0 auto;">
                        <tr>
                            <td align="center" valign="middle" style="padding: 0 10px;">
                                <img src="${resolvePublicAssetUrl(OFFICIAL_BANKING_MEDIA.approvedInkRound.path)}" width="76" height="76" alt="Approved Clearing Stamp" style="display: block; object-fit: contain;" referrerpolicy="no-referrer" />
                            </td>
                            <td align="center" valign="middle" style="padding: 0 10px;">
                                <div style="width: 56px; height: 56px; border-radius: 50%; background-color: #ffffff; padding: 4px; border: 1px solid #cbd5e1;">
                                    <img src="${resolvePublicAssetUrl(OFFICIAL_BANKING_MEDIA.verifiedBlueBadge.path)}" width="48" height="48" alt="KYC Verified" style="display: block; object-fit: contain;" referrerpolicy="no-referrer" />
                                </div>
                            </td>
                        </tr>
                    </table>
                    <div style="font-size: 9.5px; font-family: monospace; font-weight: 700; color: #334155; text-transform: uppercase; margin-top: 8px;">VERIFIED CORRESPONDENT INSTRUCTIONS &bull; ${instName.toUpperCase()}</div>
                </div>
                ` : ''}
            </div>

            <div class="footer">
                <p style="margin: 0 0 8px 0; font-weight: 700; text-transform: uppercase; font-size: 9px; letter-spacing: 0.8px; color: #334155;">First Pacific Bank Clearing Notice</p>
                <p style="margin: 0; line-height: 1.55;">${footerText}</p>
                <div style="margin-top: 14px; border-top: 1px solid #e2e8f0; padding-top: 12px; font-size: 8.5px; font-weight: 600; text-align: center; color: #64748b;">
                    AUTHENTICATED WIRE INSTRUCTIONS &bull; MEMBER FDIC &bull; ${instName.toUpperCase()}
                </div>
            </div>
        </div>
    </body>
    </html>
    `;
};

/**
 * Generates an official First Pacific Bank email for newly registered clients awaiting Customer Service approval.
 */
export const generatePendingRegistrationOfficialEmail = (params: {
    fullName: string;
    email: string;
    bankIdNumber: string;
    accountTier?: string;
    accountType?: string;
    accountNumber?: string;
    fullAccountNumber?: string;
    routingNumber?: string;
    swiftBic?: string;
    submittedAt?: string;
    restrictionReason?: string;
    portalUrl?: string;
}, options?: BrandOptions): string => {
    const submittedDate = params.submittedAt ? new Date(params.submittedAt) : new Date();
    const formattedDate = Number.isNaN(submittedDate.getTime())
        ? new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
        : submittedDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    const fullAcct = params.fullAccountNumber || params.accountNumber || 'Pending Allocation';
    const maskedAcct = params.accountNumber || (fullAcct.length >= 4 ? `****${fullAcct.slice(-4)}` : 'Pending');
    const routingNum = params.routingNumber || '122000218';
    const swiftCode = params.swiftBic || 'FPBUS33';
    const refId = `FPB-REG-${(params.bankIdNumber || 'NEW').replace(/[^A-Z0-9]/gi, '').slice(-8).toUpperCase()}`;
    const sealSvg = getOfficialEmbossedSealSvg(96);

    const bodyContent = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a; background-color: #ffffff;">
        <div style="border: 1px solid #f59e0b; background-color: #fffbeb; border-radius: 6px; padding: 14px 18px; margin-bottom: 24px;">
            <div style="font-size: 10px; font-weight: 800; letter-spacing: 1.2px; text-transform: uppercase; color: #92400e; margin-bottom: 4px;">
                NEW ACCOUNT COMPLIANCE HOLD &middot; PENDING CUSTOMER SERVICE VERIFICATION
            </div>
            <div style="font-size: 12.5px; color: #78350f; line-height: 1.55;">
                ${params.restrictionReason || 'Your new account application has been logged with First Pacific Bank. Mandatory onboarding restrictions remain active until a Customer Service Compliance Officer completes identity verification and approves your account.'}
            </div>
        </div>

        <p style="font-size: 14.5px; line-height: 1.65; color: #1e293b; margin-top: 0;">
            Dear <strong>${params.fullName}</strong>,
        </p>
        <p style="font-size: 14px; line-height: 1.65; color: #334155;">
            Thank you for submitting your account opening dossier with <strong>First Pacific Bank, N.A.</strong> Your institutional banking coordinates have been reserved below. Please hold while our Customer Service verification team completes review and approves your registration.
        </p>

        <div style="margin: 24px 0; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; background-color: #ffffff;">
            <div style="background-color: #f8fafc; border-bottom: 1px solid #cbd5e1; padding: 12px 18px; color: #0f172a; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px;">
                Official Reserved Banking Credentials &amp; Ledger Coordinates
            </div>
            <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse: collapse; background-color: #ffffff;">
                <tr style="border-bottom: 1px solid #e2e8f0;">
                    <td style="padding: 11px 18px; font-size: 13px; color: #475569;" width="44%">Account Holder</td>
                    <td style="padding: 11px 18px; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right;">${params.fullName}</td>
                </tr>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                    <td style="padding: 11px 18px; font-size: 13px; color: #475569;">Official Bank ID</td>
                    <td style="padding: 11px 18px; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right; font-family: monospace;">${params.bankIdNumber}</td>
                </tr>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                    <td style="padding: 11px 18px; font-size: 13px; color: #475569;">Account Classification</td>
                    <td style="padding: 11px 18px; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right;">${params.accountTier || 'Sovereign Checking'} (${params.accountType || 'Checking'})</td>
                </tr>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                    <td style="padding: 11px 18px; font-size: 13px; color: #475569;">Assigned Account Number</td>
                    <td style="padding: 11px 18px; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right; font-family: monospace;">${fullAcct} (${maskedAcct})</td>
                </tr>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                    <td style="padding: 11px 18px; font-size: 13px; color: #475569;">ABA Routing Transit Number</td>
                    <td style="padding: 11px 18px; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right; font-family: monospace;">${routingNum}</td>
                </tr>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                    <td style="padding: 11px 18px; font-size: 13px; color: #475569;">SWIFT / BIC Code</td>
                    <td style="padding: 11px 18px; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right; font-family: monospace;">${swiftCode}</td>
                </tr>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                    <td style="padding: 11px 18px; font-size: 13px; color: #475569;">Submission Date</td>
                    <td style="padding: 11px 18px; font-size: 13px; font-weight: 600; color: #0f172a; text-align: right;">${formattedDate}</td>
                </tr>
                <tr style="background-color: #fffbeb;">
                    <td style="padding: 12px 18px; font-size: 13px; font-weight: 700; color: #92400e;">Verification &amp; Operational Status</td>
                    <td style="padding: 12px 18px; font-size: 12px; font-weight: 800; color: #b45309; text-align: right; font-family: monospace;">PENDING APPROVAL (RESTRICTED)</td>
                </tr>
            </table>
        </div>

        <div style="margin: 22px 0; padding: 16px 18px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
            <div style="font-size: 11px; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 8px;">
                Active Pre-Approval Restrictions Notice
            </div>
            <ul style="margin: 0; padding-left: 18px; font-size: 12.5px; color: #334155; line-height: 1.65;">
                <li>Outgoing transfers, domestic ACH/FedWire, and international SWIFT wires are temporarily held.</li>
                <li>Card issuance, cash withdrawals, digital asset trades, and secondary account openings are locked until approval.</li>
                <li>Once Customer Service approves your registration, all restrictions lift automatically and a formal Activation Notice will be emailed to <strong>${params.email}</strong>.</li>
            </ul>
        </div>

        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 22px 0; border: 1px solid #cbd5e1; border-radius: 8px; background-color: #ffffff;">
            <tr>
                <td style="padding: 16px;" align="center">
                    ${sealSvg}
                    <div style="font-size: 11px; font-weight: 700; color: #0f172a; text-transform: uppercase; letter-spacing: 0.8px; margin-top: 8px;">
                        FIRST PACIFIC BANK &middot; OFFICE OF NEW ACCOUNT COMPLIANCE
                    </div>
                    <div style="font-size: 10px; font-family: monospace; color: #475569; margin-top: 3px;">
                        AUTHORIZATION DOCKET: ${refId} &middot; OCC / FDIC MEMBER INSTITUTION
                    </div>
                </td>
            </tr>
        </table>
    </div>
    `;

    return getStandardEmailSkeleton(
        'First Pacific Bank — Application Received (Pending Verification)',
        bodyContent,
        {
            ...options,
            bannerUrl: resolveBankingBannerUrl(options?.bannerUrl, options?.emailTheme, 'pending customer care verification kyc'),
            referenceId: refId,
            actionText: 'View Restricted Client Portal',
            actionUrl: params.portalUrl || 'https://firstpaba.com',
            emailTheme: options?.emailTheme || 'classic',
        }
    );
};

/**
 * Generates an official First Pacific Bank activation confirmation email once Customer Service approves registration.
 */
export const generateAccountApprovedOfficialEmail = (params: {
    fullName: string;
    email: string;
    bankIdNumber?: string;
    accountTier?: string;
    accountNumber?: string;
    fullAccountNumber?: string;
    routingNumber?: string;
    swiftBic?: string;
    approvedBy?: string;
    approvedAt?: string;
    portalUrl?: string;
}, options?: BrandOptions): string => {
    const approvedDate = params.approvedAt ? new Date(params.approvedAt) : new Date();
    const formattedDate = Number.isNaN(approvedDate.getTime())
        ? new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
        : approvedDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    const fullAcct = params.fullAccountNumber || params.accountNumber || 'Active Ledger';
    const routingNum = params.routingNumber || '122000218';
    const swiftCode = params.swiftBic || 'FPBUS33';
    const refId = `FPB-ACT-${(params.bankIdNumber || 'ACT').replace(/[^A-Z0-9]/gi, '').slice(-8).toUpperCase()}`;

    const bodyContent = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a; background-color: #ffffff;">
        <div style="border: 1px solid #16a34a; background-color: #f0fdf4; border-radius: 6px; padding: 14px 18px; margin-bottom: 24px;">
            <div style="font-size: 10px; font-weight: 800; letter-spacing: 1.2px; text-transform: uppercase; color: #166534; margin-bottom: 4px;">
                REGISTRATION APPROVED &middot; FULL BANKING ACCESS ACTIVATED
            </div>
            <div style="font-size: 12.5px; color: #14532d; line-height: 1.55;">
                First Pacific Bank Customer Service has completed verification of your client profile. All preliminary account restrictions have been removed.
            </div>
        </div>

        <p style="font-size: 14.5px; line-height: 1.65; color: #1e293b; margin-top: 0;">
            Dear <strong>${params.fullName}</strong>,
        </p>
        <p style="font-size: 14px; line-height: 1.65; color: #334155;">
            We are pleased to confirm that your <strong>First Pacific Bank</strong> account registration has been officially verified and approved. You now have full access to domestic and international transfers, P2P receipts, deposits, debit card issuance, and treasury management.
        </p>

        <div style="margin: 24px 0; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; background-color: #ffffff;">
            <div style="background-color: #f8fafc; border-bottom: 1px solid #cbd5e1; padding: 12px 18px; color: #0f172a; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px;">
                Activated Account Coordinates
            </div>
            <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse: collapse; background-color: #ffffff;">
                <tr style="border-bottom: 1px solid #e2e8f0;">
                    <td style="padding: 11px 18px; font-size: 13px; color: #475569;" width="44%">Account Holder</td>
                    <td style="padding: 11px 18px; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right;">${params.fullName}</td>
                </tr>
                ${params.bankIdNumber ? `
                <tr style="border-bottom: 1px solid #e2e8f0;">
                    <td style="padding: 11px 18px; font-size: 13px; color: #475569;">Official Bank ID</td>
                    <td style="padding: 11px 18px; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right; font-family: monospace;">${params.bankIdNumber}</td>
                </tr>` : ''}
                <tr style="border-bottom: 1px solid #e2e8f0;">
                    <td style="padding: 11px 18px; font-size: 13px; color: #475569;">Primary Account Number</td>
                    <td style="padding: 11px 18px; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right; font-family: monospace;">${fullAcct}</td>
                </tr>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                    <td style="padding: 11px 18px; font-size: 13px; color: #475569;">ABA Routing Number</td>
                    <td style="padding: 11px 18px; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right; font-family: monospace;">${routingNum}</td>
                </tr>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                    <td style="padding: 11px 18px; font-size: 13px; color: #475569;">SWIFT / BIC Code</td>
                    <td style="padding: 11px 18px; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right; font-family: monospace;">${swiftCode}</td>
                </tr>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                    <td style="padding: 11px 18px; font-size: 13px; color: #475569;">Approval Date</td>
                    <td style="padding: 11px 18px; font-size: 13px; font-weight: 600; color: #0f172a; text-align: right;">${formattedDate}</td>
                </tr>
                <tr style="background-color: #f0fdf4;">
                    <td style="padding: 12px 18px; font-size: 13px; font-weight: 700; color: #166534;">Operational Status</td>
                    <td style="padding: 12px 18px; font-size: 12px; font-weight: 800; color: #15803d; text-align: right; font-family: monospace;">ACTIVE &middot; UNRESTRICTED</td>
                </tr>
            </table>
        </div>
    </div>
    `;

    return getStandardEmailSkeleton(
        'First Pacific Bank — Account Approved & Activated',
        bodyContent,
        {
            ...options,
            bannerUrl: resolveBankingBannerUrl(options?.bannerUrl, options?.emailTheme, 'welcome onboarding activated'),
            referenceId: refId,
            actionText: 'Sign In to Online Banking',
            actionUrl: params.portalUrl || 'https://firstpaba.com',
            emailTheme: options?.emailTheme || 'classic',
        }
    );
};

/**
 * Sends a premium US-bank style onboarding email to newly created users in real-time.
 */
export const sendOnboardingEmail = async (
    user: { name: string; email: string; ssn?: string; bankIdNumber?: string; kycStatus?: string },
    accounts: any[],
    password?: string,
    pin?: string,
    initialBalance?: number,
    brandOptions?: BrandOptions,
    pdfAttachmentBase64?: string,
    isPendingVerification: boolean = false
): Promise<EmailResponse> => {
    try {
        console.log(`[ONBOARDING_EMAIL] Constructing welcome kit for: ${user.email} (pending=${isPendingVerification})`);

        const customIssuer = sanitizeIssuerName(brandOptions?.customIssuer, 'First Pacific Bank');
        const clientPortalUrl = (typeof window !== 'undefined' && window.location) ? window.location.origin : 'https://firstpaba.com';

        if (isPendingVerification || user.kycStatus === 'pending') {
            const primaryAcct = accounts?.[0];
            const htmlBody = generatePendingRegistrationOfficialEmail({
                fullName: user.name || 'Valued Client',
                email: user.email,
                bankIdNumber: user.bankIdNumber || 'Pending Assignment',
                accountTier: primaryAcct?.nickname || 'Sovereign Checking',
                accountType: primaryAcct?.type || 'Checking',
                accountNumber: primaryAcct?.accountNumber,
                fullAccountNumber: primaryAcct?.fullAccountNumber,
                routingNumber: primaryAcct?.routingNumber || '122000218',
                swiftBic: primaryAcct?.swiftBic || 'FPBUS33',
                portalUrl: clientPortalUrl,
            }, brandOptions);
            const attachments = pdfAttachmentBase64 ? [{
                filename: 'FirstPacificBank_Application_Dossier.pdf',
                content: pdfAttachmentBase64
            }] : undefined;
            return await sendEmail(
                user.email,
                `${customIssuer} — Application Received & Banking Coordinates (Pending Customer Service Verification)`,
                htmlBody,
                attachments
            );
        }

        const subject = `Welcome to ${customIssuer} – Your Official Banking Credentials`;
        
        let accountsHtml = '';
        if (accounts && accounts.length > 0) {
            accounts.forEach((acct) => {
                const acctNum = acct.fullAccountNumber || acct.accountNumber || 'Pending Allocation';
                const routingNum = acct.routingNumber || '122000218';
                const bal = acct.balance !== undefined ? acct.balance : (initialBalance || 0);
                const featuresList = (acct.features || []).map((f: string) => `<li>${f}</li>`).join('');

                accountsHtml += `
                <div style="margin-bottom: 24px; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden;">
                    <div style="background-color: #f8fafc; border-bottom: 1px solid #cbd5e1; padding: 12px 16px; color: #0f172a; font-weight: bold; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px;">
                        ${acct.nickname || acct.type || 'Sovereign Checking Account'}
                    </div>
                    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse: collapse; background-color: #ffffff;">
                        <tr style="border-bottom: 1px solid #e5e7eb;">
                            <td style="padding: 12px 16px; font-size: 13px; color: #475569;" width="40%">Account Number</td>
                            <td style="padding: 12px 16px; font-size: 13px; font-weight: bold; color: #0f172a; text-align: right; font-family: monospace; letter-spacing: 1px;">${acctNum}</td>
                        </tr>
                        <tr style="border-bottom: 1px solid #e5e7eb;">
                            <td style="padding: 12px 16px; font-size: 13px; color: #475569;">Routing Transit Number (ABA)</td>
                            <td style="padding: 12px 16px; font-size: 13px; font-weight: bold; color: #0f172a; text-align: right; font-family: monospace;">${routingNum}</td>
                        </tr>
                        <tr style="border-bottom: 1px solid #e5e7eb;">
                            <td style="padding: 12px 16px; font-size: 13px; color: #475569;">SWIFT / BIC Code</td>
                            <td style="padding: 12px 16px; font-size: 13px; font-weight: bold; color: #0f172a; text-align: right; font-family: monospace;">${acct.swiftBic || 'FPBUS33'}</td>
                        </tr>
                        <tr style="border-bottom: 1px solid #e5e7eb;">
                            <td style="padding: 12px 16px; font-size: 13px; color: #475569;">Initial Allocated Balance</td>
                            <td style="padding: 12px 16px; font-size: 14px; font-weight: 850; color: #16a34a; text-align: right; font-family: monospace;">$${Number(bal).toLocaleString('en-US', { minimumFractionDigits: 2 })} USD</td>
                        </tr>
                        ${featuresList ? `
                        <tr>
                            <td colspan="2" style="padding: 16px; background-color: #f8fafc;">
                                <div style="font-size: 11px; font-weight: bold; color: #475569; text-transform: uppercase; margin-bottom: 8px; letter-spacing: 0.5px;">Enabled Account Features:</div>
                                <ul style="margin: 0; padding-left: 20px; font-size: 12px; color: #334155; line-height: 1.6;">
                                    ${featuresList}
                                </ul>
                            </td>
                        </tr>
                        ` : ''}
                    </table>
                </div>
                `;
            });
        } else {
            accountsHtml = `
            <div style="padding: 16px; background-color: #f1f5f9; border-radius: 8px; text-align: center; color: #475569; font-size: 13px;">
                Your banking ledgers are being provisioned in real-time.
            </div>
            `;
        }

        let credentialsHtml = '';
        if (password || pin) {
            credentialsHtml = `
            <div style="margin: 28px 0; padding: 20px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 12px;">
                    <tr>
                        <td align="left" valign="middle">
                            <div style="font-size: 12px; font-weight: bold; color: #1e293b; text-transform: uppercase; letter-spacing: 1px;">VERIFIED IDENTITY PROFILE</div>
                        </td>
                        <td align="right" valign="middle">
                            <img src="${resolvePublicAssetUrl(OFFICIAL_BANKING_MEDIA.verifiedBlueBadge.path)}" width="32" height="32" alt="Verified KYC Profile" style="display: inline-block; object-fit: contain; border-radius: 50%;" referrerpolicy="no-referrer" />
                        </td>
                    </tr>
                </table>
                <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom: 20px;">
                    ${user.bankIdNumber ? `
                    <tr>
                        <td style="font-size: 13px; color: #475569; padding: 6px 0;" width="40%">Bank Specific ID</td>
                        <td style="font-size: 13px; font-weight: bold; color: #0f172a; font-family: monospace;">${user.bankIdNumber}</td>
                    </tr>
                    ` : ''}
                    ${user.ssn ? `
                    <tr>
                        <td style="font-size: 13px; color: #475569; padding: 6px 0;">Govt ID / SSN</td>
                        <td style="font-size: 13px; font-weight: bold; color: #0f172a; font-family: monospace;">***-**-${user.ssn.slice(-4)}</td>
                    </tr>
                    ` : ''}
                    <tr>
                        <td style="font-size: 13px; color: #475569; padding: 6px 0;">KYC Clearance Status</td>
                        <td style="font-size: 13px; font-weight: bold; color: #16a34a; font-family: monospace;">CLEARED &amp; VERIFIED</td>
                    </tr>
                </table>

                <div style="font-size: 12px; font-weight: bold; color: #854d0e; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px; padding-top: 16px; border-top: 1px solid #e2e8f0;">SECURE ACCESS CREDENTIALS</div>
                <p style="font-size: 13px; color: #713f12; margin: 0 0 12px 0; line-height: 1.5;">
                    For your security, store these credentials safely and update your passcode after signing in.
                </p>
                <table cellpadding="0" cellspacing="0" border="0" width="100%">
                    ${password ? `
                    <tr>
                        <td style="font-size: 13px; color: #713f12; padding: 6px 0;" width="40%">Access Password</td>
                        <td style="font-size: 13px; font-weight: bold; color: #0f172a; font-family: monospace; letter-spacing: 1px;">${password}</td>
                    </tr>
                    ` : ''}
                    ${pin ? `
                    <tr>
                        <td style="font-size: 13px; color: #713f12; padding: 6px 0;">Security PIN</td>
                        <td style="font-size: 13px; font-weight: bold; color: #0f172a; font-family: monospace; letter-spacing: 1.5px;">${pin}</td>
                    </tr>
                    ` : ''}
                </table>
            </div>
            `;
        }

        const activeTheme = brandOptions?.emailTheme || 'classic';
        const primaryColor = brandOptions?.primaryColor || '#D4AF37';
        const handshakeUrl = resolvePublicAssetUrl(OFFICIAL_BANKING_MEDIA.partnershipHandshake.path);
        const bodyContent = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 18px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px;">
                <tr>
                    <td width="60" valign="middle" style="padding: 8px;">
                        <div style="width: 52px; height: 52px; border-radius: 50%; overflow: hidden; background-color: #e0f2fe; border: 1px solid #bae6fd;">
                            <img src="${handshakeUrl}" alt="Private Client Partnership" width="52" height="52" style="width: 52px; height: 52px; object-fit: cover; transform: scale(1.28); mix-blend-mode: multiply; display: block;" referrerpolicy="no-referrer" />
                        </div>
                    </td>
                    <td valign="middle" style="padding: 8px 12px;">
                        <p style="font-size: 15px; font-weight: bold; color: #0f172a; margin: 0 0 4px 0;">Dear ${user.name || 'Valued Client'},</p>
                        <p style="font-size: 12.5px; color: #475569; margin: 0;">First Pacific Bank &bull; Account Activation</p>
                    </td>
                </tr>
            </table>
            <p style="font-size: 14px; line-height: 1.6; color: #334155;">
                Welcome to <strong>${customIssuer}</strong>. Your depository accounts are verified and active. Your official banking coordinates are listed below.
            </p>

            ${credentialsHtml}

            <div style="font-size: 12px; font-weight: bold; color: #475569; text-transform: uppercase; letter-spacing: 1px; margin: 24px 0 12px 0;">DEPOSITORY SPECIFICATIONS &amp; LEDGER COORDINATES</div>
            
            ${accountsHtml}

            <p style="font-size: 13px; line-height: 1.6; color: #64748b; margin-top: 24px;">
                If you have any questions, contact First Pacific Bank Customer Service at contact@firstpaba.com or ${BRANDING_CONFIG.phone}.
            </p>
        </div>
        `;

        const htmlBody = getStandardEmailSkeleton(`Welcome to ${customIssuer}`, bodyContent, {
            ...brandOptions,
            bannerUrl: resolveBankingBannerUrl(brandOptions?.bannerUrl, activeTheme, 'welcome onboarding activated'),
            actionText: 'Sign In to Client Portal',
            actionUrl: clientPortalUrl,
            emailTheme: activeTheme,
            primaryColor: primaryColor
        });

        const attachments = pdfAttachmentBase64 ? [{
            filename: 'Welcome_Kit_Credentials.pdf',
            content: pdfAttachmentBase64
        }] : undefined;

        const response = await sendEmail(user.email, subject, htmlBody, attachments);
        return response;
    } catch (err: any) {
        console.error('[ONBOARDING_EMAIL] Failed to dispatch onboarding welcome kit:', err);
        return { success: false, error: err.message || 'Onboarding email failure' };
    }
};

export const generateHolidayCelebrationEmail = (params: {
    recipientName?: string;
    holidayId: HolidayId;
    wish: CelebrationWishContent;
    brandOptions?: BrandOptions;
    featuredPromo?: {
        headlineValue: string;
        headlineLabel: string;
        title: string;
        subtitle: string;
        promoCode: string;
        minimumDeposit: string;
        validThrough: string;
        termsSummary: string;
    } | null;
}): string => {
    const preset = getCelebrationPreset(params.holidayId);
    const accentHex = preset?.accentHex || '#b45309';
    const secondaryHex = preset?.secondaryHex || '#047857';
    const recipientFirstName = (params.recipientName || 'Valued Client').trim().split(/\s+/)[0] || 'Client';
    const paragraphsHtml = (params.wish.emailParagraphs || [])
        .map((p) => {
            const cleanP = sanitizeBrandCopy(p).trim();
            if (!cleanP) return '';
            return `<p style="font-size: 14.5px; line-height: 1.72; color: #334155; margin: 0 0 16px 0;">${cleanP}</p>`;
        })
        .join('');

    const hasGreetingPrefix = (params.wish.emailParagraphs?.[0] || '').toLowerCase().startsWith('dear ');
    const promo = params.featuredPromo || null;
    const formattedExpiry = (() => {
        if (!promo?.validThrough) return '';
        const parsed = new Date(`${promo.validThrough}T00:00:00`);
        if (Number.isNaN(parsed.getTime())) return promo.validThrough;
        return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    })();

    const promoBlockHtml = promo ? `
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 26px 0 6px 0; background-color: #ffffff; border: 1px solid #cbd5e1; border-radius: 10px;">
            <tr>
                <td style="padding: 20px 22px;">
                    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 10.5px; font-weight: 700; color: #64748b; letter-spacing: 1.2px; text-transform: uppercase; margin-bottom: 10px;">
                        Featured Seasonal Offer &bull; ${promo.headlineLabel}
                    </div>
                    <table width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                            <td valign="top" style="padding-right: 14px;">
                                <div style="font-family: Georgia, 'Times New Roman', serif; font-size: 17px; font-weight: 700; color: #0f172a; line-height: 1.3; margin-bottom: 6px;">
                                    ${sanitizeBrandCopy(promo.title)}
                                </div>
                                <div style="font-size: 13px; line-height: 1.55; color: #475569;">
                                    ${sanitizeBrandCopy(promo.subtitle)}
                                </div>
                            </td>
                            <td valign="top" align="right" style="white-space: nowrap;">
                                <div style="font-family: Georgia, 'Times New Roman', serif; font-size: 26px; font-weight: 700; color: ${accentHex}; line-height: 1.1;">
                                    ${promo.headlineValue}
                                </div>
                                <div style="font-size: 11px; color: #64748b; margin-top: 3px;">
                                    ${promo.minimumDeposit}
                                </div>
                            </td>
                        </tr>
                    </table>
                    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top: 16px; border-top: 1px solid #e2e8f0;">
                        <tr>
                            <td style="padding-top: 12px; font-size: 12px; color: #334155;">
                                Promo Code: <strong style="font-family: 'Courier New', monospace; letter-spacing: 0.8px; color: #0f172a; background-color: #f1f5f9; padding: 2px 6px; border-radius: 4px;">${promo.promoCode}</strong>
                            </td>
                            <td align="right" style="padding-top: 12px; font-size: 11.5px; color: #64748b;">
                                Offer ends ${formattedExpiry}
                            </td>
                        </tr>
                    </table>
                    <div style="margin-top: 12px; font-size: 10.5px; line-height: 1.5; color: #64748b;">
                        ${sanitizeBrandCopy(promo.termsSummary)} Member FDIC &bull; Equal Housing Lender.
                    </div>
                </td>
            </tr>
        </table>
    ` : '';

    const editionDateLabel = (() => {
        const raw = params.wish.generatedForDate;
        const parsed = raw ? new Date(`${raw}T12:00:00Z`) : new Date();
        if (Number.isNaN(parsed.getTime())) return new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
        return parsed.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    })();
    const editionDayMeta = params.wish.editionDay ? ` · Day ${params.wish.editionDay} Edition` : '';

    const innerHtml = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 22px; border-bottom: 1px solid #e2e8f0;">
            <tr>
                <td style="padding: 4px 0 18px 0; text-align: center;">
                    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 11px; font-weight: 600; color: ${accentHex}; letter-spacing: 0.9px; text-transform: uppercase; margin-bottom: 8px;">
                        ${preset?.name || 'Seasonal Greeting'}${editionDayMeta} &bull; ${editionDateLabel}
                    </div>
                    <h2 style="font-family: Georgia, 'Times New Roman', serif; font-size: 23px; font-weight: 700; color: #0f172a; margin: 0 0 8px 0; line-height: 1.28; letter-spacing: -0.2px;">
                        ${sanitizeBrandCopy(params.wish.emailHeadline)}
                    </h2>
                    <div style="font-size: 12.5px; color: ${secondaryHex}; font-weight: 500;">
                        ${preset?.tagline || 'Warm wishes from First Pacific Bank'}
                    </div>
                </td>
            </tr>
        </table>

        ${!hasGreetingPrefix ? `
        <p style="font-size: 15px; font-weight: 600; color: #0f172a; margin: 0 0 16px 0;">
            Dear ${recipientFirstName},
        </p>
        ` : ''}

        ${paragraphsHtml}

        ${promoBlockHtml}

        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top: 24px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
            <tr>
                <td style="padding: 16px 20px;">
                    <div style="font-family: Georgia, 'Times New Roman', serif; font-size: 14.5px; font-weight: 700; color: #0f172a; margin-bottom: 4px;">
                        Warmest Wishes from First Pacific Bank
                    </div>
                    <div style="font-size: 12px; color: #64748b; line-height: 1.55;">
                        Private Client Relations &amp; Global Treasury Desk &bull; Available 24/7 throughout the season
                    </div>
                    <div style="font-size: 11px; color: #94a3b8; line-height: 1.5; margin-top: 6px;">
                        Sent once daily to registered account holders during active seasonal windows.
                    </div>
                </td>
            </tr>
        </table>
    </div>
    `;

    return getStandardEmailSkeleton(
        sanitizeBrandCopy(params.wish.emailSubject),
        innerHtml,
        {
            ...params.brandOptions,
            primaryColor: accentHex,
            celebrationHoliday: params.holidayId,
            actionText: promo ? 'View Seasonal Offers' : 'Visit First Pacific Portal',
            actionUrl: 'https://firstpaba.com',
            referenceId: `FPB-${(params.wish.generatedForDate || new Date().toISOString().slice(0, 10)).replace(/-/g, '')}-${String(params.holidayId).toUpperCase().slice(0, 4)}`,
            isReceipt: true,
        }
    );
};



