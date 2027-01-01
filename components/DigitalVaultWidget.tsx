import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Lock, Unlock, ChevronRight } from 'lucide-react';
import { Account, CryptoAsset, NotificationType } from '../types';
import { useCurrency } from '../contexts/CurrencyContext';
import { AnimatedCounter } from './AnimatedCounter';

interface DigitalVaultWidgetProps {
  accounts: Account[];
  cryptoAssets?: CryptoAsset[];
  btcBalance?: number;
  totalNetWorth: number;
  addNotification?: (type: NotificationType, title: string, message: string) => void;
}

type VaultView = 'balances' | 'controls';

const VAULT_LOCK_STORAGE_KEY = 'fpb_digital_vault_sealed_v1';
const VAULT_AUTOSAVE_STORAGE_KEY = 'fpb_digital_vault_autosweep_v1';

interface VaultRow {
  id: string;
  label: string;
  meta: string;
  valueUsd: number;
  subRight: string;
  subRightTone: 'neutral' | 'positive' | 'negative';
  barColor: string;
  onClick?: () => void;
}

export const DigitalVaultWidget: React.FC<DigitalVaultWidgetProps> = ({
  accounts,
  cryptoAssets = [],
  btcBalance = 0,
  totalNetWorth,
  addNotification,
}) => {
  const navigate = useNavigate();
  const { formatCurrency } = useCurrency();

  const [activeView, setActiveView] = useState<VaultView>('balances');
  const [isLocked, setIsLocked] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(VAULT_LOCK_STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [autoSaveEnabled, setAutoSaveEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(VAULT_AUTOSAVE_STORAGE_KEY);
      return saved === null ? false : saved === 'true';
    } catch {
      return false;
    }
  });

  const vaultData = useMemo(() => {
    const reserveAccounts = accounts.filter((acc) => {
      const typeLabel = String(acc.type || '').toLowerCase();
      const nickname = String(acc.nickname || '').toLowerCase();
      return (
        typeLabel.includes('saving') ||
        typeLabel.includes('reserve') ||
        typeLabel.includes('vault') ||
        nickname.includes('vault') ||
        nickname.includes('reserve') ||
        nickname.includes('savings')
      );
    });

    const reserveBalanceUsd = reserveAccounts.reduce(
      (sum, acc) => sum + Math.max(0, Number(acc.balance) || 0),
      0
    );

    const btcAsset = cryptoAssets.find(
      (asset) => asset.id === 'btc' || String(asset.symbol || '').toUpperCase() === 'BTC'
    );
    const btcPrice = Number(btcAsset?.price || 0);
    const btcChange24h = Number(btcAsset?.change24h ?? 0);
    const realBtcUnits = Number.isFinite(Number(btcBalance)) && Number(btcBalance) > 0 ? Number(btcBalance) : 0;
    const btcValueUsd = realBtcUnits > 0 && btcPrice > 0 ? realBtcUnits * btcPrice : 0;

    const totalVaultUsd = Number((reserveBalanceUsd + btcValueUsd).toFixed(2));
    const shareDenom = totalVaultUsd > 0 ? totalVaultUsd : 1;

    const primaryReserveAcc = reserveAccounts[0];
    const reserveAcctSuffix = primaryReserveAcc?.accountNumber
      ? String(primaryReserveAcc.accountNumber).slice(-4)
      : '';

    const rows: VaultRow[] = [];

    if (reserveAccounts.length > 0 || reserveBalanceUsd > 0) {
      const pct = totalVaultUsd > 0 ? Math.round((reserveBalanceUsd / shareDenom) * 100) : 0;
      rows.push({
        id: 'savings-reserve',
        label: primaryReserveAcc?.nickname || 'High-Yield Savings',
        meta: reserveAccounts.length > 1
          ? `${reserveAccounts.length} reserve accounts · 4.85% APY`
          : `${reserveAcctSuffix ? `•••• ${reserveAcctSuffix} · ` : ''}4.85% APY`,
        valueUsd: reserveBalanceUsd,
        subRight: totalVaultUsd > 0 ? `${pct}% of vault` : 'FDIC insured',
        subRightTone: 'neutral',
        barColor: 'bg-slate-900 dark:bg-slate-100',
        onClick: () => navigate('/accounts'),
      });
    }

    if (realBtcUnits > 0 || btcPrice > 0) {
      rows.push({
        id: 'btc-custody',
        label: 'Bitcoin',
        meta: realBtcUnits > 0
          ? `${realBtcUnits.toFixed(4)} BTC · Spot ${formatCurrency(btcPrice)}`
          : `No holdings · ${formatCurrency(btcPrice)}`,
        valueUsd: btcValueUsd,
        subRight: realBtcUnits > 0
          ? `${btcChange24h >= 0 ? '+' : ''}${btcChange24h.toFixed(2)}% today`
          : '0.0000 BTC',
        subRightTone: realBtcUnits > 0
          ? (btcChange24h >= 0 ? 'positive' : 'negative')
          : 'neutral',
        barColor: 'bg-emerald-600 dark:bg-emerald-500',
        onClick: () => navigate('/crypto'),
      });
    }

    const netWorthSharePct =
      totalNetWorth > 0 && totalVaultUsd > 0
        ? Math.min(100, Math.round((totalVaultUsd / totalNetWorth) * 100))
        : 0;

    return {
      totalVaultUsd,
      reserveBalanceUsd,
      btcValueUsd,
      netWorthSharePct,
      rows,
    };
  }, [accounts, btcBalance, cryptoAssets, formatCurrency, navigate, totalNetWorth]);

  const handleToggleLock = () => {
    const next = !isLocked;
    setIsLocked(next);
    try {
      localStorage.setItem(VAULT_LOCK_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage errors
    }
    addNotification?.(
      NotificationType.SECURITY,
      next ? 'Vault Transfers Locked' : 'Vault Transfers Unlocked',
      next
        ? 'Outbound vault transfers now require your confirmation.'
        : 'Vault balances are available for authorized transfers.'
    );
  };

  const handleToggleAutoSave = () => {
    const next = !autoSaveEnabled;
    setAutoSaveEnabled(next);
    try {
      localStorage.setItem(VAULT_AUTOSAVE_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage errors
    }
    addNotification?.(
      NotificationType.ACCOUNT,
      next ? 'Auto-Save Enabled' : 'Auto-Save Paused',
      next
        ? '10% of eligible direct deposits will be set aside in your vault.'
        : 'Automatic vault transfers have been paused.'
    );
  };

  return (
    <div
      id="digital-vault-widget"
      className="bank-widget-card flex flex-col h-full justify-between p-6 rounded-3xl bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-sans"
    >
      {/* Top Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-white leading-snug">
            Digital Vault
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            Protected reserves and digital assets
          </p>
        </div>

        {/* Minimal Underline View Switch */}
        <div
          role="tablist"
          aria-label="Digital Vault views"
          className="flex items-center gap-4 shrink-0 border-b border-transparent"
        >
          {(['balances', 'controls'] as VaultView[]).map((tab) => {
            const active = activeView === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveView(tab)}
                className={`pb-1 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 capitalize border-b ${
                  active
                    ? 'border-slate-900 dark:border-white text-slate-900 dark:text-white'
                    : 'border-transparent text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary Balance Display */}
      <div className="mt-5">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Total Balance
              {vaultData.netWorthSharePct > 0 && (
                <span> · {vaultData.netWorthSharePct}% of net worth</span>
              )}
            </p>
            <p className="mt-1 text-[28px] font-semibold tracking-tight text-slate-950 dark:text-white leading-none tabular-nums">
              <AnimatedCounter
                value={vaultData.totalVaultUsd}
                formatCurrency={formatCurrency}
                highlightOnUpdate={false}
              />
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleLock}
            aria-pressed={isLocked}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 py-1"
          >
            {isLocked ? (
              <Lock className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
            ) : (
              <Unlock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            )}
            <span>{isLocked ? 'Locked' : 'Unlocked'}</span>
          </button>
        </div>

        {/* Hairline Proportional Bar — strictly accurate, zero fake minimums */}
        {vaultData.totalVaultUsd > 0 && (
          <div
            className="mt-4 h-[3px] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex"
            aria-hidden="true"
          >
            {vaultData.reserveBalanceUsd > 0 && (
              <div
                style={{ width: `${(vaultData.reserveBalanceUsd / vaultData.totalVaultUsd) * 100}%` }}
                className="h-full bg-slate-900 dark:bg-slate-100 transition-all duration-300"
              />
            )}
            {vaultData.btcValueUsd > 0 && (
              <div
                style={{ width: `${(vaultData.btcValueUsd / vaultData.totalVaultUsd) * 100}%` }}
                className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300"
              />
            )}
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="my-4 flex-1 flex flex-col justify-center">
        {activeView === 'balances' ? (
          vaultData.rows.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {vaultData.rows.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={row.onClick}
                  className="w-full py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-4 text-left group cursor-pointer transition-colors duration-150"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-slate-900 dark:text-slate-100 group-hover:text-slate-950 dark:group-hover:text-white truncate">
                      {row.label}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 tabular-nums">
                      {row.meta}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-[13px] font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatCurrency(row.valueUsd)}
                    </p>
                    <p
                      className={`text-xs tabular-nums mt-0.5 ${
                        row.subRightTone === 'positive'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : row.subRightTone === 'negative'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {row.subRight}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="py-4 text-left">
              <p className="text-[13px] text-slate-600 dark:text-slate-300">
                No funds are currently held in your vault.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Transfer savings or digital assets here for extra protection.
              </p>
            </div>
          )
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            <div className="py-3 first:pt-1 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-slate-900 dark:text-slate-100">
                  Transfer Lock
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  Prevent outbound vault withdrawals
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isLocked}
                aria-label="Toggle transfer lock"
                onClick={handleToggleLock}
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                  isLocked
                    ? 'bg-slate-900 dark:bg-white'
                    : 'bg-slate-200 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white dark:bg-slate-950 transition-transform duration-200 ${
                    isLocked ? 'translate-x-[18px]' : 'translate-x-[3px]'
                  }`}
                />
              </button>
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-slate-900 dark:text-slate-100">
                  Auto-Save (10%)
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  Set aside a portion of direct deposits
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoSaveEnabled}
                aria-label="Toggle auto-save"
                onClick={handleToggleAutoSave}
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                  autoSaveEnabled
                    ? 'bg-emerald-600 dark:bg-emerald-500'
                    : 'bg-slate-200 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform duration-200 ${
                    autoSaveEnabled ? 'translate-x-[18px]' : 'translate-x-[3px]'
                  }`}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={() => navigate('/multisig')}
              className="w-full py-3 last:pb-1 flex items-center justify-between gap-4 text-left group cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-slate-900 dark:text-slate-100">
                  Co-Signer Approvals
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  Manage multi-signature security rules
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 shrink-0 transition-colors" />
            </button>
          </div>
        )}
      </div>

      {/* Quiet Single-Line Footer */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
        <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
          {isLocked ? 'Withdrawals require unlock' : 'Available for transfer'}
        </span>
        <button
          type="button"
          onClick={() => navigate('/crypto')}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-900 dark:text-white hover:text-slate-600 dark:hover:text-slate-300 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Manage Vault</span>
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>
    </div>
  );
};
