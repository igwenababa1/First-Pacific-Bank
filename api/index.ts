import type { VercelRequest, VercelResponse } from '@vercel/node';

import authChallenge from './_handlers/auth/challenge';
import authLogin from './_handlers/auth/login';
import authLogout from './_handlers/auth/logout';
import authProfile from './_handlers/auth/profile';
import authRegister from './_handlers/auth/register';
import authSession from './_handlers/auth/session';
import celebrationsCurrent from './_handlers/celebrations/current';
import configStatus from './_handlers/config-status';
import dashboard from './_handlers/dashboard';
import health from './_handlers/health';
import logError from './_handlers/log-error';
import marketsCrypto from './_handlers/markets/crypto';
import marketsCryptoCoinDetail from './_handlers/markets/crypto/coin-detail';
import promos from './_handlers/promos';
import promosEnroll from './_handlers/promos/enroll';
import sendEmail from './_handlers/send-email';
import sendSms from './_handlers/send-sms';

type VercelHandler = (req: VercelRequest, res: VercelResponse) => unknown;

const STATIC_ROUTES: Record<string, VercelHandler> = {
  'auth/challenge': authChallenge,
  'auth/login': authLogin,
  'auth/logout': authLogout,
  'auth/profile': authProfile,
  'auth/register': authRegister,
  'auth/session': authSession,
  'celebrations/current': celebrationsCurrent,
  'config-status': configStatus,
  dashboard,
  health,
  'log-error': logError,
  'markets/crypto': marketsCrypto,
  promos,
  'promos/enroll': promosEnroll,
  'send-email': sendEmail,
  'send-sms': sendSms,
};

function resolveRoutePath(req: VercelRequest): string {
  const rawQueryPath = req.query?.__path;
  let candidate = '';

  if (Array.isArray(rawQueryPath)) {
    candidate = rawQueryPath.join('/');
  } else if (typeof rawQueryPath === 'string') {
    candidate = rawQueryPath;
  }

  if (!candidate && req.url) {
    try {
      const parsed = new URL(req.url, 'http://localhost');
      candidate = parsed.pathname.replace(/^\/api\/?/, '');
    } catch {
      candidate = String(req.url).split('?')[0].replace(/^\/api\/?/, '');
    }
  }

  return candidate
    .split('?')[0]
    .replace(/^\/+|\/+$/g, '')
    .trim();
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const routePath = resolveRoutePath(req);

  const cleanedQuery: VercelRequest['query'] = { ...(req.query || {}) };
  delete cleanedQuery.__path;
  req.query = cleanedQuery;

  try {
    const staticHandler = STATIC_ROUTES[routePath];
    if (staticHandler) {
      return await staticHandler(req, res);
    }

    const coinMatch = routePath.match(/^markets\/crypto\/coin\/([^/]+)$/);
    if (coinMatch) {
      let decodedId = coinMatch[1];
      try {
        decodedId = decodeURIComponent(coinMatch[1]);
      } catch {
        return res.status(400).json({ error: 'Invalid coin identifier' });
      }
      req.query = { ...req.query, id: decodedId };
      return await marketsCryptoCoinDetail(req, res);
    }

    return res.status(404).json({
      success: false,
      error: 'API endpoint not found',
    });
  } catch (err) {
    console.error('[VERCEL_API_ROUTER] Unhandled error:', err instanceof Error ? err.message : err);
    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  }
}
