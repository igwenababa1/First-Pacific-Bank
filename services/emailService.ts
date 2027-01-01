
import { BRANDING_CONFIG } from '../components/constants';
import { BANK_IDENTITY } from '../config/bankIdentity';
import { OFFICIAL_BANKING_MEDIA, EMAIL_HEADER_BANNERS, TRANSACTION_BANNER_ASSETS, getEmailBackdropForContext, getEmailBannerGalleryForContext, getSingleEmailBannerForContext, resolvePublicAssetUrl } from '../components/bankingImageAssets';
import { authFetch } from './authSession';
import { HolidayId, detectHolidayForDate, getCelebrationPreset, CelebrationWishContent } from '../utils/celebrations';
import { ResolvedCountryHoliday, ResolvedCountryCalendar, resolveCountrySeasonalCalendar } from '../utils/countryCalendar';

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
                                OCC Charter #18642 &bull; Member FDIC &bull; Customer Care Audited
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
    const issuerName = sanitizeIssuerName(options?.customIssuer, 'First Pacific Bank');

    return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <meta name="color-scheme" content="light">
        <meta name="supported-color-schemes" content="light">
        <title>${title}</title>
        <style>
            body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f3f5f8; margin: 0; padding: 0; -webkit-font-smoothing: antialiased; color: #1e293b; }
            .container { width: 100%; max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 6px 24px rgba(15, 23, 42, 0.06); border: 1px solid #e2e6ec; border-top: 3px solid ${accentColor}; }
            .content { padding: 30px 34px 32px 34px; color: #1e293b; background-color: #ffffff; }
            .content p { line-height: 1.68; font-size: 14.5px; color: #334155; margin: 0 0 16px 0; }
            .highlight-box { background-color: #f8fafc; border: 1px solid #e2e8f0; border-left: 3px solid ${accentColor}; padding: 16px 18px; border-radius: 0 8px 8px 0; margin: 20px 0; font-size: 13.5px; line-height: 1.6; color: #1e293b; }
            .security-key { font-family: 'SFMono-Regular', Consolas, 'Courier New', monospace; font-size: 22px; font-weight: 700; letter-spacing: 3px; color: #0f172a; background-color: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px 20px; text-align: center; margin: 18px 0; }
            .btn { display: inline-block; background-color: #0f172a; color: #ffffff !important; padding: 12px 26px; text-decoration: none !important; border-radius: 6px; font-weight: 600; font-size: 13px; text-align: center; margin-top: 12px; letter-spacing: 0.2px; }
            .links-row { border-top: 1px solid #e8ecf1; border-bottom: 1px solid #e8ecf1; padding: 14px 0; margin-top: 28px; text-align: center; background-color: #fafbfc; }
            .links-row a { color: #0f172a; text-decoration: none; font-size: 11px; font-weight: 600; margin: 0 10px; text-transform: uppercase; letter-spacing: 0.65px; }
            .footer { background-color: #f8f9fb; padding: 24px 34px 28px 34px; text-align: left; color: #475569; }
            .footer p { font-size: 11px; line-height: 1.6; color: #64748b; margin: 0 0 10px 0; }
            .footer a { color: #1e40af; text-decoration: underline; }
            @media only screen and (max-width: 620px) {
                .outer-pad { padding: 14px 8px 24px 8px !important; }
                .content { padding: 24px 20px 26px 20px !important; }
                .footer { padding: 20px 20px 24px 20px !important; }
            }
        </style>
    </head>
    <body>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; background-color: #f3f5f8; border-collapse: collapse;">
          <tr>
            <td align="center" class="outer-pad" style="padding: 28px 14px 36px 14px;">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width: 100%; max-width: 600px; margin: 0 auto 8px auto; border-collapse: collapse;">
                    <tr>
                        <td align="left" style="font-size: 10.5px; color: #64748b; letter-spacing: 0.3px; padding: 0 4px;">
                            ${issuerName} &bull; Official Account Notification
                        </td>
                        <td align="right" style="font-size: 10.5px; color: #64748b; padding: 0 4px;">
                            Member FDIC &bull; Secure Dispatch
                        </td>
                    </tr>
                </table>
                <div class="container">
                    ${getPremiumBrandedBannerHtml(bannerUrl, { ...options, primaryColor: accentColor, customIssuer: issuerName, contextText: bannerContext }, 600, true)}

                    <div class="content">
                        ${!options?.isReceipt ? `
                        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 22px; border-bottom: 1px solid #e8ecf1; padding-bottom: 14px;">
                            <tr>
                                <td align="left" valign="middle">
                                    <h2 style="margin: 0; font-family: Georgia, 'Times New Roman', serif; color: #0f172a; font-size: 20px; font-weight: 700; letter-spacing: -0.2px; line-height: 1.3;">${title}</h2>
                                </td>
                                <td align="right" valign="middle" style="width: 120px;">
                                    <span style="display: inline-block; background-color: #f0fdf4; border: 1px solid #bbf7d0; padding: 4px 10px; border-radius: 999px; color: #166534; font-size: 9.5px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase;">Verified</span>
                                </td>
                            </tr>
                        </table>
                        ` : ''}

                        <div style="margin-top: 4px;">
                            ${innerHtml}
                        </div>

                        ${options?.actionText ? `<div style="text-align: center; margin-top: 22px;"><a href="${options.actionUrl || BANK_IDENTITY.website}" class="btn" style="color:#ffffff !important;">${options.actionText} &rarr;</a></div>` : ''}
                    </div>

                    <div class="links-row">
                        <a href="${BANK_IDENTITY.website}">Client Portal</a>
                        <span style="color: #cbd5e1;">|</span>
                        <a href="${BRANDING_CONFIG.supportUrl}">Customer Support</a>
                        <span style="color: #cbd5e1;">|</span>
                        <a href="${BANK_IDENTITY.website}/verify">Security Center</a>
                    </div>

                    <div class="footer">
                        <p style="font-size: 10px; font-weight: 700; letter-spacing: 0.8px; color: #334155; text-transform: uppercase; margin-bottom: 8px;">Security &amp; Regulatory Information</p>
                        <p>${issuerName} will never ask for your password, PIN, or one-time verification code by email or SMS. Always access your account directly through our official Client Portal.</p>
                        <p>Deposit accounts are insured up to applicable FDIC limits ($250,000 per depositor). Corporate Headquarters: ${BRANDING_CONFIG.address}. Questions? Contact us at ${BRANDING_CONFIG.email} or ${BRANDING_CONFIG.phone}. You may <a href="${BRANDING_CONFIG.unsubscribeUrl}">manage alert preferences</a> in your account settings.</p>
                        <div style="margin-top: 14px; border-top: 1px solid #e2e6ec; padding-top: 12px; font-size: 9.5px; font-weight: 600; letter-spacing: 0.5px; color: #64748b; text-align: center;">
                            Equal Housing Lender &bull; Member FDIC &bull; OCC Charter #18642 &bull; Ref: <span style="font-family: 'Courier New', monospace;">${referenceId}</span> &bull; &copy; ${currentYear} ${issuerName}, N.A.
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

const resolveTransactionBannerMeta = (
    type: 'Credit' | 'Debit',
    paymentRail: string,
    description: string,
    customBannerUrl?: string
): { url: string; alt: string; caption: string; badge: string; accent: string; tintBg: string; tintBorder: string } => {
    const combined = `${paymentRail} ${description}`.toLowerCase();
    const isWire = /\b(wire|swift|fedwire|sepa|chips|correspondent|international|cross-border|fx)\b/.test(combined);
    const isCard = /\b(card|visa|mastercard|apple pay|google pay|tap-to-pay|pos|atm|merchant|purchase|wallet)\b/.test(combined);
    const isVault = /\b(cd|certificate|vault|reserve|yield|interest|maturity|dividend)\b/.test(combined);

    let chosenPath: string = type === 'Credit' ? TRANSACTION_BANNER_ASSETS.creditDeposit : TRANSACTION_BANNER_ASSETS.debitTransfer;
    let alt = type === 'Credit'
        ? 'Bright sunlit First Pacific Bank marble atrium — incoming deposit confirmation'
        : 'Executive marble and walnut desk — outgoing transfer confirmation';
    let caption = type === 'Credit'
        ? 'Deposit Settlement &bull; Incoming Funds'
        : 'Transfer Confirmation &bull; Outgoing Settlement';
    let badge = type === 'Credit' ? 'Deposit Posted' : 'Transfer Sent';
    let accent = type === 'Credit' ? '#047857' : '#1e3a8a';
    let tintBg = type === 'Credit' ? '#f2f9f6' : '#f4f7fb';
    let tintBorder = type === 'Credit' ? '#cce3d8' : '#d5deec';

    if (isWire) {
        chosenPath = TRANSACTION_BANNER_ASSETS.wireSwift;
        alt = 'Global financial district skyline and illuminated bridge — wire and SWIFT settlement';
        caption = 'Global Clearing Rail &bull; Wire &amp; SWIFT Settlement';
        badge = type === 'Credit' ? 'Wire Received' : 'Wire Sent';
        accent = type === 'Credit' ? '#047857' : '#1d4ed8';
        tintBg = type === 'Credit' ? '#f2f9f6' : '#f3f6fc';
        tintBorder = type === 'Credit' ? '#cce3d8' : '#d2dcf0';
    } else if (isCard) {
        chosenPath = TRANSACTION_BANNER_ASSETS.cardSecurity;
        alt = 'Matte obsidian metal payment card on dark slate — card activity alert';
        caption = 'Card Activity &bull; Protected Transaction';
        badge = type === 'Credit' ? 'Card Refund' : 'Card Purchase';
        accent = type === 'Credit' ? '#047857' : '#0f172a';
        tintBg = '#f5f6f8';
        tintBorder = '#dde1e7';
    } else if (isVault) {
        chosenPath = TRANSACTION_BANNER_ASSETS.reserveVault;
        alt = 'First Pacific Bank reserve vault corridor — interest and reserve posting';
        caption = 'Reserve &amp; Deposit Vault &bull; Posted Entry';
        badge = type === 'Credit' ? 'Yield Posted' : 'Vault Transfer';
        accent = '#92400e';
        tintBg = '#fcf9f2';
        tintBorder = '#e6dcc2';
    }

    const useCustom =
        customBannerUrl &&
        !customBannerUrl.includes('placeholder') &&
        !customBannerUrl.includes('skyline_banner') &&
        !customBannerUrl.includes('boardroom_banner') &&
        !customBannerUrl.includes('marble_banner') &&
        !customBannerUrl.includes('payments_desk_banner');

    return {
        url: resolvePublicAssetUrl(useCustom ? customBannerUrl! : chosenPath),
        alt,
        caption,
        badge,
        accent,
        tintBg,
        tintBorder,
    };
};

const generateReceiptTemplate = (params: any, type: 'Credit' | 'Debit', options?: BrandOptions) => {
    const issuerName = sanitizeIssuerName(options?.customIssuer, 'First Pacific Bank');
    const escapeHtml = (value: unknown): string =>
        String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');

    const rawDescription = sanitizeBrandCopy(params.description || (type === 'Credit' ? 'Direct Deposit' : 'Outgoing Transfer'));
    const paymentRail = sanitizeBrandCopy(
        params.paymentRail ||
        (/swift/i.test(rawDescription) ? 'SWIFT International'
            : /sepa/i.test(rawDescription) ? 'SEPA'
            : /fedwire|wire/i.test(rawDescription) ? 'Fedwire'
            : /ach/i.test(rawDescription) ? 'ACH'
            : /card|visa|mastercard|apple pay|google pay/i.test(rawDescription) ? 'Card Network'
            : 'Internal Transfer')
    );

    const bannerMeta = resolveTransactionBannerMeta(type, paymentRail, rawDescription, options?.bannerUrl);
    const accentHex = type === 'Credit' ? '#047857' : (bannerMeta.accent || '#1e3a8a');
    const amountColorHex = type === 'Credit' ? '#065f46' : '#0f172a';
    const currentYear = new Date().getFullYear();

    const currencySymbol = params.currencySymbol || '$';
    const currencyCode = params.currencyCode || 'USD';
    const accountLastFour = escapeHtml(String(params.accountLastFour || '9820').slice(-4));
    const fullName = escapeHtml(params.fullName || 'Valued Client');
    const firstName = escapeHtml(String(params.fullName || 'Client').trim().split(/\s+/)[0] || 'Client');
    const reference = escapeHtml(params.reference || 'FPB-LEDGER');

    const dateToday = escapeHtml(params.date || new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }));
    const timeToday = escapeHtml(params.time || new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }));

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
    const formattedBalance = (Number(String(params.availableBalance).replace(/[^0-9.-]+/g, '')) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const signPrefix = type === 'Credit' ? '+' : '−';
    const docTitle = type === 'Credit' ? 'Deposit Confirmation' : 'Transfer Confirmation';
    const preheaderText = escapeHtml(
        `${signPrefix}${currencySymbol}${formattedAmount} ${currencyCode} ${type === 'Credit' ? 'deposited to' : 'sent from'} Checking (*${params.accountLastFour || '9820'}) — Available balance: ${currencySymbol}${formattedBalance} ${currencyCode}.`
    );

    const portalBaseUrl = BANK_IDENTITY.website;

    return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta http-equiv="X-UA-Compatible" content="IE=edge" />
    <meta name="x-apple-disable-message-reformatting" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>${docTitle} — ${escapeHtml(issuerName)}</title>
    <style>
        body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
        table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
        img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
        body { margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: #f3f5f8; }
        a[x-apple-data-detectors] { color: inherit !important; text-decoration: none !important; }
        @media only screen and (max-width: 620px) {
            .tx-outer-pad { padding: 14px 8px 24px 8px !important; }
            .tx-card { width: 100% !important; border-radius: 8px !important; }
            .tx-header-pad { padding: 16px 20px !important; }
            .tx-body-pad { padding: 26px 20px 26px 20px !important; }
            .tx-footer-pad { padding: 20px 20px 24px 20px !important; }
            .tx-amount { font-size: 30px !important; }
            .tx-btn-cell { display: block !important; width: 100% !important; padding: 0 0 10px 0 !important; }
            .tx-btn-link { display: block !important; width: 100% !important; box-sizing: border-box !important; }
            .tx-hide-mobile { display: none !important; }
        }
    </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f3f5f8; color: #1e293b;">
    <!-- Inbox Preheader -->
    <div style="display: none; font-size: 1px; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden; mso-hide: all;">
        ${preheaderText}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; background-color: #f3f5f8; border-collapse: collapse;">
        <tr>
            <td align="center" class="tx-outer-pad" style="padding: 28px 14px 38px 14px;">

                <!-- Quiet Institutional Context Line -->
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="tx-card" style="width: 100%; max-width: 600px; margin: 0 auto 9px auto; border-collapse: collapse;">
                    <tr>
                        <td align="left" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10.5px; color: #64748b; padding: 0 4px;">
                            ${escapeHtml(issuerName)} &bull; Transaction Alert
                        </td>
                        <td align="right" class="tx-hide-mobile" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10.5px; color: #64748b; padding: 0 4px;">
                            Account ending *${accountLastFour} &bull; ${dateToday}
                        </td>
                    </tr>
                </table>

                <!-- Main Crisp White Transaction Receipt Card -->
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="tx-card" style="width: 100%; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e6ec; border-top: 3px solid ${accentHex}; border-radius: 10px; overflow: hidden; border-collapse: separate; box-shadow: 0 6px 24px rgba(15, 23, 42, 0.06);">

                    <!-- Refined Bank Letterhead Header -->
                    <tr>
                        <td class="tx-header-pad" style="padding: 18px 28px; background-color: #ffffff; border-bottom: 1px solid #eceff3;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
                                <tr>
                                    <td valign="middle" width="44" style="padding-right: 12px;">
                                        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
                                            <tr>
                                                <td align="center" valign="middle" width="36" height="36" style="width: 36px; height: 36px; border-radius: 50%; background-color: #0f172a; border: 1.5px solid #c9a24b; font-family: Georgia, 'Times New Roman', serif; font-size: 10.5px; font-weight: 700; color: #ffffff; letter-spacing: 0.6px;">
                                                    FPB
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                    <td valign="middle">
                                        <div style="font-family: Georgia, 'Times New Roman', Times, serif; font-size: 16.5px; font-weight: 700; color: #0f172a; letter-spacing: 0.4px; line-height: 1.15;">
                                            ${escapeHtml(issuerName)}
                                        </div>
                                        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 9.5px; font-weight: 600; color: #64748b; letter-spacing: 0.9px; text-transform: uppercase; margin-top: 2px;">
                                            ${type === 'Credit' ? 'Deposit &amp; Credit Alert' : 'Transfer &amp; Debit Alert'} &bull; Member FDIC
                                        </div>
                                    </td>
                                    <td valign="middle" align="right" style="white-space: nowrap;">
                                        <span style="display: inline-block; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10px; font-weight: 700; color: ${accentHex}; background-color: ${bannerMeta.tintBg}; border: 1px solid ${bannerMeta.tintBorder}; border-radius: 999px; padding: 4px 11px; letter-spacing: 0.4px; text-transform: uppercase;">
                                            &#9679;&nbsp; ${bannerMeta.badge}
                                        </span>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Full-Bleed Transaction-Matched 16:9 Editorial Hero Banner -->
                    <tr>
                        <td style="padding: 0; margin: 0; line-height: 0; font-size: 0; background-color: #0f172a;">
                            <img src="${bannerMeta.url}" alt="${escapeHtml(bannerMeta.alt)}" width="600" style="display: block; width: 100%; max-width: 600px; height: auto; aspect-ratio: 16 / 9; max-height: 220px; object-fit: cover; border: 0; outline: none;" referrerpolicy="no-referrer" />
                        </td>
                    </tr>

                    <!-- Quiet Editorial Caption Strip -->
                    <tr>
                        <td style="padding: 8px 28px; background-color: ${bannerMeta.tintBg}; border-bottom: 1px solid ${bannerMeta.tintBorder};">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
                                <tr>
                                    <td align="left" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10.5px; font-weight: 600; color: #475569;">
                                        ${bannerMeta.caption}
                                    </td>
                                    <td align="right" class="tx-hide-mobile" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10px; font-weight: 700; color: ${accentHex}; letter-spacing: 0.7px; text-transform: uppercase;">
                                        ${escapeHtml(paymentRail)}
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Receipt Body -->
                    <tr>
                        <td class="tx-body-pad" style="padding: 30px 32px 32px 32px; background-color: #ffffff;">

                            <!-- Clean Hero Amount Summary (Chase / Citi / Mercury Style) -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 26px 0; background-color: #fafbfc; border: 1px solid #e6eaf0; border-radius: 10px; border-collapse: separate;">
                                <tr>
                                    <td align="center" style="padding: 24px 20px;">
                                        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10.5px; font-weight: 700; color: #64748b; letter-spacing: 1.2px; text-transform: uppercase; margin-bottom: 8px;">
                                            ${type === 'Credit' ? 'Amount Credited' : 'Total Amount Debited'}
                                        </div>
                                        <div class="tx-amount" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 36px; font-weight: 700; color: ${amountColorHex}; letter-spacing: -0.9px; line-height: 1.1; font-variant-numeric: tabular-nums;">
                                            ${signPrefix}${currencySymbol}${formattedAmount} <span style="font-size: 15px; font-weight: 600; color: #64748b; letter-spacing: 0;">${escapeHtml(currencyCode)}</span>
                                        </div>
                                        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 13.5px; font-weight: 600; color: #0f172a; margin-top: 10px;">
                                            ${escapeHtml(rawDescription)}
                                        </div>
                                        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12px; color: #64748b; margin-top: 4px;">
                                            ${dateToday} at ${timeToday} &nbsp;&bull;&nbsp; Completed &amp; Posted
                                        </div>
                                    </td>
                                </tr>
                            </table>

                            <!-- Concise Personal Greeting -->
                            <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 14.5px; line-height: 1.65; color: #334155; margin: 0 0 22px 0;">
                                Hi ${firstName}, a ${type === 'Credit' ? 'credit deposit' : 'debit transaction'} has been posted to your ${escapeHtml(issuerName)} checking account ending in <strong style="color: #0f172a;">*${accountLastFour}</strong>.
                            </p>

                            <!-- Hairline Transaction Details Ledger -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top: 1px solid #e2e6ec; border-bottom: 1px solid #e2e6ec; border-collapse: collapse; margin: 0 0 24px 0;">
                                <tr>
                                    <td style="padding: 12px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12.5px; color: #64748b; border-bottom: 1px solid #eef1f5;" width="44%">Account Holder</td>
                                    <td align="right" style="padding: 12px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 13px; font-weight: 600; color: #0f172a; border-bottom: 1px solid #eef1f5;">${fullName}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 12px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12.5px; color: #64748b; border-bottom: 1px solid #eef1f5;">Account</td>
                                    <td align="right" style="padding: 12px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 13px; font-weight: 600; color: #0f172a; border-bottom: 1px solid #eef1f5;">Checking (*${accountLastFour})</td>
                                </tr>
                                <tr>
                                    <td style="padding: 12px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12.5px; color: #64748b; border-bottom: 1px solid #eef1f5;">Reference Number</td>
                                    <td align="right" style="padding: 12px 0; font-family: 'SFMono-Regular', Consolas, 'Courier New', monospace; font-size: 12.5px; font-weight: 700; color: #0f172a; border-bottom: 1px solid #eef1f5;">${reference}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 12px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12.5px; color: #64748b; border-bottom: 1px solid #eef1f5;">Payment Method / Rail</td>
                                    <td align="right" style="padding: 12px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 13px; font-weight: 600; color: #0f172a; border-bottom: 1px solid #eef1f5;">${escapeHtml(paymentRail)}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 12px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12.5px; color: #64748b; border-bottom: 1px solid #eef1f5;">Principal Amount</td>
                                    <td align="right" style="padding: 12px 0; font-family: 'SFMono-Regular', Consolas, 'Courier New', monospace; font-size: 13px; font-weight: 600; color: #0f172a; border-bottom: 1px solid #eef1f5;">${currencySymbol}${computedPrincipal} ${escapeHtml(currencyCode)}</td>
                                </tr>
                                ${rawFeeVal > 0 ? `
                                <tr>
                                    <td style="padding: 12px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12.5px; color: #64748b; border-bottom: 1px solid #eef1f5;">Transfer Fee</td>
                                    <td align="right" style="padding: 12px 0; font-family: 'SFMono-Regular', Consolas, 'Courier New', monospace; font-size: 13px; font-weight: 600; color: #92400e; border-bottom: 1px solid #eef1f5;">${currencySymbol}${formattedFee} ${escapeHtml(currencyCode)}</td>
                                </tr>
                                ` : ''}
                                ${rawComplianceFeeVal > 0 ? `
                                <tr>
                                    <td style="padding: 12px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12.5px; color: #64748b; border-bottom: 1px solid #eef1f5;">Compliance Processing Fee</td>
                                    <td align="right" style="padding: 12px 0; font-family: 'SFMono-Regular', Consolas, 'Courier New', monospace; font-size: 13px; font-weight: 600; color: #b91c1c; border-bottom: 1px solid #eef1f5;">${currencySymbol}${formattedComplianceFee} ${escapeHtml(currencyCode)}</td>
                                </tr>
                                ` : ''}
                                <tr>
                                    <td style="padding: 13px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 13px; font-weight: 700; color: #0f172a; border-bottom: 1px solid #eef1f5;">Total Settled</td>
                                    <td align="right" style="padding: 13px 0; font-family: 'SFMono-Regular', Consolas, 'Courier New', monospace; font-size: 13.5px; font-weight: 700; color: ${amountColorHex}; border-bottom: 1px solid #eef1f5;">${signPrefix}${currencySymbol}${formattedAmount} ${escapeHtml(currencyCode)}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 12px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12.5px; color: #64748b; border-bottom: 1px solid #eef1f5;">Available Balance</td>
                                    <td align="right" style="padding: 12px 0; font-family: 'SFMono-Regular', Consolas, 'Courier New', monospace; font-size: 13px; font-weight: 700; color: #065f46; border-bottom: 1px solid #eef1f5;">${currencySymbol}${formattedBalance} ${escapeHtml(currencyCode)}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 12px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12.5px; color: #64748b;">Status</td>
                                    <td align="right" style="padding: 12px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12.5px; font-weight: 700; color: #047857;">&#10003;&nbsp; Completed &amp; Posted</td>
                                </tr>
                            </table>

                            <!-- Clean Minimal Settlement Attestation Line -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 24px 0; background-color: ${bannerMeta.tintBg}; border: 1px solid ${bannerMeta.tintBorder}; border-radius: 8px; border-collapse: separate;">
                                <tr>
                                    <td style="padding: 12px 16px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
                                            <tr>
                                                <td valign="middle" width="24" style="font-family: Arial, sans-serif; font-size: 14px; font-weight: 700; color: ${accentHex};">&#10003;</td>
                                                <td valign="middle" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12px; color: #334155; line-height: 1.45;">
                                                    <strong style="color: #0f172a;">Verified Posting.</strong> Recorded securely on the ${escapeHtml(issuerName)} ledger under reference <span style="font-family: 'SFMono-Regular', Consolas, monospace; font-weight: 600;">${reference}</span>.
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- Primary & Secondary Action Buttons -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 24px 0; border-collapse: collapse;">
                                <tr>
                                    <td class="tx-btn-cell" width="50%" style="padding-right: 6px;">
                                        <a href="${portalBaseUrl}" target="_blank" class="tx-btn-link" style="display: block; text-align: center; background-color: #0f172a; color: #ffffff !important; padding: 12px 16px; border-radius: 6px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 13px; font-weight: 600; text-decoration: none !important;">View Account Activity</a>
                                    </td>
                                    <td class="tx-btn-cell" width="50%" style="padding-left: 6px;">
                                        <a href="${portalBaseUrl}/support" target="_blank" class="tx-btn-link" style="display: block; text-align: center; background-color: #ffffff; color: #0f172a !important; padding: 11px 16px; border: 1px solid #cbd5e1; border-radius: 6px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 13px; font-weight: 600; text-decoration: none !important;">Report an Issue</a>
                                    </td>
                                </tr>
                            </table>

                            <!-- Calm Security Notice -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f8fafc; border: 1px solid #e6eaf0; border-radius: 8px; border-collapse: separate;">
                                <tr>
                                    <td style="padding: 14px 16px;">
                                        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10.5px; font-weight: 700; color: #334155; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 4px;">
                                            Don&rsquo;t Recognize This Activity?
                                        </div>
                                        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12px; line-height: 1.55; color: #475569;">
                                            Lock your card immediately in the ${escapeHtml(issuerName)} app and call our 24/7 Fraud &amp; Support line at <strong style="color: #0f172a;">${escapeHtml(BRANDING_CONFIG.phone)}</strong>. We will never ask for your password, PIN, or verification code.
                                        </div>
                                    </td>
                                </tr>
                            </table>

                        </td>
                    </tr>

                    <!-- Quiet Utility Links Band -->
                    <tr>
                        <td align="center" style="padding: 14px 20px; background-color: #fafbfc; border-top: 1px solid #eceff3; border-bottom: 1px solid #eceff3;">
                            <a href="${portalBaseUrl}" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 11px; font-weight: 600; color: #0f172a; text-decoration: none; text-transform: uppercase; letter-spacing: 0.6px; margin: 0 10px;">Client Portal</a>
                            <span style="color: #cbd5e1;">|</span>
                            <a href="${portalBaseUrl}/verify" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 11px; font-weight: 600; color: #0f172a; text-decoration: none; text-transform: uppercase; letter-spacing: 0.6px; margin: 0 10px;">Security Center</a>
                            <span style="color: #cbd5e1;">|</span>
                            <a href="${portalBaseUrl}/support" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 11px; font-weight: 600; color: #0f172a; text-decoration: none; text-transform: uppercase; letter-spacing: 0.6px; margin: 0 10px;">Support</a>
                        </td>
                    </tr>

                    <!-- Authentic Institutional Footer -->
                    <tr>
                        <td class="tx-footer-pad" style="padding: 22px 32px 26px 32px; background-color: #f8f9fb;">
                            <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10.5px; line-height: 1.6; color: #64748b; margin: 0 0 8px 0;">
                                Please retain this confirmation for your records. This automated transaction alert was sent to you based on your notification settings for account ending *${accountLastFour}.
                            </p>
                            <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10.5px; line-height: 1.6; color: #64748b; margin: 0 0 8px 0;">
                                &copy; ${currentYear} ${escapeHtml(issuerName)}, N.A. Member FDIC &bull; Equal Housing Lender &bull; OCC Charter #18642<br />
                                ${escapeHtml(BRANDING_CONFIG.address)} &bull; Ref: <span style="font-family: 'Courier New', monospace;">${reference}</span>
                            </p>
                            <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10px; line-height: 1.5; color: #94a3b8; margin: 0;">
                                To manage transaction alert thresholds or delivery channels, sign in to Settings inside your Client Portal.
                            </p>
                        </td>
                    </tr>

                </table>

                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="tx-card" style="width: 100%; max-width: 600px; margin: 12px auto 0 auto; border-collapse: collapse;">
                    <tr>
                        <td align="center" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10px; color: #94a3b8;">
                            Automated Transaction Advice &bull; ${escapeHtml(issuerName)}
                        </td>
                    </tr>
                </table>

            </td>
        </tr>
    </table>
</body>
</html>`;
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
        primaryColor: brandOptions?.primaryColor || '#0f172a',
        customIssuer: sanitizeIssuerName(brandOptions?.customIssuer, 'First Pacific Bank'),
        securityBadges: brandOptions?.securityBadges || ['MEMBER FDIC', 'OCC REGULATED'],
        bannerUrl: brandOptions?.bannerUrl,
        emailTheme: brandOptions?.emailTheme || 'classic'
    };

    if (templateType === 'credit') {
        finalSubject = finalSubject || `First Pacific Bank — Deposit Received ($${metaParams?.amount || '0.00'})`;
        finalHtml = generateCreditAlertEmail({
            fullName: metaParams?.fullName || 'Valued Client',
            accountLastFour: metaParams?.accountLastFour || '9820',
            date: metaParams?.date || new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
            time: metaParams?.time || new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }),
            amount: metaParams?.amount || '0.00',
            principalAmount: metaParams?.principalAmount,
            fee: metaParams?.fee,
            complianceFee: metaParams?.complianceFee,
            reference: metaParams?.reference || 'FPB-' + Math.random().toString(36).substring(2, 8).toUpperCase(),
            description: metaParams?.description || 'Direct Deposit',
            availableBalance: metaParams?.availableBalance || '0.00',
            paymentRail: metaParams?.paymentRail || 'ACH',
            currencySymbol: metaParams?.currencySymbol,
            currencyCode: metaParams?.currencyCode
        }, options);
    } else if (templateType === 'debit') {
        finalSubject = finalSubject || `First Pacific Bank — Transfer Sent ($${metaParams?.amount || '0.00'})`;
        finalHtml = generateDebitAlertEmail({
            fullName: metaParams?.fullName || 'Valued Client',
            accountLastFour: metaParams?.accountLastFour || '9820',
            date: metaParams?.date || new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
            time: metaParams?.time || new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }),
            amount: metaParams?.amount || '0.00',
            principalAmount: metaParams?.principalAmount,
            fee: metaParams?.fee,
            complianceFee: metaParams?.complianceFee,
            reference: metaParams?.reference || 'FPB-' + Math.random().toString(36).substring(2, 8).toUpperCase(),
            description: metaParams?.description || 'Outgoing Transfer',
            availableBalance: metaParams?.availableBalance || '0.00',
            paymentRail: metaParams?.paymentRail || 'Internal Transfer',
            currencySymbol: metaParams?.currencySymbol,
            currencyCode: metaParams?.currencyCode
        }, options);
    } else {
        const formattedContent = bodyTextOrHtml
            ? bodyTextOrHtml.split('\n').filter((p: string) => p.trim() !== '').map((para: string) => `<p style="margin-bottom: 16px; font-size: 14.5px; line-height: 1.68; color: #334155;">${para}</p>`).join('')
            : '<p>Official Account Notification</p>';

        finalSubject = finalSubject || "Official Account Notice";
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
 * Generates an authentic credit / deposit alert email template.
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
    paymentRail?: string;
    bankName?: string;
    bankPhone?: string;
    currencySymbol?: string;
    currencyCode?: string;
}, options?: BrandOptions) => {
    return generateReceiptTemplate(params, 'Credit', options);
};

/**
 * Generates an authentic debit / transfer alert email template.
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
    paymentRail?: string;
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
                    <a href="${BANK_IDENTITY.website}/verify?cert=${params.serialNumber}">Verify Certificate</a>
                    <span style="color: #cbd5e1;">|</span>
                    <a href="${BANK_IDENTITY.website}/ledger?serial=${params.serialNumber}">View Ledger</a>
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
                    <a href="${BANK_IDENTITY.website}/verify?cert=${params.serialNumber}">Verify Credit Line</a>
                    <span style="color: #cbd5e1;">|</span>
                    <a href="${BANK_IDENTITY.website}/ledger?serial=${params.serialNumber}">Audit Reserves</a>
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
    const priority = opts.priorityLevel || 'Standard Wire / SWIFT';
    const footerText = opts.complianceFooter || 'These routing instructions are issued under First Pacific Bank clearing controls and ISO-20022 messaging standards.';
    const showSeal = opts.showSeal !== false;
    const currentYear = new Date().getFullYear();

    let accentColor = '#1d4ed8';
    if (style === 'classic-gold') {
        accentColor = '#92400e';
    } else if (style === 'swiss-minimal') {
        accentColor = '#0f172a';
    }

    const bannerUrl = resolvePublicAssetUrl(TRANSACTION_BANNER_ASSETS.wireSwift);
    const formattedAmount = Number(params.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>Wire Payment Instructions — ${instName}</title>
    <style>
        body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
        body { margin: 0 !important; padding: 0 !important; background-color: #f3f5f8; color: #1e293b; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
        @media only screen and (max-width: 620px) {
            .wx-outer-pad { padding: 14px 8px 24px 8px !important; }
            .wx-body-pad { padding: 24px 20px 26px 20px !important; }
            .wx-footer-pad { padding: 20px 20px 24px 20px !important; }
        }
    </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f3f5f8;">
    <div style="display: none; font-size: 1px; line-height: 1px; max-height: 0; max-width: 0; opacity: 0; overflow: hidden;">
        Wire routing instructions for $${formattedAmount} USD — Ref ${params.referenceCode} (${params.recipientBankName}).
    </div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; background-color: #f3f5f8; border-collapse: collapse;">
        <tr>
            <td align="center" class="wx-outer-pad" style="padding: 28px 14px 36px 14px;">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width: 100%; max-width: 600px; margin: 0 auto 9px auto; border-collapse: collapse;">
                    <tr>
                        <td align="left" style="font-size: 10.5px; color: #64748b; padding: 0 4px;">${instName} &bull; Wire Routing Sheet</td>
                        <td align="right" style="font-size: 10.5px; color: #64748b; padding: 0 4px;">Ref: ${params.referenceCode}</td>
                    </tr>
                </table>
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width: 100%; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e6ec; border-top: 3px solid ${accentColor}; border-radius: 10px; overflow: hidden; border-collapse: separate; box-shadow: 0 6px 24px rgba(15, 23, 42, 0.06);">
                    <tr>
                        <td style="padding: 18px 28px; background-color: #ffffff; border-bottom: 1px solid #eceff3;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
                                <tr>
                                    <td valign="middle" width="44" style="padding-right: 12px;">
                                        <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
                                            <td align="center" valign="middle" width="36" height="36" style="width: 36px; height: 36px; border-radius: 50%; background-color: #0f172a; border: 1.5px solid #c9a24b; font-family: Georgia, serif; font-size: 10.5px; font-weight: 700; color: #ffffff; letter-spacing: 0.6px;">FPB</td>
                                        </tr></table>
                                    </td>
                                    <td valign="middle">
                                        <div style="font-family: Georgia, 'Times New Roman', serif; font-size: 16.5px; font-weight: 700; color: #0f172a; line-height: 1.15;">${instName}</div>
                                        <div style="font-size: 9.5px; font-weight: 600; color: #64748b; letter-spacing: 0.9px; text-transform: uppercase; margin-top: 2px;">Wire &amp; Correspondent Services &bull; Member FDIC</div>
                                    </td>
                                    <td valign="middle" align="right" style="white-space: nowrap;">
                                        <span style="display: inline-block; font-size: 10px; font-weight: 700; color: ${accentColor}; background-color: #f3f6fc; border: 1px solid #d2dcf0; border-radius: 999px; padding: 4px 10px; text-transform: uppercase; letter-spacing: 0.4px;">Verified</span>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 0; line-height: 0; font-size: 0; background-color: #0f172a;">
                            <img src="${bannerUrl}" alt="Global financial district skyline — international wire instructions" width="600" style="display: block; width: 100%; max-width: 600px; height: auto; aspect-ratio: 16 / 9; max-height: 210px; object-fit: cover; border: 0;" referrerpolicy="no-referrer" />
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 28px; background-color: #f3f6fc; border-bottom: 1px solid #d2dcf0; font-size: 10.5px; font-weight: 600; color: #475569;">
                            Global Clearing Rail &bull; Domestic &amp; International Wire Instructions
                        </td>
                    </tr>
                    <tr>
                        <td class="wx-body-pad" style="padding: 30px 32px;">
                            <h1 style="margin: 0 0 8px 0; font-family: Georgia, 'Times New Roman', serif; font-size: 22px; font-weight: 700; color: #0f172a;">Payment Routing Instructions</h1>
                            <p style="font-size: 14px; line-height: 1.65; color: #475569; margin: 0 0 22px 0;">
                                Provide the verified banking coordinates below to complete your transfer accurately and without delay.
                            </p>

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 22px 0; background-color: #fafbfc; border: 1px solid #e6eaf0; border-radius: 8px; border-collapse: separate;">
                                <tr>
                                    <td align="center" style="padding: 18px 16px;">
                                        <div style="font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 1.1px; margin-bottom: 4px;">Authorized Transfer Amount</div>
                                        <div style="font-size: 30px; font-weight: 700; color: #0f172a; font-variant-numeric: tabular-nums; letter-spacing: -0.6px;">$${formattedAmount} <span style="font-size: 14px; color: #64748b; font-weight: 600;">USD</span></div>
                                    </td>
                                </tr>
                            </table>

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top: 1px solid #e2e6ec; border-bottom: 1px solid #e2e6ec; border-collapse: collapse; margin-bottom: 22px;">
                                <tr>
                                    <td style="padding: 12px 0; font-size: 12.5px; color: #64748b; border-bottom: 1px solid #eef1f5;" width="42%">Reference Code</td>
                                    <td align="right" style="padding: 12px 0; font-family: 'SFMono-Regular', Consolas, monospace; font-size: 13px; font-weight: 700; color: #0f172a; border-bottom: 1px solid #eef1f5;">${params.referenceCode}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 12px 0; font-size: 12.5px; color: #64748b; border-bottom: 1px solid #eef1f5;">Beneficiary Name</td>
                                    <td align="right" style="padding: 12px 0; font-size: 13px; font-weight: 700; color: #0f172a; border-bottom: 1px solid #eef1f5;">${params.recipientName}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 12px 0; font-size: 12.5px; color: #64748b; border-bottom: 1px solid #eef1f5;">Receiving Bank</td>
                                    <td align="right" style="padding: 12px 0; font-size: 13px; font-weight: 600; color: #0f172a; border-bottom: 1px solid #eef1f5;">${params.recipientBankName}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 12px 0; font-size: 12.5px; color: #64748b; border-bottom: 1px solid #eef1f5;">Account Number</td>
                                    <td align="right" style="padding: 12px 0; font-family: 'SFMono-Regular', Consolas, monospace; font-size: 13px; font-weight: 700; color: #0f172a; border-bottom: 1px solid #eef1f5;">${params.recipientAccountNumber}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 12px 0; font-size: 12.5px; color: #64748b; border-bottom: 1px solid #eef1f5;">ABA / Routing Number</td>
                                    <td align="right" style="padding: 12px 0; font-family: 'SFMono-Regular', Consolas, monospace; font-size: 13px; font-weight: 700; color: #0f172a; border-bottom: 1px solid #eef1f5;">${params.routingNumber}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 12px 0; font-size: 12.5px; color: #64748b; border-bottom: 1px solid #eef1f5;">SWIFT / BIC</td>
                                    <td align="right" style="padding: 12px 0; font-family: 'SFMono-Regular', Consolas, monospace; font-size: 13px; font-weight: 700; color: #0f172a; border-bottom: 1px solid #eef1f5;">${params.swiftBic}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 12px 0; font-size: 12.5px; color: #64748b;">Settlement Rail</td>
                                    <td align="right" style="padding: 12px 0; font-size: 12.5px; font-weight: 700; color: ${accentColor};">${priority}</td>
                                </tr>
                            </table>

                            ${showSeal ? `
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 22px 0; background-color: #f3f6fc; border: 1px solid #d2dcf0; border-radius: 8px;">
                                <tr>
                                    <td style="padding: 12px 16px; font-size: 12px; color: #334155;">
                                        <strong style="color: #0f172a;">&#10003;&nbsp; Verified Instructions.</strong> Always confirm beneficiary details through your ${instName} Client Portal before initiating high-value wires.
                                    </td>
                                </tr>
                            </table>
                            ` : ''}

                            <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin: 0 auto;">
                                <tr>
                                    <td align="center" bgcolor="#0f172a" style="border-radius: 6px;">
                                        <a href="${BANK_IDENTITY.website}" target="_blank" style="display: inline-block; padding: 12px 26px; font-size: 13px; font-weight: 600; color: #ffffff !important; text-decoration: none !important;">Open Client Portal &rarr;</a>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    <tr>
                        <td class="wx-footer-pad" style="padding: 20px 32px 24px 32px; background-color: #f8f9fb; border-top: 1px solid #eceff3;">
                            <p style="margin: 0 0 8px 0; font-size: 10.5px; line-height: 1.58; color: #64748b;">${footerText}</p>
                            <p style="margin: 0; font-size: 10px; color: #94a3b8;">&copy; ${currentYear} ${instName}, N.A. &bull; Member FDIC &bull; Equal Housing Lender &bull; OCC Charter #18642</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;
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
    const routingNum = params.routingNumber || '121000358';
    const swiftCode = params.swiftBic || 'FPACUS33XXX';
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
                    <td style="padding: 11px 18px; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right;">${params.accountTier || 'Checking Account'} (${params.accountType || 'Checking'})</td>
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
            actionUrl: params.portalUrl || BANK_IDENTITY.website,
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
    const routingNum = params.routingNumber || '121000358';
    const swiftCode = params.swiftBic || 'FPACUS33XXX';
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
            actionUrl: params.portalUrl || BANK_IDENTITY.website,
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
        const clientPortalUrl = (typeof window !== 'undefined' && window.location) ? window.location.origin : BANK_IDENTITY.website;

        if (isPendingVerification || user.kycStatus === 'pending') {
            const primaryAcct = accounts?.[0];
            const htmlBody = generatePendingRegistrationOfficialEmail({
                fullName: user.name || 'Valued Client',
                email: user.email,
                bankIdNumber: user.bankIdNumber || 'Pending Assignment',
                accountTier: primaryAcct?.nickname || 'Checking Account',
                accountType: primaryAcct?.type || 'Checking',
                accountNumber: primaryAcct?.accountNumber,
                fullAccountNumber: primaryAcct?.fullAccountNumber,
                routingNumber: primaryAcct?.routingNumber || '121000358',
                swiftBic: primaryAcct?.swiftBic || 'FPACUS33XXX',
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
                const routingNum = acct.routingNumber || '121000358';
                const bal = acct.balance !== undefined ? acct.balance : (initialBalance || 0);
                const featuresList = (acct.features || []).map((f: string) => `<li>${f}</li>`).join('');

                accountsHtml += `
                <div style="margin-bottom: 24px; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden;">
                    <div style="background-color: #f8fafc; border-bottom: 1px solid #cbd5e1; padding: 12px 16px; color: #0f172a; font-weight: bold; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px;">
                        ${acct.nickname || acct.type || 'Checking Account'}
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
                            <td style="padding: 12px 16px; font-size: 13px; font-weight: bold; color: #0f172a; text-align: right; font-family: monospace;">${acct.swiftBic || 'FPACUS33XXX'}</td>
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
                If you have any questions, contact ${BANK_IDENTITY.shortName} Customer Service at ${BANK_IDENTITY.email} or ${BRANDING_CONFIG.phone}.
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
    recipientCountry?: string;
    holidayId: HolidayId;
    wish: CelebrationWishContent;
    countryHoliday?: ResolvedCountryHoliday | null;
    countryCalendar?: ResolvedCountryCalendar | null;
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
        highlights?: string[];
        ctaLabel?: string;
    } | null;
}): string => {
    const preset = getCelebrationPreset(params.holidayId);
    const resolvedCalendar =
        params.countryCalendar ||
        (params.recipientCountry ? resolveCountrySeasonalCalendar(params.recipientCountry, new Date()) : null);
    const ch = params.countryHoliday || null;
    const issuerName = sanitizeIssuerName(params.brandOptions?.customIssuer, 'First Pacific Bank');

    const accentHex = ch?.accentHex || preset?.accentHex || '#8f1d1d';
    const accentTextHex = ch?.emailAccentText || preset?.emailAccentText || accentHex;
    const canvasBg = ch?.emailCanvasBg || preset?.emailCanvasBg || '#f5f4f0';
    const tintBg = ch?.emailTintBg || preset?.emailTintBg || '#f8fafc';
    const tintBorder = ch?.emailTintBorder || preset?.emailTintBorder || '#e2e8f0';
    const goldRuleHex = ch?.goldHex || preset?.goldHex || '#b45309';

    const escapeHtml = (value: string): string =>
        String(value || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');

    const rawFirstName = (params.recipientName || 'Valued Client').trim().split(/\s+/)[0] || 'Client';
    const recipientFirstName = escapeHtml(rawFirstName);
    const cleanSubject = sanitizeBrandCopy(params.wish.emailSubject || ch?.emailSubject || preset?.defaultWish.emailSubject || `Seasonal Greetings from ${issuerName}`);
    const cleanHeadline = sanitizeBrandCopy(params.wish.emailHeadline || ch?.emailHeadline || preset?.defaultWish.emailHeadline || 'Warm Seasonal Wishes');
    const cleanTagline = sanitizeBrandCopy(ch?.tagline || preset?.tagline || `With appreciation from ${issuerName}`);
    const kickerLabel = sanitizeBrandCopy(ch?.emailKickerLabel || preset?.emailKickerLabel || `${preset?.name || 'Seasonal Greeting'} · Private Client Letter`);
    const bannerPath = ch?.bannerImageUrl || preset?.bannerImageUrl || '/assets/banners/atrium_banner.jpg';
    const bannerUrl = resolvePublicAssetUrl(bannerPath);
    const bannerAlt = escapeHtml(ch?.bannerAlt || preset?.bannerAlt || `${issuerName} — ${preset?.name || 'Seasonal Greeting'}`);
    const bannerCaption = escapeHtml(ch?.bannerCaption || preset?.bannerCaption || preset?.name || 'Private Client Edition');
    const headerBadgeRaw = ch
        ? `${ch.countryFlag} ${ch.countryName}`
        : resolvedCalendar
        ? `${resolvedCalendar.country.flag} ${resolvedCalendar.country.name}`
        : (preset?.seasonWindowLabel || 'Seasonal Edition');
    const seasonWindow = escapeHtml(headerBadgeRaw);
    const captionRightLabel = escapeHtml(ch?.shortTitle || preset?.shortTitle || 'Season’s Greetings');

    const currentYear = new Date().getFullYear();
    const editionDateLabel = (() => {
        const raw = params.wish.generatedForDate || ch?.dateIso;
        const parsed = raw ? new Date(`${raw}T12:00:00Z`) : new Date();
        const locale = resolvedCalendar?.country?.locale || 'en-US';
        if (Number.isNaN(parsed.getTime())) {
            return new Date().toLocaleDateString(locale, { month: 'long', day: 'numeric', year: 'numeric' });
        }
        return parsed.toLocaleDateString(locale, { month: 'long', day: 'numeric', year: 'numeric' });
    })();
    const editionDayMeta = params.wish.editionDay ? ` &bull; Day ${params.wish.editionDay}` : '';
    const refCountryPrefix = resolvedCalendar ? `${resolvedCalendar.country.code}-` : '';
    const referenceId = `FPB-${refCountryPrefix}${(params.wish.generatedForDate || ch?.dateIso || new Date().toISOString().slice(0, 10)).replace(/-/g, '')}-${String(ch?.id || params.holidayId).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)}`;
    const countryContextMeta = resolvedCalendar
        ? ` &bull; ${escapeHtml(resolvedCalendar.season.seasonName)} Calendar (${escapeHtml(resolvedCalendar.country.name)})`
        : '';
    const preheaderText = escapeHtml(
        `${cleanHeadline} — ${params.wish.noticeMessage || ch?.noticeMessage || preset?.defaultWish.noticeMessage || 'Warm wishes from First Pacific Bank.'}`
    );

    const upcomingItems = (resolvedCalendar?.upcomingHolidays || [])
        .filter((h) => !ch || h.id !== ch.id)
        .slice(0, 3);
    const regionalCalendarHtml = resolvedCalendar
        ? `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 26px 0 0 0; background-color: #faf9f7; border: 1px solid #e6e3dc; border-radius: 8px; border-collapse: separate;">
            <tr>
                <td style="padding: 16px 20px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
                        <tr>
                            <td align="left" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10px; font-weight: 700; color: ${accentTextHex}; letter-spacing: 1px; text-transform: uppercase;">
                                ${escapeHtml(resolvedCalendar.country.flag)} ${escapeHtml(resolvedCalendar.country.regionLabel)}
                            </td>
                            <td align="right" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10px; font-weight: 600; color: #64748b;">
                                ${escapeHtml(resolvedCalendar.season.label)}
                            </td>
                        </tr>
                    </table>
                    ${upcomingItems.length > 0 ? `
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top: 10px; border-top: 1px solid #ece9e2; border-collapse: collapse;">
                        ${upcomingItems.map((item) => `
                        <tr>
                            <td style="padding: 7px 0 0 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12px; font-weight: 600; color: #0f172a;">
                                ${escapeHtml(item.name)}
                            </td>
                            <td align="right" style="padding: 7px 0 0 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 11.5px; color: #64748b; white-space: nowrap;">
                                ${escapeHtml(item.dateLabel)}
                            </td>
                        </tr>`).join('')}
                    </table>` : ''}
                </td>
            </tr>
        </table>`
        : '';

    const paragraphs = (params.wish.emailParagraphs || [])
        .map((p) => sanitizeBrandCopy(p).trim())
        .filter(Boolean);

    const paragraphsHtml = paragraphs
        .map((cleanP, idx) => {
            const isLast = idx === paragraphs.length - 1;
            return `<p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 15px; line-height: 1.75; color: #334155; margin: 0 0 ${isLast ? '0' : '16px'} 0; text-align: left;">${escapeHtml(cleanP)}</p>`;
        })
        .join('');

    const hasGreetingPrefix = (paragraphs[0] || '').toLowerCase().startsWith('dear ');
    const promo = params.featuredPromo || null;
    const formattedExpiry = (() => {
        if (!promo?.validThrough) return 'Limited time';
        const parsed = new Date(`${promo.validThrough}T00:00:00`);
        if (Number.isNaN(parsed.getTime())) return promo.validThrough;
        return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    })();

    const promoHighlightsHtml = promo?.highlights && promo.highlights.length > 0
        ? `
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 14px 0 0 0;">
            ${promo.highlights.slice(0, 3).map((item) => `
            <tr>
                <td width="16" valign="top" style="padding: 3px 0; font-family: Arial, sans-serif; font-size: 12px; color: ${accentTextHex}; font-weight: 700;">&bull;</td>
                <td valign="top" style="padding: 3px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12.5px; line-height: 1.5; color: #334155;">${escapeHtml(sanitizeBrandCopy(item))}</td>
            </tr>`).join('')}
        </table>`
        : '';

    const portalBaseUrl = BANK_IDENTITY.website;
    const ctaText = escapeHtml(promo ? (promo.ctaLabel || 'Explore Seasonal Offers') : 'Visit Client Portal');
    const ctaHref = promo ? `${portalBaseUrl}/?offer=${encodeURIComponent(promo.promoCode)}` : portalBaseUrl;

    const promoBlockHtml = promo ? `
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 30px 0 0 0; background-color: ${tintBg}; border: 1px solid ${tintBorder}; border-top: 3px solid ${accentHex}; border-radius: 8px; border-collapse: separate; overflow: hidden;">
            <tr>
                <td style="padding: 22px 24px 20px 24px;">
                    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10.5px; font-weight: 700; color: ${accentTextHex}; letter-spacing: 1.3px; text-transform: uppercase; margin: 0 0 12px 0;">
                        Featured Seasonal Offer &nbsp;&bull;&nbsp; ${escapeHtml(promo.headlineLabel)}
                    </div>
                    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
                        <tr>
                            <td class="stack-col" valign="top" style="padding-right: 16px;">
                                <div style="font-family: Georgia, 'Times New Roman', Times, serif; font-size: 19px; font-weight: 700; color: #0f172a; line-height: 1.28; margin: 0 0 6px 0;">
                                    ${escapeHtml(sanitizeBrandCopy(promo.title))}
                                </div>
                                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 13.5px; line-height: 1.58; color: #475569;">
                                    ${escapeHtml(sanitizeBrandCopy(promo.subtitle))}
                                </div>
                            </td>
                            <td class="stack-col-right" valign="top" align="right" style="white-space: nowrap;">
                                <div style="font-family: Georgia, 'Times New Roman', Times, serif; font-size: 30px; font-weight: 700; color: ${accentTextHex}; line-height: 1.05; letter-spacing: -0.4px;">
                                    ${escapeHtml(promo.headlineValue)}
                                </div>
                                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 11px; color: #64748b; margin-top: 4px;">
                                    ${escapeHtml(promo.minimumDeposit)}
                                </div>
                            </td>
                        </tr>
                    </table>
                    ${promoHighlightsHtml}
                    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top: 18px; border-top: 1px solid ${tintBorder}; border-collapse: collapse;">
                        <tr>
                            <td valign="middle" style="padding-top: 14px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12px; color: #334155;">
                                Offer Code:&nbsp;
                                <span style="display: inline-block; font-family: 'SFMono-Regular', Consolas, 'Courier New', monospace; font-size: 12px; font-weight: 700; letter-spacing: 0.9px; color: #0f172a; background-color: #ffffff; border: 1px solid ${tintBorder}; padding: 4px 9px; border-radius: 4px;">${escapeHtml(promo.promoCode)}</span>
                            </td>
                            <td valign="middle" align="right" style="padding-top: 14px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 11.5px; color: #64748b;">
                                Valid through <strong style="color: #334155;">${escapeHtml(formattedExpiry)}</strong>
                            </td>
                        </tr>
                    </table>
                    <table cellpadding="0" cellspacing="0" border="0" style="margin-top: 18px;">
                        <tr>
                            <td align="center" bgcolor="#0f172a" style="border-radius: 6px; background-color: #0f172a;">
                                <a href="${ctaHref}" target="_blank" style="display: inline-block; padding: 12px 24px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 13px; font-weight: 600; color: #ffffff !important; text-decoration: none !important; letter-spacing: 0.2px; border-radius: 6px;">${ctaText} &rarr;</a>
                            </td>
                        </tr>
                    </table>
                    <div style="margin-top: 14px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10.5px; line-height: 1.52; color: #64748b;">
                        ${escapeHtml(sanitizeBrandCopy(promo.termsSummary))} Member FDIC &bull; Equal Housing Lender.
                    </div>
                </td>
            </tr>
        </table>
    ` : `
        <table cellpadding="0" cellspacing="0" border="0" align="center" style="margin: 28px auto 0 auto;">
            <tr>
                <td align="center" bgcolor="#0f172a" style="border-radius: 6px; background-color: #0f172a;">
                    <a href="${ctaHref}" target="_blank" style="display: inline-block; padding: 12px 28px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 13px; font-weight: 600; color: #ffffff !important; text-decoration: none !important; letter-spacing: 0.2px; border-radius: 6px;">${ctaText} &rarr;</a>
                </td>
            </tr>
        </table>
    `;

    const issuerInitials = 'FPB';

    return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta http-equiv="X-UA-Compatible" content="IE=edge" />
    <meta name="x-apple-disable-message-reformatting" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>${escapeHtml(cleanSubject)}</title>
    <style>
        body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
        table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
        img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
        body { margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: ${canvasBg}; }
        a[x-apple-data-detectors] { color: inherit !important; text-decoration: none !important; }
        @media only screen and (max-width: 620px) {
            .email-outer-pad { padding: 14px 8px 24px 8px !important; }
            .email-card { width: 100% !important; border-radius: 8px !important; }
            .header-pad { padding: 18px 20px !important; }
            .body-pad { padding: 26px 20px 28px 20px !important; }
            .footer-pad { padding: 22px 20px !important; }
            .hero-headline { font-size: 22px !important; line-height: 1.28 !important; }
            .stack-col { display: block !important; width: 100% !important; padding-right: 0 !important; padding-bottom: 10px !important; }
            .stack-col-right { display: block !important; width: 100% !important; text-align: left !important; white-space: normal !important; }
            .header-right { display: none !important; }
        }
    </style>
</head>
<body style="margin: 0; padding: 0; background-color: ${canvasBg}; color: #1e293b;">
    <!-- Hidden Inbox Preheader -->
    <div style="display: none; font-size: 1px; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden; mso-hide: all;">
        ${preheaderText}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; background-color: ${canvasBg}; border-collapse: collapse;">
        <tr>
            <td align="center" class="email-outer-pad" style="padding: 32px 16px 40px 16px;">

                <!-- Top Micro Context Line -->
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="email-card" style="width: 100%; max-width: 600px; border-collapse: collapse; margin: 0 auto 10px auto;">
                    <tr>
                        <td align="left" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10.5px; color: #64748b; letter-spacing: 0.4px; padding: 0 4px;">
                            ${escapeHtml(issuerName)} &bull; Official Client Correspondence${countryContextMeta}
                        </td>
                        <td align="right" class="header-right" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10.5px; color: #64748b; padding: 0 4px;">
                            ${escapeHtml(editionDateLabel)}${editionDayMeta}
                        </td>
                    </tr>
                </table>

                <!-- Main Institutional Email Card -->
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="email-card" style="width: 100%; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e0da; border-top: 3px solid ${accentHex}; border-radius: 10px; overflow: hidden; border-collapse: separate; box-shadow: 0 8px 30px rgba(15, 23, 42, 0.06);">

                    <!-- Refined Letterhead Header -->
                    <tr>
                        <td class="header-pad" style="padding: 20px 28px; background-color: #ffffff; border-bottom: 1px solid #eeece6;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
                                <tr>
                                    <td valign="middle" width="44" style="padding-right: 12px;">
                                        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
                                            <tr>
                                                <td align="center" valign="middle" width="38" height="38" style="width: 38px; height: 38px; border-radius: 50%; background-color: #0f172a; border: 1.5px solid ${goldRuleHex}; font-family: Georgia, 'Times New Roman', serif; font-size: 11px; font-weight: 700; color: #ffffff; letter-spacing: 0.7px;">
                                                    ${issuerInitials}
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                    <td valign="middle">
                                        <div style="font-family: Georgia, 'Times New Roman', Times, serif; font-size: 17px; font-weight: 700; color: #0f172a; letter-spacing: 0.6px; line-height: 1.15;">
                                            ${escapeHtml(issuerName)}
                                        </div>
                                        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 9.5px; font-weight: 600; color: #64748b; letter-spacing: 1px; text-transform: uppercase; margin-top: 3px;">
                                            Private Client Relations &bull; Member FDIC
                                        </div>
                                    </td>
                                    <td valign="middle" align="right" class="header-right" style="white-space: nowrap;">
                                        <div style="display: inline-block; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10px; font-weight: 600; color: ${accentTextHex}; background-color: ${tintBg}; border: 1px solid ${tintBorder}; border-radius: 999px; padding: 4px 10px; letter-spacing: 0.4px; text-transform: uppercase;">
                                            ${seasonWindow}
                                        </div>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Full-Bleed Season-Matched Photographic Hero Banner -->
                    <tr>
                        <td style="padding: 0; margin: 0; line-height: 0; font-size: 0; background-color: #0f172a;">
                            <img src="${bannerUrl}" alt="${bannerAlt}" width="600" style="display: block; width: 100%; max-width: 600px; height: auto; aspect-ratio: 16 / 9; object-fit: cover; border: 0; outline: none;" referrerpolicy="no-referrer" />
                        </td>
                    </tr>

                    <!-- Subtle Photographic Caption Bar -->
                    <tr>
                        <td style="padding: 9px 28px; background-color: ${tintBg}; border-bottom: 1px solid ${tintBorder};">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
                                <tr>
                                    <td align="left" style="font-family: Georgia, 'Times New Roman', serif; font-size: 11px; font-style: italic; color: #475569;">
                                        ${bannerCaption}
                                    </td>
                                    <td align="right" class="header-right" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10px; font-weight: 600; color: ${accentTextHex}; letter-spacing: 0.8px; text-transform: uppercase;">
                                        ${captionRightLabel}
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Editorial Letter Body -->
                    <tr>
                        <td class="body-pad" style="padding: 34px 36px 36px 36px; background-color: #ffffff;">

                            <!-- Headline Block -->
                            <div style="text-align: center; margin-bottom: 28px;">
                                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10.5px; font-weight: 700; color: ${accentTextHex}; letter-spacing: 1.5px; text-transform: uppercase; margin-bottom: 10px;">
                                    ${escapeHtml(kickerLabel)}
                                </div>
                                <h1 class="hero-headline" style="font-family: Georgia, 'Times New Roman', Times, serif; font-size: 26px; font-weight: 700; color: #0f172a; line-height: 1.26; letter-spacing: -0.3px; margin: 0 0 10px 0;">
                                    ${escapeHtml(cleanHeadline)}
                                </h1>
                                <div style="font-family: Georgia, 'Times New Roman', Times, serif; font-size: 13.5px; font-style: italic; color: #64748b; line-height: 1.45;">
                                    ${escapeHtml(cleanTagline)}
                                </div>
                                <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin: 18px auto 0 auto; border-collapse: collapse;">
                                    <tr>
                                        <td width="48" height="2" style="width: 48px; height: 2px; background-color: ${accentHex}; font-size: 0; line-height: 0;">&nbsp;</td>
                                    </tr>
                                </table>
                            </div>

                            <!-- Personal Greeting & Letter Copy -->
                            ${!hasGreetingPrefix ? `
                            <p style="font-family: Georgia, 'Times New Roman', Times, serif; font-size: 16px; font-weight: 700; color: #0f172a; margin: 0 0 16px 0; text-align: left;">
                                Dear ${recipientFirstName},
                            </p>
                            ` : ''}

                            ${paragraphsHtml}

                            <!-- Featured Seasonal Banking Offer (when active) -->
                            ${promoBlockHtml}

                            <!-- User's Real Country Official Holiday Calendar Strip -->
                            ${regionalCalendarHtml}

                            <!-- Executive Sign-Off -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top: 32px; border-top: 1px solid #eeece6; border-collapse: collapse;">
                                <tr>
                                    <td style="padding-top: 22px;">
                                        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 13px; color: #64748b; margin-bottom: 6px;">
                                            With warmest regards,
                                        </div>
                                        <div style="font-family: Georgia, 'Times New Roman', Times, serif; font-size: 16px; font-weight: 700; color: #0f172a; line-height: 1.3;">
                                            Private Client Relations &amp; Global Treasury
                                        </div>
                                        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12px; color: #64748b; margin-top: 3px;">
                                            ${escapeHtml(issuerName)} &bull; 24/7 Client Support Desk &bull; ${escapeHtml(BRANDING_CONFIG.phone)}
                                        </div>
                                    </td>
                                </tr>
                            </table>

                        </td>
                    </tr>

                    <!-- Quiet Navigation Band -->
                    <tr>
                        <td align="center" style="padding: 15px 24px; background-color: #faf9f7; border-top: 1px solid #eeece6; border-bottom: 1px solid #eeece6;">
                            <a href="${portalBaseUrl}" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 11px; font-weight: 600; color: #0f172a; text-decoration: none; text-transform: uppercase; letter-spacing: 0.7px; margin: 0 10px;">Client Portal</a>
                            <span style="color: #cbd5e1;">|</span>
                            <a href="${portalBaseUrl}/verify" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 11px; font-weight: 600; color: #0f172a; text-decoration: none; text-transform: uppercase; letter-spacing: 0.7px; margin: 0 10px;">Security Center</a>
                            <span style="color: #cbd5e1;">|</span>
                            <a href="${portalBaseUrl}/support" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 11px; font-weight: 600; color: #0f172a; text-decoration: none; text-transform: uppercase; letter-spacing: 0.7px; margin: 0 10px;">Contact Us</a>
                        </td>
                    </tr>

                    <!-- Institutional Footer & Regulatory Disclosures -->
                    <tr>
                        <td class="footer-pad" style="padding: 24px 36px 28px 36px; background-color: #f8f8f6;">
                            <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10.5px; font-weight: 700; color: #334155; letter-spacing: 0.6px; text-transform: uppercase; margin: 0 0 8px 0;">
                                Security Reminder
                            </p>
                            <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 11px; line-height: 1.6; color: #64748b; margin: 0 0 14px 0;">
                                ${escapeHtml(issuerName)} will never ask for your password, PIN, or one-time verification code by email or SMS. Always sign in directly through our official Client Portal.
                            </p>
                            <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10.5px; line-height: 1.6; color: #64748b; margin: 0 0 10px 0;">
                                &copy; ${currentYear} ${escapeHtml(issuerName)}, N.A. Member FDIC &bull; Equal Housing Lender &bull; OCC Charter #18642.<br />
                                ${escapeHtml(BANK_IDENTITY.headquarters)} &bull; Ref: <span style="font-family: 'Courier New', monospace;">${escapeHtml(referenceId)}</span>
                            </p>
                            <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10px; line-height: 1.55; color: #94a3b8; margin: 0;">
                                This seasonal greeting is sent once daily to registered account holders during active holiday windows. To manage email communication preferences, sign in to your Client Portal Settings.
                            </p>
                        </td>
                    </tr>

                </table>

                <!-- Bottom Copyright Spacer -->
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="email-card" style="width: 100%; max-width: 600px; margin: 14px auto 0 auto; border-collapse: collapse;">
                    <tr>
                        <td align="center" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10px; color: #94a3b8;">
                            Dispatched securely by ${escapeHtml(issuerName)} Private Client Communications
                        </td>
                    </tr>
                </table>

            </td>
        </tr>
    </table>
</body>
</html>`;
};




