import type { VercelRequest, VercelResponse } from '@vercel/node';
import { parseJsonBody } from '../_lib/vercelAuth';

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }
  const payload = parseJsonBody(req);
  if (payload?.message) {
    console.warn('[CLIENT_ERROR_LOG]', {
      source: payload.source || 'unknown',
      route: payload.route || '/',
      message: String(payload.message).slice(0, 500),
      timestamp: payload.timestamp || new Date().toISOString(),
    });
  }
  return res.status(200).json({ ok: true });
}
