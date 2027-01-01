import type { VercelRequest, VercelResponse } from '@vercel/node';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

function embedLocalPublicImagesForResend(html: string): {
    html: string;
    inlineAttachments: { filename: string; content: string; content_id: string }[];
} {
    if (!html) return { html, inlineAttachments: [] };
    const publicRoot = path.resolve(process.cwd(), 'public');
    const byPath = new Map<string, { filename: string; content: string; content_id: string }>();

    const rewritten = html.replace(/(<img\b[^>]*?\bsrc=["'])([^"']+)(["'])/gi, (full, prefix, srcVal, suffix) => {
        const trimmed = (srcVal || '').trim();
        let pathname = '';
        if (trimmed.startsWith('/')) {
            pathname = trimmed;
        } else {
            try {
                const parsed = new URL(trimmed);
                const host = parsed.hostname.toLowerCase();
                if (
                    host === 'localhost' ||
                    host === '127.0.0.1' ||
                    host === 'firstpaba.com' ||
                    host.endsWith('.firstpaba.com') ||
                    (host.endsWith('.run.app') && (host.startsWith('ais-dev-') || host.startsWith('ais-pre-')))
                ) {
                    pathname = parsed.pathname;
                } else {
                    return full;
                }
            } catch {
                return full;
            }
        }
        const cleanRel = decodeURIComponent(pathname.split('?')[0].split('#')[0]).replace(/^\/+/, '');
        if (!cleanRel) return full;
        const candidate = path.resolve(publicRoot, cleanRel);
        if (!candidate.startsWith(publicRoot + path.sep)) return full;
        let entry = byPath.get(candidate);
        if (!entry) {
            try {
                if (!fs.existsSync(candidate) || fs.statSync(candidate).size <= 200) return full;
                const hash = crypto.createHash('sha1').update(candidate).digest('hex').slice(0, 12);
                const ext = path.extname(candidate) || '.jpg';
                entry = {
                    filename: path.basename(candidate),
                    content: fs.readFileSync(candidate).toString('base64'),
                    content_id: `fpb_asset_${hash}${ext.replace('.', '_')}`
                };
                byPath.set(candidate, entry);
            } catch {
                return full;
            }
        }
        return `${prefix}cid:${entry.content_id}${suffix}`;
    });
    return { html: rewritten, inlineAttachments: Array.from(byPath.values()) };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    const { to, subject, htmlBody, attachments } = req.body;
    const RESEND_API_KEY = process.env.RESEND_API_KEY;

    if (!RESEND_API_KEY) {
        console.warn('[VERCEL] Email Warning: RESEND_API_KEY is not configured. Email will not be delivered.');
        return res.status(200).json({ success: true, messageId: 'simulated_id', status: 'simulated' });
    }

    try {
        console.log(`[VERCEL] Sending Email to ${to}`);
        const embedded = embedLocalPublicImagesForResend(htmlBody || '');
        const mergedAttachments = [
            ...(Array.isArray(attachments) ? attachments : []),
            ...embedded.inlineAttachments
        ];

        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${RESEND_API_KEY}`
            },
            signal: AbortSignal.timeout(8000),
            body: JSON.stringify({
                from: (() => {
                    const rawFrom = process.env.RESEND_FROM_EMAIL || "info@firstpaba.com";
                    if (rawFrom.includes('<')) {
                        const match = rawFrom.match(/<([^>]+)>/);
                        if (match && match[1]) {
                            return `First Pacific Bank <${match[1]}>`;
                        }
                        const emailOnly = rawFrom.substring(rawFrom.indexOf('<') + 1).replace('>', '').trim();
                        return `First Pacific Bank <${emailOnly}>`;
                    }
                    return `First Pacific Bank <${rawFrom.trim()}>`;
                })(),
                to: Array.isArray(to) ? to : [to],
                subject: subject,
                html: embedded.html,
                attachments: mergedAttachments.length > 0 ? mergedAttachments : undefined
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.warn('[VERCEL] Email API Error:', response.status, errorText);
            
            // if unverified domain:
            if (errorText.includes('validation_error')) {
                return res.status(response.status).json({ 
                    success: false, 
                    error: `Resend Error: Domain not verified. You must verify firstpaba.com in your Resend account, or use onboarding@resend.dev.`, 
                    details: errorText 
                });
            }
            
            return res.status(response.status).json({ success: false, error: `Email Error: ${response.statusText}`, details: errorText });
        }

        const data = await response.json();
        console.log(`[VERCEL] Email Sent Successfully. ID: ${data.id}`);
        return res.status(200).json({ success: true, messageId: data.id });
    } catch (error: any) {
        console.error('[VERCEL] Email Exception:', error);
        return res.status(500).json({ success: false, error: 'Internal Server Error', details: error.message });
    }
}
