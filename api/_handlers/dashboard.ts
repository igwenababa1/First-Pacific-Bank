import type { VercelRequest, VercelResponse } from '@vercel/node';
import { doc, getDoc, collection, getDocs, query, where, limit } from 'firebase/firestore';
import {
  extractAuthToken,
  findFirestoreUserCandidates,
  getServerFirestore,
  scoreAccountDoc,
  verifySessionTokenAsync,
} from '../_lib/vercelAuth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');

  const token = extractAuthToken(req);
  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }
  const check = await verifySessionTokenAsync(token);
  if (!check.valid || !check.payload) {
    return res.status(401).json({ success: false, message: check.error || 'Invalid session' });
  }

  const authUser = check.payload;
  const email = String(authUser.email || '').toLowerCase();
  const userId = String(authUser.sub || authUser.id || email);

  try {
    const db = getServerFirestore();
    const candidates = await findFirestoreUserCandidates(email);
    const primaryUserId = candidates[0]?.id || userId;
    const primaryUserData = candidates[0]?.data || {};

    const candidateKeys = Array.from(
      new Set([primaryUserId, userId, email, ...candidates.map((c) => c.id)].filter(Boolean))
    );

    const parseTs = (raw: unknown): number => {
      if (!raw) return 0;
      if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
      if (typeof raw === 'object' && raw !== null && typeof (raw as any).toDate === 'function') {
        const d = (raw as any).toDate();
        return d instanceof Date && Number.isFinite(d.getTime()) ? d.getTime() : 0;
      }
      const parsed = new Date(String(raw)).getTime();
      return Number.isFinite(parsed) ? parsed : 0;
    };

    const accountDocCandidates: Array<{ id: string; accounts: any[]; score: number; updatedAtMs: number; isSynthetic: boolean }> = [];
    const seenAccDocs = new Set<string>();
    const addAccDoc = (id: string, arr: any[], updatedAt?: unknown) => {
      if (!id || seenAccDocs.has(id) || !Array.isArray(arr) || arr.length === 0) return;
      seenAccDocs.add(id);
      accountDocCandidates.push({
        id,
        accounts: arr,
        score: scoreAccountDoc(id, arr, primaryUserId, updatedAt),
        updatedAtMs: parseTs(updatedAt || arr[0]?.updatedAt),
        isSynthetic: id.startsWith('acc_doc_'),
      });
    };

    const [directAccSnaps, emailAccSnap] = await Promise.all([
      Promise.all(candidateKeys.map((key) => getDoc(doc(db, 'accounts', key)).catch(() => null))),
      email
        ? getDocs(query(collection(db, 'accounts'), where('email', '==', email), limit(10))).catch(() => null)
        : Promise.resolve(null),
    ]);

    for (const snap of directAccSnaps) {
      if (snap?.exists()) addAccDoc(snap.id, snap.data()?.accounts, snap.data()?.updatedAt);
    }
    if (emailAccSnap && !emailAccSnap.empty) {
      for (const d of emailAccSnap.docs) {
        addAccDoc(d.id, d.data()?.accounts, d.data()?.updatedAt);
      }
    }

    accountDocCandidates.sort((a, b) => {
      if (a.isSynthetic !== b.isSynthetic && (a.updatedAtMs === 0 || b.updatedAtMs === 0)) {
        return a.isSynthetic ? 1 : -1;
      }
      if (a.updatedAtMs !== b.updatedAtMs && (!a.isSynthetic || b.isSynthetic)) {
        return b.updatedAtMs - a.updatedAtMs;
      }
      return b.score - a.score;
    });
    let accounts: any[] = accountDocCandidates[0]?.accounts || [];
    if (accounts.length === 0 && Array.isArray(primaryUserData?.accounts)) {
      accounts = primaryUserData.accounts;
    }

    // Merge transactions from legacy array docs AND individual server-written transaction docs
    const txMap = new Map<string, any>();
    const addTxList = (list: any[]) => {
      if (!Array.isArray(list)) return;
      for (const tx of list) {
        const key = String(tx?.id || `${tx?.date || tx?.timestamp || ''}_${tx?.amount || tx?.sendAmount || ''}_${tx?.description || ''}`);
        if (!txMap.has(key)) txMap.set(key, tx);
      }
    };
    const addSingleTx = (id: string, data: any) => {
      if (!data || typeof data !== 'object') return;
      if (Array.isArray(data.transactions)) {
        addTxList(data.transactions);
        return;
      }
      const key = String(data.id || id);
      if (!txMap.has(key)) {
        const normalizedDate = data.date || data.timestamp || data.createdAt || data.estimatedArrival || new Date().toISOString();
        const amt = Number(data.amount ?? data.sendAmount ?? data.receiveAmount ?? 0);
        txMap.set(key, {
          ...data,
          id: key,
          date: normalizedDate,
          amount: Number.isFinite(amt) ? amt : 0,
        });
      }
    };

    const [directTxSnaps, emailTxSnap, userIdTxSnap, recipientTxSnap, senderTxSnap] = await Promise.all([
      Promise.all(candidateKeys.map((key) => getDoc(doc(db, 'transactions', key)).catch(() => null))),
      email
        ? getDocs(query(collection(db, 'transactions'), where('email', '==', email), limit(50))).catch(() => null)
        : Promise.resolve(null),
      primaryUserId
        ? getDocs(query(collection(db, 'transactions'), where('userId', '==', primaryUserId), limit(50))).catch(() => null)
        : Promise.resolve(null),
      email
        ? getDocs(query(collection(db, 'transactions'), where('recipientEmail', '==', email), limit(50))).catch(() => null)
        : Promise.resolve(null),
      email
        ? getDocs(query(collection(db, 'transactions'), where('senderEmail', '==', email), limit(50))).catch(() => null)
        : Promise.resolve(null),
    ]);
    for (const snap of directTxSnaps) {
      if (snap?.exists()) addSingleTx(snap.id, snap.data());
    }
    for (const qSnap of [emailTxSnap, userIdTxSnap, recipientTxSnap, senderTxSnap]) {
      if (qSnap && !qSnap.empty) {
        for (const d of qSnap.docs) {
          addSingleTx(d.id, d.data());
        }
      }
    }
    if (txMap.size === 0 && Array.isArray(primaryUserData?.transactions)) {
      addTxList(primaryUserData.transactions);
    }
    const transactions = Array.from(txMap.values());

    const totalBalance = Number(
      accounts.reduce((sum, acc) => sum + Number(acc?.balance || 0), 0).toFixed(2)
    );
    const recentTransactions = [...transactions]
      .sort((a, b) => parseTs(b?.date || b?.timestamp || b?.createdAt) - parseTs(a?.date || a?.timestamp || a?.createdAt))
      .slice(0, 10);

    return res.status(200).json({
      success: true,
      source: 'firestore',
      user: {
        id: primaryUserId,
        name: primaryUserData?.profile?.name || primaryUserData?.name || authUser.name || email.split('@')[0],
        email,
        role: primaryUserData?.profile?.role || primaryUserData?.role || authUser.role || 'client',
      },
      totalBalance,
      accounts,
      recentTransactions,
    });
  } catch (err: any) {
    console.error('[VERCEL_DASHBOARD] Error:', err?.message || err);
    return res.status(500).json({ success: false, message: 'Failed to load dashboard summary.' });
  }
}
