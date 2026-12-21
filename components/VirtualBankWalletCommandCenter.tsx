import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Lock, Unlock, RotateCw, Copy, Check } from 'lucide-react';
import { SovereignPhysicalCard, PhysicalCardTheme } from './SovereignPhysicalCard';
import { ApplePayBrandMark, GooglePayBrandMark } from './OfficialPaymentLogos';
import {
  VirtualBankWalletService,
  VirtualBankAccount,
  LinkedExternalBankCard,
  VirtualWalletActivity,
  BANK_CARD_ISSUER_PRESETS,
} from '../services/virtualBankWalletService';
import { Account, Transaction } from '../types';

interface VirtualBankWalletCommandCenterProps {
  userEmail?: string;
  userName?: string;
  mode?: 'dashboard' | 'wallet' | 'accounts' | 'support' | 'admin';
  onAccountsUpdated?: (accounts: Account[]) => void;
  onTransactionCreated?: (tx: Transaction) => void;
}

export const VirtualBankWalletCommandCenter: React.FC<VirtualBankWalletCommandCenterProps> = ({
  userEmail = 'info@lawrenceconsultantsorg.org',
  userName = 'Samuel Z. Russo',
  mode = 'dashboard',
  onAccountsUpdated,
  onTransactionCreated,
}) => {
  const [virtualAccounts, setVirtualAccounts] = useState<VirtualBankAccount[]>(() =>
    VirtualBankWalletService.getVirtualAccounts(userEmail)
  );
  const [linkedCards, setLinkedCards] = useState<LinkedExternalBankCard[]>(() =>
    VirtualBankWalletService.getLinkedExternalCards(userEmail)
  );
  const [activities, setActivities] = useState<VirtualWalletActivity[]>(() =>
    VirtualBankWalletService.getActivities()
  );

  const [selectedAccountId, setSelectedAccountId] = useState<string>(
    () => VirtualBankWalletService.getVirtualAccounts(userEmail)[0]?.id || ''
  );
  const [activeTab, setActiveTab] = useState<
    'overview' | 'apply_account' | 'link_external_card' | 'instant_bridge' | 'inbound_rails' | 'activity_ledger'
  >('overview');

  const prefersReducedMotion = useReducedMotion();
  const [showSensitiveDetails, setShowSensitiveDetails] = useState(false);
  const [isVirtualCardFlipped, setIsVirtualCardFlipped] = useState(false);
  const prevVirtualFreezeRef = useRef<{ id: string; frozen: boolean }>({ id: '', frozen: false });
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'info' | 'error';
    message: string;
  } | null>(null);

  // Inbound Real-Time Deposit (ACH / Fedwire / RTP) State
  const [inboundAmount, setInboundAmount] = useState('25000');
  const [inboundSender, setInboundSender] = useState('Apex Global Partners / Treasury Wire');
  const [inboundSenderBank, setInboundSenderBank] = useState('JPMorgan Chase Institutional Clearing');
  const [inboundRail, setInboundRail] = useState<
    'Fedwire Funds Service' | 'The Clearing House RTP' | 'Same-Day ACH' | 'FedNow Instant' | 'Swift GPI'
  >('Fedwire Funds Service');
  const [inboundNote, setInboundNote] = useState('Executive Retainer Settlement & Direct Liquidity Credit');
  const [isInboundSettling, setIsInboundSettling] = useState(false);
  const [inboundSettlementStep, setInboundSettlementStep] = useState(0);

  // Apple Pay / Google Pay Simulation Modal
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [walletProvider, setWalletProvider] = useState<'apple' | 'google'>('apple');
  const [isProvisioningWallet, setIsProvisioningWallet] = useState(false);
  const [walletProvisioned, setWalletProvisioned] = useState(false);

  // Auto-Sweep Yield Rule State (5.35% APY Treasury Vault)
  const [autoSweepEnabled, setAutoSweepEnabled] = useState(() => {
    try {
      return localStorage.getItem('fpb_auto_sweep_enabled') === 'true';
    } catch {
      return true;
    }
  });

  // Create / Apply for Virtual Account Form State
  const [newAccName, setNewAccName] = useState('Sovereign Multi-Currency Treasury');
  const [newAccType, setNewAccType] = useState<VirtualBankAccount['accountType']>('CHECKING');
  const [newAccCurrency, setNewAccCurrency] = useState<VirtualBankAccount['currency']>('USD');
  const [newAccDeposit, setNewAccDeposit] = useState('25000');
  const [newAccFundingCardId, setNewAccFundingCardId] = useState<string>('');
  const [newAccNetwork, setNewAccNetwork] = useState<'Visa Infinite' | 'Mastercard World Elite'>('Visa Infinite');
  const [newAccTheme, setNewAccTheme] = useState<'obsidian' | 'emerald' | 'gold' | 'cobalt'>('obsidian');
  const [isProvisioningAccount, setIsProvisioningAccount] = useState(false);
  const [provisioningStep, setProvisioningStep] = useState(0);

  // Link External Other-Bank Card Form State
  const [selectedPresetIdx, setSelectedPresetIdx] = useState<number>(0);
  const [extBankName, setExtBankName] = useState(BANK_CARD_ISSUER_PRESETS[0].bankName);
  const [extCardholder, setExtCardholder] = useState(userName.toUpperCase());
  const [extCardNumber, setExtCardNumber] = useState('4147 2089 4412 8839');
  const [extExpiry, setExtExpiry] = useState('09/29');
  const [extCvv, setExtCvv] = useState('734');
  const [extCardType, setExtCardType] = useState<'DEBIT' | 'CREDIT' | 'PREPAID_TREASURY'>('DEBIT');
  const [extNetwork, setExtNetwork] = useState<'Visa' | 'Mastercard' | 'Amex' | 'Discover'>('Visa');
  const [extRealBalance, setExtRealBalance] = useState('48500');
  const [isVerifyingCard, setIsVerifyingCard] = useState(false);
  const [cardVerifyStep, setCardVerifyStep] = useState(0);

  // Instant Real-Time Transfer (Pull / Push) State
  const [bridgeDirection, setBridgeDirection] = useState<'PULL_FROM_EXTERNAL_CARD' | 'PUSH_TO_EXTERNAL_CARD'>(
    'PULL_FROM_EXTERNAL_CARD'
  );
  const [bridgeCardId, setBridgeCardId] = useState<string>('');
  const [bridgeAmount, setBridgeAmount] = useState<string>('5000');
  const [bridgeMemo, setBridgeMemo] = useState<string>('Instant Visa Direct OCT / FedNow Liquidity Settlement');
  const [isExecutingBridge, setIsExecutingBridge] = useState(false);

  // Admin / Support Quick Override State
  const [overrideTargetType, setOverrideTargetType] = useState<'VIRTUAL_ACCOUNT' | 'EXTERNAL_CARD'>('VIRTUAL_ACCOUNT');
  const [overrideTargetId, setOverrideTargetId] = useState<string>('');
  const [overrideBalance, setOverrideBalance] = useState<string>('');
  const [overrideNote, setOverrideNote] = useState<string>('Executive Concierge Real-Time Ledger Sync');

  useEffect(() => {
    const syncAll = () => {
      const latestAccs = VirtualBankWalletService.getVirtualAccounts(userEmail);
      const latestCards = VirtualBankWalletService.getLinkedExternalCards(userEmail);
      const latestActs = VirtualBankWalletService.getActivities();
      setVirtualAccounts(latestAccs);
      setLinkedCards(latestCards);
      setActivities(latestActs);

      if (latestAccs.length > 0 && !latestAccs.some(a => a.id === selectedAccountId)) {
        setSelectedAccountId(latestAccs[0].id);
      }
      if (latestCards.length > 0 && !bridgeCardId) {
        setBridgeCardId(latestCards[0].id);
      }
    };

    syncAll();
    window.addEventListener('virtual-wallet-updated', syncAll);
    window.addEventListener('external-accounts-updated', syncAll);
    return () => {
      window.removeEventListener('virtual-wallet-updated', syncAll);
      window.removeEventListener('external-accounts-updated', syncAll);
    };
  }, [userEmail, selectedAccountId, bridgeCardId]);

  const activeVirtualAccount = useMemo(
    () => virtualAccounts.find(a => a.id === selectedAccountId) || virtualAccounts[0],
    [virtualAccounts, selectedAccountId]
  );

  const totalVirtualBalance = useMemo(
    () => virtualAccounts.reduce((sum, a) => sum + (Number(a.balance) || 0), 0),
    [virtualAccounts]
  );

  const totalLinkedCardBalance = useMemo(
    () => linkedCards.reduce((sum, c) => sum + (Number(c.realBalance) || 0), 0),
    [linkedCards]
  );

  const combinedLiquidity = totalVirtualBalance + totalLinkedCardBalance;

  const showToast = (type: 'success' | 'info' | 'error', message: string) => {
    setStatusBanner({ type, message });
    setTimeout(() => {
      setStatusBanner(prev => (prev?.message === message ? null : prev));
    }, 6000);
  };

  const handleCopy = (label: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handlePresetSelect = (index: number) => {
    setSelectedPresetIdx(index);
    const preset = BANK_CARD_ISSUER_PRESETS[index];
    if (preset) {
      setExtBankName(preset.bankName);
      setExtNetwork(preset.defaultNetwork);
      const randMid = `${Math.floor(10 + Math.random() * 89)} ${Math.floor(1000 + Math.random() * 8999)}`;
      const randLast4 = `${Math.floor(1000 + Math.random() * 8999)}`;
      setExtCardNumber(`${preset.binPrefix.slice(0, 4)} ${preset.binPrefix.slice(4, 6)}${randMid} ${randLast4}`);
    }
  };

  const handleCreateVirtualAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isProvisioningAccount) return;
    setIsProvisioningAccount(true);
    setProvisioningStep(1);

    try {
      await new Promise(r => setTimeout(r, 450));
      setProvisioningStep(2);
      await new Promise(r => setTimeout(r, 450));
      setProvisioningStep(3);
      await new Promise(r => setTimeout(r, 400));

      const result = await VirtualBankWalletService.createVirtualBankAccount({
        userEmail,
        userName,
        accountName: newAccName,
        accountType: newAccType,
        currency: newAccCurrency,
        initialDepositAmount: Number(newAccDeposit) || 0,
        fundingSourceCardId: newAccFundingCardId || undefined,
        cardNetwork: newAccNetwork,
        colorTheme: newAccTheme,
      });

      setSelectedAccountId(result.account.id);
      if (onAccountsUpdated) {
        onAccountsUpdated(result.updatedCoreAccounts);
      }
      showToast(
        'success',
        `Provisioned ${result.account.accountName} (#${result.account.accountNumber}) + Virtual Card •••• ${result.account.virtualCard.lastFour} with $${result.account.balance.toLocaleString()} live balance!`
      );
      setActiveTab('overview');
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to provision virtual bank account.');
    } finally {
      setIsProvisioningAccount(false);
      setProvisioningStep(0);
    }
  };

  const handleLinkExternalCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isVerifyingCard) return;
    setIsVerifyingCard(true);
    setCardVerifyStep(1);

    try {
      await new Promise(r => setTimeout(r, 450));
      setCardVerifyStep(2);
      await new Promise(r => setTimeout(r, 450));
      setCardVerifyStep(3);
      await new Promise(r => setTimeout(r, 400));

      const newCard = await VirtualBankWalletService.linkExternalBankCard({
        userEmail,
        bankName: extBankName,
        cardholderName: extCardholder,
        cardNumber: extCardNumber,
        expiryDate: extExpiry,
        cvv: extCvv,
        cardType: extCardType,
        network: extNetwork,
        realBalance: Number(extRealBalance) || 0,
        currency: 'USD',
        syncIntoCoreAccounts: true,
      });

      setBridgeCardId(newCard.id);
      showToast(
        'success',
        `Linked ${newCard.bankName} (${newCard.network} •••• ${newCard.lastFour}) with verified live balance of $${newCard.realBalance.toLocaleString()} via ${newCard.verificationProtocol}!`
      );
      setActiveTab('overview');
    } catch (err: any) {
      showToast('error', err?.message || 'Unable to verify external bank card.');
    } finally {
      setIsVerifyingCard(false);
      setCardVerifyStep(0);
    }
  };

  const handleExecuteBridgeTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isExecutingBridge || !activeVirtualAccount) return;
    const targetCardId = bridgeCardId || linkedCards[0]?.id;
    if (!targetCardId) {
      showToast('error', 'Please link or select an external bank card first.');
      return;
    }

    setIsExecutingBridge(true);
    try {
      await new Promise(r => setTimeout(r, 500));
      const res = await VirtualBankWalletService.executeInstantCardWalletTransfer({
        userEmail,
        virtualAccountId: activeVirtualAccount.id,
        externalCardId: targetCardId,
        amount: Number(bridgeAmount) || 0,
        direction: bridgeDirection,
        memo: bridgeMemo,
      });

      if (onAccountsUpdated) {
        onAccountsUpdated(res.updatedCoreAccounts);
      }
      if (onTransactionCreated) {
        onTransactionCreated(res.transaction);
      }

      showToast(
        'success',
        bridgeDirection === 'PULL_FROM_EXTERNAL_CARD'
          ? `Pulled $${Number(bridgeAmount).toLocaleString()} instantly from ${res.externalCard.bankName} (•••• ${res.externalCard.lastFour}) into ${res.virtualAccount.accountName}!`
          : `Pushed $${Number(bridgeAmount).toLocaleString()} instantly from ${res.virtualAccount.accountName} to ${res.externalCard.bankName} (•••• ${res.externalCard.lastFour})!`
      );
    } catch (err: any) {
      showToast('error', err?.message || 'Instant transfer failed.');
    } finally {
      setIsExecutingBridge(false);
    }
  };

  const handleQuickPullFromCard = async (card: LinkedExternalBankCard, amount: number) => {
    if (!activeVirtualAccount) return;
    try {
      const res = await VirtualBankWalletService.executeInstantCardWalletTransfer({
        userEmail,
        virtualAccountId: activeVirtualAccount.id,
        externalCardId: card.id,
        amount,
        direction: 'PULL_FROM_EXTERNAL_CARD',
        memo: `1-Click Instant Top-Up via ${card.verificationProtocol}`,
      });
      if (onAccountsUpdated) onAccountsUpdated(res.updatedCoreAccounts);
      if (onTransactionCreated) onTransactionCreated(res.transaction);
      showToast(
        'success',
        `+$${amount.toLocaleString()} pulled in real time from ${card.bankName} (•••• ${card.lastFour}) → ${res.virtualAccount.accountName}!`
      );
    } catch (err: any) {
      showToast('error', err?.message || 'Unable to execute instant pull.');
    }
  };

  const handleAdminOverrideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId =
      overrideTargetId ||
      (overrideTargetType === 'VIRTUAL_ACCOUNT' ? activeVirtualAccount?.id : linkedCards[0]?.id);
    if (!targetId) return;
    const numBal = Number(overrideBalance);
    if (isNaN(numBal) || numBal < 0) {
      showToast('error', 'Enter a valid non-negative balance.');
      return;
    }
    await VirtualBankWalletService.adminAdjustBalanceOrCard({
      targetType: overrideTargetType,
      targetId,
      newBalance: numBal,
      adminNote: overrideNote,
      userEmail,
    });
    showToast('success', `Real-time balance synchronized to $${numBal.toLocaleString()} across all portals.`);
    setOverrideBalance('');
  };

  const handleExecuteInboundDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVirtualAccount || isInboundSettling) return;
    const depositAmt = Math.max(0, Number(inboundAmount) || 0);
    if (depositAmt <= 0) {
      showToast('error', 'Please specify a deposit amount greater than zero.');
      return;
    }

    setIsInboundSettling(true);
    setInboundSettlementStep(1);

    try {
      await new Promise(r => setTimeout(r, 450));
      setInboundSettlementStep(2);
      await new Promise(r => setTimeout(r, 450));
      setInboundSettlementStep(3);

      const res = await VirtualBankWalletService.receiveRealTimeDeposit({
        userEmail,
        virtualAccountId: activeVirtualAccount.id,
        amount: depositAmt,
        senderName: inboundSender.trim() || 'Apex Institutional Liquidity',
        senderBank: inboundSenderBank.trim() || 'Direct Interbank Rail',
        paymentRail: inboundRail,
        referenceNote: inboundNote,
      });

      if (onAccountsUpdated) {
        onAccountsUpdated(res.updatedCoreAccounts);
      }
      if (onTransactionCreated) {
        onTransactionCreated(res.transaction);
      }

      showToast(
        'success',
        `Credited +$${depositAmt.toLocaleString()} in real time via ${inboundRail} into ${res.virtualAccount.accountName}!`
      );
      setActiveTab('overview');
    } catch (err: any) {
      showToast('error', err?.message || 'Inbound settlement failed.');
    } finally {
      setIsInboundSettling(false);
      setInboundSettlementStep(0);
    }
  };

  const handleStartWalletProvision = (provider: 'apple' | 'google') => {
    setWalletProvider(provider);
    setIsWalletModalOpen(true);
    setWalletProvisioned(false);
    setIsProvisioningWallet(false);
  };

  const handleConfirmWalletProvision = async () => {
    setIsProvisioningWallet(true);
    await new Promise(r => setTimeout(r, 900));
    setIsProvisioningWallet(false);
    setWalletProvisioned(true);
    if (activeVirtualAccount) {
      VirtualBankWalletService.updateVirtualCardControls(activeVirtualAccount.id, {
        applePayLinked: walletProvider === 'apple' ? true : activeVirtualAccount.virtualCard.applePayLinked,
        googlePayLinked: walletProvider === 'google' ? true : activeVirtualAccount.virtualCard.googlePayLinked,
      });
    }
    showToast(
      'success',
      `Virtual Card •••• ${activeVirtualAccount?.virtualCard.lastFour} successfully provisioned to ${
        walletProvider === 'apple' ? 'Apple Wallet' : 'Google Wallet'
      }!`
    );
  };

  const getCardThemeClasses = (theme: VirtualBankAccount['virtualCard']['colorTheme']) => {
    switch (theme) {
      case 'emerald':
        return 'from-emerald-950 via-teal-950 to-slate-950 border-emerald-500/40';
      case 'gold':
        return 'from-amber-950 via-yellow-950 to-stone-950 border-amber-400/50';
      case 'cobalt':
        return 'from-blue-950 via-indigo-950 to-slate-950 border-sky-400/40';
      default:
        return 'from-slate-900 via-zinc-950 to-black border-slate-700/70';
    }
  };

  return (
    <div className="bank-widget-card rounded-3xl bg-surface-card border border-stroke-DEFAULT shadow-widget overflow-hidden text-content-primary">
      {/* Top Sovereign Header Bar */}
      <div className="bank-widget-panel p-6 sm:p-8 bg-surface-panel border-b border-stroke-DEFAULT">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-content-muted mb-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                Live Virtual Account & Multi-Bank Card Rail
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-700 dark:text-amber-400">
                FedNow · Visa Direct OCT · Mastercard Send · 3DS 2.2
              </span>
              {(mode === 'admin' || mode === 'support') && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-bold text-amber-700 dark:text-amber-300">
                    {mode === 'admin' ? 'Executive Admin Control Mode' : 'Concierge Care Live Sync'}
                  </span>
                </>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Sovereign Virtual Bank Accounts & Real-Time External Card Wallet
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-3xl">
              Apply for instant IBAN/Routing virtual accounts, issue dynamic virtual cards, link external cards from any global bank with real-time live balance verification, and pull or push funds instantaneously across Dashboard, Wallet, Customer Care, and Admin.
            </p>
          </div>

          {/* Real-Time Combined Liquidity Telemetry */}
          <div className="grid grid-cols-3 gap-3 sm:gap-4 bg-[#18181b] border border-slate-800 rounded-2xl p-3.5 sm:p-4 shrink-0">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Virtual Accounts ({virtualAccounts.length})
              </p>
              <p className="text-base sm:text-xl font-black font-mono text-emerald-400 mt-0.5">
                ${totalVirtualBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <div className="border-l border-slate-800 pl-3 sm:pl-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                External Cards ({linkedCards.length})
              </p>
              <p className="text-base sm:text-xl font-black font-mono text-amber-400 mt-0.5">
                ${totalLinkedCardBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <div className="border-l border-slate-800 pl-3 sm:pl-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300/90">
                Total Unified Liquidity
              </p>
              <p className="text-base sm:text-xl font-black font-mono text-white mt-0.5">
                ${combinedLiquidity.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Pill Bar */}
        <div className="flex flex-wrap items-center gap-2 mt-6 pt-5 border-t border-slate-800/80">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === 'overview'
                ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                : 'bg-[#18181b] text-slate-300 hover:bg-slate-800 border border-slate-800'
            }`}
          >
            Virtual Accounts & Linked Cards ({virtualAccounts.length + linkedCards.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('apply_account')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === 'apply_account'
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/25'
                : 'bg-[#18181b] text-emerald-300 hover:bg-slate-800 border border-emerald-500/30'
            }`}
          >
            + Apply / Open Virtual Account
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('link_external_card')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === 'link_external_card'
                ? 'bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/25'
                : 'bg-slate-900 text-sky-300 hover:bg-slate-800 border border-sky-500/30'
            }`}
          >
            + Add Other Bank Card (Live Balance)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('instant_bridge')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === 'instant_bridge'
                ? 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/25'
                : 'bg-slate-900 text-amber-300 hover:bg-slate-800 border border-amber-500/30'
            }`}
          >
            ⇄ Instant Card ↔ Wallet Transfer
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('inbound_rails')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === 'inbound_rails'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 shadow-lg shadow-emerald-500/25'
                : 'bg-slate-900 text-emerald-300 hover:bg-slate-800 border border-emerald-500/40'
            }`}
          >
            ⚡ Inbound ACH / Fedwire / RTP
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('activity_ledger')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === 'activity_ledger'
                ? 'bg-white text-slate-950 shadow-lg'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
            }`}
          >
            Real-Time Rail Ledger ({activities.length})
          </button>
        </div>
      </div>

      {/* Status Toast Banner */}
      {statusBanner && (
        <div
          className={`px-6 py-3.5 text-xs sm:text-sm font-semibold flex items-center justify-between border-b ${
            statusBanner.type === 'success'
              ? 'bg-emerald-950/90 text-emerald-200 border-emerald-500/40'
              : statusBanner.type === 'error'
              ? 'bg-rose-950/90 text-rose-200 border-rose-500/40'
              : 'bg-indigo-950/90 text-indigo-200 border-indigo-500/40'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-current" />
            <span>{statusBanner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-xs uppercase tracking-wider opacity-75 hover:opacity-100 ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <div className="p-6 sm:p-8">
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Section 1: Virtual Bank Accounts & Interactive Virtual Cards */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Left Column: Account Selector & Banking Credentials (7 cols) */}
              <div className="xl:col-span-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    Active Virtual Bank Accounts
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSensitiveDetails(prev => !prev)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition"
                    >
                      {showSensitiveDetails ? 'Hide Full Numbers & CVV' : 'Reveal Full Account / PAN / CVV'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('apply_account')}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition"
                    >
                      + New Virtual Account
                    </button>
                  </div>
                </div>

                {/* Virtual Account Selector Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {virtualAccounts.map(acc => {
                    const isSelected = acc.id === activeVirtualAccount?.id;
                    return (
                      <div
                        key={acc.id}
                        onClick={() => setSelectedAccountId(acc.id)}
                        className={`cursor-pointer rounded-2xl p-4 border transition-all ${
                          isSelected
                            ? 'bg-slate-900 border-emerald-500/70 shadow-lg shadow-emerald-500/10'
                            : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            {acc.accountType.replace('_', ' ')} • {acc.apy}% APY
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                              acc.status === 'ACTIVE'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {acc.status}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-white truncate">{acc.accountName}</p>
                        <p className="text-2xl font-black font-mono text-white mt-1">
                          ${acc.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          <span className="text-xs font-normal text-slate-400 ml-1">{acc.currency}</span>
                        </p>
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mt-3 pt-2.5 border-t border-slate-800/80">
                          <span>Acct: {showSensitiveDetails ? acc.accountNumber : `•••• ${acc.accountNumber.slice(-4)}`}</span>
                          <span>Card: •••• {acc.virtualCard.lastFour}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Selected Virtual Account Full Banking Coordinates */}
                {activeVirtualAccount && (
                  <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs uppercase tracking-wider font-bold text-emerald-400">
                          Instant Direct Deposit, Wire & International IBAN Coordinates
                        </p>
                        <h4 className="text-base font-bold text-white mt-0.5">
                          {activeVirtualAccount.accountName}
                        </h4>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setBridgeDirection('PULL_FROM_EXTERNAL_CARD');
                            setActiveTab('instant_bridge');
                          }}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition"
                        >
                          + Instant Top-Up from Card
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setBridgeDirection('PUSH_TO_EXTERNAL_CARD');
                            setActiveTab('instant_bridge');
                          }}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition"
                        >
                          ↗ Push to External Card
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase text-slate-400">Account Number</span>
                          <button
                            type="button"
                            onClick={() => handleCopy('acct', activeVirtualAccount.accountNumber)}
                            className="text-[10px] font-bold text-emerald-400 hover:underline"
                          >
                            {copiedField === 'acct' ? 'Copied!' : 'Copy'}
                          </button>
                        </div>
                        <p className="text-xs sm:text-sm font-mono font-bold text-white mt-1">
                          {showSensitiveDetails
                            ? activeVirtualAccount.accountNumber
                            : `••••••${activeVirtualAccount.accountNumber.slice(-4)}`}
                        </p>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase text-slate-400">ABA Routing</span>
                          <button
                            type="button"
                            onClick={() => handleCopy('routing', activeVirtualAccount.routingNumber)}
                            className="text-[10px] font-bold text-emerald-400 hover:underline"
                          >
                            {copiedField === 'routing' ? 'Copied!' : 'Copy'}
                          </button>
                        </div>
                        <p className="text-xs sm:text-sm font-mono font-bold text-white mt-1">
                          {activeVirtualAccount.routingNumber}
                        </p>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase text-slate-400">SWIFT / BIC</span>
                          <button
                            type="button"
                            onClick={() => handleCopy('swift', activeVirtualAccount.swiftBic)}
                            className="text-[10px] font-bold text-emerald-400 hover:underline"
                          >
                            {copiedField === 'swift' ? 'Copied!' : 'Copy'}
                          </button>
                        </div>
                        <p className="text-xs sm:text-sm font-mono font-bold text-white mt-1">
                          {activeVirtualAccount.swiftBic}
                        </p>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase text-slate-400">Multi-Currency IBAN</span>
                          <button
                            type="button"
                            onClick={() => handleCopy('iban', activeVirtualAccount.iban)}
                            className="text-[10px] font-bold text-emerald-400 hover:underline"
                          >
                            {copiedField === 'iban' ? 'Copied!' : 'Copy'}
                          </button>
                        </div>
                        <p className="text-xs font-mono font-bold text-white mt-1 truncate" title={activeVirtualAccount.iban}>
                          {showSensitiveDetails
                            ? activeVirtualAccount.iban
                            : `${activeVirtualAccount.iban.slice(0, 6)}••••${activeVirtualAccount.iban.slice(-4)}`}
                        </p>
                      </div>
                    </div>

                    {/* Real-Time Official PDF Documents & Inbound Settlement Bar */}
                    <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            VirtualBankWalletService.generateVoidedCheckPdf(activeVirtualAccount, userName);
                            showToast('success', `Generated and downloaded official US Voided Check for Account #${activeVirtualAccount.accountNumber}`);
                          }}
                          className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>📄 Download Official Voided Check (PDF)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            VirtualBankWalletService.generateDirectDepositLetterPdf(activeVirtualAccount, userName);
                            showToast('success', `Generated and downloaded Direct Deposit Authorization Letter for Account #${activeVirtualAccount.accountNumber}`);
                          }}
                          className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>🏛️ Direct Deposit Letter (PDF)</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveTab('inbound_rails')}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 shadow-md transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>⚡ Inbound ACH / Fedwire / RTP</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Interactive Virtual Card & Real-Time Security Controls (5 cols) */}
              {activeVirtualAccount && (() => {
                const isVCardFrozen = Boolean(activeVirtualAccount.virtualCard.isFrozen);
                if (prevVirtualFreezeRef.current.id !== activeVirtualAccount.id) {
                  prevVirtualFreezeRef.current = { id: activeVirtualAccount.id, frozen: isVCardFrozen };
                  if (isVirtualCardFlipped !== isVCardFrozen) {
                    setIsVirtualCardFlipped(isVCardFrozen);
                  }
                } else if (prevVirtualFreezeRef.current.frozen !== isVCardFrozen) {
                  prevVirtualFreezeRef.current = { id: activeVirtualAccount.id, frozen: isVCardFrozen };
                  setIsVirtualCardFlipped(isVCardFrozen);
                }

                const handleToggleIssuedVirtualFreeze = () => {
                  const updated = VirtualBankWalletService.toggleVirtualCardFreeze(activeVirtualAccount.id);
                  if (updated) {
                    setIsVirtualCardFlipped(updated.virtualCard.isFrozen);
                    showToast(
                      'info',
                      updated.virtualCard.isFrozen
                        ? `Frozen Virtual Card •••• ${updated.virtualCard.lastFour}`
                        : `Unfroze Virtual Card •••• ${updated.virtualCard.lastFour}`
                    );
                  }
                };

                return (
                <div className="xl:col-span-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white">
                      Issued Virtual Commercial Card
                    </h3>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsVirtualCardFlipped((f) => !f)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        title="Flip Virtual Card"
                      >
                        <RotateCw className="w-3 h-3" />
                        <span>Flip</span>
                      </button>
                      <span className="text-xs font-mono text-emerald-400">
                        {activeVirtualAccount.virtualCard.network}
                      </span>
                    </div>
                  </div>

                  {/* Realistic Matte Obsidian Virtual Card with Smooth 3D Flip on Lock/Unlock */}
                  <div style={{ perspective: '1200px' }}>
                    <motion.div
                      data-keep-dark="true"
                      onClick={() => setIsVirtualCardFlipped((f) => !f)}
                      animate={{ rotateY: isVirtualCardFlipped ? 180 : 0 }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 170, damping: 24, mass: 0.9 }
                      }
                      style={{ transformStyle: 'preserve-3d' }}
                      className="relative w-full aspect-[1.586/1] max-w-[420px] mx-auto cursor-pointer select-none"
                    >
                      {(() => {
                        const vTheme: PhysicalCardTheme =
                          activeVirtualAccount.virtualCard.colorTheme === 'emerald'
                            ? 'emerald-matte'
                            : activeVirtualAccount.virtualCard.colorTheme === 'gold'
                              ? 'obsidian-gold'
                              : activeVirtualAccount.virtualCard.colorTheme === 'cobalt'
                                ? 'sapphire-matte'
                                : 'obsidian-matte';
                        const vPan = showSensitiveDetails
                          ? activeVirtualAccount.virtualCard.pan.replace(/\s+/g, '').replace(/(.{4})/g, '$1  ').trim()
                          : `••••  ••••  ••••  ${activeVirtualAccount.virtualCard.lastFour}`;
                        return (
                          <>
                            <div
                              className="absolute inset-0"
                              style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
                            >
                              <SovereignPhysicalCard
                                side="front"
                                currency={activeVirtualAccount.currency || 'USD'}
                                tierWordmark="commercial"
                                cardTypeLabel="VIRTUAL CARD"
                                cardholderName={activeVirtualAccount.userName.toUpperCase()}
                                cardNumberFormatted={vPan}
                                issueDate="01/26"
                                expiryDate={activeVirtualAccount.virtualCard.expiry}
                                lastFour={activeVirtualAccount.virtualCard.lastFour}
                                network={activeVirtualAccount.virtualCard.network}
                                isFrozen={isVCardFrozen}
                                theme={vTheme}
                                numberActionSlot={
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleCopy('pan', activeVirtualAccount.virtualCard.pan.replace(/\s/g, ''));
                                    }}
                                    className="p-1 rounded-md bg-white/10 hover:bg-white/20 text-white/80 hover:text-white cursor-pointer"
                                    title="Copy PAN"
                                  >
                                    {copiedField === 'pan' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                  </button>
                                }
                              />
                            </div>

                            <div
                              className="absolute inset-0"
                              style={{
                                transform: 'rotateY(180deg)',
                                backfaceVisibility: 'hidden',
                                WebkitBackfaceVisibility: 'hidden',
                              }}
                            >
                              <SovereignPhysicalCard
                                side="back"
                                currency={activeVirtualAccount.currency || 'USD'}
                                cardholderName={activeVirtualAccount.userName.toUpperCase()}
                                cardNumberFormatted={vPan}
                                cvc={activeVirtualAccount.virtualCard.cvv}
                                showCvc={showSensitiveDetails}
                                lastFour={activeVirtualAccount.virtualCard.lastFour}
                                network={activeVirtualAccount.virtualCard.network}
                                isFrozen={isVCardFrozen}
                                theme={vTheme}
                                onToggleFreeze={(e) => {
                                  e.stopPropagation();
                                  handleToggleIssuedVirtualFreeze();
                                }}
                              />
                            </div>
                          </>
                        );
                      })()}
                    </motion.div>
                  </div>

                  {/* Instant Virtual Card Controls */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={handleToggleIssuedVirtualFreeze}
                      className={`p-3 rounded-xl text-xs font-bold border transition flex flex-col items-start gap-1 cursor-pointer ${
                        isVCardFrozen
                          ? 'bg-rose-950/60 border-rose-500/50 text-rose-200'
                          : 'bg-slate-900 border-slate-800 hover:border-slate-700 text-white'
                      }`}
                    >
                      <span className="text-[10px] uppercase text-slate-400">Card Lock</span>
                      <span>{isVCardFrozen ? 'Unfreeze Card' : 'Freeze Instantly'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const updated = VirtualBankWalletService.rotateVirtualCardCvv(activeVirtualAccount.id);
                        if (updated) {
                          setShowSensitiveDetails(true);
                          showToast(
                            'success',
                            `Dynamic CVV rotated to ${updated.virtualCard.cvv} for Virtual Card •••• ${updated.virtualCard.lastFour}`
                          );
                        }
                      }}
                      className="p-3 rounded-xl text-xs font-bold bg-slate-900 border border-slate-800 hover:border-emerald-500/40 text-white transition flex flex-col items-start gap-1"
                    >
                      <span className="text-[10px] uppercase text-slate-400">3DS Enclave</span>
                      <span className="text-emerald-300">Rotate Dynamic CVV</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const updated = VirtualBankWalletService.updateVirtualCardControls(activeVirtualAccount.id, {
                          internationalSpendEnabled: !activeVirtualAccount.virtualCard.internationalSpendEnabled,
                        });
                        if (updated) {
                          showToast(
                            'info',
                            `Global Cross-Border Spend ${
                              updated.virtualCard.internationalSpendEnabled ? 'Enabled' : 'Restricted'
                            }`
                          );
                        }
                      }}
                      className="p-3 rounded-xl text-xs font-bold bg-slate-900 border border-slate-800 hover:border-indigo-500/40 text-white transition flex flex-col items-start gap-1 col-span-2 sm:col-span-1"
                    >
                      <span className="text-[10px] uppercase text-slate-400">Global FX Routing</span>
                      <span className="text-indigo-300">
                        {activeVirtualAccount.virtualCard.internationalSpendEnabled
                          ? 'Intl Spend: ON'
                          : 'Intl Spend: OFF'}
                      </span>
                    </button>
                  </div>

                  {/* Digital Wallet Provisioning & Auto-Sweep Engine */}
                  <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Hardware Digital Wallet Link
                        </p>
                        <p className="text-xs text-white font-medium mt-0.5">
                          {activeVirtualAccount.virtualCard.applePayLinked || activeVirtualAccount.virtualCard.googlePayLinked
                            ? 'Provisioned to iOS & Android Secure Enclave'
                            : 'Not yet paired to device wallet'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleStartWalletProvision('apple')}
                          aria-label="Provision Apple Pay"
                          className="px-3 py-1.5 rounded-lg bg-white text-black hover:bg-slate-200 transition flex items-center justify-center cursor-pointer shadow-sm"
                        >
                          <ApplePayBrandMark className="h-4 w-auto" dark={false} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartWalletProvision('google')}
                          aria-label="Provision Google Pay"
                          className="px-3 py-1.5 rounded-lg bg-white text-slate-900 border border-slate-200 hover:bg-slate-100 transition flex items-center justify-center cursor-pointer shadow-sm"
                        >
                          <GooglePayBrandMark className="h-4 w-auto" dark={false} />
                        </button>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                          Auto-Sweep Yield Rule (5.35% APY)
                        </p>
                        <p className="text-xs text-slate-300">
                          Surplus liquidity &gt; $50,000 swept automatically to Treasury Vault
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const nextVal = !autoSweepEnabled;
                          setAutoSweepEnabled(nextVal);
                          localStorage.setItem('fpb_auto_sweep_enabled', String(nextVal));
                          showToast(
                            'info',
                            nextVal
                              ? 'Auto-Sweep Active: Balances over $50,000 sweep to 5.35% APY Vault nightly.'
                              : 'Auto-Sweep Paused: All funds remain liquid in Demand Checking.'
                          );
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                          autoSweepEnabled
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }`}
                      >
                        {autoSweepEnabled ? 'ACTIVE • 5.35%' : 'DISABLED'}
                      </button>
                    </div>
                  </div>
                </div>
                );
              })()}
            </div>

            {/* Section 2: Linked External Other-Bank Cards with Real-Time Balances & 1-Click Pull/Push */}
            <div className="pt-6 border-t border-slate-800/80 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
                    Linked External Other-Bank Cards (Real-Time Live Balance Sync)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Cards from JPMorgan Chase, Amex, Bank of America, Citi, Wells Fargo, UBS & more reflect their live balances and settle instantly with your Virtual Account.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('link_external_card')}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-lg shadow-sky-500/20 transition"
                >
                  + Link Another Bank&apos;s Card
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {linkedCards.map(card => (
                  <div
                    key={card.id}
                    className={`rounded-2xl p-5 border border-slate-800 bg-gradient-to-br ${card.colorGradient} shadow-xl flex flex-col justify-between space-y-4`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded bg-white/10 text-sky-200">
                            {card.network} • {card.cardType}
                          </span>
                          <h4 className="text-base font-extrabold text-white mt-1.5">{card.bankName}</h4>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                          LIVE SYNC
                        </span>
                      </div>

                      <p className="text-sm font-mono text-slate-200 tracking-wider mt-3">{card.maskedPan}</p>

                      <div className="mt-4 pt-3 border-t border-white/10 flex items-baseline justify-between">
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-slate-300">
                            Real-Time Verified Balance
                          </p>
                          <p className="text-2xl font-black font-mono text-emerald-300 mt-0.5">
                            ${card.realBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-mono text-slate-400">{card.verificationProtocol}</p>
                          <p className="text-[10px] font-mono text-slate-300 mt-0.5">Exp {card.expiryDate}</p>
                        </div>
                      </div>
                    </div>

                    {/* Instant 1-Click Actions on External Card */}
                    <div className="pt-2 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleQuickPullFromCard(card, 1000)}
                        className="flex-1 px-2.5 py-2 rounded-xl text-[11px] font-bold bg-emerald-500/90 hover:bg-emerald-400 text-slate-950 transition text-center"
                      >
                        Pull $1,000 Now
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickPullFromCard(card, 5000)}
                        className="flex-1 px-2.5 py-2 rounded-xl text-[11px] font-bold bg-sky-500/90 hover:bg-sky-400 text-slate-950 transition text-center"
                      >
                        Pull $5,000 Now
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBridgeCardId(card.id);
                          setBridgeDirection('PULL_FROM_EXTERNAL_CARD');
                          setActiveTab('instant_bridge');
                        }}
                        className="px-2.5 py-2 rounded-xl text-[11px] font-bold bg-slate-900/90 hover:bg-slate-800 text-white border border-white/15 transition"
                      >
                        Custom ⇄
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Admin / Customer Care Direct Real-Time Ledger Override Panel */}
            {(mode === 'admin' || mode === 'support') && (
              <form
                onSubmit={handleAdminOverrideSubmit}
                className="p-5 rounded-2xl bg-indigo-950/40 border border-indigo-500/40 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
                      Executive Admin & Customer Care Live Sync Tool
                    </span>
                    <h4 className="text-base font-bold text-white">
                      Instant Virtual Account / External Bank Card Balance Synchronization
                    </h4>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">Target Rail</label>
                    <select
                      value={overrideTargetType}
                      onChange={e => {
                        const nextType = e.target.value as 'VIRTUAL_ACCOUNT' | 'EXTERNAL_CARD';
                        setOverrideTargetType(nextType);
                        setOverrideTargetId(
                          nextType === 'VIRTUAL_ACCOUNT' ? virtualAccounts[0]?.id || '' : linkedCards[0]?.id || ''
                        );
                      }}
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
                    >
                      <option value="VIRTUAL_ACCOUNT">Virtual Bank Account</option>
                      <option value="EXTERNAL_CARD">Linked External Bank Card</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">Select Account / Card</label>
                    <select
                      value={overrideTargetId}
                      onChange={e => setOverrideTargetId(e.target.value)}
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
                    >
                      {overrideTargetType === 'VIRTUAL_ACCOUNT'
                        ? virtualAccounts.map(a => (
                            <option key={a.id} value={a.id}>
                              {a.accountName} (${a.balance.toLocaleString()})
                            </option>
                          ))
                        : linkedCards.map(c => (
                            <option key={c.id} value={c.id}>
                              {c.bankName} •••• {c.lastFour} (${c.realBalance.toLocaleString()})
                            </option>
                          ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                      New Live Balance (USD)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={overrideBalance}
                      onChange={e => setOverrideBalance(e.target.value)}
                      placeholder="e.g. 185000"
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
                      required
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full py-2 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs uppercase tracking-wider transition"
                    >
                      Sync Live Balance Now
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}

        {/* TAB 2: Apply / Open New Modern Bank Virtual Account & Wallet */}
        {activeTab === 'apply_account' && (
          <form onSubmit={handleCreateVirtualAccount} className="max-w-4xl mx-auto space-y-6">
            <div className="border-b border-slate-800 pb-4">
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-400">
                Instant Core Banking Provisioning
              </span>
              <h3 className="text-xl font-extrabold text-white mt-1">
                Apply For / Open a Real-Time Virtual Bank Account & Commercial Digital Wallet
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Your new Virtual Account is provisioned automatically with a live ABA Routing Number, Multi-Currency IBAN, SWIFT/BIC, and a ready-to-use Virtual Card. If you select a Linked External Bank Card for initial funding, the opening deposit is pulled in real time.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Virtual Account Name / Purpose
                </label>
                <input
                  type="text"
                  value={newAccName}
                  onChange={e => setNewAccName(e.target.value)}
                  placeholder="e.g. Global Treasury Virtual Checking"
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Account Structure & APY Tier
                </label>
                <select
                  value={newAccType}
                  onChange={e => setNewAccType(e.target.value as VirtualBankAccount['accountType'])}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
                >
                  <option value="CHECKING">Sovereign Instant Virtual Checking (4.85% APY)</option>
                  <option value="SAVINGS">High-Yield Institutional Reserve Vault (5.25% APY)</option>
                  <option value="TREASURY_SWEEP">Automated Treasury Overnight Sweep (5.45% APY)</option>
                  <option value="MULTI_CURRENCY_IBAN">Multi-Currency Global IBAN Settlement (4.60% APY)</option>
                  <option value="BUSINESS_VIRTUAL">Commercial Operating Virtual Account (4.95% APY)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Primary Settlement Currency
                </label>
                <select
                  value={newAccCurrency}
                  onChange={e => setNewAccCurrency(e.target.value as VirtualBankAccount['currency'])}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
                >
                  <option value="USD">USD ($) — Federal Reserve FedNow & ACH</option>
                  <option value="EUR">EUR (€) — SEPA Instant Eurozone IBAN</option>
                  <option value="GBP">GBP (£) — UK Faster Payments Sort/IBAN</option>
                  <option value="CHF">CHF (Fr) — Swiss SIX Interbank Clearing</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Instant Opening Deposit Amount
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={newAccDeposit}
                  onChange={e => setNewAccDeposit(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm font-mono text-emerald-300 focus:border-indigo-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Real-Time Funding Source
                </label>
                <select
                  value={newAccFundingCardId}
                  onChange={e => setNewAccFundingCardId(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">Sovereign Internal Treasury Line (Instant Credit)</option>
                  {linkedCards.map(c => (
                    <option key={c.id} value={c.id}>
                      Pull from {c.bankName} (•••• {c.lastFour}) — Avail: ${c.realBalance.toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Virtual Card Network & Metallic Finish
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newAccNetwork}
                    onChange={e => setNewAccNetwork(e.target.value as 'Visa Infinite' | 'Mastercard World Elite')}
                    className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-3 text-xs text-white"
                  >
                    <option value="Visa Infinite">Visa Infinite Commercial</option>
                    <option value="Mastercard World Elite">Mastercard World Elite</option>
                  </select>
                  <select
                    value={newAccTheme}
                    onChange={e => setNewAccTheme(e.target.value as any)}
                    className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-3 text-xs text-white"
                  >
                    <option value="obsidian">Obsidian Titanium</option>
                    <option value="emerald">Emerald Sovereign</option>
                    <option value="gold">24K Gold Bullion</option>
                    <option value="cobalt">Cobalt Sapphire</option>
                  </select>
                </div>
              </div>
            </div>

            {isProvisioningAccount && (
              <div className="p-4 rounded-2xl bg-indigo-950/60 border border-indigo-500/40 text-xs text-indigo-200 space-y-2">
                <p className="font-bold uppercase tracking-wider">
                  {provisioningStep === 1 && 'Step 1/3: Running Instant KYC/AML & Federal Reserve Routing Assignment...'}
                  {provisioningStep === 2 && 'Step 2/3: Generating Hardware HSM Virtual Card PAN, Dynamic CVV & Multi-Currency IBAN...'}
                  {provisioningStep === 3 && 'Step 3/3: Settling Opening Liquidity & Broadcasting Real-Time Balance Across Portals...'}
                </p>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-slate-900 text-slate-300 border border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isProvisioningAccount}
                className="px-6 py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20 transition disabled:opacity-50"
              >
                {isProvisioningAccount
                  ? 'Provisioning Live Virtual Account...'
                  : 'Approve & Open Virtual Account Instantly'}
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: Link External Other-Bank Card with Real-Time Balance Sync */}
        {activeTab === 'link_external_card' && (
          <form onSubmit={handleLinkExternalCard} className="max-w-4xl mx-auto space-y-6">
            <div className="border-b border-slate-800 pb-4">
              <span className="text-xs font-bold uppercase tracking-widest text-sky-400">
                3DS 2.2 + OAuth FDX + Visa Direct OCT / Mastercard Send
              </span>
              <h3 className="text-xl font-extrabold text-white mt-1">
                Link Another Bank&apos;s Real Card with Instant Live Balance Reflection
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Select a major global bank preset or enter any external debit/credit card. Once linked, its real-time balance is immediately synchronized with your Digital Wallet, Dashboard Net Worth, Customer Care Center, and Admin Suite.
              </p>
            </div>

            {/* Quick Bank Presets */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                1-Click Global Partner Bank Presets (Auto-Populates Routing & BIN)
              </label>
              <div className="flex flex-wrap gap-2">
                {BANK_CARD_ISSUER_PRESETS.map((preset, idx) => (
                  <button
                    key={preset.bankName}
                    type="button"
                    onClick={() => handlePresetSelect(idx)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                      selectedPresetIdx === idx && extBankName === preset.bankName
                        ? 'bg-sky-500 text-slate-950 border-sky-400'
                        : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {preset.bankName}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Issuing Bank Name
                </label>
                <input
                  type="text"
                  value={extBankName}
                  onChange={e => setExtBankName(e.target.value)}
                  placeholder="e.g. JPMorgan Chase Private Client"
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Cardholder Legal Name
                </label>
                <input
                  type="text"
                  value={extCardholder}
                  onChange={e => setExtCardholder(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm font-mono text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  External Card Number (PAN)
                </label>
                <input
                  type="text"
                  value={extCardNumber}
                  onChange={e => setExtCardNumber(e.target.value)}
                  placeholder="4147 •••• •••• 8839"
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm font-mono text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                    Expiry (MM/YY)
                  </label>
                  <input
                    type="text"
                    value={extExpiry}
                    onChange={e => setExtExpiry(e.target.value)}
                    placeholder="09/29"
                    className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm font-mono text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                    Security CVV
                  </label>
                  <input
                    type="text"
                    value={extCvv}
                    onChange={e => setExtCvv(e.target.value)}
                    placeholder="734"
                    maxLength={4}
                    className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm font-mono text-white"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Card Network & Classification
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={extNetwork}
                    onChange={e => setExtNetwork(e.target.value as any)}
                    className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-3 text-sm text-white"
                  >
                    <option value="Visa">Visa</option>
                    <option value="Mastercard">Mastercard</option>
                    <option value="Amex">American Express</option>
                    <option value="Discover">Discover</option>
                  </select>
                  <select
                    value={extCardType}
                    onChange={e => setExtCardType(e.target.value as any)}
                    className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-3 text-sm text-white"
                  >
                    <option value="DEBIT">Bank Debit Card</option>
                    <option value="CREDIT">Private Credit Line</option>
                    <option value="PREPAID_TREASURY">Treasury Card</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
                  Verified Real-Time Card Balance (USD)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={extRealBalance}
                  onChange={e => setExtRealBalance(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-emerald-500/50 px-4 py-3 text-sm font-mono font-bold text-emerald-300"
                  required
                />
              </div>
            </div>

            {isVerifyingCard && (
              <div className="p-4 rounded-2xl bg-sky-950/60 border border-sky-500/40 text-xs text-sky-200">
                <p className="font-bold uppercase tracking-wider">
                  {cardVerifyStep === 1 && 'Step 1/3: Establishing 3DS 2.2 Zero-Dollar Handshake with Issuing Bank...'}
                  {cardVerifyStep === 2 && 'Step 2/3: Querying Real-Time Available Liquidity via OAuth FDX / Visa Direct OCT...'}
                  {cardVerifyStep === 3 && 'Step 3/3: Synchronizing Live Balance Across Wallet, Dashboard, Support & Admin...'}
                </p>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-slate-900 text-slate-300 border border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isVerifyingCard}
                className="px-6 py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-lg shadow-sky-500/25 transition disabled:opacity-50"
              >
                {isVerifyingCard
                  ? 'Verifying & Syncing Real Balance...'
                  : 'Verify & Link External Bank Card Instantly'}
              </button>
            </div>
          </form>
        )}

        {/* TAB 4: Instant Real-Time Transfer Bridge (Pull from External Card / Push to External Card) */}
        {activeTab === 'instant_bridge' && (
          <form onSubmit={handleExecuteBridgeTransfer} className="max-w-4xl mx-auto space-y-6">
            <div className="border-b border-slate-800 pb-4">
              <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
                Zero-Latency Liquidity Bridge
              </span>
              <h3 className="text-xl font-extrabold text-white mt-1">
                Instant Real-Time Card ↔ Virtual Account Settlement
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Pull funds from any linked external bank card directly into your Virtual Account, or push funds back to an external bank card. Both balances update simultaneously in real time.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setBridgeDirection('PULL_FROM_EXTERNAL_CARD')}
                className={`p-4 rounded-2xl border text-left transition ${
                  bridgeDirection === 'PULL_FROM_EXTERNAL_CARD'
                    ? 'bg-emerald-950/60 border-emerald-400 text-white shadow-lg'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  ↓ Instant Pull (Top-Up Virtual Account)
                </p>
                <p className="text-sm font-bold text-white mt-1">
                  External Bank Card → Sovereign Virtual Account
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Deducts live balance from your external card and credits your virtual account immediately.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setBridgeDirection('PUSH_TO_EXTERNAL_CARD')}
                className={`p-4 rounded-2xl border text-left transition ${
                  bridgeDirection === 'PUSH_TO_EXTERNAL_CARD'
                    ? 'bg-sky-950/60 border-sky-400 text-white shadow-lg'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                <p className="text-xs font-bold uppercase tracking-wider text-sky-400">
                  ↑ Instant Push (Payout to External Card)
                </p>
                <p className="text-sm font-bold text-white mt-1">
                  Sovereign Virtual Account → External Bank Card
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Dispatches funds via Visa Direct OCT / Mastercard Send directly onto your external bank card.
                </p>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Sovereign Virtual Account
                </label>
                <select
                  value={activeVirtualAccount?.id || ''}
                  onChange={e => setSelectedAccountId(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm text-white"
                >
                  {virtualAccounts.map(a => (
                    <option key={a.id} value={a.id}>
                      {a.accountName} (•••• {a.accountNumber.slice(-4)}) — ${a.balance.toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Linked External Other-Bank Card
                </label>
                <select
                  value={bridgeCardId || linkedCards[0]?.id || ''}
                  onChange={e => setBridgeCardId(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm text-white"
                >
                  {linkedCards.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.bankName} ({c.network} •••• {c.lastFour}) — Live Bal: ${c.realBalance.toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Settlement Amount (USD)
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={bridgeAmount}
                  onChange={e => setBridgeAmount(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-amber-500/50 px-4 py-3 text-base font-mono font-bold text-amber-300"
                  required
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[500, 2500, 10000, 25000].map(presetAmt => (
                    <button
                      key={presetAmt}
                      type="button"
                      onClick={() => setBridgeAmount(String(presetAmt))}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700"
                    >
                      ${presetAmt.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Real-Time Clearing Memo
                </label>
                <input
                  type="text"
                  value={bridgeMemo}
                  onChange={e => setBridgeMemo(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm text-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-slate-900 text-slate-300 border border-slate-700"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={isExecutingBridge}
                className="px-6 py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg shadow-amber-400/25 transition disabled:opacity-50"
              >
                {isExecutingBridge
                  ? 'Executing Real-Time OCT Settlement...'
                  : bridgeDirection === 'PULL_FROM_EXTERNAL_CARD'
                  ? `Pull $${Number(bridgeAmount || 0).toLocaleString()} into Virtual Account Now`
                  : `Push $${Number(bridgeAmount || 0).toLocaleString()} to External Card Now`}
              </button>
            </div>
          </form>
        )}

        {/* TAB 5: Inbound Real-Time Settlement Rails (ACH / Fedwire / RTP / FedNow) */}
        {activeTab === 'inbound_rails' && (
          <form onSubmit={handleExecuteInboundDeposit} className="max-w-4xl mx-auto space-y-6">
            <div className="border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                  Federal Reserve & The Clearing House Gateway
                </span>
              </div>
              <h3 className="text-xl font-extrabold text-white mt-1">
                Real-Time Inbound Settlement Rails (Fedwire / RTP / Same-Day ACH)
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Simulate instant external corporate payroll deposits, client wires, or institutional capital inflows into your US Virtual Account. Funds credit instantly with authentic IMAD/OMAD/ACH traces.
              </p>
            </div>

            {/* Live Rails Credentials Card */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-400">Receiving Bank</p>
                <p className="font-bold text-white mt-0.5">First Pacific Bank, N.A.</p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-400">ABA Routing (Fedwire/ACH)</p>
                <p className="font-mono font-bold text-emerald-400 mt-0.5">121000358</p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-400">Target Virtual Account</p>
                <p className="font-mono font-bold text-white mt-0.5">
                  •••• {activeVirtualAccount?.accountNumber.slice(-4) || '8894'}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-400">Clearing SLA</p>
                <p className="font-mono font-bold text-sky-400 mt-0.5">&lt; 3.2s Real-Time</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Destination Virtual Account
                </label>
                <select
                  value={selectedAccountId}
                  onChange={e => setSelectedAccountId(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm text-white"
                >
                  {virtualAccounts.map(va => (
                    <option key={va.id} value={va.id}>
                      {va.accountName} (•••• {va.accountNumber.slice(-4)}) — Live Balance: ${va.balance.toLocaleString()} {va.currency}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Payment Clearing Rail
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { rail: 'Fedwire Funds Service' as const, label: 'Fedwire Funds Service', badge: 'Instant Real-Time Gross Settlement', desc: 'Real-time Federal Reserve wire with cryptographic IMAD trace.' },
                    { rail: 'The Clearing House RTP' as const, label: 'The Clearing House RTP', badge: 'Instant 24/7/365', desc: 'Real-time payments network instantaneous account crediting.' },
                    { rail: 'Same-Day ACH' as const, label: 'Same-Day ACH Direct Deposit', badge: 'Federal Reserve ACH', desc: 'Automated Clearing House corporate payroll and direct deposit.' },
                    { rail: 'FedNow Instant' as const, label: 'Federal Reserve FedNow', badge: 'FedNow Core', desc: 'Next-gen Federal Reserve instant depository credit rails.' },
                  ].map(item => (
                    <div
                      key={item.rail}
                      onClick={() => setInboundRail(item.rail)}
                      className={`p-3.5 rounded-xl border cursor-pointer transition ${
                        inboundRail === item.rail
                          ? 'bg-emerald-950/60 border-emerald-400 text-white shadow-md'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white">{item.label}</span>
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-emerald-300">
                          {item.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    Deposit Amount (USD)
                  </label>
                  <span className="text-[11px] font-mono text-slate-400">Zero fees on inbound transfers</span>
                </div>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={inboundAmount}
                  onChange={e => setInboundAmount(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-emerald-500/50 px-4 py-3.5 text-xl font-mono font-black text-emerald-300"
                  required
                />
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span className="text-[10px] uppercase font-bold text-slate-500">Quick Presets:</span>
                  {[5000, 10000, 25000, 50000, 100000].map(amt => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setInboundAmount(amt.toString())}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 cursor-pointer"
                    >
                      +${amt.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                    Originating Entity / Payer
                  </label>
                  <input
                    type="text"
                    value={inboundSender}
                    onChange={e => setInboundSender(e.target.value)}
                    placeholder="e.g. Apex Global Partners / Treasury Wire"
                    className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                    Originating Depository Bank
                  </label>
                  <input
                    type="text"
                    value={inboundSenderBank}
                    onChange={e => setInboundSenderBank(e.target.value)}
                    placeholder="e.g. JPMorgan Chase Institutional Clearing"
                    className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Clearing Reference Note
                </label>
                <input
                  type="text"
                  value={inboundNote}
                  onChange={e => setInboundNote(e.target.value)}
                  placeholder="e.g. Executive Retainer Settlement & Direct Liquidity Credit"
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm text-white"
                />
              </div>
            </div>

            {isInboundSettling && (
              <div className="p-4 rounded-2xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200 space-y-1">
                <p className="font-bold uppercase tracking-wider">
                  {inboundSettlementStep === 1 && 'Step 1/3: Dispatching ISO-20022 Interbank Pacs.008 Handshake to Federal Reserve / RTP Gateway...'}
                  {inboundSettlementStep === 2 && 'Step 2/3: Generating Cryptographic IMAD/OMAD Trace & Performing Real-Time AML Clearance...'}
                  {inboundSettlementStep === 3 && 'Step 3/3: Crediting Sovereign Virtual Account Ledger & Notifying Client Enclave...'}
                </p>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-2">
                  <div className="bg-emerald-400 h-full w-full" />
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-slate-900 text-slate-300 border border-slate-700 cursor-pointer"
              >
                Back to Overview
              </button>
              <button
                type="submit"
                disabled={isInboundSettling}
                className="px-6 py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 shadow-lg shadow-emerald-500/25 transition disabled:opacity-50 cursor-pointer"
              >
                {isInboundSettling
                  ? 'Clearing Real-Time Inbound Funds...'
                  : `Credit +$${Number(inboundAmount || 0).toLocaleString()} via ${inboundRail} Now`}
              </button>
            </div>
          </form>
        )}

        {/* TAB 6: Real-Time Virtual Wallet & Card Activity Ledger */}
        {activeTab === 'activity_ledger' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                Real-Time Virtual Account & Multi-Bank Card Settlement Stream
              </h3>
              <span className="text-xs font-mono text-emerald-400">
                Synchronized Across Dashboard, Support & Admin
              </span>
            </div>

            <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
              {activities.map(act => (
                <div
                  key={act.id}
                  className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        {act.status}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                      <span className="text-xs font-mono text-indigo-300">
                        {act.sourceLabel} → {act.destinationLabel}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-white">{act.title}</p>
                    <p className="text-xs text-slate-400">{act.description}</p>
                  </div>
                  {act.amount > 0 && (
                    <div className="text-right shrink-0">
                      <p className="text-lg font-black font-mono text-emerald-400">
                        ${act.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                      <p className="text-[10px] font-mono uppercase text-slate-400">{act.currency}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Apple Pay / Google Pay Instant Provisioning Simulation Modal */}
      {isWalletModalOpen && activeVirtualAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative overflow-hidden space-y-5 animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-lg">
                  {walletProvider === 'apple' ? '' : 'G'}
                </span>
                <h4 className="text-sm font-black text-white uppercase tracking-wider">
                  {walletProvider === 'apple' ? 'Add Card to Apple Wallet' : 'Add Card to Google Wallet'}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setIsWalletModalOpen(false)}
                className="text-slate-400 hover:text-white text-xs uppercase font-bold"
              >
                Close
              </button>
            </div>

            {/* Mini Card Preview */}
            <div className={`rounded-2xl p-4 bg-gradient-to-br ${getCardThemeClasses(activeVirtualAccount.virtualCard.colorTheme)} border border-white/20 text-white space-y-3`}>
              <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-widest text-slate-300">
                <span>First Pacific Bank</span>
                <span>{activeVirtualAccount.virtualCard.network}</span>
              </div>
              <div className="text-base font-mono font-bold tracking-widest">
                •••• •••• •••• {activeVirtualAccount.virtualCard.lastFour}
              </div>
              <div className="flex justify-between items-end text-xs pt-1 border-t border-white/10">
                <span className="font-bold">{activeVirtualAccount.userName.toUpperCase()}</span>
                <span className="font-mono">Exp {activeVirtualAccount.virtualCard.expiry}</span>
              </div>
            </div>

            <div className="text-xs text-slate-300 space-y-1.5">
              <p className="font-semibold text-white">
                Zero-Trust Tokenization via FIPS 140-3 Hardware Secure Enclave:
              </p>
              <ul className="list-disc pl-4 space-y-1 text-slate-400 text-[11px]">
                <li>Device Account Number (DPAN) provisioned securely.</li>
                <li>Biometric TouchID / FaceID authentication active.</li>
                <li>Tap-to-Pay and in-app Apple Pay / Google Pay supported globally.</li>
              </ul>
            </div>

            {walletProvisioned ? (
              <div className="p-3.5 rounded-xl bg-emerald-950/70 border border-emerald-500/50 text-emerald-200 text-xs font-bold text-center">
                ✓ Successfully Provisioned to {walletProvider === 'apple' ? 'Apple Wallet' : 'Google Wallet'}!
              </div>
            ) : (
              <button
                type="button"
                disabled={isProvisioningWallet}
                onClick={handleConfirmWalletProvision}
                className="w-full py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider bg-white text-slate-950 hover:bg-slate-100 transition shadow-lg cursor-pointer disabled:opacity-50"
              >
                {isProvisioningWallet
                  ? 'Establishing Hardware Enclave Key...'
                  : `Provision to ${walletProvider === 'apple' ? 'Apple Wallet' : 'Google Wallet'} Now`}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
export default VirtualBankWalletCommandCenter;
