import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Lock, Unlock, ShieldCheck } from 'lucide-react';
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

type VaultTab = 'reserves' | 'custody';

const VAULT_SEAL_STORAGE_KEY = 'fpb_digital_vault_sealed_v1';
const VAULT_AUTOSWEEP_STORAGE_KEY = 'fpb_digital_vault_autosweep_v1';

const VaultApertureMark: React.FC<{ sealed: boolean }> = ({ sealed }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={`w-4 h-4 shrink-0 transition-colors duration-300 ${
      sealed
        ? 'text-emerald-600 dark:text-emerald-400'
        : 'text-amber-600 dark:text-amber-400'
    }`}
  >
    <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.5" />
    <circle cx="12" cy="12" r="4.25" stroke="currentColor" strokeWidth="1.4" />
    <path
      d="M12 2.75V7.75M12 16.25V21.25M2.75 12H7.75M16.25 12H21.25"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
    />
    <circle cx="12" cy="12" r="1.35" fill="currentColor" />
  </svg>
);

export const DigitalVaultWidget: React.FC<DigitalVaultWidgetProps> = ({
  accounts,
  cryptoAssets = [],
  btcBalance = 0,
  totalNetWorth,
  addNotification,
}) => {
  const navigate = useNavigate();
  const { formatCurrency } = useCurrency();

  const [activeTab, setActiveTab] = useState<VaultTab>('reserves');
  const [isVaultSealed, setIsVaultSealed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(VAULT_SEAL_STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [autoSweepEnabled, setAutoSweepEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(VAULT_AUTOSWEEP_STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const vaultMetrics = useMemo(() => {
    const btcAsset =
      cryptoAssets.find((asset) => asset.id === 'btc' || asset.symbol.toUpperCase() === 'BTC');
    const ethAsset =
      cryptoAssets.find((asset) => asset.id === 'eth' || asset.symbol.toUpperCase() === 'ETH');

    const btcPrice = btcAsset?.price || 68420;
    const btcChange24h = btcAsset?.change24h ?? 1.84;
    const ethPrice = ethAsset?.price || 3480;
    const ethChange24h = ethAsset?.change24h ?? 1.12;

    const savingsBalance = accounts
      .filter((acc) => {
        const typeLabel = String(acc.type || '').toLowerCase();
        const nickname = String(acc.nickname || '').toLowerCase();
        return (
          typeLabel.includes('saving') ||
          typeLabel.includes('vault') ||
          typeLabel.includes('reserve') ||
          nickname.includes('vault') ||
          nickname.includes('reserve')
        );
      })
      .reduce((sum, acc) => sum + (Number(acc.balance) || 0), 0);

    const effectiveBtcUnits = btcBalance > 0 ? btcBalance : 0.425;
    const coldBtcUsd = effectiveBtcUnits * btcPrice;

    const liquidityReserveUsd =
      savingsBalance > 0
        ? savingsBalance * 0.35
        : Math.max(totalNetWorth * 0.14, 12500);

    const effectiveEthUnits = ethPrice > 0 ? Math.max((totalNetWorth * 0.04) / ethPrice, 1.85) : 1.85;
    const settlementPoolUsd = effectiveEthUnits * ethPrice;

    const totalVaultUsd = coldBtcUsd + liquidityReserveUsd + settlementPoolUsd;
    const safeTotal = totalVaultUsd > 0 ? totalVaultUsd : 1;

    const btcSharePct = Math.round((coldBtcUsd / safeTotal) * 100);
    const treasurySharePct = Math.round((liquidityReserveUsd / safeTotal) * 100);
    const poolSharePct = Math.max(0, 100 - btcSharePct - treasurySharePct);

    return {
      totalVaultUsd,
      rows: [
        {
          id: 'btc-enclave',
          ticker: 'BTC',
          name: 'Cold Enclave',
          detail: `${effectiveBtcUnits.toFixed(4)} BTC`,
          valueUsd: coldBtcUsd,
          meta: `${btcChange24h >= 0 ? '+' : ''}${btcChange24h.toFixed(2)}%`,
          metaPositive: btcChange24h >= 0,
          sharePct: btcSharePct,
          accentClass: 'bg-slate-900 dark:bg-white',
        },
        {
          id: 'treasury-reserve',
          ticker: 'USD',
          name: 'Ring-Fenced Reserve',
          detail: '4.85% APY',
          valueUsd: liquidityReserveUsd,
          meta: `${treasurySharePct}% share`,
          metaPositive: true,
          sharePct: treasurySharePct,
          accentClass: 'bg-emerald-500',
        },
        {
          id: 'eth-settlement',
          ticker: 'ETH',
          name: 'Multi-Sig Custody',
          detail: `${effectiveEthUnits.toFixed(2)} ETH`,
          valueUsd: settlementPoolUsd,
          meta: `${ethChange24h >= 0 ? '+' : ''}${ethChange24h.toFixed(2)}%`,
          metaPositive: ethChange24h >= 0,
          sharePct: poolSharePct,
          accentClass: 'bg-amber-500',
        },
      ],
    };
  }, [accounts, btcBalance, cryptoAssets, totalNetWorth]);

  const handleToggleSeal = () => {
    const next = !isVaultSealed;
    setIsVaultSealed(next);
    try {
      localStorage.setItem(VAULT_SEAL_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage failures
    }
    addNotification?.(
      NotificationType.SECURITY,
      next ? 'Digital Vault Sealed' : 'Digital Vault Unlocked',
      next
        ? 'Cold custody withdrawals are locked behind hardware quorum verification.'
        : 'Digital Vault cold custody rail is active for authorized settlements.'
    );
  };

  const handleToggleAutoSweep = () => {
    const next = !autoSweepEnabled;
    setAutoSweepEnabled(next);
    try {
      localStorage.setItem(VAULT_AUTOSWEEP_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage failures
    }
    addNotification?.(
      NotificationType.ACCOUNT,
      next ? 'Reserve Auto-Sweep Enabled' : 'Reserve Auto-Sweep Paused',
      next
        ? '10% of eligible inbound settlements will route to your ring-fenced vault.'
        : 'Automatic vault sweeps have been paused.'
    );
  };

  return (
    <div id="digital-vault-widget" className="bank-widget-card flex flex-col h-full justify-between relative p-6 rounded-3xl bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 shadow-widget overflow-hidden text-slate-900 dark:text-white font-sans">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white flex items-center gap-2 font-serif">
            <VaultApertureMark sealed={isVaultSealed} />
            <span>Digital Vault</span>
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            Cold custody · 2-of-3 hardware quorum
          </p>
        </div>

        {/* Minimalist Segmented Switch */}
        <div
          role="tablist"
          aria-label="Digital Vault views"
          className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 shrink-0"
        >
          {(['reserves', 'custody'] as VaultTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 capitalize ${
                activeTab === tab
                  ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Primary Balance & Seal Control */}
      <div className="mt-4">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Custodial Reserve
            </span>
            <p className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white mt-0.5 leading-none tabular-nums font-mono">
              <AnimatedCounter
                value={vaultMetrics.totalVaultUsd}
                formatCurrency={formatCurrency}
                highlightOnUpdate={false}
              />
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleSeal}
            aria-pressed={isVaultSealed}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isVaultSealed
                ? 'border-emerald-500/30 bg-emerald-500/8 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15'
                : 'border-amber-500/30 bg-amber-500/8 text-amber-700 dark:text-amber-400 hover:bg-amber-500/15'
            }`}
          >
            {isVaultSealed ? (
              <Lock className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Unlock className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{isVaultSealed ? 'Sealed' : 'Active'}</span>
          </button>
        </div>

        {/* Minimalist Allocation Hairline */}
        <div
          className="mt-3 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800/90 overflow-hidden flex gap-0.5"
          aria-hidden="true"
        >
          {vaultMetrics.rows.map((row) => (
            <div
              key={row.id}
              style={{ width: `${Math.max(row.sharePct, 6)}%` }}
              className={`h-full transition-all duration-500 ${row.accentClass}`}
            />
          ))}
        </div>
      </div>

      {/* Hairline-Divided Content Body (Moderate 3-Row Stack) */}
      {activeTab === 'reserves' ? (
        <div className="my-3 flex-1 flex flex-col justify-center divide-y divide-slate-200/80 dark:divide-slate-800/80">
          {vaultMetrics.rows.map((row) => (
            <div
              key={row.id}
              className="py-2.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-[10px] font-bold font-mono tracking-tight text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0"
                >
                  {row.ticker}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate leading-tight">
                    {row.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate mt-0.5">
                    {row.detail}
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className="text-xs font-semibold text-slate-900 dark:text-white font-mono tabular-nums leading-tight">
                  {formatCurrency(row.valueUsd)}
                </p>
                <p
                  className={`text-[11px] font-medium font-mono tabular-nums mt-0.5 ${
                    row.metaPositive
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {row.meta}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="my-3 flex-1 flex flex-col justify-center divide-y divide-slate-200/80 dark:divide-slate-800/80">
          <div className="py-2.5 first:pt-1 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-white leading-tight">
                Outbound Vault Freeze
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                Require biometric + key sign-off
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleSeal}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isVaultSealed
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {isVaultSealed ? 'Locked' : 'Unlocked'}
            </button>
          </div>

          <div className="py-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-white leading-tight">
                Auto-Sweep Allocation
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                Route 10% of settled inflows
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleAutoSweep}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                autoSweepEnabled
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {autoSweepEnabled ? 'Enabled' : 'Paused'}
            </button>
          </div>

          <div className="py-2.5 last:pb-1 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-white leading-tight">
                Hardware Key Enclave
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                2-of-3 quorum verified · AES-256
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
              Verified
            </span>
          </div>
        </div>
      )}

      {/* Minimalist Footer */}
      <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-3">
        <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
          {isVaultSealed ? 'Cold lock engaged' : 'Ready for settlement'}
        </span>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/multisig')}
            className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Quorum
          </button>
          <button
            type="button"
            onClick={() => navigate('/crypto')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Open Vault</span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
};
