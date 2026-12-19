import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';
import firebaseConfig from '../../firebase-applet-config.json';

function resolveSessionSecret(): string {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  return crypto
    .createHash('sha256')
    .update(
      `${firebaseConfig.projectId || 'fpb'}:${firebaseConfig.firestoreDatabaseId || 'default'}:${firebaseConfig.apiKey || 'apex-fpb-auth'}`
    )
    .digest('hex');
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  const a = crypto.randomInt(6, 25);
  const b = crypto.randomInt(2, 16);
  const useSub = crypto.randomInt(0, 2) === 1 && a > b;
  const expected = useSub ? a - b : a + b;
  const prompt = useSub ? `What is ${a} − ${b}?` : `What is ${a} + ${b}?`;
  const challengeId = crypto.randomUUID();
  const nonce = crypto.randomBytes(16).toString('hex');
  const exp = Date.now() + 10 * 60 * 1000;

  const payload = Buffer.from(
    JSON.stringify({ id: challengeId, nonce, expected, exp }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', resolveSessionSecret())
    .update(payload)
    .digest('base64url');

  return res.status(200).json({
    success: true,
    challengeId,
    prompt,
    challengeToken: `${payload}.${sig}`,
    expiresAt: new Date(exp).toISOString(),
  });
}
