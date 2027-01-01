import { useEffect, useState } from 'react';
import {
  Account,
  AccountType,
  ApiTransactionRecord,
  AuthSessionUser,
  DashboardApiResponse,
  Transaction,
  TransactionStatus,
} from '../types';
import { generateIdempotencyKey } from '../utils/money';
import { buildTransferFingerprint } from '../utils/transferIdempotency';

export interface AuthSessionState {
  token: string | null;
  expiresAt: string | null;
  user: AuthSessionUser | null;
}

// Keep session tokens exclusively in JS memory (never localStorage or sessionStorage)
let currentSession: AuthSessionState = {
  token: null,
  expiresAt: null,
  user: null,
};

type SessionListener = (session: AuthSessionState) => void;
const listeners = new Set<SessionListener>();

function notifyListeners() {
  for (const listener of listeners) {
    listener({ ...currentSession });
  }
}

export function setAuthSession(next: AuthSessionState): void {
  currentSession = {
    token: next.token || null,
    expiresAt: next.expiresAt || null,
    user: next.user || null,
  };
  notifyListeners();
}

export function clearAuthSession(): void {
  currentSession = { token: null, expiresAt: null, user: null };
  notifyListeners();
}

export function getAuthSession(): AuthSessionState {
  return currentSession;
}

export function getAuthToken(): string | null {
  if (!currentSession.token) return null;
  if (currentSession.expiresAt) {
    const expMs = new Date(currentSession.expiresAt).getTime();
    if (!Number.isNaN(expMs) && expMs <= Date.now()) {
      clearAuthSession();
      return null;
    }
  }
  return currentSession.token;
}

export function useAuthSession(): AuthSessionState {
  const [session, setSession] = useState<AuthSessionState>(() => ({ ...currentSession }));

  useEffect(() => {
    const listener: SessionListener = (next) => setSession(next);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return session;
}

export async function fetchApiWithRetry(
  input: RequestInfo | URL,
  init: RequestInit = {},
  maxAttempts = 4,
): Promise<Response> {
  let lastError: any = null;
  let lastResponse: Response | null = null;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const res = await fetch(input, init);
      lastResponse = res;
      const contentType = String(res.headers.get('content-type') || '').toLowerCase();
      const isGatewayTransient =
        res.status === 408 ||
        res.status === 502 ||
        res.status === 503 ||
        res.status === 504 ||
        (res.status === 500 && !contentType.includes('application/json'));
      if (!isGatewayTransient) {
        return res;
      }
    } catch (err) {
      lastError = err;
    }
    if (attempt < maxAttempts - 1) {
      await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
      await fetch('/api/health', { cache: 'no-store' }).catch(() => null);
    }
  }
  if (lastResponse) return lastResponse;
  throw lastError || new Error('Network connection to authentication server failed.');
}

const IDEMPOTENT_FINANCIAL_PATHS = [
  '/api/transactions',
  '/api/balance/deposit',
  '/api/accounts/deposit',
  '/api/balance/withdraw',
  '/api/accounts/withdraw',
  '/api/payments/confirm',
  '/api/gift-cards/purchase',
  '/api/admin/ledger/reverse',
  '/api/admin/ledger/post-adjustment',
  '/api/admin/ledger/credit-user',
  '/api/admin/ledger/debit-user',
];

function shouldAttachIdempotencyKey(input: RequestInfo | URL, method: string): boolean {
  const upper = method.toUpperCase();
  if (upper !== 'POST' && upper !== 'PUT' && upper !== 'PATCH' && upper !== 'DELETE') return false;
  const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.pathname : input.url;
  const pathPart = rawUrl.split('?')[0];
  return IDEMPOTENT_FINANCIAL_PATHS.some((p) => pathPart.endsWith(p));
}

export async function authFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const token = getAuthToken();
  const headers = new Headers(init.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (!headers.has('Idempotency-Key') && shouldAttachIdempotencyKey(input, init.method || 'GET')) {
    headers.set('Idempotency-Key', generateIdempotencyKey('fpb'));
  }
  const res = await fetchApiWithRetry(input, { ...init, credentials: 'include', headers }, 3);
  if (res.status === 401) {
    clearAuthSession();
  }
  return res;
}

export function mapApiAccountToAccount(raw: any): Account {
  const typeStr = String(raw?.type || 'Checking').toLowerCase();
  const resolvedType = typeStr.includes('saving')
    ? AccountType.SAVINGS
    : typeStr.includes('business')
      ? AccountType.BUSINESS
      : typeStr.includes('joint')
        ? AccountType.JOINT
        : typeStr.includes('multi')
          ? AccountType.GLOBAL_MULTI_CURRENCY
          : AccountType.CHECKING;

  const resolvedStatus: Account['status'] =
    raw?.status === 'Suspended'
      ? 'Suspended'
      : raw?.status === 'Restricted'
        ? 'Restricted'
        : raw?.status === 'Frozen'
          ? 'Frozen'
          : raw?.status === 'Closed'
            ? 'Closed'
            : raw?.status === 'Under Review'
              ? 'Under Review'
              : raw?.status === 'Pending Verification'
                ? 'Pending Verification'
                : 'Active';

  return {
    id: String(raw?.id || `acc_${Date.now()}`),
    type: resolvedType,
    nickname: raw?.nickname || `${raw?.type || 'Primary'} Account`,
    accountNumber: raw?.accountNumber || '•••• 0000',
    fullAccountNumber: raw?.fullAccountNumber,
    routingNumber: raw?.routingNumber || '121000358',
    balance: Number(raw?.balance || 0),
    currency: raw?.currency || 'USD',
    features: Array.isArray(raw?.features) ? raw.features : ['FDIC Insured', 'Instant Transfers'],
    status: resolvedStatus,
    createdAt: raw?.createdAt,
    openedAt: raw?.openedAt || raw?.createdAt,
  };
}

export function mapApiTxToTransaction(tx: ApiTransactionRecord): Transaction {
  const dateObj = tx.date ? new Date(tx.date) : new Date();
  const resolvedStatus =
    tx.status === 'pending'
      ? TransactionStatus.PROCESSING
      : TransactionStatus.COMPLETED;

  return {
    id: tx.id,
    accountId: tx.accountId,
    recipient: {
      id: `rcp_${tx.id}`,
      fullName: tx.recipientName || 'Recipient',
      bankName: 'First Pacific Bank',
      accountNumber: '•••• 0000',
      country: { code: 'US', name: 'United States', currency: 'USD', symbol: '$' },
      realDetails: { accountNumber: '0000', routingNumber: '121000358' },
    } as any,
    sendAmount: Number(tx.amount || 0),
    receiveAmount: Number(tx.amount || 0),
    fee: 0,
    exchangeRate: 1,
    estimatedArrival: dateObj,
    status: resolvedStatus,
    statusTimestamps: {
      [TransactionStatus.SUBMITTED]: dateObj,
      ...(resolvedStatus === TransactionStatus.COMPLETED
        ? { [TransactionStatus.COMPLETED]: dateObj }
        : { [TransactionStatus.PROCESSING]: dateObj }),
    },
    description: tx.description,
    type: tx.type === 'credit' ? 'credit' : 'debit',
    category: (tx.category || 'Other') as any,
    recipientName: tx.recipientName,
    referenceNumber: tx.referenceNumber,
    createdAt: tx.date,
    timestamp: tx.date,
  };
}

export interface AuthChallengePayload {
  challengeId: string;
  prompt: string;
  challengeToken: string;
  expiresAt: string;
  source?: 'server' | 'local';
}

export function solveChallengePrompt(prompt: string): string | null {
  const m = String(prompt || '').match(/(-?\d+)\s*([+\-−])\s*(\d+)/);
  if (!m) return null;
  const a = Number(m[1]);
  const b = Number(m[3]);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return String(m[2] === '+' ? a + b : a - b);
}

export function createLocalSecurityChallenge(): AuthChallengePayload {
  const a = Math.floor(Math.random() * 19) + 6;
  const b = Math.floor(Math.random() * 14) + 2;
  const useSub = Math.random() < 0.45 && a > b;
  const expected = useSub ? a - b : a + b;
  const prompt = useSub ? `What is ${a} − ${b}?` : `What is ${a} + ${b}?`;
  const exp = Date.now() + 10 * 60 * 1000;
  const challengeId = `local_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  return {
    challengeId,
    prompt,
    challengeToken: `local-v1:${expected}:${exp}`,
    expiresAt: new Date(exp).toISOString(),
    source: 'local',
  };
}

export function verifyLocalSecurityChallenge(
  challengeToken: string,
  challengeAnswer: string,
): { ok: boolean; expired?: boolean } {
  if (!challengeToken || !challengeToken.startsWith('local-v1:')) {
    return { ok: false };
  }
  const parts = challengeToken.split(':');
  if (parts.length !== 3) return { ok: false };
  const expected = Number(parts[1]);
  const exp = Number(parts[2]);
  if (!Number.isFinite(expected) || !Number.isFinite(exp) || Date.now() >= exp) {
    return { ok: false, expired: true };
  }
  const raw = String(challengeAnswer || '').trim();
  if (!/^-?\d+$/.test(raw)) return { ok: false };
  return { ok: Number(raw) === expected };
}

export async function fetchAuthChallenge(): Promise<AuthChallengePayload | null> {
  const maxAttempts = 2;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 4000) : null;
    try {
      const res = await fetch(`/api/auth/challenge?_t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store',
        signal: controller?.signal,
      });
      if (timeoutId) clearTimeout(timeoutId);
      if (!res.ok) {
        if (attempt < maxAttempts - 1 && (res.status >= 500 || res.status === 429)) {
          await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
          continue;
        }
        return null;
      }
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        return null;
      }
      const data = await res.json().catch(() => null);
      if (!data?.success || !data?.challengeToken || !data?.prompt) return null;
      return {
        challengeId: data.challengeId,
        prompt: data.prompt,
        challengeToken: data.challengeToken,
        expiresAt: data.expiresAt,
        source: 'server',
      };
    } catch {
      if (timeoutId) clearTimeout(timeoutId);
      if (attempt < maxAttempts - 1) {
        await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
        continue;
      }
      return null;
    }
  }
  return null;
}

export async function fetchServerSession(): Promise<{
  authenticated: boolean;
  expiresAt?: string;
  user?: AuthSessionUser & ServerProfileData;
} | null> {
  try {
    const token = getAuthToken();
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetchApiWithRetry('/api/auth/session', {
      credentials: 'include',
      headers,
    }, 3);
    if (!res.ok) {
      if (res.status === 401) clearAuthSession();
      return { authenticated: false };
    }
    const data = await res.json().catch(() => null);
    if (!data?.authenticated || !data?.user) {
      clearAuthSession();
      return { authenticated: false };
    }
    setAuthSession({
      token: token || 'httpOnly-cookie-active',
      expiresAt: data.expiresAt || null,
      user: {
        id: data.user.id,
        name: data.user.name,
        email: data.user.email,
        role: data.user.role || 'client',
        tier: data.user.tier,
      },
    });
    return { authenticated: true, expiresAt: data.expiresAt, user: data.user };
  } catch {
    return null;
  }
}

export async function registerWithServer(params: {
  name: string;
  email: string;
  password: string;
  pin?: string;
  phone?: string;
  workPhone?: string;
  accountType?: string;
  address?: string;
  addressStreet?: string;
  addressUnit?: string;
  addressCity?: string;
  addressState?: string;
  addressZip?: string;
  addressCountry?: string;
  officeAddress?: string;
  officeAddressStreet?: string;
  officeAddressUnit?: string;
  officeAddressCity?: string;
  officeAddressState?: string;
  officeAddressZip?: string;
  officeAddressCountry?: string;
  companyName?: string;
  position?: string;
  citizenship?: string;
  dateOfBirth?: string;
  sex?: string;
  businessName?: string;
  ein?: string;
  profilePictureUrl?: string;
  challengeToken?: string;
  challengeAnswer?: string;
}): Promise<{
  success: boolean;
  requiresVerification?: boolean;
  token?: string;
  expiresAt?: string;
  user?: AuthSessionUser & ServerProfileData;
  accounts?: Account[];
  message?: string;
  code?: string;
}> {
  let res: Response;
  try {
    res = await fetchApiWithRetry('/api/auth/register', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(params),
    }, 3);
  } catch (networkErr: any) {
    return {
      success: false,
      code: 'NETWORK_ERROR',
      message: networkErr?.message
        ? `Could not connect to the registration server (${networkErr.message}). Please check your connection and try again.`
        : 'Could not connect to the registration server. Please check your internet connection and try again.',
    };
  }

  let data: any = null;
  let rawText = '';
  try {
    rawText = await res.text();
    const cleaned = rawText.replace(/^\uFEFF/, '').trim();
    if (cleaned) {
      data = JSON.parse(cleaned);
    }
  } catch {
    data = null;
  }

  if (!data || typeof data !== 'object') {
    const status = res.status;
    if (status === 404) {
      return {
        success: false,
        code: 'SERVER_UNAVAILABLE',
        message: 'The account registration service is temporarily unavailable on this server (404). Please refresh and try again shortly.',
      };
    }
    if (status === 413) {
      return {
        success: false,
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Your registration details or uploaded photo is too large. Please try again with a smaller file.',
      };
    }
    if (status === 429) {
      return {
        success: false,
        code: 'RATE_LIMITED',
        message: 'Too many registration attempts from your network. Please wait a few minutes and try again.',
      };
    }
    if (status === 408 || status === 502 || status === 503 || status === 504) {
      return {
        success: false,
        code: 'SERVER_TEMPORARILY_UNAVAILABLE',
        message: `Our registration server is temporarily busy (${status}). Please wait a moment and try again.`,
      };
    }
    if (res.redirected || /__cookie_check|login|signin/i.test(res.url || '') || (status >= 300 && status < 400)) {
      return {
        success: false,
        code: 'PROXY_BLOCKED',
        message: 'Your browser session needs to be refreshed before registering. Please reload the page and try again.',
      };
    }
    return {
      success: false,
      code: 'INVALID_SERVER_RESPONSE',
      message: status
        ? `Registration server did not respond as expected (HTTP ${status}). Please refresh the page and try again.`
        : 'Registration server returned an unexpected response. Please try again.',
    };
  }

  if (res.ok && data.success && data.token && data.user) {
    setAuthSession({
      token: data.token,
      expiresAt: data.expiresAt || null,
      user: data.user,
    });
    return {
      success: true,
      requiresVerification: Boolean(data.requiresVerification),
      token: data.token,
      expiresAt: data.expiresAt,
      user: data.user,
      accounts: Array.isArray(data.accounts) ? data.accounts.map(mapApiAccountToAccount) : undefined,
    };
  }
  return {
    success: false,
    message: data?.message || data?.error || 'Registration failed. Please check your details and try again.',
    code: data?.code,
  };
}

export interface ServerProfileData {
  id: string;
  name: string;
  email: string;
  role: string;
  tier?: string;
  phone?: string;
  workPhone?: string;
  address?: string;
  addressStreet?: string;
  addressUnit?: string;
  addressCity?: string;
  addressState?: string;
  addressZip?: string;
  addressCountry?: string;
  officeAddress?: string;
  officeAddressStreet?: string;
  officeAddressUnit?: string;
  officeAddressCity?: string;
  officeAddressState?: string;
  officeAddressZip?: string;
  officeAddressCountry?: string;
  companyName?: string;
  position?: string;
  citizenship?: string;
  dateOfBirth?: string;
  sex?: string;
  kycStatus?: string;
  accountStatus?: string;
  profilePictureUrl?: string;
  bankIdNumber?: string;
  createdAt?: string;
  isBanned?: boolean;
  banReason?: string;
  isSuspended?: boolean;
  isRestricted?: boolean;
  restrictionReason?: string;
  isFrozen?: boolean;
  requireAdminApprovalForPayments?: boolean;
  awaitingPaymentVerificationEnabled?: boolean;
  disabledPaymentMethods?: string[];
  disabledFeatures?: string[];
  btcAddress?: string;
  ethAddress?: string;
  paypalEmail?: string;
  cashappTag?: string;
  zelleEmail?: string;
  bankRouting?: string;
  bankAccountNumber?: string;
  warnings?: string[];
  governmentIdType?: string;
  governmentIdNumber?: string;
  governmentIdExpiry?: string;
}

export interface ServerProfileResponse {
  authorized: boolean;
  status: number;
  authScheme?: string;
  session?: {
    sub: string;
    jtiMasked: string;
    expiresAt: string;
  };
  profile?: ServerProfileData;
  accountSummary?: {
    count: number;
    totalBalance: number;
    currency: string;
  };
  message?: string;
}

export async function loginWithServer(params: {
  identifier: string;
  password: string;
  challengeToken?: string;
  challengeAnswer?: string;
}): Promise<{
  success: boolean;
  status: number;
  mfaRequired?: boolean;
  mfaToken?: string;
  maskedEmail?: string;
  token?: string;
  expiresAt?: string;
  user?: AuthSessionUser & ServerProfileData;
  message?: string;
  code?: string;
}> {
  try {
    const res = await fetchApiWithRetry('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    }, 4);
    const data = await res.json().catch(() => null);
    if (!data) {
      return {
        success: false,
        status: res.status || 502,
        message: 'Could not reach the sign-in server. Please check your connection and try again.',
      };
    }
    if (res.ok && data.success && data.mfaRequired && data.mfaToken) {
      return {
        success: true,
        status: res.status,
        mfaRequired: true,
        mfaToken: data.mfaToken,
        maskedEmail: data.maskedEmail,
        expiresAt: data.expiresAt,
        user: data.user || data.profile,
      };
    }
    if (res.ok && data.success && data.token && (data.user || data.profile)) {
      const u = data.user || data.profile;
      setAuthSession({
        token: data.token,
        expiresAt: data.expiresAt || null,
        user: {
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role || 'client',
          tier: u.tier,
        },
      });
      return {
        success: true,
        status: res.status,
        token: data.token,
        expiresAt: data.expiresAt,
        user: u,
      };
    }
    return {
      success: false,
      status: res.status,
      message: data?.message || 'Authentication failed.',
      code: data?.code,
    };
  } catch {
    return {
      success: false,
      status: 0,
      message: 'Authentication server unreachable.',
    };
  }
}

export async function verifyServerMfa(mfaToken: string, otp: string): Promise<{
  success: boolean;
  token?: string;
  expiresAt?: string;
  user?: AuthSessionUser & ServerProfileData;
  message?: string;
}> {
  try {
    const res = await fetchApiWithRetry('/api/auth/mfa/verify', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mfaToken, otp }),
    }, 3);
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success && data.token) {
      const u = data.user || data.profile;
      setAuthSession({
        token: data.token,
        expiresAt: data.expiresAt || null,
        user: {
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role || 'client',
          tier: u.tier,
        },
      });
      return { success: true, token: data.token, expiresAt: data.expiresAt, user: u };
    }
    return { success: false, message: data?.message || 'MFA verification failed.' };
  } catch {
    return { success: false, message: 'MFA service unreachable.' };
  }
}

export async function resendServerMfa(mfaToken: string): Promise<{ success: boolean; message?: string }> {
  try {
    const res = await fetchApiWithRetry('/api/auth/mfa/resend', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mfaToken }),
    }, 3);
    const data = await res.json().catch(() => ({}));
    return { success: Boolean(res.ok && data?.success), message: data?.message };
  } catch {
    return { success: false, message: 'MFA service unreachable.' };
  }
}

export async function verifyServerPinOrPassword(params: { pin?: string; password?: string }): Promise<{ success: boolean; message?: string }> {
  try {
    const res = await authFetch('/api/auth/verify-pin', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    const data = await res.json().catch(() => ({}));
    return { success: Boolean(res.ok && data?.success), message: data?.message };
  } catch {
    return { success: false, message: 'Security verification endpoint unreachable.' };
  }
}

export async function openNewServerAccount(params: {
  accountType: string;
  nickname?: string;
  currency?: string;
}): Promise<{ success: boolean; account?: Account; accounts?: Account[]; totalBalance?: number; message?: string }> {
  try {
    const res = await authFetch('/api/accounts/open', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.success) {
      return {
        success: true,
        account: data.account ? mapApiAccountToAccount(data.account) : undefined,
        accounts: Array.isArray(data.accounts) ? data.accounts.map(mapApiAccountToAccount) : undefined,
        totalBalance: data.totalBalance,
        message: data.message,
      };
    }
    return { success: false, message: data?.message || 'Could not open new account.' };
  } catch {
    return { success: false, message: 'Account opening endpoint unreachable.' };
  }
}

export async function fetchAdminUsersServer(forceRefresh: boolean = false): Promise<any[] | null> {
  try {
    const url = forceRefresh
      ? `/api/admin/users?refresh=1&_t=${Date.now()}`
      : `/api/admin/users?_t=${Date.now()}`;
    const res = await authFetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (!data?.success || !Array.isArray(data.users)) return null;
    return data.users;
  } catch {
    return null;
  }
}

export async function approveAdminKycServer(email: string, action: 'approve' | 'reject', reason?: string): Promise<boolean> {
  try {
    const res = await authFetch('/api/admin/users/kyc', {
      method: 'POST',
      body: JSON.stringify({ email, action, reason }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchServerProfile(): Promise<ServerProfileResponse> {
  const token = getAuthToken();
  if (!token) {
    return {
      authorized: false,
      status: 401,
      message: 'Authorization required: valid JWT Bearer token not found in active session.',
    };
  }
  try {
    const res = await authFetch('/api/auth/profile');
    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.success && data?.profile) {
      return {
        authorized: true,
        status: res.status,
        authScheme: data.authScheme || 'JWT-HS256',
        session: data.session,
        profile: data.profile,
        accountSummary: data.accountSummary,
      };
    }
    return {
      authorized: false,
      status: res.status,
      message: data?.message || 'Unauthorized: JWT session missing, expired, or revoked.',
    };
  } catch {
    return {
      authorized: false,
      status: 503,
      message: 'Unable to reach profile authorization endpoint.',
    };
  }
}

export async function updateServerProfile(updates: {
  name?: string;
  phone?: string;
  workPhone?: string;
  address?: string;
  addressStreet?: string;
  addressUnit?: string;
  addressCity?: string;
  addressState?: string;
  addressZip?: string;
  addressCountry?: string;
  officeAddress?: string;
  officeAddressStreet?: string;
  officeAddressUnit?: string;
  officeAddressCity?: string;
  officeAddressState?: string;
  officeAddressZip?: string;
  officeAddressCountry?: string;
  companyName?: string;
  position?: string;
  profilePictureUrl?: string;
}): Promise<{
  success: boolean;
  authorized: boolean;
  profile?: ServerProfileData;
  message?: string;
}> {
  if (!getAuthToken()) {
    return {
      success: false,
      authorized: false,
      message: 'Authorization required to update profile.',
    };
  }
  try {
    const res = await authFetch('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.success && data?.profile) {
      return {
        success: true,
        authorized: true,
        profile: data.profile,
      };
    }
    return {
      success: false,
      authorized: res.status !== 401,
      message: data?.message || 'Failed to persist profile changes.',
    };
  } catch {
    return {
      success: false,
      authorized: true,
      message: 'Profile service unreachable.',
    };
  }
}

export async function fetchServerDashboard(): Promise<DashboardApiResponse | null> {
  if (!getAuthToken()) return null;
  try {
    const res = await authFetch('/api/dashboard');
    if (!res.ok || !(res.headers.get('content-type') || '').includes('application/json')) return null;
    const data = await res.json().catch(() => null);
    if (!data?.success) return null;
    return data as DashboardApiResponse;
  } catch {
    return null;
  }
}

export interface TransactionFilterQuery {
  status?: 'all' | 'pending' | 'completed' | string;
  type?: 'all' | 'credit' | 'debit';
  q?: string;
  startDate?: string;
  endDate?: string;
  minAmount?: string;
  maxAmount?: string;
  sort?: 'newest' | 'oldest' | 'highest' | 'lowest';
}

export async function fetchServerTransactions(filters: TransactionFilterQuery = {}): Promise<{
  success: boolean;
  count: number;
  totalPending: number;
  totalCompleted: number;
  transactions: ApiTransactionRecord[];
} | null> {
  if (!getAuthToken()) return null;
  const params = new URLSearchParams();
  if (filters.status && filters.status !== 'all') params.set('status', filters.status);
  if (filters.type && filters.type !== 'all') params.set('type', filters.type);
  if (filters.q) params.set('q', filters.q);
  if (filters.startDate) params.set('startDate', filters.startDate);
  if (filters.endDate) params.set('endDate', filters.endDate);
  if (filters.minAmount) params.set('minAmount', filters.minAmount);
  if (filters.maxAmount) params.set('maxAmount', filters.maxAmount);
  if (filters.sort) params.set('sort', filters.sort);

  const qs = params.toString();
  const res = await authFetch(`/api/transactions${qs ? `?${qs}` : ''}`);
  if (!res.ok || !(res.headers.get('content-type') || '').includes('application/json')) return null;
  const data = await res.json().catch(() => null);
  if (!data?.success) return null;
  return data;
}

export async function createServerTransaction(payload: {
  amount: number;
  description: string;
  status?: 'pending' | 'completed';
  type?: 'debit' | 'credit';
  category?: string;
  recipientName?: string;
  recipientEmail?: string;
  recipientAccountId?: string;
  recipientAccountNumber?: string;
  fee?: number;
  complianceFee?: number;
  accountId?: string;
  channel?: string;
  notifyUser?: boolean;
  idempotencyKey?: string;
}): Promise<{
  success: boolean;
  transaction?: ApiTransactionRecord;
  totalBalance?: number;
  availableBalance?: number;
  accounts?: Account[];
  recipientCredited?: boolean;
  code?: string;
  message?: string;
} | null> {
  if (!getAuthToken()) return null;
  try {
    const userKey = currentSession.user?.email || currentSession.user?.id || 'authenticated_user';
    const resolvedKey =
      (payload.idempotencyKey && payload.idempotencyKey.trim()) ||
      buildTransferFingerprint({
        userKey,
        operation: 'tx',
        sourceAccountId: payload.accountId || 'default',
        recipientKey:
          payload.recipientEmail ||
          payload.recipientAccountId ||
          payload.recipientAccountNumber ||
          payload.recipientName ||
          payload.description ||
          'self',
        recipientLabel: payload.recipientName || payload.description || 'recipient',
        amount: payload.amount,
        fee: payload.fee,
        complianceFee: payload.complianceFee,
        currency: 'USD',
        type: payload.type || 'debit',
      }).idempotencyKey;
    const res = await authFetch('/api/transactions', {
      method: 'POST',
      headers: { 'Idempotency-Key': resolvedKey },
      body: JSON.stringify({ ...payload, idempotencyKey: resolvedKey }),
    });
    const data = (res.headers.get('content-type') || '').includes('application/json')
      ? await res.json().catch(() => null)
      : null;
    if (!res.ok) {
      return {
        success: false,
        code: data?.code,
        availableBalance: data?.availableBalance,
        message: data?.message || 'Transaction rejected.'
      };
    }
    return {
      success: true,
      transaction: data.transaction,
      totalBalance: data.totalBalance,
      availableBalance: data.availableBalance,
      recipientCredited: Boolean(data.recipientCredited),
      accounts: Array.isArray(data.accounts) ? data.accounts.map(mapApiAccountToAccount) : undefined,
    };
  } catch {
    return null;
  }
}

export interface ServerTransactionLogItem {
  id: string;
  userId: string;
  userEmail?: string;
  accountId: string;
  operation: 'deposit' | 'withdraw' | 'transfer';
  type: 'credit' | 'debit';
  amount: number;
  currency: string;
  balanceBefore: number | null;
  balanceAfter: number | null;
  description: string;
  channel: string;
  counterparty: string;
  status: 'pending' | 'completed';
  referenceNumber: string;
  createdAt: string;
}

export interface ServerBalanceResponse {
  success: boolean;
  userId: string;
  currency: string;
  totalBalance: number;
  availableBalance: number;
  accountCount: number;
  selectedAccount: Account | null;
  accounts: Account[];
  transactionCount: number;
  recentLogs: ServerTransactionLogItem[];
  source?: 'firestore' | 'seed';
  updatedAt?: string;
}

export interface ServerBalanceMutationResponse {
  success: boolean;
  operation?: 'deposit' | 'withdraw';
  account?: Account;
  totalBalance?: number;
  availableBalance?: number;
  accounts?: Account[];
  transaction?: ApiTransactionRecord;
  transactionLog?: ServerTransactionLogItem;
  persistedToFirestore?: boolean;
  code?: string;
  message?: string;
}

export async function fetchServerBalance(accountId?: string): Promise<ServerBalanceResponse | null> {
  if (!getAuthToken()) return null;
  try {
    const qs = accountId ? `?accountId=${encodeURIComponent(accountId)}` : '';
    const res = await authFetch(`/api/balance${qs}`);
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success) return null;
    return {
      ...data,
      selectedAccount: data.selectedAccount ? mapApiAccountToAccount(data.selectedAccount) : null,
      accounts: Array.isArray(data.accounts) ? data.accounts.map(mapApiAccountToAccount) : [],
      recentLogs: Array.isArray(data.recentLogs) ? data.recentLogs : [],
    };
  } catch {
    return null;
  }
}

export async function depositToServerBalance(payload: {
  amount: number;
  accountId?: string;
  description?: string;
  channel?: string;
  counterparty?: string;
  category?: string;
  idempotencyKey?: string;
}): Promise<ServerBalanceMutationResponse | null> {
  if (!getAuthToken()) return null;
  try {
    const userKey = currentSession.user?.email || currentSession.user?.id || 'authenticated_user';
    const resolvedKey =
      (payload.idempotencyKey && payload.idempotencyKey.trim()) ||
      buildTransferFingerprint({
        userKey,
        operation: 'deposit',
        sourceAccountId: payload.accountId || 'default',
        recipientKey: payload.counterparty || payload.channel || payload.description || 'deposit',
        recipientLabel: payload.counterparty || 'deposit',
        amount: payload.amount,
        currency: 'USD',
        type: 'credit',
      }).idempotencyKey;
    const res = await authFetch('/api/balance/deposit', {
      method: 'POST',
      headers: { 'Idempotency-Key': resolvedKey },
      body: JSON.stringify({ ...payload, idempotencyKey: resolvedKey }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      return {
        success: false,
        code: data?.code,
        message: data?.message || 'Deposit failed.',
      };
    }
    return {
      success: true,
      operation: 'deposit',
      account: data.account ? mapApiAccountToAccount(data.account) : undefined,
      totalBalance: data.totalBalance,
      availableBalance: data.availableBalance,
      accounts: Array.isArray(data.accounts) ? data.accounts.map(mapApiAccountToAccount) : undefined,
      transaction: data.transaction,
      transactionLog: data.transactionLog,
      persistedToFirestore: Boolean(data.persistedToFirestore),
    };
  } catch {
    return { success: false, message: 'Unable to reach balance deposit endpoint.' };
  }
}

export async function withdrawFromServerBalance(payload: {
  amount: number;
  accountId?: string;
  description?: string;
  channel?: string;
  counterparty?: string;
  category?: string;
  idempotencyKey?: string;
}): Promise<ServerBalanceMutationResponse | null> {
  if (!getAuthToken()) return null;
  try {
    const userKey = currentSession.user?.email || currentSession.user?.id || 'authenticated_user';
    const resolvedKey =
      (payload.idempotencyKey && payload.idempotencyKey.trim()) ||
      buildTransferFingerprint({
        userKey,
        operation: 'withdraw',
        sourceAccountId: payload.accountId || 'default',
        recipientKey: payload.counterparty || payload.channel || payload.description || 'withdraw',
        recipientLabel: payload.counterparty || 'withdrawal',
        amount: payload.amount,
        currency: 'USD',
        type: 'debit',
      }).idempotencyKey;
    const res = await authFetch('/api/balance/withdraw', {
      method: 'POST',
      headers: { 'Idempotency-Key': resolvedKey },
      body: JSON.stringify({ ...payload, idempotencyKey: resolvedKey }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      return {
        success: false,
        code: data?.code,
        message: data?.message || 'Withdrawal rejected.',
      };
    }
    return {
      success: true,
      operation: 'withdraw',
      account: data.account ? mapApiAccountToAccount(data.account) : undefined,
      totalBalance: data.totalBalance,
      availableBalance: data.availableBalance,
      accounts: Array.isArray(data.accounts) ? data.accounts.map(mapApiAccountToAccount) : undefined,
      transaction: data.transaction,
      transactionLog: data.transactionLog,
      persistedToFirestore: Boolean(data.persistedToFirestore),
    };
  } catch {
    return { success: false, message: 'Unable to reach balance withdrawal endpoint.' };
  }
}

export async function fetchServerTransactionLogs(filters: {
  operation?: 'all' | 'deposit' | 'withdraw' | 'transfer';
  type?: 'all' | 'credit' | 'debit';
  status?: 'all' | 'pending' | 'completed';
  accountId?: string;
  q?: string;
  limit?: number;
} = {}): Promise<{
  success: boolean;
  count: number;
  totalMatching: number;
  totalBalance: number;
  availableBalance: number;
  logs: ServerTransactionLogItem[];
} | null> {
  if (!getAuthToken()) return null;
  try {
    const params = new URLSearchParams();
    if (filters.operation && filters.operation !== 'all') params.set('operation', filters.operation);
    if (filters.type && filters.type !== 'all') params.set('type', filters.type);
    if (filters.status && filters.status !== 'all') params.set('status', filters.status);
    if (filters.accountId) params.set('accountId', filters.accountId);
    if (filters.q) params.set('q', filters.q);
    if (typeof filters.limit === 'number') params.set('limit', String(filters.limit));
    const qs = params.toString();
    const res = await authFetch(`/api/transactions/logs${qs ? `?${qs}` : ''}`);
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success) return null;
    return data;
  } catch {
    return null;
  }
}

export async function changeServerPassword(
  currentPassword: string,
  newPassword: string,
): Promise<{ success: boolean; message?: string }> {
  try {
    const res = await authFetch('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json().catch(() => ({}));
    return {
      success: Boolean(res.ok && data?.success),
      message: data?.message || (res.ok ? 'Password changed.' : 'Could not change password.'),
    };
  } catch {
    return { success: false, message: 'Password security service unreachable.' };
  }
}

export async function logoutFromServer(): Promise<void> {
  try {
    await authFetch('/api/auth/logout', { method: 'POST' });
  } catch {
    // Clear local session regardless of network outcome
  } finally {
    clearAuthSession();
  }
}

export async function compressImageToDataUrl(
  file: File,
  maxDim: number = 360,
  quality: number = 0.82,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupt image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const width = Math.max(1, Math.round((img.width || maxDim) * scale));
        const height = Math.max(1, Math.round((img.height || maxDim) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', quality);
        resolve(compressed.length < dataUrl.length ? compressed : dataUrl);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export async function adminUpdateUserServer(payload: {
  oldEmail: string;
  newEmail?: string;
  profileUpdates?: Record<string, any>;
  password?: string;
  pin?: string;
  createdAt?: string;
  accounts?: Account[];
}): Promise<{
  success: boolean;
  status?: number;
  canFallbackToFirestore?: boolean;
  user?: any;
  accounts?: Account[];
  message?: string;
}> {
  try {
    const res = await authFetch('/api/admin/users/update', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json().catch(() => ({})) : {};
    if (!res.ok || !data?.success) {
      const canFallbackToFirestore =
        res.status === 401 ||
        res.status === 404 ||
        res.status >= 500 ||
        !contentType.includes('application/json');
      return {
        success: false,
        status: res.status,
        canFallbackToFirestore,
        message: data?.message || 'Failed to persist admin user update on server.',
      };
    }
    const rawAccounts = Array.isArray(data.accounts)
      ? data.accounts
      : (Array.isArray(data.user?.accounts) ? data.user.accounts : undefined);
    return {
      success: true,
      status: res.status,
      user: data.user,
      accounts: rawAccounts ? rawAccounts.map(mapApiAccountToAccount) : undefined,
      message: data.message,
    };
  } catch {
    return {
      success: false,
      status: 0,
      canFallbackToFirestore: true,
      message: 'Admin user update service unreachable.',
    };
  }
}

export async function adminDeleteUserServer(email: string, id?: string): Promise<{
  success: boolean;
  status?: number;
  canFallbackToFirestore?: boolean;
  firestoreQuotaLimited?: boolean;
  message?: string;
}> {
  try {
    const res = await authFetch('/api/admin/users/delete', {
      method: 'POST',
      body: JSON.stringify({ email, ...(id ? { id } : {}) }),
    });
    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json().catch(() => ({})) : {};
    return {
      success: Boolean(res.ok && data?.success),
      status: res.status,
      canFallbackToFirestore:
        res.status === 401 ||
        res.status === 404 ||
        res.status >= 500 ||
        !contentType.includes('application/json'),
      firestoreQuotaLimited: Boolean(data?.firestoreQuotaLimited),
      message: data?.message,
    };
  } catch {
    return {
      success: false,
      status: 0,
      canFallbackToFirestore: true,
      message: 'Admin delete service unreachable.',
    };
  }
}

export async function purgeUnregisteredUsersServer(): Promise<{
  success: boolean;
  status?: number;
  purgedCount?: number;
  purgedFirestoreCount?: number;
  purgedEmails?: string[];
  firestoreQuotaLimited?: boolean;
  message?: string;
}> {
  try {
    const res = await authFetch('/api/admin/users/purge-unregistered', {
      method: 'POST',
    });
    const data = await res.json().catch(() => ({}));
    return {
      success: Boolean(res.ok && data?.success),
      status: res.status,
      purgedCount: Number(data?.purgedCount || 0),
      purgedFirestoreCount: Number(data?.purgedFirestoreCount || 0),
      purgedEmails: Array.isArray(data?.purgedEmails) ? data.purgedEmails : [],
      firestoreQuotaLimited: Boolean(data?.firestoreQuotaLimited),
      message: data?.message,
    };
  } catch {
    return { success: false, status: 0, message: 'Unregistered account purge service unreachable.' };
  }
}

export async function adminBackdateTransactionServer(payload: {
  email: string;
  accountId: string;
  amount: number;
  type: 'credit' | 'debit';
  description: string;
  category?: string;
  recipientName?: string;
  status?: 'completed' | 'pending';
  date?: string;
  updateBalance?: boolean;
}): Promise<{
  success: boolean;
  status?: number;
  canFallbackToFirestore?: boolean;
  transaction?: any;
  accounts?: Account[];
  message?: string;
}> {
  try {
    const res = await authFetch('/api/admin/transactions/backdate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json().catch(() => ({})) : {};
    if (!res.ok || !data?.success) {
      return {
        success: false,
        status: res.status,
        canFallbackToFirestore:
          res.status === 401 ||
          res.status === 404 ||
          res.status >= 500 ||
          !contentType.includes('application/json'),
        message: data?.message || 'Failed to backdate transaction.',
      };
    }
    return {
      success: true,
      status: res.status,
      transaction: data.transaction,
      accounts: Array.isArray(data.accounts) ? data.accounts.map(mapApiAccountToAccount) : undefined,
    };
  } catch {
    return {
      success: false,
      status: 0,
      canFallbackToFirestore: true,
      message: 'Backdate transaction service unreachable.',
    };
  }
}

export async function fetchSystemOptionsServer(): Promise<any | null> {
  try {
    const res = await fetch(`/api/system/options?_t=${Date.now()}`, {
      credentials: 'include',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (!data?.success || !data?.options) return null;
    return data.options;
  } catch {
    return null;
  }
}

export async function saveSystemOptionsServer(options: any, summary?: string): Promise<{
  success: boolean;
  status?: number;
  canFallbackToFirestore?: boolean;
  options?: any;
  configVersion?: number;
  message?: string;
}> {
  try {
    const payload = summary ? { ...(options || {}), summary } : (options || {});
    const res = await authFetch('/api/system/options', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json().catch(() => ({})) : {};
    if (!res.ok || !data?.success) {
      return {
        success: false,
        status: res.status,
        canFallbackToFirestore:
          res.status === 401 ||
          res.status === 404 ||
          res.status >= 500 ||
          !contentType.includes('application/json'),
        message: data?.message || 'Failed to save system options.',
      };
    }
    return {
      success: true,
      status: res.status,
      options: data.options,
      configVersion: data.configVersion,
    };
  } catch {
    return {
      success: false,
      status: 0,
      canFallbackToFirestore: true,
      message: 'System options service unreachable.',
    };
  }
}

export interface CustomerLedgerLine {
  lineNumber: number;
  accountCode: string;
  accountName: string;
  accountClass: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
  side: 'debit' | 'credit';
  amountMinor: number;
  currency: string;
  memo?: string;
}

export interface CustomerLedgerEntry {
  entryId: string;
  sequenceNumber: number;
  type: string;
  status: 'posted';
  currency: string;
  totalDebitMinor: number;
  totalCreditMinor: number;
  customerDeltaMinor: number;
  description: string;
  referenceNumber: string;
  postedAt: string;
  sourceChannel: string;
  reversesEntryId?: string;
  prevHash: string;
  entryHash: string;
  lines: CustomerLedgerLine[];
  reversalLink: {
    originalEntryId: string;
    reversalEntryId: string;
    reason: string;
    reversedAt: string;
  } | null;
}

export interface CustomerLedgerSummary {
  success: boolean;
  defaultCurrency: string;
  totalBalanceMinor: number;
  totalBalance: number;
  accounts: Array<{
    accountId: string;
    nickname: string;
    accountNumber: string;
    currency: string;
    balance: number;
    balanceMinor: number;
    subledgerBalanceMinor: number;
  }>;
  journalCount: number;
  recentEntries: CustomerLedgerEntry[];
}

export async function fetchMyLedgerSummary(): Promise<CustomerLedgerSummary | null> {
  if (!getAuthToken()) return null;
  try {
    const res = await authFetch('/api/ledger/my-summary');
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success) return null;
    return data as CustomerLedgerSummary;
  } catch {
    return null;
  }
}

export async function fetchMyLedgerEntries(limit = 50): Promise<{
  defaultCurrency: string;
  count: number;
  entries: CustomerLedgerEntry[];
} | null> {
  if (!getAuthToken()) return null;
  try {
    const res = await authFetch(`/api/ledger/my-entries?limit=${Math.min(100, Math.max(1, limit))}`);
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success) return null;
    return {
      defaultCurrency: data.defaultCurrency || 'USD',
      count: Number(data.count || 0),
      entries: Array.isArray(data.entries) ? data.entries : [],
    };
  } catch {
    return null;
  }
}

