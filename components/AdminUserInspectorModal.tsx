import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  ShieldAlert,
  Building2,
  User,
  CreditCard,
  ShieldCheck,
  Upload,
  Trash2,
  Ban,
  Lock,
  Unlock,
  Clock,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  History,
  Edit3,
  Eye,
  Power,
  Calendar,
} from "lucide-react";
import { Account, AccountType, UserProfile } from "../types";
import { UserRecord } from "../services/database";
import { compressImageToDataUrl } from "../services/authSession";

export const PAYMENT_RAIL_OPTIONS: { id: string; label: string; desc: string }[] = [
  { id: "wire", label: "Fedwire / SWIFT Wire", desc: "Domestic & international wires" },
  { id: "ach", label: "ACH / Bank Transfer", desc: "Standard & instant clearing" },
  { id: "crypto", label: "Crypto Settlement", desc: "BTC / ETH / USDT corridor" },
  { id: "paypal", label: "PayPal Corridor", desc: "Instant digital wallet payout" },
  { id: "cashapp", label: "CashApp Corridor", desc: "$Cashtag direct transfer" },
  { id: "zelle", label: "Zelle Instant", desc: "Real-time P2P clearing" },
  { id: "western_union", label: "Western Union", desc: "Global cash pickup" },
  { id: "moneygram", label: "MoneyGram", desc: "International money order" },
  { id: "cards", label: "Card Payments", desc: "Virtual & physical card rails" },
  { id: "qr_pay", label: "QR Pay Settlement", desc: "Scan-to-pay ledger" },
  { id: "check_deposit", label: "Mobile Check Deposit", desc: "Remote check capture" },
  { id: "split_pay", label: "Split Pay / Escrow", desc: "Multi-party disbursements" },
];

export const BANKING_FEATURE_OPTIONS: { id: string; label: string; desc: string }[] = [
  { id: "transfers", label: "Money Transfers", desc: "Send Money & P2P transfers" },
  { id: "deposits", label: "Deposits & Funding", desc: "Deposit center & check capture" },
  { id: "withdrawals", label: "Withdrawals", desc: "External payouts & cashout" },
  { id: "cards", label: "Card Vault", desc: "Issue, freeze & manage cards" },
  { id: "loans", label: "Credit & Loans", desc: "Loan applications & financing" },
  { id: "crypto", label: "Digital Assets", desc: "Crypto wallet & swap desk" },
  { id: "invest", label: "Wealth & Investing", desc: "Portfolios & equities" },
  { id: "statements", label: "Statements & Tax", desc: "Monthly PDFs & tax exports" },
  { id: "certificates", label: "Official Certificates", desc: "Verification & proof of funds" },
  { id: "open_account", label: "Open New Account", desc: "Self-service sub-accounts" },
  { id: "virtual_wallet", label: "Virtual Wallet", desc: "Multi-rail wallet balance" },
  { id: "casino", label: "Gaming / Casino", desc: "Entertainment corridor" },
  { id: "joint_accounts", label: "Joint & Escrow", desc: "Multi-party custody accounts" },
  { id: "support_chat", label: "Live Concierge Chat", desc: "Direct support desk" },
];

function toDatetimeLocal(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function shiftMonthsIso(monthsAgo: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsAgo);
  return d.toISOString();
}

export interface AdminUserInspectorEditState {
  editUserName: string;
  setEditUserName: (v: string) => void;
  editUserEmail: string;
  setEditUserEmail: (v: string) => void;
  editUserPhone: string;
  setEditUserPhone: (v: string) => void;
  editUserWorkPhone?: string;
  setEditUserWorkPhone?: (v: string) => void;
  editUserAddress: string;
  setEditUserAddress: (v: string) => void;
  editUserOfficeAddress?: string;
  setEditUserOfficeAddress?: (v: string) => void;
  editUserCompanyName?: string;
  setEditUserCompanyName?: (v: string) => void;
  editUserPosition?: string;
  setEditUserPosition?: (v: string) => void;
  editUserDob?: string;
  setEditUserDob?: (v: string) => void;
  editUserJoinedAt?: string;
  setEditUserJoinedAt?: (v: string) => void;
  editUserSex?: string;
  setEditUserSex?: (v: string) => void;
  editUserCitizenship?: string;
  setEditUserCitizenship?: (v: string) => void;
  editUserSsn?: string;
  setEditUserSsn?: (v: string) => void;
  editUserGovernmentIdType?: string;
  setEditUserGovernmentIdType?: (v: string) => void;
  editUserGovernmentIdNumber?: string;
  setEditUserGovernmentIdNumber?: (v: string) => void;
  editUserGovernmentIdExpiry?: string;
  setEditUserGovernmentIdExpiry?: (v: string) => void;
  editUserProfilePictureUrl?: string;
  setEditUserProfilePictureUrl?: (v: string) => void;
  editUserKyc: "unverified" | "pending" | "verified" | "rejected";
  setEditUserKyc: (v: "unverified" | "pending" | "verified" | "rejected") => void;
  editUserRole: "user" | "admin" | "super_admin";
  setEditUserRole: (v: "user" | "admin" | "super_admin") => void;
  editUserPassword: string;
  setEditUserPassword: (v: string) => void;
  editUserPin: string;
  setEditUserPin: (v: string) => void;
  editUserBtcAddress: string;
  setEditUserBtcAddress: (v: string) => void;
  editUserEthAddress: string;
  setEditUserEthAddress: (v: string) => void;
  editUserPaypalEmail: string;
  setEditUserPaypalEmail: (v: string) => void;
  editUserCashappTag: string;
  setEditUserCashappTag: (v: string) => void;
  editUserZelleEmail?: string;
  setEditUserZelleEmail?: (v: string) => void;
  editUserBankRouting?: string;
  setEditUserBankRouting?: (v: string) => void;
  editUserBankAccountNumber?: string;
  setEditUserBankAccountNumber?: (v: string) => void;
  editUserDisabledPaymentMethods?: string[];
  setEditUserDisabledPaymentMethods?: (v: string[]) => void;
  editUserDisabledFeatures?: string[];
  setEditUserDisabledFeatures?: (v: string[]) => void;
  editUserIsBanned?: boolean;
  setEditUserIsBanned?: (v: boolean) => void;
  editUserBanReason?: string;
  setEditUserBanReason?: (v: string) => void;
  editUserIsRestricted?: boolean;
  setEditUserIsRestricted?: (v: boolean) => void;
  editUserRestrictionReason?: string;
  setEditUserRestrictionReason?: (v: string) => void;
  editUserIsSuspended?: boolean;
  setEditUserIsSuspended?: (v: boolean) => void;
  editUserIsFrozen?: boolean;
  setEditUserIsFrozen?: (v: boolean) => void;
  editUserRequireApproval?: boolean;
  setEditUserRequireApproval?: (v: boolean) => void;
  editUserAwaitingVerification?: boolean;
  setEditUserAwaitingVerification?: (v: boolean) => void;
  editAccounts: Account[];
  setEditAccounts: (v: Account[]) => void;
}

export interface AdminUserInspectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  isEditingUser: boolean;
  onToggleEditMode?: (editing: boolean) => void;
  user: UserRecord;
  accounts: Account[];
  editState: AdminUserInspectorEditState;
  onSave: () => Promise<void> | void;
  isSaving?: boolean;
  error: string | null;
  onInstantStatusChange?: (updates: Partial<UserProfile>) => Promise<void> | void;
  onBackdateTransaction?: (tx: {
    accountId: string;
    amount: number;
    type: "credit" | "debit";
    description: string;
    category: string;
    date: string;
    updateBalance: boolean;
  }) => Promise<boolean>;
  onAddWarning?: (warning: string) => Promise<void>;
  onRemoveWarning?: (index: number) => Promise<void>;
  onApproveKyc?: () => Promise<void>;
  onRejectKyc?: (reason: string) => Promise<void>;
  onDeleteUser?: () => Promise<void>;
}

export const AdminUserInspectorModal: React.FC<AdminUserInspectorModalProps> = ({
  isOpen,
  onClose,
  isEditingUser,
  onToggleEditMode,
  user,
  accounts,
  editState,
  onSave,
  isSaving = false,
  error,
  onInstantStatusChange,
  onBackdateTransaction,
  onAddWarning,
  onRemoveWarning,
  onApproveKyc,
  onRejectKyc,
  onDeleteUser,
}) => {
  const [activeTab, setActiveTab] = useState<"overview" | "accounts" | "governance" | "compliance">("overview");
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [localNotice, setLocalNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Add New / Backdated Account inline creator
  const [showAddAccountForm, setShowAddAccountForm] = useState(false);
  const [newAccType, setNewAccType] = useState<AccountType>(AccountType.CHECKING);
  const [newAccNickname, setNewAccNickname] = useState("Private Reserve Checking");
  const [newAccBalance, setNewAccBalance] = useState("0");
  const [newAccCurrency, setNewAccCurrency] = useState("USD");
  const [newAccStatus, setNewAccStatus] = useState<Account["status"]>("Active");
  const [newAccOpenedAt, setNewAccOpenedAt] = useState("");

  // Backdate Transaction inline form
  const [showTxBackdateForm, setShowTxBackdateForm] = useState(false);
  const [txTargetAccId, setTxTargetAccId] = useState("");
  const [txType, setTxType] = useState<"credit" | "debit">("credit");
  const [txAmount, setTxAmount] = useState("");
  const [txDescription, setTxDescription] = useState("");
  const [txCategory, setTxCategory] = useState("Wire Settlement");
  const [txDate, setTxDate] = useState("");
  const [txUpdateBalance, setTxUpdateBalance] = useState(true);

  // Warnings & Delete confirmation
  const [newWarningText, setNewWarningText] = useState("");
  const [rejectKycReason, setRejectKycReason] = useState("Verification documentation requires updated review.");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLocalNotice(null);
    setDeleteConfirmText("");
    const firstAccId = (editState.editAccounts?.[0]?.id || accounts?.[0]?.id || "");
    setTxTargetAccId(firstAccId);
  }, [isOpen, user.email]);

  const effectiveAccounts = useMemo(
    () => (editState.editAccounts && editState.editAccounts.length > 0 ? editState.editAccounts : accounts),
    [editState.editAccounts, accounts]
  );

  const effectiveAvatar =
    (isEditingUser ? editState.editUserProfilePictureUrl : undefined) ||
    editState.editUserProfilePictureUrl ||
    user.profile?.profilePictureUrl ||
    "";

  const isBanned = editState.editUserIsBanned ?? Boolean(user.profile?.isBanned);
  const isRestricted = editState.editUserIsRestricted ?? Boolean(user.profile?.isRestricted);
  const isSuspended = editState.editUserIsSuspended ?? Boolean(user.profile?.isSuspended);
  const isFrozen = editState.editUserIsFrozen ?? Boolean(user.profile?.isFrozen);
  const disabledMethods = editState.editUserDisabledPaymentMethods ?? (user.profile?.disabledPaymentMethods || []);
  const disabledFeatures = editState.editUserDisabledFeatures ?? (user.profile?.disabledFeatures || []);
  const isAllDisabled =
    disabledFeatures.includes("ALL") ||
    (disabledMethods.length >= PAYMENT_RAIL_OPTIONS.length &&
      disabledFeatures.length >= BANKING_FEATURE_OPTIONS.length);

  if (!isOpen) return null;

  const showNotice = (type: "success" | "error", text: string) => {
    setLocalNotice({ type, text });
    setTimeout(() => {
      setLocalNotice((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  };

  const handlePhotoUpload = async (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showNotice("error", "Please select a valid image file (PNG, JPG, WEBP).");
      return;
    }
    try {
      setUploadStatus("Compressing & preparing photo...");
      const dataUrl = await compressImageToDataUrl(file, 360, 0.82);
      if (dataUrl.length > 440000) {
        const smaller = await compressImageToDataUrl(file, 260, 0.68);
        editState.setEditUserProfilePictureUrl?.(smaller);
        if (onInstantStatusChange) {
          await onInstantStatusChange({ profilePictureUrl: smaller });
        }
      } else {
        editState.setEditUserProfilePictureUrl?.(dataUrl);
        if (onInstantStatusChange) {
          await onInstantStatusChange({ profilePictureUrl: dataUrl });
        }
      }
      setUploadStatus(null);
      showNotice("success", "Profile photo updated and synced.");
    } catch (err: any) {
      setUploadStatus(null);
      showNotice("error", err?.message || "Failed to process image upload.");
    }
  };

  const runInstantAction = async (key: string, updates: Partial<UserProfile>, successMsg: string) => {
    setActionBusy(key);
    try {
      if (updates.isBanned !== undefined) editState.setEditUserIsBanned?.(Boolean(updates.isBanned));
      if (updates.isRestricted !== undefined) editState.setEditUserIsRestricted?.(Boolean(updates.isRestricted));
      if (updates.isSuspended !== undefined) editState.setEditUserIsSuspended?.(Boolean(updates.isSuspended));
      if (updates.isFrozen !== undefined) editState.setEditUserIsFrozen?.(Boolean(updates.isFrozen));
      if (updates.requireAdminApprovalForPayments !== undefined) editState.setEditUserRequireApproval?.(Boolean(updates.requireAdminApprovalForPayments));
      if (updates.awaitingPaymentVerificationEnabled !== undefined) editState.setEditUserAwaitingVerification?.(Boolean(updates.awaitingPaymentVerificationEnabled));
      if (updates.disabledPaymentMethods !== undefined) editState.setEditUserDisabledPaymentMethods?.(updates.disabledPaymentMethods);
      if (updates.disabledFeatures !== undefined) editState.setEditUserDisabledFeatures?.(updates.disabledFeatures);

      if (onInstantStatusChange) {
        await onInstantStatusChange(updates);
      }
      showNotice("success", successMsg);
    } catch (e: any) {
      showNotice("error", e?.message || "Action failed.");
    } finally {
      setActionBusy(null);
    }
  };

  const togglePaymentMethod = (methodId: string) => {
    const next = disabledMethods.includes(methodId)
      ? disabledMethods.filter((m) => m !== methodId)
      : [...disabledMethods, methodId];
    editState.setEditUserDisabledPaymentMethods?.(next);
  };

  const toggleFeature = (featureId: string) => {
    const cleaned = disabledFeatures.filter((f) => f !== "ALL");
    const next = cleaned.includes(featureId)
      ? cleaned.filter((f) => f !== featureId)
      : [...cleaned, featureId];
    editState.setEditUserDisabledFeatures?.(next);
  };

  const handleCreateAccountInModal = async () => {
    const bal = parseFloat(newAccBalance) || 0;
    const digits = String(Math.floor(10000000000 + Math.random() * 89999999999));
    const openedIso = newAccOpenedAt ? new Date(newAccOpenedAt).toISOString() : new Date().toISOString();
    const newAccount: Account = {
      id: `acct_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: newAccType,
      nickname: newAccNickname.trim() || `${newAccType} Account`,
      balance: bal,
      currency: newAccCurrency || "USD",
      accountNumber: `•••• ${digits.slice(-4)}`,
      fullAccountNumber: digits,
      routingNumber: "121000358",
      status: newAccStatus,
      features: ["FDIC Insured", "Real-Time Settlement", "Admin Provisioned"],
      createdAt: openedIso,
      openedAt: openedIso,
    };
    const nextAccounts = [...effectiveAccounts, newAccount];
    editState.setEditAccounts(nextAccounts);
    setShowAddAccountForm(false);
    if (!isEditingUser && onToggleEditMode) {
      onToggleEditMode(true);
    }
    showNotice("success", `Staged ${newAccount.type} (${newAccount.accountNumber}). Click "Save All Changes" to commit.`);
  };

  const handleInjectBackdatedTx = async () => {
    const amt = parseFloat(txAmount);
    if (!txTargetAccId || Number.isNaN(amt) || amt <= 0) {
      showNotice("error", "Enter a valid target account and positive transaction amount.");
      return;
    }
    setActionBusy("tx");
    try {
      if (onBackdateTransaction) {
        const ok = await onBackdateTransaction({
          accountId: txTargetAccId,
          amount: amt,
          type: txType,
          description: txDescription.trim() || `${txType === "credit" ? "Institutional Deposit" : "Wire Disbursement"}`,
          category: txCategory || "Adjustment",
          date: txDate ? new Date(txDate).toISOString() : new Date().toISOString(),
          updateBalance: txUpdateBalance,
        });
        if (ok) {
          setTxAmount("");
          setTxDescription("");
          setShowTxBackdateForm(false);
          showNotice("success", `Backdated ${txType.toUpperCase()} transaction of $${amt.toLocaleString()} committed in real time.`);
        } else {
          showNotice("error", "Failed to post backdated transaction.");
        }
      }
    } finally {
      setActionBusy(null);
    }
  };

  const totalNetWorth = effectiveAccounts.reduce((sum, a) => sum + Number(a.balance || 0), 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="w-full max-w-5xl bg-white dark:bg-[#0B111D] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col max-h-[94vh] overflow-hidden">
        {/* TOP HEADER */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D131F] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative group shrink-0">
              {effectiveAvatar ? (
                <img
                  src={effectiveAvatar}
                  alt={user.profile?.name || user.email}
                  className="w-14 h-14 rounded-xl object-cover border border-slate-300 dark:border-slate-700 shadow-sm"
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 font-black text-lg">
                  {(user.profile?.name || user.email || "U").slice(0, 2).toUpperCase()}
                </div>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Upload new profile photo"
                className="absolute -bottom-1.5 -right-1.5 p-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-md hover:scale-105 transition-transform cursor-pointer"
              >
                <Upload className="w-3 h-3" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  handlePhotoUpload(file);
                }}
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                  {editState.editUserName || user.profile?.name || user.email}
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase">
                  {editState.editUserRole || user.profile?.role || "user"}
                </span>
                {isBanned && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 font-bold uppercase">
                    BANNED
                  </span>
                )}
                {isRestricted && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 font-bold uppercase">
                    RESTRICTED
                  </span>
                )}
                {isFrozen && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30 font-bold uppercase">
                    FROZEN
                  </span>
                )}
                {isSuspended && !isFrozen && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-500/30 font-bold uppercase">
                    SUSPENDED
                  </span>
                )}
                {!isBanned && !isRestricted && !isFrozen && !isSuspended && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-bold uppercase">
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {user.email} · Est. {new Date(editState.editUserJoinedAt || user.createdAt || Date.now()).toLocaleDateString()} · Total: ${totalNetWorth.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </p>
              {uploadStatus && (
                <p className="text-[11px] font-bold text-amber-500 mt-0.5">{uploadStatus}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleEditMode && (
              <button
                type="button"
                onClick={() => onToggleEditMode(!isEditingUser)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isEditingUser
                    ? "bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700"
                    : "bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-sm"
                }`}
              >
                {isEditingUser ? (
                  <>
                    <Eye className="w-3.5 h-3.5" /> View Dossier
                  </>
                ) : (
                  <>
                    <Edit3 className="w-3.5 h-3.5" /> Enable Full Edit
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* INSTANT REAL-TIME ACTION BAR */}
        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-[#090E18] flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 mr-1">
            Live Controls:
          </span>

          <button
            type="button"
            disabled={actionBusy !== null}
            onClick={() =>
              runInstantAction(
                "ban",
                {
                  isBanned: !isBanned,
                  banReason: !isBanned
                    ? editState.editUserBanReason || "Administrative compliance lockdown"
                    : "",
                },
                !isBanned ? `Account ${user.email} BANNED in real time.` : `Account ${user.email} UNBANNED.`
              )
            }
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
              isBanned
                ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                : "bg-rose-600 hover:bg-rose-500 text-white"
            }`}
          >
            <Ban className="w-3.5 h-3.5" />
            {isBanned ? "Unban Account" : "Ban Account"}
          </button>

          <button
            type="button"
            disabled={actionBusy !== null}
            onClick={() =>
              runInstantAction(
                "restrict",
                {
                  isRestricted: !isRestricted,
                  restrictionReason: !isRestricted
                    ? editState.editUserRestrictionReason || "Account under administrative restriction"
                    : "",
                },
                !isRestricted ? `Account ${user.email} RESTRICTED.` : `Restriction lifted for ${user.email}.`
              )
            }
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
              isRestricted
                ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                : "bg-amber-600 hover:bg-amber-500 text-white"
            }`}
          >
            {isRestricted ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            {isRestricted ? "Unrestrict" : "Restrict"}
          </button>

          <button
            type="button"
            disabled={actionBusy !== null}
            onClick={() =>
              runInstantAction(
                "freeze",
                { isFrozen: !isFrozen, isSuspended: !isFrozen },
                !isFrozen ? `Vault FROZEN for ${user.email}.` : `Vault UNFROZEN for ${user.email}.`
              )
            }
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer border ${
              isFrozen
                ? "bg-cyan-600 text-white border-cyan-500"
                : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-cyan-500"
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            {isFrozen ? "Unfreeze Vault" : "Freeze Vault"}
          </button>

          <button
            type="button"
            disabled={actionBusy !== null}
            onClick={() => {
              if (isAllDisabled) {
                runInstantAction(
                  "enable_all",
                  {
                    disabledPaymentMethods: [],
                    disabledFeatures: [],
                    isRestricted: false,
                    isSuspended: false,
                    isFrozen: false,
                  },
                  `All features & payment rails ENABLED for ${user.email}.`
                );
              } else {
                runInstantAction(
                  "disable_all",
                  {
                    disabledPaymentMethods: PAYMENT_RAIL_OPTIONS.map((p) => p.id),
                    disabledFeatures: ["ALL", ...BANKING_FEATURE_OPTIONS.map((f) => f.id)],
                  },
                  `All features & payment rails DISABLED for ${user.email}.`
                );
              }
            }}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
              isAllDisabled
                ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                : "bg-slate-900 dark:bg-slate-800 hover:bg-slate-700 text-white border border-slate-700"
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            {isAllDisabled ? "Enable Everything" : "Disable Everything"}
          </button>

          {user.profile?.kycStatus !== "verified" && onApproveKyc && (
            <button
              type="button"
              disabled={actionBusy !== null}
              onClick={async () => {
                setActionBusy("kyc");
                await onApproveKyc();
                editState.setEditUserKyc("verified");
                setActionBusy(null);
                showNotice("success", `KYC Verified for ${user.email}.`);
              }}
              className="px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-emerald-500/15 hover:bg-emerald-600 text-emerald-700 dark:text-emerald-300 hover:text-white border border-emerald-500/30 flex items-center gap-1 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Approve KYC
            </button>
          )}
        </div>

        {/* NAVIGATION TABS */}
        <div className="px-5 pt-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B111D] flex gap-1 overflow-x-auto">
          {[
            { id: "overview", label: "Identity, Photo & Backdate", icon: User },
            { id: "accounts", label: `Accounts & Ledger (${effectiveAccounts.length})`, icon: CreditCard },
            { id: "governance", label: "Locks & Disable/Enable All", icon: Sliders },
            { id: "compliance", label: "Warnings, KYC & Delete", icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  active
                    ? "border-amber-500 text-amber-600 dark:text-amber-400"
                    : "border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* MODAL BODY */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6 custom-scrollbar">
          {error && (
            <div className="p-3.5 bg-red-500/10 border border-red-500/30 text-red-500 rounded-xl text-xs font-bold flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          {localNotice && (
            <div
              className={`p-3.5 rounded-xl text-xs font-bold flex items-center gap-2 border ${
                localNotice.type === "success"
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                  : "bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400"
              }`}
            >
              {localNotice.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              {localNotice.text}
            </div>
          )}

          {/* TAB 1: OVERVIEW & IDENTITY */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              {!isEditingUser && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-semibold text-amber-800 dark:text-amber-200">
                    Viewing client dossier. Switch to Edit Mode to modify identity, credentials, backdate dates, or balances.
                  </p>
                  {onToggleEditMode && (
                    <button
                      type="button"
                      onClick={() => onToggleEditMode(true)}
                      className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      Edit Everything
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Identity & Photo */}
                <div className="space-y-4 p-4 rounded-xl bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-2">
                    <User className="w-4 h-4" /> Profile Picture & Core Identity
                  </h3>

                  {/* Photo Uploader */}
                  <div className="flex items-center gap-4 p-3 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    {effectiveAvatar ? (
                      <img
                        src={effectiveAvatar}
                        alt="Avatar Preview"
                        className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-slate-100 dark:bg-slate-900 flex items-center justify-center text-slate-400 text-xs font-bold shrink-0">
                        No Photo
                      </div>
                    )}
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3 py-1.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-lg text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" /> Upload Photo File
                        </button>
                        {effectiveAvatar && (
                          <button
                            type="button"
                            onClick={async () => {
                              editState.setEditUserProfilePictureUrl?.("");
                              if (onInstantStatusChange) {
                                await onInstantStatusChange({ profilePictureUrl: "" });
                                showNotice("success", "Profile photo cleared.");
                              }
                            }}
                            className="px-2.5 py-1.5 bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 rounded-lg text-[11px] font-bold uppercase cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      {isEditingUser && (
                        <input
                          type="text"
                          placeholder="Or paste custom avatar URL..."
                          value={editState.editUserProfilePictureUrl || ""}
                          onChange={(e) => editState.setEditUserProfilePictureUrl?.(e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-[11px] font-mono text-slate-900 dark:text-white"
                        />
                      )}
                    </div>
                  </div>

                  {isEditingUser ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Full Legal Name</label>
                          <input
                            type="text"
                            value={editState.editUserName}
                            onChange={(e) => editState.setEditUserName(e.target.value)}
                            className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-sm font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Email (Primary Login)</label>
                          <input
                            type="email"
                            value={editState.editUserEmail}
                            onChange={(e) => editState.setEditUserEmail(e.target.value)}
                            className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-sm font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Mobile Phone</label>
                          <input
                            type="text"
                            value={editState.editUserPhone}
                            onChange={(e) => editState.setEditUserPhone(e.target.value)}
                            className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-sm font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Work Phone</label>
                          <input
                            type="text"
                            value={editState.editUserWorkPhone || ""}
                            onChange={(e) => editState.setEditUserWorkPhone?.(e.target.value)}
                            className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-sm font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Home / Residential Address</label>
                        <input
                          type="text"
                          value={editState.editUserAddress}
                          onChange={(e) => editState.setEditUserAddress(e.target.value)}
                          className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-sm font-bold text-slate-900 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Office / Work Address</label>
                        <input
                          type="text"
                          value={editState.editUserOfficeAddress || ""}
                          onChange={(e) => editState.setEditUserOfficeAddress?.(e.target.value)}
                          className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-sm font-bold text-slate-900 dark:text-white"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Company / Organization</label>
                          <input
                            type="text"
                            value={editState.editUserCompanyName || ""}
                            onChange={(e) => editState.setEditUserCompanyName?.(e.target.value)}
                            className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-sm font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Position / Title</label>
                          <input
                            type="text"
                            value={editState.editUserPosition || ""}
                            onChange={(e) => editState.setEditUserPosition?.(e.target.value)}
                            className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-sm font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Date of Birth</label>
                          <input
                            type="date"
                            value={editState.editUserDob || ""}
                            onChange={(e) => editState.setEditUserDob?.(e.target.value)}
                            className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Gender / Sex</label>
                          <input
                            type="text"
                            value={editState.editUserSex || ""}
                            onChange={(e) => editState.setEditUserSex?.(e.target.value)}
                            className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Citizenship</label>
                          <input
                            type="text"
                            value={editState.editUserCitizenship || ""}
                            onChange={(e) => editState.setEditUserCitizenship?.(e.target.value)}
                            className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 text-xs">
                      {[
                        ["Legal Name", user.profile?.name || "N/A"],
                        ["Email", user.email],
                        ["Mobile Phone", user.profile?.phone || "N/A"],
                        ["Work Phone", user.profile?.workPhone || "N/A"],
                        ["Home Address", user.profile?.address || "N/A"],
                        ["Office Address", user.profile?.officeAddress || "N/A"],
                        ["Organization", [user.profile?.position, user.profile?.companyName].filter(Boolean).join(" • ") || "N/A"],
                        ["DOB / Citizenship", [user.profile?.dateOfBirth, user.profile?.citizenship].filter(Boolean).join(" · ") || "N/A"],
                      ].map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-4 py-1 border-b border-slate-200/70 dark:border-slate-800/70">
                          <span className="text-slate-500 font-bold uppercase shrink-0">{k}</span>
                          <span className="text-slate-900 dark:text-white font-semibold text-right break-all">{v}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Backdating, Security, Credentials & External Wallets */}
                <div className="space-y-4">
                  {/* Backdate Establishment */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800 space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-2">
                      <Clock className="w-4 h-4" /> Backdate Member Establishment
                    </h3>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                        Account Established Timestamp
                      </label>
                      <input
                        type="datetime-local"
                        value={toDatetimeLocal(editState.editUserJoinedAt || user.createdAt)}
                        onChange={(e) => {
                          if (e.target.value) {
                            const iso = new Date(e.target.value).toISOString();
                            editState.setEditUserJoinedAt?.(iso);
                            if (!isEditingUser && onToggleEditMode) onToggleEditMode(true);
                          }
                        }}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { label: "-6M", months: 6 },
                          { label: "-1Y", months: 12 },
                          { label: "-3Y", months: 36 },
                          { label: "-5Y", months: 60 },
                          { label: "-10Y", months: 120 },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => {
                              editState.setEditUserJoinedAt?.(shiftMonthsIso(preset.months));
                              if (!isEditingUser && onToggleEditMode) onToggleEditMode(true);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-amber-500 text-[10px] font-mono font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                          >
                            {preset.label}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            editState.setEditUserJoinedAt?.(new Date().toISOString());
                            if (!isEditingUser && onToggleEditMode) onToggleEditMode(true);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-mono font-bold text-slate-500 cursor-pointer"
                        >
                          Now
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Role, KYC & Credentials */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800 space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4" /> Role, KYC & Credentials
                    </h3>
                    {isEditingUser ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">KYC Status</label>
                            <select
                              value={editState.editUserKyc}
                              onChange={(e) => editState.setEditUserKyc(e.target.value as any)}
                              className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                            >
                              <option value="unverified">Unverified</option>
                              <option value="pending">Pending</option>
                              <option value="verified">Verified</option>
                              <option value="rejected">Rejected</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Access Role</label>
                            <select
                              value={editState.editUserRole}
                              onChange={(e) => editState.setEditUserRole(e.target.value as any)}
                              className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                            >
                              <option value="user">User</option>
                              <option value="admin">Admin</option>
                              <option value="super_admin">Super Admin</option>
                            </select>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Override Password</label>
                            <input
                              type="text"
                              placeholder="Leave blank to keep"
                              value={editState.editUserPassword}
                              onChange={(e) => editState.setEditUserPassword(e.target.value)}
                              className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Override PIN</label>
                            <input
                              type="text"
                              placeholder="4-6 digits"
                              value={editState.editUserPin}
                              onChange={(e) => editState.setEditUserPin(e.target.value)}
                              className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <span className="text-slate-500 uppercase font-bold block text-[10px]">KYC Status</span>
                          <span className="font-black uppercase text-slate-900 dark:text-white">{user.profile?.kycStatus || "unverified"}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 uppercase font-bold block text-[10px]">Role</span>
                          <span className="font-black uppercase text-slate-900 dark:text-white">{user.profile?.role || "user"}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* External Methods */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800 space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-2">
                      <Building2 className="w-4 h-4" /> External Wallets & Clearing Details
                    </h3>
                    {isEditingUser ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          placeholder="BTC Address"
                          value={editState.editUserBtcAddress}
                          onChange={(e) => editState.setEditUserBtcAddress(e.target.value)}
                          className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          placeholder="ETH Address"
                          value={editState.editUserEthAddress}
                          onChange={(e) => editState.setEditUserEthAddress(e.target.value)}
                          className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          placeholder="PayPal Email"
                          value={editState.editUserPaypalEmail}
                          onChange={(e) => editState.setEditUserPaypalEmail(e.target.value)}
                          className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          placeholder="CashApp $Tag"
                          value={editState.editUserCashappTag}
                          onChange={(e) => editState.setEditUserCashappTag(e.target.value)}
                          className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          placeholder="Zelle Email"
                          value={editState.editUserZelleEmail || ""}
                          onChange={(e) => editState.setEditUserZelleEmail?.(e.target.value)}
                          className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          placeholder="External Routing #"
                          value={editState.editUserBankRouting || ""}
                          onChange={(e) => editState.setEditUserBankRouting?.(e.target.value)}
                          className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div className="truncate"><span className="text-slate-500">BTC:</span> <span className="font-mono text-slate-900 dark:text-white">{user.profile?.btcAddress || "—"}</span></div>
                        <div className="truncate"><span className="text-slate-500">ETH:</span> <span className="font-mono text-slate-900 dark:text-white">{user.profile?.ethAddress || "—"}</span></div>
                        <div className="truncate"><span className="text-slate-500">PayPal:</span> <span className="text-slate-900 dark:text-white">{user.profile?.paypalEmail || "—"}</span></div>
                        <div className="truncate"><span className="text-slate-500">CashApp:</span> <span className="text-slate-900 dark:text-white">{user.profile?.cashappTag || "—"}</span></div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ACCOUNTS & BACKDATING */}
          {activeTab === "accounts" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 dark:text-white">
                    Internal Ledger Accounts & Backdating
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Modify account balances, statuses, nicknames, and backdate opened dates directly.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddAccountForm((v) => !v)}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add / Backdate Account
                  </button>
                  {onBackdateTransaction && (
                    <button
                      type="button"
                      onClick={() => setShowTxBackdateForm((v) => !v)}
                      className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5" /> Backdate Transaction
                    </button>
                  )}
                </div>
              </div>

              {/* Add New / Backdated Account Drawer */}
              {showAddAccountForm && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-700 space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5" /> Provision New / Backdated Ledger Account
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Account Type</label>
                      <select
                        value={newAccType}
                        onChange={(e) => setNewAccType(e.target.value as AccountType)}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                      >
                        <option value={AccountType.CHECKING}>Checking</option>
                        <option value={AccountType.SAVINGS}>Savings</option>
                        <option value={AccountType.BUSINESS}>Business</option>
                        <option value={AccountType.JOINT}>Joint & Escrow</option>
                        <option value={AccountType.GLOBAL_MULTI_CURRENCY}>Global Multi-Currency</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Nickname</label>
                      <input
                        type="text"
                        value={newAccNickname}
                        onChange={(e) => setNewAccNickname(e.target.value)}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Opening Balance ({newAccCurrency})</label>
                      <input
                        type="number"
                        value={newAccBalance}
                        onChange={(e) => setNewAccBalance(e.target.value)}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Currency</label>
                      <select
                        value={newAccCurrency}
                        onChange={(e) => setNewAccCurrency(e.target.value)}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                      >
                        <option value="USD">USD</option>
                        <option value="EUR">EUR</option>
                        <option value="GBP">GBP</option>
                        <option value="CHF">CHF</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Status</label>
                      <select
                        value={newAccStatus}
                        onChange={(e) => setNewAccStatus(e.target.value as Account["status"])}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                      >
                        <option value="Active">Active</option>
                        <option value="Restricted">Restricted</option>
                        <option value="Suspended">Suspended</option>
                        <option value="Frozen">Frozen</option>
                        <option value="Under Review">Under Review</option>
                        <option value="Pending Verification">Pending Verification</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Opened / Backdate Timestamp</label>
                      <input
                        type="datetime-local"
                        value={newAccOpenedAt}
                        onChange={(e) => setNewAccOpenedAt(e.target.value)}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddAccountForm(false)}
                      className="px-3 py-1.5 text-xs font-bold text-slate-500 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleCreateAccountInModal}
                      className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      Stage New Account
                    </button>
                  </div>
                </div>
              )}

              {/* Backdate Transaction Drawer */}
              {showTxBackdateForm && onBackdateTransaction && (
                <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/30 space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5" /> Inject / Backdate Ledger Transaction (Real-Time)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Target Account</label>
                      <select
                        value={txTargetAccId}
                        onChange={(e) => setTxTargetAccId(e.target.value)}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                      >
                        {effectiveAccounts.map((acc) => (
                          <option key={acc.id} value={acc.id}>
                            {acc.nickname || acc.type} ({acc.accountNumber})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Entry Type</label>
                      <select
                        value={txType}
                        onChange={(e) => setTxType(e.target.value as "credit" | "debit")}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                      >
                        <option value="credit">Credit (+ Deposit)</option>
                        <option value="debit">Debit (- Withdrawal)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Amount (USD)</label>
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        placeholder="5000.00"
                        value={txAmount}
                        onChange={(e) => setTxAmount(e.target.value)}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Description / Counterparty</label>
                      <input
                        type="text"
                        placeholder="e.g. Institutional Treasury Settlement"
                        value={txDescription}
                        onChange={(e) => setTxDescription(e.target.value)}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Category</label>
                      <input
                        type="text"
                        value={txCategory}
                        onChange={(e) => setTxCategory(e.target.value)}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Backdate Date & Time</label>
                      <input
                        type="datetime-local"
                        value={txDate}
                        onChange={(e) => setTxDate(e.target.value)}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={txUpdateBalance}
                        onChange={(e) => setTxUpdateBalance(e.target.checked)}
                        className="rounded"
                      />
                      Adjust account balance in real time
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setShowTxBackdateForm(false)}
                        className="px-3 py-1.5 text-xs font-bold text-slate-500 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={actionBusy === "tx"}
                        onClick={handleInjectBackdatedTx}
                        className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold uppercase tracking-wider cursor-pointer"
                      >
                        {actionBusy === "tx" ? "Posting..." : "Post Backdated Entry"}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Accounts List */}
              <div className="space-y-3">
                {effectiveAccounts.map((acc, index) => {
                  const openedVal = toDatetimeLocal(acc.openedAt || acc.createdAt || user.createdAt);
                  return (
                    <div
                      key={acc.id}
                      className="p-4 bg-slate-50 dark:bg-[#0D131F] rounded-xl border border-slate-200 dark:border-slate-800 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black uppercase text-slate-900 dark:text-white">
                            {acc.type}
                          </span>
                          <span className="text-xs font-mono text-slate-500">{acc.accountNumber}</span>
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                              acc.status === "Active"
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                : acc.status === "Restricted"
                                  ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                                  : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {acc.status}
                          </span>
                        </div>
                        <span className="text-sm font-mono font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {acc.currency || "USD"} ${Number(acc.balance || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                          <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Nickname</label>
                          <input
                            type="text"
                            value={acc.nickname || ""}
                            onChange={(e) => {
                              const next = [...effectiveAccounts];
                              next[index] = { ...acc, nickname: e.target.value };
                              editState.setEditAccounts(next);
                              if (!isEditingUser && onToggleEditMode) onToggleEditMode(true);
                            }}
                            className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-white"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Balance ({acc.currency || "USD"})</label>
                          <input
                            type="number"
                            step="0.01"
                            value={acc.balance}
                            onChange={(e) => {
                              const next = [...effectiveAccounts];
                              next[index] = { ...acc, balance: parseFloat(e.target.value) || 0 };
                              editState.setEditAccounts(next);
                              if (!isEditingUser && onToggleEditMode) onToggleEditMode(true);
                            }}
                            className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-xs font-mono font-bold text-slate-900 dark:text-white"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Account Status</label>
                          <select
                            value={acc.status || "Active"}
                            onChange={(e) => {
                              const next = [...effectiveAccounts];
                              next[index] = { ...acc, status: e.target.value as Account["status"] };
                              editState.setEditAccounts(next);
                              if (!isEditingUser && onToggleEditMode) onToggleEditMode(true);
                            }}
                            className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-white"
                          >
                            <option value="Active">Active</option>
                            <option value="Restricted">Restricted</option>
                            <option value="Suspended">Suspended</option>
                            <option value="Frozen">Frozen</option>
                            <option value="Under Review">Under Review</option>
                            <option value="Pending Verification">Pending Verification</option>
                            <option value="Closed">Closed</option>
                          </select>
                        </div>

                        <div>
                          <label className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400 flex items-center gap-1 mb-1">
                            <Calendar className="w-3 h-3" /> Opened / Backdate Date
                          </label>
                          <input
                            type="datetime-local"
                            value={openedVal}
                            onChange={(e) => {
                              if (!e.target.value) return;
                              const iso = new Date(e.target.value).toISOString();
                              const next = [...effectiveAccounts];
                              next[index] = { ...acc, openedAt: iso, createdAt: iso };
                              editState.setEditAccounts(next);
                              if (!isEditingUser && onToggleEditMode) onToggleEditMode(true);
                            }}
                            className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-slate-900 dark:text-white"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap gap-1.5">
                          {[1000, 10000, 50000, -1000].map((delta) => (
                            <button
                              key={delta}
                              type="button"
                              onClick={() => {
                                const next = [...effectiveAccounts];
                                next[index] = {
                                  ...acc,
                                  balance: Math.max(0, Number(acc.balance || 0) + delta),
                                };
                                editState.setEditAccounts(next);
                                if (!isEditingUser && onToggleEditMode) onToggleEditMode(true);
                              }}
                              className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-mono font-bold text-slate-700 dark:text-slate-300 hover:border-emerald-500 cursor-pointer"
                            >
                              {delta > 0 ? `+$${delta.toLocaleString()}` : `-$${Math.abs(delta).toLocaleString()}`}
                            </button>
                          ))}
                        </div>
                        <div className="flex gap-1.5">
                          {[
                            { label: "Backdate -1Y", m: 12 },
                            { label: "Backdate -3Y", m: 36 },
                            { label: "Backdate -5Y", m: 60 },
                          ].map((p) => (
                            <button
                              key={p.label}
                              type="button"
                              onClick={() => {
                                const iso = shiftMonthsIso(p.m);
                                const next = [...effectiveAccounts];
                                next[index] = { ...acc, openedAt: iso, createdAt: iso };
                                editState.setEditAccounts(next);
                                if (!isEditingUser && onToggleEditMode) onToggleEditMode(true);
                              }}
                              className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/25 text-[10px] font-mono font-bold text-amber-600 dark:text-amber-400 cursor-pointer"
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {effectiveAccounts.length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-6">No internal accounts found for this user.</p>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: LOCKS & FEATURE TOGGLES */}
          {activeTab === "governance" && (
            <div className="space-y-6">
              {/* Ban, Restrict, Suspend, Freeze */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Account Enforcement & Security Locks
                  </h3>
                  {onInstantStatusChange && (
                    <button
                      type="button"
                      onClick={() =>
                        runInstantAction(
                          "save_governance",
                          {
                            isBanned,
                            banReason: editState.editUserBanReason || "",
                            isRestricted,
                            restrictionReason: editState.editUserRestrictionReason || "",
                            isSuspended,
                            isFrozen,
                            requireAdminApprovalForPayments: Boolean(editState.editUserRequireApproval),
                            awaitingPaymentVerificationEnabled: Boolean(editState.editUserAwaitingVerification),
                            disabledPaymentMethods: disabledMethods,
                            disabledFeatures,
                          },
                          "Governance locks & feature switches applied in real time."
                        )
                      }
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold uppercase tracking-wider cursor-pointer"
                    >
                      Apply Locks & Toggles Immediately
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-rose-600 dark:text-rose-400 uppercase">Banned (Block Login & All Access)</span>
                      <input
                        type="checkbox"
                        checked={isBanned}
                        onChange={(e) => {
                          editState.setEditUserIsBanned?.(e.target.checked);
                          if (!isEditingUser && onToggleEditMode) onToggleEditMode(true);
                        }}
                        className="w-4 h-4 accent-rose-600"
                      />
                    </label>
                    <input
                      type="text"
                      placeholder="Ban reason shown to user..."
                      value={editState.editUserBanReason || ""}
                      onChange={(e) => editState.setEditUserBanReason?.(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="p-3 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase">Restricted (Read-Only Compliance Hold)</span>
                      <input
                        type="checkbox"
                        checked={isRestricted}
                        onChange={(e) => {
                          editState.setEditUserIsRestricted?.(e.target.checked);
                          if (!isEditingUser && onToggleEditMode) onToggleEditMode(true);
                        }}
                        className="w-4 h-4 accent-amber-600"
                      />
                    </label>
                    <input
                      type="text"
                      placeholder="Restriction reason shown in banner..."
                      value={editState.editUserRestrictionReason || ""}
                      onChange={(e) => editState.setEditUserRestrictionReason?.(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {[
                    {
                      label: "Suspend Outgoing Flows",
                      checked: isSuspended,
                      set: (v: boolean) => editState.setEditUserIsSuspended?.(v),
                    },
                    {
                      label: "Freeze All Vaults",
                      checked: isFrozen,
                      set: (v: boolean) => editState.setEditUserIsFrozen?.(v),
                    },
                    {
                      label: "Require Payment Approval",
                      checked: Boolean(editState.editUserRequireApproval),
                      set: (v: boolean) => editState.setEditUserRequireApproval?.(v),
                    },
                    {
                      label: "Awaiting Verification Gate",
                      checked: Boolean(editState.editUserAwaitingVerification),
                      set: (v: boolean) => editState.setEditUserAwaitingVerification?.(v),
                    },
                  ].map((item) => (
                    <label
                      key={item.label}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer"
                    >
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">{item.label}</span>
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={(e) => {
                          item.set(e.target.checked);
                          if (!isEditingUser && onToggleEditMode) onToggleEditMode(true);
                        }}
                        className="w-4 h-4 accent-amber-500"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* Payment Rails Control */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Payment Rails & Channels
                    </h3>
                    <p className="text-[11px] text-slate-500">Toggle individual payout/deposit rails for this user.</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => editState.setEditUserDisabledPaymentMethods?.(PAYMENT_RAIL_OPTIONS.map((p) => p.id))}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/25 text-[10px] font-bold uppercase cursor-pointer"
                    >
                      Disable All Rails
                    </button>
                    <button
                      type="button"
                      onClick={() => editState.setEditUserDisabledPaymentMethods?.([])}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 text-[10px] font-bold uppercase cursor-pointer"
                    >
                      Enable All Rails
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {PAYMENT_RAIL_OPTIONS.map((rail) => {
                    const isDisabled = disabledMethods.includes(rail.id);
                    return (
                      <button
                        key={rail.id}
                        type="button"
                        onClick={() => togglePaymentMethod(rail.id)}
                        className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                          isDisabled
                            ? "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300"
                            : "bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="text-xs font-bold truncate">{rail.label}</div>
                          <div className="text-[10px] text-slate-500 truncate">{rail.desc}</div>
                        </div>
                        <span
                          className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded shrink-0 ${
                            isDisabled ? "bg-rose-600 text-white" : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          }`}
                        >
                          {isDisabled ? "Disabled" : "Enabled"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Banking Features Control */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Application Modules & Banking Features
                    </h3>
                    <p className="text-[11px] text-slate-500">Disable or enable specific routes and capabilities across the entire app.</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        editState.setEditUserDisabledFeatures?.(["ALL", ...BANKING_FEATURE_OPTIONS.map((f) => f.id)])
                      }
                      className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/25 text-[10px] font-bold uppercase cursor-pointer"
                    >
                      Disable All Modules
                    </button>
                    <button
                      type="button"
                      onClick={() => editState.setEditUserDisabledFeatures?.([])}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 text-[10px] font-bold uppercase cursor-pointer"
                    >
                      Enable All Modules
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {BANKING_FEATURE_OPTIONS.map((feat) => {
                    const isDisabled = disabledFeatures.includes("ALL") || disabledFeatures.includes(feat.id);
                    return (
                      <button
                        key={feat.id}
                        type="button"
                        onClick={() => toggleFeature(feat.id)}
                        className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                          isDisabled
                            ? "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300"
                            : "bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="text-xs font-bold truncate">{feat.label}</div>
                          <div className="text-[10px] text-slate-500 truncate">{feat.desc}</div>
                        </div>
                        <span
                          className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded shrink-0 ${
                            isDisabled ? "bg-rose-600 text-white" : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          }`}
                        >
                          {isDisabled ? "Disabled" : "Enabled"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: COMPLIANCE & DANGER ZONE */}
          {activeTab === "compliance" && (
            <div className="space-y-6">
              {/* KYC Decision */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  KYC Verification Control
                </h3>
                <div className="flex flex-wrap items-center gap-3">
                  {onApproveKyc && (
                    <button
                      type="button"
                      onClick={async () => {
                        await onApproveKyc();
                        editState.setEditUserKyc("verified");
                        showNotice("success", `KYC Verified for ${user.email}`);
                      }}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      Approve & Activate Account
                    </button>
                  )}
                  {onRejectKyc && (
                    <div className="flex-1 min-w-[260px] flex gap-2">
                      <input
                        type="text"
                        value={rejectKycReason}
                        onChange={(e) => setRejectKycReason(e.target.value)}
                        placeholder="Rejection reason..."
                        className="flex-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await onRejectKyc(rejectKycReason);
                          editState.setEditUserKyc("rejected");
                          showNotice("success", `KYC Rejected for ${user.email}`);
                        }}
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold uppercase tracking-wider cursor-pointer shrink-0"
                      >
                        Reject KYC
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Compliance Warnings */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Formal Compliance Warnings ({(user.profile?.warnings || []).length})
                </h3>
                {onAddWarning && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newWarningText}
                      onChange={(e) => setNewWarningText(e.target.value)}
                      placeholder="Issue compliance warning notice to user..."
                      className="flex-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!newWarningText.trim()) return;
                        await onAddWarning(newWarningText.trim());
                        setNewWarningText("");
                        showNotice("success", "Compliance warning issued.");
                      }}
                      className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      Issue Warning
                    </button>
                  </div>
                )}
                <div className="space-y-2">
                  {(user.profile?.warnings || []).map((w, idx) => (
                    <div
                      key={`${w}-${idx}`}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 dark:text-amber-200"
                    >
                      <span>{w}</span>
                      {onRemoveWarning && (
                        <button
                          type="button"
                          onClick={async () => {
                            await onRemoveWarning(idx);
                            showNotice("success", "Warning removed.");
                          }}
                          className="text-rose-500 hover:text-rose-400 font-bold uppercase text-[10px] cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  ))}
                  {(user.profile?.warnings || []).length === 0 && (
                    <p className="text-xs text-slate-500">No active compliance warnings on this profile.</p>
                  )}
                </div>
              </div>

              {/* Permanent Delete */}
              {onDeleteUser && user.email.toLowerCase() !== "info@lawrenceconsultantsorg.org" && (
                <div className="p-4 rounded-xl bg-rose-500/5 border border-rose-500/30 space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                    <Trash2 className="w-4 h-4" /> Permanent Account Deletion
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Type <span className="font-mono font-bold text-rose-600">DELETE</span> below to permanently remove this user and all associated accounts from the platform.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={deleteConfirmText}
                      onChange={(e) => setDeleteConfirmText(e.target.value)}
                      placeholder="Type DELETE to confirm"
                      className="bg-white dark:bg-slate-950 border border-rose-500/30 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      disabled={deleteConfirmText.trim() !== "DELETE" || actionBusy === "delete"}
                      onClick={async () => {
                        setActionBusy("delete");
                        await onDeleteUser();
                        setActionBusy(null);
                      }}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      {actionBusy === "delete" ? "Deleting..." : "Permanently Delete User"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D131F] flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] font-mono text-slate-500">
            Changes sync immediately across Server, Firestore & Active Sessions.
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={onSave}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold tracking-wider uppercase rounded-xl shadow-sm cursor-pointer"
            >
              {isSaving ? "Saving..." : "Save All Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
