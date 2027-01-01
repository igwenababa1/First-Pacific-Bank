import type { VercelRequest, VercelResponse } from '@vercel/node';
import { doc, setDoc } from 'firebase/firestore';
import {
  clearSessionCookie,
  extractAuthToken,
  getServerFirestore,
  verifySessionToken,
} from '../../_lib/vercelAuth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  const token = extractAuthToken(req);
  if (token) {
    const decoded = verifySessionToken(token);
    if (decoded.valid && decoded.payload?.jti) {
      try {
        const db = getServerFirestore();
        await setDoc(
          doc(db, 'auth_sessions', decoded.payload.jti),
          { revoked: true, revokedAt: new Date().toISOString() },
          { merge: true }
        );
      } catch {}
    }
  }

  clearSessionCookie(res, req);
  return res.status(200).json({ success: true, message: 'Signed out securely.' });
}
