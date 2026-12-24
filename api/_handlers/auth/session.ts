import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  extractAuthToken,
  findFirestoreUserCandidates,
  formatSafeUserProfile,
  verifySessionTokenAsync,
} from '../../_lib/vercelAuth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'GET') {
    return res.status(405).json({ authenticated: false, message: 'Method not allowed' });
  }

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');

  const token = extractAuthToken(req);
  if (!token) {
    return res.status(401).json({ authenticated: false, message: 'Authentication required' });
  }

  const check = await verifySessionTokenAsync(token);
  if (!check.valid || !check.payload) {
    return res.status(401).json({ authenticated: false, message: check.error || 'Invalid session' });
  }

  const authUser = check.payload;
  const email = String(authUser.email || '').toLowerCase();

  let profile: Record<string, any> = {
    id: authUser.sub || authUser.id,
    name: authUser.name || email.split('@')[0] || 'Client',
    email,
    role: authUser.role || 'client',
    tier: 'Premier Standard',
  };

  try {
    const candidates = await findFirestoreUserCandidates(email);
    if (candidates.length > 0) {
      profile = formatSafeUserProfile(candidates[0].id, email, candidates[0].data);
    }
  } catch {}

  return res.status(200).json({
    authenticated: true,
    expiresAt: new Date(authUser.exp * 1000).toISOString(),
    user: profile,
  });
}
