import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Users,
  RefreshCw,
  Search,
  Ban,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
  Eye,
  Edit3,
  Plus,
  Minus,
  Clock,
  X,
  Save,
  UserCheck,
  AlertTriangle,
  MessageSquare,
  Download,
  UserPlus,
  ChevronLeft,
  ChevronRight,
  Lock,
  Unlock,
  Trash2,
} from 'lucide-react';
import {
  db,
  UserRecord,
  isBlockedOrUnrecognizedEmail,
  isRealRegisteredUserRecord,
} from '../services/database';
import {
  fetchAdminUsersServer,
  adminUpdateUserServer,
  purgeUnregisteredUsersServer,
} from '../services/authSession';
import { socket } from '../services/socket';
import { UserProfile } from '../types';

export interface AdminUserManagementProps {
  allUsers: UserRecord[];
  onUsersSynced: (users: UserRecord[]) => void;
  adminEmail: string;
  onInspectUser: (user: UserRecord) => void;
  onSuperEditUser: (user: UserRecord) => void;
  onOpenExecutiveDrawer?: (user: UserRecord) => void;
  onInitiateChat?: (user: UserRecord) => void;
  onOpenLedgerTerminal?: (params: { email?: string; operation: 'credit' | 'debit' }) => void;
  onApproveRegistration?: (email: string) => Promise<void> | void;
  onRejectRegistration?: (email: string) => void;
  onOpenOnboarding?: () => void;
  onOpenExportSuite?: () => void;
  addToast: (type: 'success' | 'error' | 'info' | 'warning', title: string, message: string) => void;
}

type StatusFilter = 'ALL' | 'ACTIVE' | 'BANNED' | 'RESTRICTED' | 'FROZEN' | 'PENDING_KYC';

export const AdminUserManagement: React.FC<AdminUserManagementProps> = ({
  allUsers,
  onUsersSynced,
  adminEmail,
  onInspectUser,
  onSuperEditUser,
  onOpenExecutiveDrawer,
  onInitiateChat,
  onOpenLedgerTerminal,
  onApproveRegistration,
  onRejectRegistration,
  onOpenOnboarding,
  onOpenExportSuite,
  addToast,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [isFetchingUsers, setIsFetchingUsers] = useState(false);
  const [isPurgingUnregistered, setIsPurgingUnregistered] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');
  const [busyEmail, setBusyEmail] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  // Reason Modal for Ban / Restrict (no browser prompt())
  const [governanceModal, setGovernanceModal] = useState<{
    isOpen: boolean;
    mode: 'ban' | 'restrict';
    user: UserRecord | null;
    reason: string;
  }>({
    isOpen: false,
    mode: 'ban',
    user: null,
    reason: '',
  });

  // Real-Time Quick Administrative Modify Modal
  const [quickModifyModal, setQuickModifyModal] = useState<{
    isOpen: boolean;
    user: UserRecord | null;
    name: string;
    phone: string;
    role: 'user' | 'admin' | 'super_admin';
    tier: string;
    kycStatus: 'unverified' | 'pending' | 'verified' | 'rejected';
    position: string;
    address: string;
    createdAtDate: string;
    primaryBalance: string;
    newPassword: string;
    newPin: string;
    isBanned: boolean;
    banReason: string;
    isRestricted: boolean;
    restrictionReason: string;
    isFrozen: boolean;
    isSaving: boolean;
  }>({
    isOpen: false,
    user: null,
    name: '',
    phone: '',
    role: 'user',
    tier: 'Premier Standard',
    kycStatus: 'verified',
    position: '',
    address: '',
    createdAtDate: '',
    primaryBalance: '',
    newPassword: '',
    newPin: '',
    isBanned: false,
    banReason: '',
    isRestricted: false,
    restrictionReason: '',
    isFrozen: false,
    isSaving: false,
  });

  const mergeUsers = useCallback(
    (localList: UserRecord[], serverList: any[] | null): UserRecord[] => {
      const map = new Map<string, UserRecord>();
      for (const u of localList || []) {
        const key = (u?.email || '').toLowerCase().trim();
        if (!key || !isRealRegisteredUserRecord(u, { allowManagedByServer: true })) continue;
        map.set(key, u);
      }
      if (Array.isArray(serverList)) {
        for (const su of serverList) {
          const key = (su?.email || '').toLowerCase().trim();
          if (!key || isBlockedOrUnrecognizedEmail(key)) continue;
          const existing = map.get(key);
          const mergedProfile: UserProfile = {
            ...(existing?.profile || {}),
            ...(su.profile || {}),
            name: su.profile?.name || existing?.profile?.name || key.split('@')[0],
            email: key,
            role:
              su.profile?.role === 'client'
                ? 'user'
                : su.profile?.role || existing?.profile?.role || 'user',
            isBanned: Boolean(su.profile?.isBanned ?? existing?.profile?.isBanned),
            banReason: su.profile?.banReason ?? existing?.profile?.banReason ?? '',
            isSuspended: Boolean(su.profile?.isSuspended ?? existing?.profile?.isSuspended),
            isRestricted: Boolean(su.profile?.isRestricted ?? existing?.profile?.isRestricted),
            restrictionReason: su.profile?.restrictionReason ?? existing?.profile?.restrictionReason ?? '',
            isFrozen: Boolean(su.profile?.isFrozen ?? existing?.profile?.isFrozen),
            kycStatus: su.profile?.kycStatus || existing?.profile?.kycStatus || 'verified',
          } as UserProfile;
          map.set(key, {
            ...(existing || {}),
            id: su.id || existing?.id || (su.profile as any)?.id || (existing?.profile as any)?.id || key,
            email: key,
            passwordHash: existing?.passwordHash || 'managed_by_server',
            createdAt: su.createdAt || existing?.createdAt || new Date().toISOString(),
            profile: mergedProfile,
            accounts:
              Array.isArray(su.accounts) && su.accounts.length > 0
                ? su.accounts
                : existing?.accounts || [],
          } as UserRecord);
        }
      }
      return Array.from(map.values())
        .filter((u) => isRealRegisteredUserRecord(u, { allowManagedByServer: true }))
        .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    },
    [],
  );

  const syncInFlightRef = React.useRef(false);
  const lastSyncTsRef = React.useRef(0);

  const handleFetchAllUsers = useCallback(
    async (silent = false, forceRefresh = false) => {
      const now = Date.now();
      if (syncInFlightRef.current) return;
      if (silent && !forceRefresh && now - lastSyncTsRef.current < 1500) return;

      syncInFlightRef.current = true;
      setIsFetchingUsers(true);
      try {
        db.purgeLegacySeedUsers();
        const serverUsers = await fetchAdminUsersServer(forceRefresh);
        const localUsers = await db.getAllUsers({ skipServerFetch: true, emitEvent: false });
        const merged = mergeUsers(localUsers, serverUsers);
        onUsersSynced(merged);
        lastSyncTsRef.current = Date.now();
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        if (!silent) {
          addToast(
            'success',
            'Registered User Directory Synced',
            `Loaded ${merged.length} verified registered accounts (unregistered & AI defaults filtered).`,
          );
        }
      } catch (err: any) {
        if (!silent) {
          addToast('error', 'Sync Failed', err?.message || 'Unable to fetch live user directory.');
        }
      } finally {
        syncInFlightRef.current = false;
        setIsFetchingUsers(false);
      }
    },
    [mergeUsers, onUsersSynced, addToast],
  );

  const handlePurgeUnregistered = async () => {
    setIsPurgingUnregistered(true);
    try {
      const localRemoved = db.purgeLegacySeedUsers();
      const res = await purgeUnregisteredUsersServer();
      await handleFetchAllUsers(true, true);
      if (res.success) {
        await db.logAuditAction(
          adminEmail,
          'Purge Unregistered Accounts',
          `Purged ${res.purgedCount || 0} server/Firestore and ${localRemoved} local unregistered/AI default records.`,
        );
        addToast(
          res.firestoreQuotaLimited ? 'warning' : 'success',
          'Unregistered & AI Defaults Restricted',
          res.message || `Purged ${res.purgedCount || 0} unregistered/AI default accounts.`,
        );
      } else {
        addToast('error', 'Purge Failed', res.message || 'Unable to purge unregistered accounts.');
      }
    } catch (err: any) {
      addToast('error', 'Purge Failed', err?.message || 'Unexpected error purging unregistered users.');
    } finally {
      setIsPurgingUnregistered(false);
    }
  };

  useEffect(() => {
    setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    const onLiveUserChange = () => {
      handleFetchAllUsers(true);
    };
    socket.on('admin:users_updated', onLiveUserChange);
    socket.on('STATE_OVERRIDE_APPLIED', onLiveUserChange);
    window.addEventListener('db_users_updated', onLiveUserChange);
    return () => {
      socket.off('admin:users_updated', onLiveUserChange);
      socket.off('STATE_OVERRIDE_APPLIED', onLiveUserChange);
      window.removeEventListener('db_users_updated', onLiveUserChange);
    };
  }, [handleFetchAllUsers]);

  const stats = useMemo(() => {
    let active = 0;
    let banned = 0;
    let restricted = 0;
    let frozen = 0;
    let pendingKyc = 0;
    for (const u of allUsers) {
      if (u?.profile?.isBanned) banned++;
      if (u?.profile?.isRestricted || u?.profile?.isSuspended) restricted++;
      if (u?.profile?.isFrozen) frozen++;
      if (u?.profile?.kycStatus === 'pending' || u?.profile?.accountStatus === 'pending_verification') {
        pendingKyc++;
      }
      if (!u?.profile?.isBanned && !u?.profile?.isRestricted && !u?.profile?.isSuspended && !u?.profile?.isFrozen) {
        active++;
      }
    }
    return { total: allUsers.length, active, banned, restricted, frozen, pendingKyc };
  }, [allUsers]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allUsers.filter((u) => {
      if (!u || !isRealRegisteredUserRecord(u, { allowManagedByServer: true })) return false;
      const p = u.profile || ({} as any);
      if (statusFilter === 'BANNED' && !p.isBanned) return false;
      if (statusFilter === 'RESTRICTED' && !p.isRestricted && !p.isSuspended) return false;
      if (statusFilter === 'FROZEN' && !p.isFrozen) return false;
      if (statusFilter === 'PENDING_KYC' && p.kycStatus !== 'pending' && p.accountStatus !== 'pending_verification') {
        return false;
      }
      if (statusFilter === 'ACTIVE' && (p.isBanned || p.isRestricted || p.isSuspended || p.isFrozen)) {
        return false;
      }
      if (!q) return true;
      const accMatch = (u.accounts || []).some(
        (a) =>
          (a.accountNumber || '').toLowerCase().includes(q) ||
          (a.routingNumber || '').toLowerCase().includes(q) ||
          (a.type || '').toLowerCase().includes(q),
      );
      return (
        (p.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (p.phone || '').toLowerCase().includes(q) ||
        (u.id || '').toLowerCase().includes(q) ||
        (p.bankIdNumber || '').toLowerCase().includes(q) ||
        accMatch
      );
    });
  }, [allUsers, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedUsers = filteredUsers.slice((safePage - 1) * pageSize, safePage * pageSize);

  const applyStatusMutation = async (
    targetUser: UserRecord,
    profileUpdates: Partial<UserProfile>,
    socketEvent: string,
    auditTitle: string,
    auditDetail: string,
  ) => {
    const targetEmail = (targetUser.email || '').toLowerCase().trim();
    if (!targetEmail) return;
    if (targetEmail === 'info@lawrenceconsultantsorg.org' && profileUpdates.isBanned) {
      addToast('warning', 'Protected Root Account', 'Primary super administrator cannot be banned.');
      return;
    }

    setBusyEmail(targetEmail);
    try {
      const serverRes = await adminUpdateUserServer({
        oldEmail: targetEmail,
        profileUpdates: profileUpdates as Record<string, any>,
      });
      if (!serverRes.success && !serverRes.canFallbackToFirestore) {
        addToast('error', 'Server Update Failed', serverRes.message || 'Could not update user status.');
        return;
      }

      if (typeof profileUpdates.isBanned === 'boolean') {
        await db.updateUserBannedStatus(targetEmail, profileUpdates.isBanned);
      }
      await db.updateUserProfile(targetEmail, profileUpdates);
      await db.logAuditAction(adminEmail, auditTitle, auditDetail);

      socket.emit(socketEvent, {
        email: targetEmail,
        reason: profileUpdates.banReason || profileUpdates.restrictionReason,
      });

      onUsersSynced(
        allUsers.map((u) =>
          (u.email || '').toLowerCase().trim() === targetEmail
            ? { ...u, profile: { ...u.profile, ...profileUpdates } }
            : u,
        ),
      );
      addToast('success', auditTitle, auditDetail);
    } catch (err: any) {
      addToast('error', 'Update Failed', err?.message || 'Status toggle failed.');
    } finally {
      setBusyEmail(null);
    }
  };

  const handleBanToggleClick = (user: UserRecord) => {
    if (user.profile?.isBanned) {
      applyStatusMutation(
        user,
        { isBanned: false, banReason: '' },
        'admin:unban_user',
        'Account Unbanned',
        `Restored login access for ${user.email}`,
      );
    } else {
      setGovernanceModal({
        isOpen: true,
        mode: 'ban',
        user,
        reason: user.profile?.banReason || 'Compliance & administrative security review',
      });
    }
  };

  const handleRestrictToggleClick = (user: UserRecord) => {
    const currentlyRestricted = Boolean(user.profile?.isRestricted || user.profile?.isSuspended);
    if (currentlyRestricted) {
      applyStatusMutation(
        user,
        { isRestricted: false, isSuspended: false, restrictionReason: '' },
        'admin:unsuspend_user',
        'Restriction Lifted',
        `Unrestricted transactions and account modules for ${user.email}`,
      );
    } else {
      setGovernanceModal({
        isOpen: true,
        mode: 'restrict',
        user,
        reason:
          user.profile?.restrictionReason ||
          'Temporary outgoing payment & feature hold pending compliance verification.',
      });
    }
  };

  const handleFreezeToggleClick = (user: UserRecord) => {
    const nextFrozen = !user.profile?.isFrozen;
    applyStatusMutation(
      user,
      { isFrozen: nextFrozen },
      nextFrozen ? 'admin:freeze_account' : 'admin:unfreeze_account',
      nextFrozen ? 'Account Frozen' : 'Account Unfrozen',
      `${nextFrozen ? 'Froze' : 'Unfroze'} funds and transfers for ${user.email}`,
    );
  };

  const handleConfirmGovernanceModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!governanceModal.user) return;
    const reason = governanceModal.reason.trim();
    const targetUser = governanceModal.user;
    setGovernanceModal({ isOpen: false, mode: 'ban', user: null, reason: '' });

    if (governanceModal.mode === 'ban') {
      await applyStatusMutation(
        targetUser,
        { isBanned: true, banReason: reason || 'Suspended by bank administration' },
        'admin:ban_user',
        'Account Banned',
        `Banned user ${targetUser.email}${reason ? ` (${reason})` : ''}`,
      );
    } else {
      await applyStatusMutation(
        targetUser,
        {
          isRestricted: true,
          isSuspended: true,
          restrictionReason: reason || 'Account restricted pending administrative review.',
        },
        'admin:suspend_user',
        'Account Restricted',
        `Restricted user ${targetUser.email}${reason ? ` (${reason})` : ''}`,
      );
    }
  };

  const openQuickModify = async (user: UserRecord) => {
    const accounts = user.accounts && user.accounts.length > 0 ? user.accounts : await db.getAccounts(user.email);
    const createdIso = user.createdAt || (user.profile as any)?.createdAt || new Date().toISOString();
    const dateVal = !Number.isNaN(new Date(createdIso).getTime())
      ? new Date(createdIso).toISOString().slice(0, 10)
      : '';
    const primaryAcc = accounts?.[0];
    setQuickModifyModal({
      isOpen: true,
      user: { ...user, accounts },
      name: user.profile?.name || '',
      phone: user.profile?.phone || '',
      role:
        (user.profile?.role as any) === 'super_admin'
          ? 'super_admin'
          : (user.profile?.role as any) === 'admin'
            ? 'admin'
            : 'user',
      tier: (user.profile as any)?.tier || 'Premier Standard',
      kycStatus: (user.profile?.kycStatus as any) || 'verified',
      position: user.profile?.position || '',
      address: user.profile?.address || '',
      createdAtDate: dateVal,
      primaryBalance: primaryAcc !== undefined ? String(primaryAcc.balance ?? 0) : '',
      newPassword: '',
      newPin: '',
      isBanned: Boolean(user.profile?.isBanned),
      banReason: user.profile?.banReason || '',
      isRestricted: Boolean(user.profile?.isRestricted || user.profile?.isSuspended),
      restrictionReason: user.profile?.restrictionReason || '',
      isFrozen: Boolean(user.profile?.isFrozen),
      isSaving: false,
    });
  };

  const handleSaveQuickModify = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetUser = quickModifyModal.user;
    if (!targetUser) return;
    setQuickModifyModal((prev) => ({ ...prev, isSaving: true }));
    try {
      const targetEmail = (targetUser.email || '').toLowerCase().trim();
      const updatedAccounts = [...(targetUser.accounts || [])];
      if (updatedAccounts.length > 0 && quickModifyModal.primaryBalance !== '') {
        const parsedBal = parseFloat(quickModifyModal.primaryBalance);
        if (!Number.isNaN(parsedBal) && parsedBal >= 0) {
          updatedAccounts[0] = {
            ...updatedAccounts[0],
            balance: Number(parsedBal.toFixed(2)),
          };
        }
      }

      const nextCreatedAt = quickModifyModal.createdAtDate
        ? new Date(`${quickModifyModal.createdAtDate}T12:00:00.000Z`).toISOString()
        : targetUser.createdAt;

      const profileUpdates: Record<string, any> = {
        name: quickModifyModal.name.trim(),
        phone: quickModifyModal.phone.trim(),
        role: quickModifyModal.role,
        tier: quickModifyModal.tier.trim(),
        kycStatus: quickModifyModal.kycStatus,
        position: quickModifyModal.position.trim(),
        address: quickModifyModal.address.trim(),
        isBanned: quickModifyModal.isBanned,
        banReason: quickModifyModal.banReason.trim(),
        isRestricted: quickModifyModal.isRestricted,
        isSuspended: quickModifyModal.isRestricted,
        restrictionReason: quickModifyModal.restrictionReason.trim(),
        isFrozen: quickModifyModal.isFrozen,
        createdAt: nextCreatedAt,
      };

      const serverRes = await adminUpdateUserServer({
        oldEmail: targetEmail,
        profileUpdates,
        password: quickModifyModal.newPassword.trim() || undefined,
        pin: quickModifyModal.newPin.trim() || undefined,
        accounts: updatedAccounts.length > 0 ? updatedAccounts : undefined,
        createdAt: nextCreatedAt,
      });

      if (!serverRes.success && !serverRes.canFallbackToFirestore) {
        addToast('error', 'Modification Error', serverRes.message || 'Server rejected modification.');
        setQuickModifyModal((prev) => ({ ...prev, isSaving: false }));
        return;
      }

      await db.updateUserEmailAndProfile(
        targetEmail,
        targetEmail,
        profileUpdates,
        quickModifyModal.newPassword.trim() || undefined,
        quickModifyModal.newPin.trim() || undefined,
        nextCreatedAt,
        serverRes.success ? { skipCredentialFirestoreWrite: true } : undefined,
      );
      if (updatedAccounts.length > 0) {
        await db.saveAccounts(targetEmail, updatedAccounts);
      }
      await db.logAuditAction(
        adminEmail,
        'Admin Account Modification',
        `Modified account profile/status for ${targetEmail}`,
      );

      setQuickModifyModal((prev) => ({ ...prev, isOpen: false, isSaving: false, user: null }));
      await handleFetchAllUsers(true);
      addToast('success', 'Account Updated', `Real-time modifications applied to ${targetEmail}.`);
    } catch (err: any) {
      addToast('error', 'Modification Error', err?.message || 'Unexpected error saving changes.');
      setQuickModifyModal((prev) => ({ ...prev, isSaving: false }));
    }
  };

  return (
    <div className="space-y-5">
      {/* Admin User Management Header & Real-Time Fetch Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-emerald-500/15 text-white dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                  Admin User Management
                </h2>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Live Firestore Sync
                </span>
                {lastSyncedAt && (
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    Synced {lastSyncedAt}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Fetch all client & staff accounts, toggle ban/restriction/freeze controls, and apply real-time modifications.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleFetchAllUsers(false, true)}
              disabled={isFetchingUsers}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:opacity-90 transition-all disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isFetchingUsers ? 'animate-spin' : ''}`} />
              <span>{isFetchingUsers ? 'Fetching Users...' : 'Fetch All Users'}</span>
            </button>

            <button
              type="button"
              onClick={handlePurgeUnregistered}
              disabled={isPurgingUnregistered}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600/15 hover:bg-rose-600 text-rose-700 dark:text-rose-300 hover:text-white border border-rose-500/30 transition-all disabled:opacity-60 cursor-pointer"
              title="Restrict and purge any unrecognized, unregistered, test, or AI default stubs"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isPurgingUnregistered ? 'Purging Stubs...' : 'Purge Unregistered'}</span>
            </button>

            {onOpenOnboarding && (
              <button
                type="button"
                onClick={onOpenOnboarding}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Onboard User</span>
              </button>
            )}

            {onOpenExportSuite && (
              <button
                type="button"
                onClick={onOpenExportSuite}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export</span>
              </button>
            )}
          </div>
        </div>

        {/* Governance KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => { setStatusFilter('ALL'); setCurrentPage(1); }}
            className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
              statusFilter === 'ALL'
                ? 'bg-slate-900 dark:bg-slate-800 border-slate-900 dark:border-white/25 text-white'
                : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white hover:border-slate-300'
            }`}
          >
            <span className="text-[10px] uppercase tracking-wider opacity-75 block">Total Users</span>
            <span className="text-lg font-bold font-mono tabular-nums">{stats.total}</span>
          </button>

          <button
            type="button"
            onClick={() => { setStatusFilter('ACTIVE'); setCurrentPage(1); }}
            className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
              statusFilter === 'ACTIVE'
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-800 dark:text-emerald-300 hover:border-emerald-500/40'
            }`}
          >
            <span className="text-[10px] uppercase tracking-wider opacity-80 block">Active Clean</span>
            <span className="text-lg font-bold font-mono tabular-nums">{stats.active}</span>
          </button>

          <button
            type="button"
            onClick={() => { setStatusFilter('RESTRICTED'); setCurrentPage(1); }}
            className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
              statusFilter === 'RESTRICTED'
                ? 'bg-amber-500 border-amber-500 text-slate-950'
                : 'bg-amber-500/10 border-amber-500/25 text-amber-800 dark:text-amber-300 hover:border-amber-500/50'
            }`}
          >
            <span className="text-[10px] uppercase tracking-wider opacity-80 block">Restricted</span>
            <span className="text-lg font-bold font-mono tabular-nums">{stats.restricted}</span>
          </button>

          <button
            type="button"
            onClick={() => { setStatusFilter('BANNED'); setCurrentPage(1); }}
            className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
              statusFilter === 'BANNED'
                ? 'bg-rose-600 border-rose-600 text-white'
                : 'bg-rose-500/10 border-rose-500/25 text-rose-800 dark:text-rose-300 hover:border-rose-500/50'
            }`}
          >
            <span className="text-[10px] uppercase tracking-wider opacity-80 block">Banned</span>
            <span className="text-lg font-bold font-mono tabular-nums">{stats.banned}</span>
          </button>

          <button
            type="button"
            onClick={() => { setStatusFilter('FROZEN'); setCurrentPage(1); }}
            className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
              statusFilter === 'FROZEN'
                ? 'bg-cyan-600 border-cyan-600 text-white'
                : 'bg-cyan-500/10 border-cyan-500/25 text-cyan-800 dark:text-cyan-300 hover:border-cyan-500/50'
            }`}
          >
            <span className="text-[10px] uppercase tracking-wider opacity-80 block">Frozen</span>
            <span className="text-lg font-bold font-mono tabular-nums">{stats.frozen}</span>
          </button>

          <button
            type="button"
            onClick={() => { setStatusFilter('PENDING_KYC'); setCurrentPage(1); }}
            className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
              statusFilter === 'PENDING_KYC'
                ? 'bg-indigo-600 border-indigo-600 text-white'
                : 'bg-indigo-500/10 border-indigo-500/25 text-indigo-800 dark:text-indigo-300 hover:border-indigo-500/50'
            }`}
          >
            <span className="text-[10px] uppercase tracking-wider opacity-80 block">Pending KYC</span>
            <span className="text-lg font-bold font-mono tabular-nums">{stats.pendingKyc}</span>
          </button>
        </div>

        {/* Search & Page Size Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mt-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search name, email, phone, account number, or ID..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCurrentPage(1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                title="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono">
              Showing {paginatedUsers.length} of {filteredUsers.length}
            </span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-white cursor-pointer"
            >
              <option value={15}>15 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
            </select>
          </div>
        </div>
      </div>

      {/* Real-Time Users Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1080px]">
            <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-5 py-3.5">Client / Identity</th>
                <th className="px-4 py-3.5">Role & KYC</th>
                <th className="px-4 py-3.5">Account Status</th>
                <th className="px-4 py-3.5">Balances</th>
                <th className="px-4 py-3.5">Opened Date</th>
                <th className="px-5 py-3.5 text-right">Real-Time Governance & Modifications</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500 dark:text-slate-400">
                    No matching users found. Click <strong>Fetch All Users</strong> to sync live directory records.
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((user) => {
                  const p = user.profile || ({} as any);
                  const emailKey = (user.email || '').toLowerCase().trim();
                  const isBusy = busyEmail === emailKey;
                  const isRestricted = Boolean(p.isRestricted || p.isSuspended);
                  const isBanned = Boolean(p.isBanned);
                  const isFrozen = Boolean(p.isFrozen);
                  const isPendingKyc = p.kycStatus === 'pending' || p.accountStatus === 'pending_verification';
                  const totalBalance = (user.accounts || []).reduce((sum, a) => sum + (Number(a.balance) || 0), 0);

                  return (
                    <tr
                      key={user.id || emailKey}
                      className={`transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40 ${
                        isBanned
                          ? 'bg-rose-50/30 dark:bg-rose-950/10'
                          : isRestricted
                            ? 'bg-amber-50/30 dark:bg-amber-950/10'
                            : ''
                      }`}
                    >
                      {/* Identity */}
                      <td className="px-5 py-4 align-top">
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              p.profilePictureUrl ||
                              `https://ui-avatars.com/api/?name=${encodeURIComponent(p.name || user.email)}&background=0f172a&color=fff`
                            }
                            alt={p.name || user.email}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-white truncate max-w-[200px]">
                              {p.name || 'Unnamed Client'}
                            </p>
                            <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate max-w-[220px]">
                              {user.email}
                            </p>
                            {p.phone && (
                              <p className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                                {p.phone}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Role & KYC */}
                      <td className="px-4 py-4 align-top space-y-1.5">
                        <div>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase border ${
                              p.role === 'super_admin'
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                                : p.role === 'admin'
                                  ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {p.role === 'super_admin' ? 'Super Admin' : p.role === 'admin' ? 'Admin' : 'Client'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase border ${
                              p.kycStatus === 'verified'
                                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                                : isPendingKyc
                                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                                  : p.kycStatus === 'rejected'
                                    ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {p.kycStatus || 'unverified'}
                          </span>
                          {isPendingKyc && onApproveRegistration && (
                            <button
                              type="button"
                              onClick={() => onApproveRegistration(user.email)}
                              className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold cursor-pointer"
                            >
                              Approve
                            </button>
                          )}
                          {isPendingKyc && onRejectRegistration && (
                            <button
                              type="button"
                              onClick={() => onRejectRegistration(user.email)}
                              className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer"
                            >
                              Reject
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Account Status Badges */}
                      <td className="px-4 py-4 align-top">
                        <div className="flex flex-col gap-1 items-start">
                          {isBanned ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 text-[10px] font-bold uppercase">
                              <Ban className="w-3 h-3" /> Banned
                            </span>
                          ) : isRestricted ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[10px] font-bold uppercase">
                              <Lock className="w-3 h-3" /> Restricted
                            </span>
                          ) : isFrozen ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 text-[10px] font-bold uppercase">
                              <Snowflake className="w-3 h-3" /> Frozen
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[10px] font-bold uppercase">
                              <ShieldCheck className="w-3 h-3" /> Active
                            </span>
                          )}
                          {isFrozen && (isBanned || isRestricted) && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 text-[10px] font-semibold uppercase">
                              <Snowflake className="w-3 h-3" /> Frozen
                            </span>
                          )}
                          {(p.banReason || p.restrictionReason) && (
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 max-w-[190px] truncate" title={p.banReason || p.restrictionReason}>
                              {p.banReason || p.restrictionReason}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Balances */}
                      <td className="px-4 py-4 align-top font-mono">
                        <p className="font-bold text-slate-900 dark:text-white tabular-nums">
                          ${totalBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          {(user.accounts || []).length} account{(user.accounts || []).length === 1 ? '' : 's'}
                        </p>
                      </td>

                      {/* Opened Date */}
                      <td className="px-4 py-4 align-top font-mono text-[11px] text-slate-600 dark:text-slate-400">
                        {user.createdAt
                          ? new Date(user.createdAt).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: '2-digit',
                            })
                          : '—'}
                      </td>

                      {/* Real-Time Status Toggles & Admin Modifications */}
                      <td className="px-5 py-4 align-top text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {/* Ban / Unban Toggle */}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleBanToggleClick(user)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                              isBanned
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-600 hover:text-white'
                                : 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25 hover:bg-rose-600 hover:text-white'
                            }`}
                            title={isBanned ? 'Restore login & unban account' : 'Ban account from signing in'}
                          >
                            {isBanned ? <UserCheck className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                            <span>{isBanned ? 'Unban' : 'Ban'}</span>
                          </button>

                          {/* Restrict / Unrestrict Toggle */}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRestrictToggleClick(user)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                              isRestricted
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-600 hover:text-white'
                                : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30 hover:bg-amber-500 hover:text-slate-950'
                            }`}
                            title={isRestricted ? 'Remove account restrictions' : 'Restrict transfers & modules'}
                          >
                            {isRestricted ? <Unlock className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                            <span>{isRestricted ? 'Unrestrict' : 'Restrict'}</span>
                          </button>

                          {/* Freeze / Unfreeze Toggle */}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleFreezeToggleClick(user)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                              isFrozen
                                ? 'bg-cyan-600 text-white border-cyan-600 hover:bg-cyan-500'
                                : 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25 hover:bg-cyan-600 hover:text-white'
                            }`}
                            title={isFrozen ? 'Unfreeze balances' : 'Freeze account balances'}
                          >
                            <Snowflake className="w-3.5 h-3.5" />
                            <span>{isFrozen ? 'Unfreeze' : 'Freeze'}</span>
                          </button>

                          {/* Quick Modify */}
                          <button
                            type="button"
                            onClick={() => openQuickModify(user)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                            title="Quick administrative account modifications"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Modify</span>
                          </button>

                          {/* Inspect Modal */}
                          <button
                            type="button"
                            onClick={() => onInspectUser(user)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-sky-500/15 hover:bg-sky-600 text-sky-700 dark:text-sky-300 hover:text-white border border-sky-500/30 transition-colors cursor-pointer"
                            title="Open full Account Inspect & Backdate Console"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Inspect</span>
                          </button>

                          {/* Super-Edit Modal */}
                          <button
                            type="button"
                            onClick={() => onSuperEditUser(user)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-indigo-500/15 hover:bg-indigo-600 text-indigo-700 dark:text-indigo-300 hover:text-white border border-indigo-500/30 transition-colors cursor-pointer"
                            title="Open Super-Edit override drawer"
                          >
                            <span>Edit All</span>
                          </button>

                          {onOpenLedgerTerminal && (
                            <>
                              <button
                                type="button"
                                onClick={() => onOpenLedgerTerminal({ email: user.email, operation: 'credit' })}
                                className="px-2 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                                title="Credit funds"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenLedgerTerminal({ email: user.email, operation: 'debit' })}
                                className="px-2 py-1.5 rounded-lg text-[11px] font-bold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                                title="Debit funds"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}

                          {onInitiateChat && (
                            <button
                              type="button"
                              onClick={() => onInitiateChat(user)}
                              className="px-2 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-cyan-600 hover:text-white text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 cursor-pointer"
                              title="Direct Admin Chat"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {onOpenExecutiveDrawer && (
                            <button
                              type="button"
                              onClick={() => onOpenExecutiveDrawer(user)}
                              className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:opacity-90 cursor-pointer"
                              title="Executive Command"
                            >
                              Command
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span>
              Page {safePage} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Ban / Restrict Reason Modal */}
      {governanceModal.isOpen && governanceModal.user && (
        <div className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmGovernanceModal}
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                {governanceModal.mode === 'ban' ? (
                  <Ban className="w-5 h-5 text-rose-500" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                )}
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {governanceModal.mode === 'ban' ? 'Ban Account' : 'Restrict Account'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setGovernanceModal({ isOpen: false, mode: 'ban', user: null, reason: '' })}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300">
              Target account: <strong className="font-mono">{governanceModal.user.email}</strong>. This directive takes effect immediately across all active sessions.
            </p>

            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1.5">
                Compliance Reason Shown to User
              </label>
              <textarea
                rows={3}
                value={governanceModal.reason}
                onChange={(e) => setGovernanceModal((prev) => ({ ...prev, reason: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                required
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setGovernanceModal({ isOpen: false, mode: 'ban', user: null, reason: '' })}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer ${
                  governanceModal.mode === 'ban' ? 'bg-rose-600 hover:bg-rose-500' : 'bg-amber-600 hover:bg-amber-500'
                }`}
              >
                {governanceModal.mode === 'ban' ? 'Confirm Ban' : 'Confirm Restriction'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Real-Time Quick Administrative Account Modification Modal */}
      {quickModifyModal.isOpen && quickModifyModal.user && (
        <div className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveQuickModify}
            className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl space-y-5 my-8"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Administrative Account Modification
                </h3>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {quickModifyModal.user.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickModifyModal((prev) => ({ ...prev, isOpen: false, user: null }))}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                  Full Legal Name
                </label>
                <input
                  type="text"
                  value={quickModifyModal.name}
                  onChange={(e) => setQuickModifyModal((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  required
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={quickModifyModal.phone}
                  onChange={(e) => setQuickModifyModal((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                  Clearance Role
                </label>
                <select
                  value={quickModifyModal.role}
                  onChange={(e) => setQuickModifyModal((p) => ({ ...p, role: e.target.value as any }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  <option value="user">Standard Client</option>
                  <option value="admin">Co-Admin</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                  KYC Verification Status
                </label>
                <select
                  value={quickModifyModal.kycStatus}
                  onChange={(e) => setQuickModifyModal((p) => ({ ...p, kycStatus: e.target.value as any }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  <option value="verified">Verified</option>
                  <option value="pending">Pending</option>
                  <option value="unverified">Unverified</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                  Account Established Date (Backdate)
                </label>
                <input
                  type="date"
                  value={quickModifyModal.createdAtDate}
                  onChange={(e) => setQuickModifyModal((p) => ({ ...p, createdAtDate: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                  Primary Account Balance (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={quickModifyModal.primaryBalance}
                  onChange={(e) => setQuickModifyModal((p) => ({ ...p, primaryBalance: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                  Account Position / Title
                </label>
                <input
                  type="text"
                  value={quickModifyModal.position}
                  onChange={(e) => setQuickModifyModal((p) => ({ ...p, position: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                  Account Tier
                </label>
                <input
                  type="text"
                  value={quickModifyModal.tier}
                  onChange={(e) => setQuickModifyModal((p) => ({ ...p, tier: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                  Residential / Registered Address
                </label>
                <input
                  type="text"
                  value={quickModifyModal.address}
                  onChange={(e) => setQuickModifyModal((p) => ({ ...p, address: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 block mb-1">
                  Reset Password (Optional)
                </label>
                <input
                  type="text"
                  value={quickModifyModal.newPassword}
                  onChange={(e) => setQuickModifyModal((p) => ({ ...p, newPassword: e.target.value }))}
                  placeholder="Leave blank to keep current"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-rose-500/30 text-slate-900 dark:text-white font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 block mb-1">
                  Reset Transfer PIN (Optional)
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={quickModifyModal.newPin}
                  onChange={(e) => setQuickModifyModal((p) => ({ ...p, newPin: e.target.value }))}
                  placeholder="Leave blank to keep current"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-rose-500/30 text-slate-900 dark:text-white font-mono"
                />
              </div>
            </div>

            {/* Real-Time Status Flags */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={quickModifyModal.isBanned}
                  onChange={(e) => setQuickModifyModal((p) => ({ ...p, isBanned: e.target.checked }))}
                  className="w-4 h-4 rounded text-rose-600"
                />
                <span className="font-semibold text-rose-600 dark:text-rose-400">Ban Account</span>
              </label>

              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={quickModifyModal.isRestricted}
                  onChange={(e) => setQuickModifyModal((p) => ({ ...p, isRestricted: e.target.checked }))}
                  className="w-4 h-4 rounded text-amber-600"
                />
                <span className="font-semibold text-amber-600 dark:text-amber-400">Restrict Account</span>
              </label>

              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={quickModifyModal.isFrozen}
                  onChange={(e) => setQuickModifyModal((p) => ({ ...p, isFrozen: e.target.checked }))}
                  className="w-4 h-4 rounded text-cyan-600"
                />
                <span className="font-semibold text-cyan-600 dark:text-cyan-400">Freeze Funds</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setQuickModifyModal((prev) => ({ ...prev, isOpen: false, user: null }))}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={quickModifyModal.isSaving}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{quickModifyModal.isSaving ? 'Applying Changes...' : 'Save Modifications'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
