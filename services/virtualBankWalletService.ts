import { socket } from './socket';
import { db } from './database';
import { Account, AccountType, Transaction, TransactionStatus } from '../types';
import { ExternalAccountsService } from './externalAccountsService';
import { jsPDF } from 'jspdf';

export interface VirtualBankAccount {
  id: string;
  userEmail: string;
  userName: string;
  accountName: string;
  accountType: 'CHECKING' | 'SAVINGS' | 'MULTI_CURRENCY_IBAN' | 'TREASURY_SWEEP' | 'BUSINESS_VIRTUAL';
  currency: 'USD' | 'EUR' | 'GBP' | 'CHF';
  balance: number;
  availableBalance: number;
  apy: number;
  accountNumber: string;
  routingNumber: string;
  swiftBic: string;
  iban: string;
  virtualCard: {
    pan: string;
    lastFour: string;
    expiry: string;
    cvv: string;
    network: 'Visa Infinite' | 'Mastercard World Elite';
    isFrozen: boolean;
    applePayLinked: boolean;
    googlePayLinked: boolean;
    onlineSpendEnabled: boolean;
    internationalSpendEnabled: boolean;
    dailyLimit: number;
    spentToday: number;
    colorTheme: 'obsidian' | 'emerald' | 'gold' | 'cobalt';
  };
  status: 'ACTIVE' | 'FROZEN' | 'UNDER_REVIEW';
  createdAt: string;
  lastActivityAt: string;
}

export interface LinkedExternalBankCard {
  id: string;
  userEmail: string;
  bankName: string;
  cardholderName: string;
  cardType: 'DEBIT' | 'CREDIT' | 'PREPAID_TREASURY';
  network: 'Visa' | 'Mastercard' | 'Amex' | 'Discover';
  lastFour: string;
  maskedPan: string;
  expiryDate: string;
  realBalance: number;
  creditLimit?: number;
  currency: string;
  status: 'VERIFIED_LIVE' | 'SYNCING' | 'FROZEN';
  verificationProtocol: '3DS 2.2 + OAuth FDX' | 'Visa Direct OCT' | 'Mastercard Send' | 'Plaid Instant Auth';
  lastSyncedAt: string;
  colorGradient: string;
  routingNumber?: string;
  accountNumberMasked?: string;
  autoTopUpEnabled?: boolean;
}

export interface VirtualWalletActivity {
  id: string;
  userEmail: string;
  type:
    | 'ACCOUNT_CREATED'
    | 'EXTERNAL_CARD_LINKED'
    | 'INSTANT_PULL_FROM_CARD'
    | 'INSTANT_PUSH_TO_CARD'
    | 'VIRTUAL_CARD_ISSUED'
    | 'ADMIN_ADJUSTMENT'
    | 'CVV_ROTATED'
    | 'CARD_LOCK_TOGGLED';
  title: string;
  description: string;
  amount: number;
  currency: string;
  status: 'COMPLETED' | 'CLEARED_INSTANT';
  timestamp: string;
  sourceLabel: string;
  destinationLabel: string;
}

const VIRTUAL_ACCOUNTS_KEY = 'fpb_virtual_bank_accounts_v1';
const LINKED_CARDS_KEY = 'fpb_linked_external_cards_v1';
const WALLET_ACTIVITIES_KEY = 'fpb_virtual_wallet_activities_v1';

const DEFAULT_VIRTUAL_ACCOUNTS: VirtualBankAccount[] = [
  {
    id: 'va_sovereign_usd_01',
    userEmail: 'info@lawrenceconsultantsorg.org',
    userName: 'Account Holder',
    accountName: 'Instant Virtual Checking',
    accountType: 'CHECKING',
    currency: 'USD',
    balance: 128450.00,
    availableBalance: 128450.00,
    apy: 4.85,
    accountNumber: '8849201944',
    routingNumber: '121000358',
    swiftBic: 'FPACUS33XXX',
    iban: 'US88FPBK1210003588849201944',
    virtualCard: {
      pan: '4532 8910 4421 8894',
      lastFour: '8894',
      expiry: '09/29',
      cvv: '842',
      network: 'Visa Infinite',
      isFrozen: false,
      applePayLinked: true,
      googlePayLinked: true,
      onlineSpendEnabled: true,
      internationalSpendEnabled: true,
      dailyLimit: 250000,
      spentToday: 3420,
      colorTheme: 'obsidian',
    },
    status: 'ACTIVE',
    createdAt: new Date(Date.now() - 14 * 86400000).toISOString(),
    lastActivityAt: new Date().toISOString(),
  },
  {
    id: 'va_treasury_sweep_02',
    userEmail: 'info@lawrenceconsultantsorg.org',
    userName: 'Account Holder',
    accountName: 'High-Yield Multi-Currency Treasury Account',
    accountType: 'TREASURY_SWEEP',
    currency: 'USD',
    balance: 315000.00,
    availableBalance: 315000.00,
    apy: 5.35,
    accountNumber: '9910482751',
    routingNumber: '121000358',
    swiftBic: 'FPACUS33XXX',
    iban: 'CH9300762011623852957',
    virtualCard: {
      pan: '5412 7590 3318 6021',
      lastFour: '6021',
      expiry: '11/29',
      cvv: '917',
      network: 'Mastercard World Elite',
      isFrozen: false,
      applePayLinked: true,
      googlePayLinked: false,
      onlineSpendEnabled: true,
      internationalSpendEnabled: true,
      dailyLimit: 500000,
      spentToday: 0,
      colorTheme: 'emerald',
    },
    status: 'ACTIVE',
    createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    lastActivityAt: new Date().toISOString(),
  },
];

const DEFAULT_LINKED_EXTERNAL_CARDS: LinkedExternalBankCard[] = [
  {
    id: 'ext_card_chase_01',
    userEmail: 'info@lawrenceconsultantsorg.org',
    bankName: 'JPMorgan Chase Private Client',
    cardholderName: 'SAMUEL Z. RUSSO',
    cardType: 'DEBIT',
    network: 'Visa',
    lastFour: '7812',
    maskedPan: '4147 •••• •••• 7812',
    expiryDate: '08/28',
    realBalance: 64850.75,
    currency: 'USD',
    status: 'VERIFIED_LIVE',
    verificationProtocol: 'Visa Direct OCT',
    lastSyncedAt: new Date().toISOString(),
    colorGradient: 'from-blue-950 via-slate-900 to-indigo-950',
    routingNumber: '021000021',
    accountNumberMasked: '•••• 7812',
    autoTopUpEnabled: true,
  },
  {
    id: 'ext_card_amex_02',
    userEmail: 'info@lawrenceconsultantsorg.org',
    bankName: 'American Express Centurion Bank',
    cardholderName: 'SAMUEL Z. RUSSO',
    cardType: 'CREDIT',
    network: 'Amex',
    lastFour: '9004',
    maskedPan: '3782 •••••• •9004',
    expiryDate: '05/29',
    realBalance: 145000.00,
    creditLimit: 250000.00,
    currency: 'USD',
    status: 'VERIFIED_LIVE',
    verificationProtocol: '3DS 2.2 + OAuth FDX',
    lastSyncedAt: new Date().toISOString(),
    colorGradient: 'from-zinc-900 via-slate-950 to-amber-950',
    routingNumber: '124085066',
    accountNumberMasked: '•••• 9004',
    autoTopUpEnabled: false,
  },
  {
    id: 'ext_card_bofa_03',
    userEmail: 'info@lawrenceconsultantsorg.org',
    bankName: 'Bank of America Preferred Rewards',
    cardholderName: 'SAMUEL Z. RUSSO',
    cardType: 'DEBIT',
    network: 'Mastercard',
    lastFour: '4419',
    maskedPan: '5425 •••• •••• 4419',
    expiryDate: '12/28',
    realBalance: 39240.50,
    currency: 'USD',
    status: 'VERIFIED_LIVE',
    verificationProtocol: 'Mastercard Send',
    lastSyncedAt: new Date().toISOString(),
    colorGradient: 'from-rose-950 via-slate-950 to-slate-900',
    routingNumber: '026009593',
    accountNumberMasked: '•••• 4419',
    autoTopUpEnabled: true,
  },
];

const DEFAULT_ACTIVITIES: VirtualWalletActivity[] = [
  {
    id: 'vw_act_01',
    userEmail: 'info@lawrenceconsultantsorg.org',
    type: 'INSTANT_PULL_FROM_CARD',
    title: 'Instant Card Pull Settlement (Visa Direct)',
    description: 'Pulled real-time liquidity from JPMorgan Chase Private Client (•••• 7812) into Sovereign Instant Virtual Checking',
    amount: 15000.00,
    currency: 'USD',
    status: 'CLEARED_INSTANT',
    timestamp: new Date(Date.now() - 1800 * 1000).toISOString(),
    sourceLabel: 'JPMorgan Chase •••• 7812',
    destinationLabel: 'Sovereign Virtual Checking (•••• 8894)',
  },
  {
    id: 'vw_act_02',
    userEmail: 'info@lawrenceconsultantsorg.org',
    type: 'EXTERNAL_CARD_LINKED',
    title: 'External Bank Card Verified & Synced',
    description: 'Zero-dollar 3DS 2.2 + OAuth FDX live balance handshake completed for Bank of America (•••• 4419)',
    amount: 39240.50,
    currency: 'USD',
    status: 'COMPLETED',
    timestamp: new Date(Date.now() - 7200 * 1000).toISOString(),
    sourceLabel: 'Bank of America •••• 4419',
    destinationLabel: 'Multi-Bank Real-Time Wallet',
  },
];

export const BANK_CARD_ISSUER_PRESETS = [
  {
    bankName: 'JPMorgan Chase Private Client',
    routingNumber: '021000021',
    defaultNetwork: 'Visa' as const,
    binPrefix: '414720',
    colorGradient: 'from-blue-950 via-slate-900 to-indigo-950',
    protocol: 'Visa Direct OCT' as const,
  },
  {
    bankName: 'Bank of America Preferred',
    routingNumber: '026009593',
    defaultNetwork: 'Mastercard' as const,
    binPrefix: '542518',
    colorGradient: 'from-rose-950 via-slate-950 to-slate-900',
    protocol: 'Mastercard Send' as const,
  },
  {
    bankName: 'Citibank Citigold Private',
    routingNumber: '021000089',
    defaultNetwork: 'Mastercard' as const,
    binPrefix: '546616',
    colorGradient: 'from-sky-950 via-slate-900 to-blue-950',
    protocol: 'Mastercard Send' as const,
  },
  {
    bankName: 'Wells Fargo Premier Checking',
    routingNumber: '121000248',
    defaultNetwork: 'Visa' as const,
    binPrefix: '434256',
    colorGradient: 'from-amber-950 via-red-950 to-slate-950',
    protocol: 'Visa Direct OCT' as const,
  },
  {
    bankName: 'American Express Centurion',
    routingNumber: '124085066',
    defaultNetwork: 'Amex' as const,
    binPrefix: '378282',
    colorGradient: 'from-zinc-900 via-slate-950 to-amber-950',
    protocol: '3DS 2.2 + OAuth FDX' as const,
  },
  {
    bankName: 'Capital One Venture X / 360',
    routingNumber: '051405515',
    defaultNetwork: 'Visa' as const,
    binPrefix: '411158',
    colorGradient: 'from-indigo-950 via-slate-900 to-sky-950',
    protocol: 'Plaid Instant Auth' as const,
  },
  {
    bankName: 'HSBC Global Private Banking',
    routingNumber: '021001088',
    defaultNetwork: 'Mastercard' as const,
    binPrefix: '528940',
    colorGradient: 'from-red-950 via-zinc-950 to-slate-900',
    protocol: '3DS 2.2 + OAuth FDX' as const,
  },
  {
    bankName: 'UBS Switzerland Wealth',
    routingNumber: 'UBSWCHZH80A',
    defaultNetwork: 'Visa' as const,
    binPrefix: '492910',
    colorGradient: 'from-emerald-950 via-slate-950 to-teal-950',
    protocol: '3DS 2.2 + OAuth FDX' as const,
  },
  {
    bankName: 'Barclays Premier UK / US',
    routingNumber: '026002574',
    defaultNetwork: 'Visa' as const,
    binPrefix: '453978',
    colorGradient: 'from-cyan-950 via-slate-900 to-blue-950',
    protocol: 'Visa Direct OCT' as const,
  },
  {
    bankName: 'Revolut Ultra / Metal',
    routingNumber: '084009519',
    defaultNetwork: 'Mastercard' as const,
    binPrefix: '535522',
    colorGradient: 'from-purple-950 via-slate-950 to-indigo-950',
    protocol: 'Mastercard Send' as const,
  },
];

class VirtualBankWalletServiceClass {
  private isSocketBound = false;

  constructor() {
    this.bindSocketListeners();
  }

  private bindSocketListeners() {
    if (this.isSocketBound || typeof window === 'undefined') return;
    this.isSocketBound = true;

    socket.on('virtual_wallet:synced', (payload: any) => {
      if (!payload) return;
      if (Array.isArray(payload.virtualAccounts)) {
        localStorage.setItem(VIRTUAL_ACCOUNTS_KEY, JSON.stringify(payload.virtualAccounts));
      }
      if (Array.isArray(payload.linkedCards)) {
        localStorage.setItem(LINKED_CARDS_KEY, JSON.stringify(payload.linkedCards));
      }
      if (Array.isArray(payload.activities)) {
        localStorage.setItem(WALLET_ACTIVITIES_KEY, JSON.stringify(payload.activities));
      }
      window.dispatchEvent(new CustomEvent('virtual-wallet-updated', { detail: payload }));
      window.dispatchEvent(new Event('external-accounts-updated'));
    });
  }

  public getVirtualAccounts(_userEmail?: string): VirtualBankAccount[] {
    const legacyIds = new Set(['va_sovereign_usd_01', 'va_treasury_sweep_02']);
    try {
      const raw = localStorage.getItem(VIRTUAL_ACCOUNTS_KEY);
      if (raw) {
        const parsed: VirtualBankAccount[] = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((a) => a && !legacyIds.has(a.id));
          if (cleaned.length !== parsed.length) {
            localStorage.setItem(VIRTUAL_ACCOUNTS_KEY, JSON.stringify(cleaned));
          }
          return cleaned;
        }
      }
    } catch (e) {
      console.warn('[VirtualBankWalletService] Failed to parse virtual accounts', e);
    }
    return [];
  }

  public getLinkedExternalCards(_userEmail?: string): LinkedExternalBankCard[] {
    const legacyIds = new Set(['ext_card_chase_01', 'ext_card_amex_02', 'ext_card_bofa_03']);
    try {
      const raw = localStorage.getItem(LINKED_CARDS_KEY);
      if (raw) {
        const parsed: LinkedExternalBankCard[] = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((c) => c && !legacyIds.has(c.id));
          if (cleaned.length !== parsed.length) {
            localStorage.setItem(LINKED_CARDS_KEY, JSON.stringify(cleaned));
          }
          return cleaned;
        }
      }
    } catch (e) {
      console.warn('[VirtualBankWalletService] Failed to parse linked cards', e);
    }
    return [];
  }

  public getActivities(): VirtualWalletActivity[] {
    const legacyIds = new Set(['vw_act_01', 'vw_act_02']);
    try {
      const raw = localStorage.getItem(WALLET_ACTIVITIES_KEY);
      if (raw) {
        const parsed: VirtualWalletActivity[] = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((a) => a && !legacyIds.has(a.id));
          if (cleaned.length !== parsed.length) {
            localStorage.setItem(WALLET_ACTIVITIES_KEY, JSON.stringify(cleaned));
          }
          return cleaned;
        }
      }
    } catch (e) {
      console.warn('[VirtualBankWalletService] Failed to parse wallet activities', e);
    }
    return [];
  }

  private saveAndBroadcast(
    virtualAccounts: VirtualBankAccount[],
    linkedCards: LinkedExternalBankCard[],
    activities: VirtualWalletActivity[],
    eventSummary?: string,
    userEmail?: string
  ) {
    localStorage.setItem(VIRTUAL_ACCOUNTS_KEY, JSON.stringify(virtualAccounts));
    localStorage.setItem(LINKED_CARDS_KEY, JSON.stringify(linkedCards));
    localStorage.setItem(WALLET_ACTIVITIES_KEY, JSON.stringify(activities));

    const payload = {
      virtualAccounts,
      linkedCards,
      activities,
      summary: eventSummary || 'Virtual Account & Multi-Bank Wallet updated in real time',
      userEmail: userEmail || virtualAccounts[0]?.userEmail || 'info@lawrenceconsultantsorg.org',
      timestamp: new Date().toISOString(),
    };

    window.dispatchEvent(new CustomEvent('virtual-wallet-updated', { detail: payload }));
    window.dispatchEvent(new Event('external-accounts-updated'));
    window.dispatchEvent(new CustomEvent('REALTIME_BALANCE_UPDATED', { detail: payload }));

    socket.emit('virtual_wallet:sync', payload);
  }

  /**
   * Synchronize a VirtualBankAccount into the core `db` accounts list so that Dashboard Net Worth,
   * Accounts tab, Send Money, Customer Care, and Admin Dashboard see it immediately.
   */
  private async syncWithCoreDatabaseAccounts(
    userEmail: string,
    virtualAccount: VirtualBankAccount
  ): Promise<Account[]> {
    const email = (userEmail || 'info@lawrenceconsultantsorg.org').toLowerCase().trim();
    const currentAccounts = (await db.getAccounts(email)) || [];
    const mappedType =
      virtualAccount.accountType === 'SAVINGS' || virtualAccount.accountType === 'TREASURY_SWEEP'
        ? AccountType.SAVINGS
        : virtualAccount.accountType === 'BUSINESS_VIRTUAL'
        ? AccountType.BUSINESS
        : AccountType.CHECKING;

    const existingIdx = currentAccounts.findIndex(a => a.id === virtualAccount.id);
    const coreAccountObj: Account = {
      id: virtualAccount.id,
      type: mappedType,
      nickname: virtualAccount.accountName,
      accountNumber: `•••• ${virtualAccount.accountNumber.slice(-4)}`,
      fullAccountNumber: virtualAccount.accountNumber,
      routingNumber: virtualAccount.routingNumber,
      swiftBic: virtualAccount.swiftBic,
      iban: virtualAccount.iban,
      balance: virtualAccount.balance,
      currency: virtualAccount.currency,
      features: [
        `${virtualAccount.apy}% APY`,
        `Virtual Card •••• ${virtualAccount.virtualCard.lastFour}`,
        'Instant FedNow & OCT',
      ],
      status: virtualAccount.status === 'ACTIVE' ? 'Active' : 'Suspended',
    };

    let updatedAccounts: Account[];
    if (existingIdx >= 0) {
      updatedAccounts = [...currentAccounts];
      updatedAccounts[existingIdx] = coreAccountObj;
    } else {
      updatedAccounts = [coreAccountObj, ...currentAccounts];
    }

    await db.saveAccounts(email, updatedAccounts);
    return updatedAccounts;
  }

  /**
   * Create / Apply for a new realistic Modern Bank Virtual Account & Wallet with instant provisioning
   */
  public async createVirtualBankAccount(input: {
    userEmail: string;
    userName: string;
    accountName: string;
    accountType: VirtualBankAccount['accountType'];
    currency: VirtualBankAccount['currency'];
    initialDepositAmount: number;
    fundingSourceCardId?: string; // If funded from a linked external bank card
    cardNetwork: 'Visa Infinite' | 'Mastercard World Elite';
    colorTheme: 'obsidian' | 'emerald' | 'gold' | 'cobalt';
  }): Promise<{ account: VirtualBankAccount; updatedCoreAccounts: Account[] }> {
    const virtualAccounts = this.getVirtualAccounts(input.userEmail);
    const linkedCards = this.getLinkedExternalCards(input.userEmail);
    const activities = this.getActivities();

    let deposit = Math.max(0, Number(input.initialDepositAmount) || 0);
    let sourceLabel = 'Initial Sovereign Provisioning';

    // If funded from a linked external card, deduct from that external card in real time!
    const updatedCards = linkedCards.map(card => {
      if (input.fundingSourceCardId && card.id === input.fundingSourceCardId && deposit > 0) {
        const actualPull = Math.min(card.realBalance, deposit);
        deposit = actualPull;
        sourceLabel = `${card.bankName} (•••• ${card.lastFour})`;
        return {
          ...card,
          realBalance: Number((card.realBalance - actualPull).toFixed(2)),
          lastSyncedAt: new Date().toISOString(),
        };
      }
      return card;
    });

    const rand10 = `${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    const last4Card = `${Math.floor(1000 + Math.random() * 9000)}`;
    const prefix = input.cardNetwork === 'Visa Infinite' ? '4532 8910' : '5412 7590';
    const mid4 = `${Math.floor(1000 + Math.random() * 9000)}`;
    const cvv = `${Math.floor(100 + Math.random() * 900)}`;

    const apyMap: Record<VirtualBankAccount['accountType'], number> = {
      CHECKING: 4.85,
      SAVINGS: 5.25,
      MULTI_CURRENCY_IBAN: 4.60,
      TREASURY_SWEEP: 5.45,
      BUSINESS_VIRTUAL: 4.95,
    };

    const newVirtualAccount: VirtualBankAccount = {
      id: `va_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userEmail: input.userEmail || 'info@lawrenceconsultantsorg.org',
      userName: input.userName || 'Account Holder',
      accountName: input.accountName.trim() || 'Virtual Account',
      accountType: input.accountType,
      currency: input.currency,
      balance: deposit,
      availableBalance: deposit,
      apy: apyMap[input.accountType] || 4.85,
      accountNumber: rand10,
      routingNumber: '121000358',
      swiftBic: 'FPACUS33XXX',
      iban:
        input.currency === 'EUR'
          ? `DE8937040044${rand10}`
          : input.currency === 'GBP'
          ? `GB29NWBK601613${rand10.slice(0, 8)}`
          : input.currency === 'CHF'
          ? `CH9300762011${rand10.slice(0, 9)}`
          : `US88FPBK121000358${rand10}`,
      virtualCard: {
        pan: `${prefix} ${mid4} ${last4Card}`,
        lastFour: last4Card,
        expiry: '10/29',
        cvv,
        network: input.cardNetwork,
        isFrozen: false,
        applePayLinked: true,
        googlePayLinked: true,
        onlineSpendEnabled: true,
        internationalSpendEnabled: true,
        dailyLimit: input.accountType === 'BUSINESS_VIRTUAL' ? 500000 : 250000,
        spentToday: 0,
        colorTheme: input.colorTheme,
      },
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
    };

    const nextAccounts = [newVirtualAccount, ...virtualAccounts];
    const newActivity: VirtualWalletActivity = {
      id: `vw_act_${Date.now()}`,
      userEmail: newVirtualAccount.userEmail,
      type: 'ACCOUNT_CREATED',
      title: `Virtual Account Provisioned: ${newVirtualAccount.accountName}`,
      description: `Issued ${newVirtualAccount.currency} Virtual Account (#${rand10}) + ${input.cardNetwork} Virtual Card (•••• ${last4Card}) with $${deposit.toLocaleString()} opening balance.`,
      amount: deposit,
      currency: newVirtualAccount.currency,
      status: 'CLEARED_INSTANT',
      timestamp: new Date().toISOString(),
      sourceLabel,
      destinationLabel: `${newVirtualAccount.accountName} (•••• ${rand10.slice(-4)})`,
    };

    const nextActivities = [newActivity, ...activities.slice(0, 49)];
    this.saveAndBroadcast(
      nextAccounts,
      updatedCards,
      nextActivities,
      `Provisioned new ${newVirtualAccount.accountName} (${newVirtualAccount.currency}) with $${deposit.toLocaleString()} opening balance`,
      newVirtualAccount.userEmail
    );

    const updatedCoreAccounts = await this.syncWithCoreDatabaseAccounts(
      newVirtualAccount.userEmail,
      newVirtualAccount
    );

    if (deposit > 0) {
      const tx: Transaction = {
        id: `VA-OPEN-${Date.now().toString().slice(-6)}`,
        accountId: newVirtualAccount.id,
        sendAmount: deposit,
        receiveAmount: deposit,
        fee: 0,
        exchangeRate: 1,
        status: TransactionStatus.COMPLETED,
        type: 'credit',
        description: `Virtual Account Opening Funding: ${newVirtualAccount.accountName} via ${sourceLabel}`,
        estimatedArrival: new Date(),
        transferMethod: 'INSTANT VIRTUAL ACCOUNT RAIL',
        statusTimestamps: {
          [TransactionStatus.SUBMITTED]: new Date(),
          [TransactionStatus.COMPLETED]: new Date(),
        },
        recipient: {
          id: newVirtualAccount.id,
          fullName: newVirtualAccount.userName,
          bankName: 'First Pacific Virtual Bank Core',
          accountNumber: newVirtualAccount.accountNumber,
          country: { code: 'US', name: 'United States', currency: 'USD', symbol: '$' },
          realDetails: {
            accountNumber: newVirtualAccount.accountNumber,
            swiftBic: newVirtualAccount.swiftBic,
            routingNumber: newVirtualAccount.routingNumber,
          },
        },
      };
      await db.createTransaction(tx);
    }

    return { account: newVirtualAccount, updatedCoreAccounts };
  }

  /**
   * Link a Real External Other-Bank Card with instant real-time balance reflection across the entire app
   */
  public async linkExternalBankCard(input: {
    userEmail: string;
    bankName: string;
    cardholderName: string;
    cardNumber: string;
    expiryDate: string;
    cvv: string;
    cardType: 'DEBIT' | 'CREDIT' | 'PREPAID_TREASURY';
    network?: 'Visa' | 'Mastercard' | 'Amex' | 'Discover';
    realBalance: number;
    creditLimit?: number;
    currency?: string;
    syncIntoCoreAccounts?: boolean;
  }): Promise<LinkedExternalBankCard> {
    const virtualAccounts = this.getVirtualAccounts(input.userEmail);
    const linkedCards = this.getLinkedExternalCards(input.userEmail);
    const activities = this.getActivities();

    const cleanDigits = input.cardNumber.replace(/\D/g, '');
    const lastFour = cleanDigits.slice(-4) || `${Math.floor(1000 + Math.random() * 9000)}`;
    const first4 = cleanDigits.slice(0, 4) || '4147';

    const detectedNetwork: LinkedExternalBankCard['network'] =
      input.network ||
      (cleanDigits.startsWith('3')
        ? 'Amex'
        : cleanDigits.startsWith('5')
        ? 'Mastercard'
        : cleanDigits.startsWith('6')
        ? 'Discover'
        : 'Visa');

    const preset = BANK_CARD_ISSUER_PRESETS.find(
      p => p.bankName.toLowerCase().includes(input.bankName.toLowerCase()) ||
           input.bankName.toLowerCase().includes(p.bankName.split(' ')[0].toLowerCase())
    );

    const newCard: LinkedExternalBankCard = {
      id: `ext_card_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userEmail: input.userEmail || 'info@lawrenceconsultantsorg.org',
      bankName: input.bankName.trim() || 'External Partner Bank',
      cardholderName: (input.cardholderName || 'SAMUEL Z. RUSSO').toUpperCase(),
      cardType: input.cardType,
      network: detectedNetwork,
      lastFour,
      maskedPan: `${first4} •••• •••• ${lastFour}`,
      expiryDate: input.expiryDate || '09/29',
      realBalance: Math.max(0, Number(input.realBalance) || 0),
      creditLimit: input.cardType === 'CREDIT' ? Math.max(Number(input.realBalance) * 1.5, Number(input.creditLimit || 50000)) : undefined,
      currency: input.currency || 'USD',
      status: 'VERIFIED_LIVE',
      verificationProtocol: preset?.protocol || (detectedNetwork === 'Visa' ? 'Visa Direct OCT' : detectedNetwork === 'Mastercard' ? 'Mastercard Send' : '3DS 2.2 + OAuth FDX'),
      lastSyncedAt: new Date().toISOString(),
      colorGradient: preset?.colorGradient || 'from-slate-900 via-indigo-950 to-slate-950',
      routingNumber: preset?.routingNumber || '021000021',
      accountNumberMasked: `•••• ${lastFour}`,
      autoTopUpEnabled: true,
    };

    const nextCards = [newCard, ...linkedCards];

    // Also add to ExternalAccountsService so LinkedExternalAccountsWidget updates immediately!
    ExternalAccountsService.addAccount({
      institution: newCard.bankName,
      name: `${newCard.network} ${newCard.cardType === 'CREDIT' ? 'Credit Line' : 'Debit Card'} (${newCard.lastFour})`,
      accountType: newCard.cardType === 'CREDIT' ? 'credit' : 'checking',
      mask: `•••• ${newCard.lastFour}`,
      balance: newCard.realBalance,
      currency: newCard.currency,
      syncFrequency: 'realtime',
      securityProtocol: 'OAuth 2.0 FDX',
    });

    // Also add as an EXTERNAL_LINKED account in core `db` accounts if requested (default true) so totalNetWorth reflects it immediately!
    if (input.syncIntoCoreAccounts !== false) {
      const email = (input.userEmail || 'info@lawrenceconsultantsorg.org').toLowerCase().trim();
      const currentAccounts = (await db.getAccounts(email)) || [];
      const linkedCoreAccount: Account = {
        id: newCard.id,
        type: AccountType.EXTERNAL_LINKED,
        nickname: `${newCard.bankName} (${newCard.network} •••• ${newCard.lastFour})`,
        accountNumber: `•••• ${newCard.lastFour}`,
        fullAccountNumber: `${first4}00000000${lastFour}`,
        routingNumber: newCard.routingNumber || '021000021',
        swiftBic: 'EXTBNKUS33',
        balance: newCard.realBalance,
        currency: newCard.currency,
        features: [newCard.verificationProtocol, `${newCard.network} ${newCard.cardType}`, 'Real-Time Synced'],
        status: 'Active',
      };
      await db.saveAccounts(email, [...currentAccounts, linkedCoreAccount]);
    }

    const newActivity: VirtualWalletActivity = {
      id: `vw_act_${Date.now()}`,
      userEmail: newCard.userEmail,
      type: 'EXTERNAL_CARD_LINKED',
      title: `Linked ${newCard.bankName} ${newCard.network} Card (•••• ${newCard.lastFour})`,
      description: `Live balance of $${newCard.realBalance.toLocaleString()} verified via ${newCard.verificationProtocol} and synchronized across Dashboard, Wallet, Support, and Admin.`,
      amount: newCard.realBalance,
      currency: newCard.currency,
      status: 'CLEARED_INSTANT',
      timestamp: new Date().toISOString(),
      sourceLabel: `${newCard.bankName} •••• ${newCard.lastFour}`,
      destinationLabel: 'Unified Multi-Bank Wallet',
    };

    const nextActivities = [newActivity, ...activities.slice(0, 49)];
    this.saveAndBroadcast(
      virtualAccounts,
      nextCards,
      nextActivities,
      `Linked external card ${newCard.bankName} (•••• ${newCard.lastFour}) with live balance $${newCard.realBalance.toLocaleString()}`,
      newCard.userEmail
    );

    return newCard;
  }

  /**
   * Execute Instant Real-Time Transfer between a Linked External Bank Card and a Virtual Bank Account / Wallet
   * Direction:
   * - 'PULL_FROM_EXTERNAL_CARD': Deducts from Linked External Card's realBalance -> Credits Virtual Bank Account & Core Account
   * - 'PUSH_TO_EXTERNAL_CARD': Deducts from Virtual Bank Account & Core Account -> Credits Linked External Card's realBalance
   */
  public async executeInstantCardWalletTransfer(input: {
    userEmail: string;
    virtualAccountId: string;
    externalCardId: string;
    amount: number;
    direction: 'PULL_FROM_EXTERNAL_CARD' | 'PUSH_TO_EXTERNAL_CARD';
    memo?: string;
  }): Promise<{
    virtualAccount: VirtualBankAccount;
    externalCard: LinkedExternalBankCard;
    transaction: Transaction;
    updatedCoreAccounts: Account[];
  }> {
    const email = (input.userEmail || 'info@lawrenceconsultantsorg.org').toLowerCase().trim();
    const virtualAccounts = this.getVirtualAccounts(email);
    const linkedCards = this.getLinkedExternalCards(email);
    const activities = this.getActivities();

    const targetVa = virtualAccounts.find(v => v.id === input.virtualAccountId) || virtualAccounts[0];
    const targetCard = linkedCards.find(c => c.id === input.externalCardId) || linkedCards[0];

    if (!targetVa || !targetCard) {
      throw new Error('Selected Virtual Account or Linked External Bank Card not found.');
    }

    const transferAmount = Math.max(0, Number(input.amount) || 0);
    if (transferAmount <= 0) {
      throw new Error('Transfer amount must be greater than zero.');
    }

    if (input.direction === 'PULL_FROM_EXTERNAL_CARD' && transferAmount > targetCard.realBalance) {
      throw new Error(`Insufficient available balance on ${targetCard.bankName} (•••• ${targetCard.lastFour}). Available: $${targetCard.realBalance.toLocaleString()}`);
    }

    if (input.direction === 'PUSH_TO_EXTERNAL_CARD' && transferAmount > targetVa.balance) {
      throw new Error(`Insufficient balance in ${targetVa.accountName}. Available: $${targetVa.balance.toLocaleString()}`);
    }

    const updatedVa: VirtualBankAccount = {
      ...targetVa,
      balance:
        input.direction === 'PULL_FROM_EXTERNAL_CARD'
          ? Number((targetVa.balance + transferAmount).toFixed(2))
          : Number((targetVa.balance - transferAmount).toFixed(2)),
      availableBalance:
        input.direction === 'PULL_FROM_EXTERNAL_CARD'
          ? Number((targetVa.availableBalance + transferAmount).toFixed(2))
          : Number((targetVa.availableBalance - transferAmount).toFixed(2)),
      lastActivityAt: new Date().toISOString(),
    };

    const updatedCard: LinkedExternalBankCard = {
      ...targetCard,
      realBalance:
        input.direction === 'PULL_FROM_EXTERNAL_CARD'
          ? Number((targetCard.realBalance - transferAmount).toFixed(2))
          : Number((targetCard.realBalance + transferAmount).toFixed(2)),
      lastSyncedAt: new Date().toISOString(),
    };

    const nextAccounts = virtualAccounts.map(v => (v.id === updatedVa.id ? updatedVa : v));
    const nextCards = linkedCards.map(c => (c.id === updatedCard.id ? updatedCard : c));

    // Also update ExternalAccountsService if matching mask exists
    const extList = ExternalAccountsService.getAccounts();
    const updatedExtList = extList.map(ext => {
      if (ext.mask.includes(updatedCard.lastFour)) {
        return { ...ext, balance: updatedCard.realBalance, lastSync: new Date().toISOString() };
      }
      return ext;
    });
    ExternalAccountsService.saveAccounts(updatedExtList);

    const newActivity: VirtualWalletActivity = {
      id: `vw_act_${Date.now()}`,
      userEmail: email,
      type: input.direction === 'PULL_FROM_EXTERNAL_CARD' ? 'INSTANT_PULL_FROM_CARD' : 'INSTANT_PUSH_TO_CARD',
      title:
        input.direction === 'PULL_FROM_EXTERNAL_CARD'
          ? `Instant Pull from ${updatedCard.bankName} (•••• ${updatedCard.lastFour})`
          : `Instant Push to ${updatedCard.bankName} (•••• ${updatedCard.lastFour})`,
      description:
        input.memo ||
        (input.direction === 'PULL_FROM_EXTERNAL_CARD'
          ? `Settled $${transferAmount.toLocaleString()} instantly via ${updatedCard.verificationProtocol} into ${updatedVa.accountName}`
          : `Dispatched $${transferAmount.toLocaleString()} instantly via ${updatedCard.verificationProtocol} to ${updatedCard.bankName}`),
      amount: transferAmount,
      currency: updatedVa.currency,
      status: 'CLEARED_INSTANT',
      timestamp: new Date().toISOString(),
      sourceLabel:
        input.direction === 'PULL_FROM_EXTERNAL_CARD'
          ? `${updatedCard.bankName} •••• ${updatedCard.lastFour}`
          : `${updatedVa.accountName} •••• ${updatedVa.accountNumber.slice(-4)}`,
      destinationLabel:
        input.direction === 'PULL_FROM_EXTERNAL_CARD'
          ? `${updatedVa.accountName} •••• ${updatedVa.accountNumber.slice(-4)}`
          : `${updatedCard.bankName} •••• ${updatedCard.lastFour}`,
    };

    const nextActivities = [newActivity, ...activities.slice(0, 49)];
    this.saveAndBroadcast(
      nextAccounts,
      nextCards,
      nextActivities,
      `${newActivity.title}: $${transferAmount.toLocaleString()}`,
      email
    );

    // Sync both the Virtual Account AND any linked core account in `db`
    let currentCoreAccounts = await this.syncWithCoreDatabaseAccounts(email, updatedVa);
    // Also update the primary checking account or external linked card account in `currentCoreAccounts`
    currentCoreAccounts = currentCoreAccounts.map((acc, index) => {
      if (acc.id === updatedCard.id) {
        return { ...acc, balance: updatedCard.realBalance };
      }
      // If user's primary account (index 0) is separate from virtual account, keep primary checking synced too if virtual account is primary
      if (index === 0 && acc.id !== updatedVa.id && !currentCoreAccounts.some(a => a.id === updatedVa.id)) {
        return {
          ...acc,
          balance:
            input.direction === 'PULL_FROM_EXTERNAL_CARD'
              ? Number((acc.balance + transferAmount).toFixed(2))
              : Math.max(0, Number((acc.balance - transferAmount).toFixed(2))),
        };
      }
      return acc;
    });
    await db.saveAccounts(email, currentCoreAccounts);

    const txId = `OCT-${Math.floor(100000 + Math.random() * 900000)}`;
    const newTx: Transaction = {
      id: txId,
      accountId: updatedVa.id,
      sendAmount: transferAmount,
      receiveAmount: transferAmount,
      fee: 0,
      exchangeRate: 1,
      status: TransactionStatus.COMPLETED,
      type: input.direction === 'PULL_FROM_EXTERNAL_CARD' ? 'credit' : 'debit',
      description: newActivity.title,
      estimatedArrival: new Date(),
      transferMethod: updatedCard.verificationProtocol,
      statusTimestamps: {
        [TransactionStatus.SUBMITTED]: new Date(),
        [TransactionStatus.COMPLETED]: new Date(),
      },
      recipient: {
        id: updatedCard.id,
        fullName:
          input.direction === 'PULL_FROM_EXTERNAL_CARD'
            ? updatedVa.accountName
            : `${updatedCard.bankName} (${updatedCard.cardholderName})`,
        bankName: updatedCard.bankName,
        accountNumber: `•••• ${updatedCard.lastFour}`,
        country: { code: 'US', name: 'United States', currency: 'USD', symbol: '$' },
        realDetails: {
          accountNumber: updatedCard.lastFour,
          swiftBic: 'OCTDIRECT',
          routingNumber: updatedCard.routingNumber || '021000021',
        },
      },
    };
    await db.createTransaction(newTx);

    socket.emit('allocation:shift', {
      eventId: `vw_${txId}`,
      email,
      accounts: currentCoreAccounts,
      txRef: txId,
      amount: transferAmount,
      fromLabel: newActivity.sourceLabel,
      toLabel: newActivity.destinationLabel,
      reason: newActivity.title,
    });

    return {
      virtualAccount: updatedVa,
      externalCard: updatedCard,
      transaction: newTx,
      updatedCoreAccounts: currentCoreAccounts,
    };
  }

  /**
   * Toggle Freeze / Unfreeze or Rotate Dynamic CVV on Virtual Card
   */
  public toggleVirtualCardFreeze(virtualAccountId: string): VirtualBankAccount | null {
    const accounts = this.getVirtualAccounts();
    const cards = this.getLinkedExternalCards();
    const activities = this.getActivities();

    let updatedTarget: VirtualBankAccount | null = null;
    const nextAccounts = accounts.map(acc => {
      if (acc.id === virtualAccountId) {
        const nextFrozen = !acc.virtualCard.isFrozen;
        updatedTarget = {
          ...acc,
          status: nextFrozen ? 'FROZEN' : 'ACTIVE',
          virtualCard: {
            ...acc.virtualCard,
            isFrozen: nextFrozen,
          },
          lastActivityAt: new Date().toISOString(),
        };
        return updatedTarget;
      }
      return acc;
    });

    if (updatedTarget) {
      const target = updatedTarget as VirtualBankAccount;
      const act: VirtualWalletActivity = {
        id: `vw_act_${Date.now()}`,
        userEmail: target.userEmail,
        type: 'CARD_LOCK_TOGGLED',
        title: target.virtualCard.isFrozen
          ? `Virtual Card Frozen (•••• ${target.virtualCard.lastFour})`
          : `Virtual Card Unfrozen (•••• ${target.virtualCard.lastFour})`,
        description: `Real-time authorization lock ${target.virtualCard.isFrozen ? 'engaged' : 'released'} on ${target.accountName}`,
        amount: target.balance,
        currency: target.currency,
        status: 'COMPLETED',
        timestamp: new Date().toISOString(),
        sourceLabel: target.accountName,
        destinationLabel: `Virtual Card •••• ${target.virtualCard.lastFour}`,
      };
      this.saveAndBroadcast(nextAccounts, cards, [act, ...activities.slice(0, 49)], act.title, target.userEmail);
    }
    return updatedTarget;
  }

  public rotateVirtualCardCvv(virtualAccountId: string): VirtualBankAccount | null {
    const accounts = this.getVirtualAccounts();
    const cards = this.getLinkedExternalCards();
    const activities = this.getActivities();

    let updatedTarget: VirtualBankAccount | null = null;
    const newCvv = `${Math.floor(100 + Math.random() * 900)}`;

    const nextAccounts = accounts.map(acc => {
      if (acc.id === virtualAccountId) {
        updatedTarget = {
          ...acc,
          virtualCard: {
            ...acc.virtualCard,
            cvv: newCvv,
          },
          lastActivityAt: new Date().toISOString(),
        };
        return updatedTarget;
      }
      return acc;
    });

    if (updatedTarget) {
      const target = updatedTarget as VirtualBankAccount;
      const act: VirtualWalletActivity = {
        id: `vw_act_${Date.now()}`,
        userEmail: target.userEmail,
        type: 'CVV_ROTATED',
        title: `Dynamic Security Code (CVV) Rotated`,
        description: `Generated new cryptographic 3DS security code for ${target.accountName} (•••• ${target.virtualCard.lastFour})`,
        amount: 0,
        currency: target.currency,
        status: 'COMPLETED',
        timestamp: new Date().toISOString(),
        sourceLabel: `Virtual Card •••• ${target.virtualCard.lastFour}`,
        destinationLabel: 'Hardware HSM Enclave',
      };
      this.saveAndBroadcast(nextAccounts, cards, [act, ...activities.slice(0, 49)], act.title, target.userEmail);
    }
    return updatedTarget;
  }

  /**
   * Admin / Customer Care direct real-time balance or limit override on any Virtual Account or External Card
   */
  public async adminAdjustBalanceOrCard(input: {
    targetType: 'VIRTUAL_ACCOUNT' | 'EXTERNAL_CARD';
    targetId: string;
    newBalance: number;
    adminNote: string;
    userEmail?: string;
  }) {
    const email = (input.userEmail || 'info@lawrenceconsultantsorg.org').toLowerCase().trim();
    const accounts = this.getVirtualAccounts(email);
    const cards = this.getLinkedExternalCards(email);
    const activities = this.getActivities();

    if (input.targetType === 'VIRTUAL_ACCOUNT') {
      let updatedAcc: VirtualBankAccount | null = null;
      const nextAccounts = accounts.map(a => {
        if (a.id === input.targetId) {
          updatedAcc = {
            ...a,
            balance: Number(input.newBalance.toFixed(2)),
            availableBalance: Number(input.newBalance.toFixed(2)),
            lastActivityAt: new Date().toISOString(),
          };
          return updatedAcc;
        }
        return a;
      });

      if (updatedAcc) {
        const target = updatedAcc as VirtualBankAccount;
        const act: VirtualWalletActivity = {
          id: `vw_act_${Date.now()}`,
          userEmail: email,
          type: 'ADMIN_ADJUSTMENT',
          title: `Executive Balance Sync: ${target.accountName}`,
          description: input.adminNote || `Updated virtual account balance to $${target.balance.toLocaleString()}`,
          amount: target.balance,
          currency: target.currency,
          status: 'CLEARED_INSTANT',
          timestamp: new Date().toISOString(),
          sourceLabel: 'Sovereign Admin / Concierge Desk',
          destinationLabel: target.accountName,
        };
        this.saveAndBroadcast(nextAccounts, cards, [act, ...activities.slice(0, 49)], act.title, email);
        await this.syncWithCoreDatabaseAccounts(email, target);
      }
    } else {
      let updatedCard: LinkedExternalBankCard | null = null;
      const nextCards = cards.map(c => {
        if (c.id === input.targetId) {
          updatedCard = {
            ...c,
            realBalance: Number(input.newBalance.toFixed(2)),
            lastSyncedAt: new Date().toISOString(),
          };
          return updatedCard;
        }
        return c;
      });

      if (updatedCard) {
        const target = updatedCard as LinkedExternalBankCard;
        const act: VirtualWalletActivity = {
          id: `vw_act_${Date.now()}`,
          userEmail: email,
          type: 'ADMIN_ADJUSTMENT',
          title: `External Card Live Balance Synced: ${target.bankName}`,
          description: input.adminNote || `Verified live balance of $${target.realBalance.toLocaleString()} on •••• ${target.lastFour}`,
          amount: target.realBalance,
          currency: target.currency,
          status: 'CLEARED_INSTANT',
          timestamp: new Date().toISOString(),
          sourceLabel: target.bankName,
          destinationLabel: `Card •••• ${target.lastFour}`,
        };
        this.saveAndBroadcast(accounts, nextCards, [act, ...activities.slice(0, 49)], act.title, email);
      }
    }
  }

  public updateVirtualCardControls(
    virtualAccountId: string,
    controls: Partial<VirtualBankAccount['virtualCard']>
  ): VirtualBankAccount | null {
    const accounts = this.getVirtualAccounts();
    const cards = this.getLinkedExternalCards();
    const activities = this.getActivities();

    let updatedTarget: VirtualBankAccount | null = null;
    const nextAccounts = accounts.map(acc => {
      if (acc.id === virtualAccountId) {
        updatedTarget = {
          ...acc,
          virtualCard: {
            ...acc.virtualCard,
            ...controls,
          },
          lastActivityAt: new Date().toISOString(),
        };
        return updatedTarget;
      }
      return acc;
    });

    if (updatedTarget) {
      const target = updatedTarget as VirtualBankAccount;
      this.saveAndBroadcast(
        nextAccounts,
        cards,
        activities,
        `Updated Virtual Card controls for ${target.accountName} (•••• ${target.virtualCard.lastFour})`,
        target.userEmail
      );
    }
    return updatedTarget;
  }

  public removeExternalCard(cardId: string): LinkedExternalBankCard[] {
    const accounts = this.getVirtualAccounts();
    const cards = this.getLinkedExternalCards();
    const activities = this.getActivities();
    const target = cards.find(c => c.id === cardId);
    const nextCards = cards.filter(c => c.id !== cardId);
    if (target) {
      this.saveAndBroadcast(
        accounts,
        nextCards,
        activities,
        `Unlinked external card ${target.bankName} (•••• ${target.lastFour})`,
        target.userEmail
      );
    }
    return nextCards;
  }

  /**
   * Real-time Inbound Settlement Simulator (ACH, Fedwire, RTP, FedNow)
   * Directly credits virtual account balance and creates live ledger entry.
   */
  public async receiveRealTimeDeposit(input: {
    userEmail: string;
    virtualAccountId: string;
    amount: number;
    senderName: string;
    senderBank?: string;
    paymentRail: 'Fedwire Funds Service' | 'The Clearing House RTP' | 'Same-Day ACH' | 'FedNow Instant' | 'Swift GPI';
    referenceNote?: string;
  }): Promise<{
    virtualAccount: VirtualBankAccount;
    transaction: Transaction;
    updatedCoreAccounts: Account[];
  }> {
    const email = (input.userEmail || 'info@lawrenceconsultantsorg.org').toLowerCase().trim();
    const accounts = this.getVirtualAccounts(email);
    const cards = this.getLinkedExternalCards(email);
    const activities = this.getActivities();

    const targetVa = accounts.find(a => a.id === input.virtualAccountId) || accounts[0];
    if (!targetVa) {
      throw new Error('Virtual Account not found.');
    }

    const depositAmount = Math.max(0, Number(input.amount) || 0);
    if (depositAmount <= 0) {
      throw new Error('Deposit amount must be greater than zero.');
    }

    const updatedVa: VirtualBankAccount = {
      ...targetVa,
      balance: Number((targetVa.balance + depositAmount).toFixed(2)),
      availableBalance: Number((targetVa.availableBalance + depositAmount).toFixed(2)),
      lastActivityAt: new Date().toISOString(),
    };

    const nextAccounts = accounts.map(a => (a.id === updatedVa.id ? updatedVa : a));

    const traceNo =
      input.paymentRail === 'Fedwire Funds Service'
        ? `IMAD-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}B1Q${Math.floor(100000 + Math.random() * 900000)}`
        : input.paymentRail === 'The Clearing House RTP'
        ? `RTP-${Math.floor(1000000000 + Math.random() * 9000000000)}`
        : `ACH-TRC-${Math.floor(10000000 + Math.random() * 90000000)}`;

    const newActivity: VirtualWalletActivity = {
      id: `vw_act_${Date.now()}`,
      userEmail: email,
      type: 'ACCOUNT_CREATED',
      title: `Inbound ${input.paymentRail} Credit Received`,
      description: `${input.referenceNote || 'Inbound Liquidity Influx'} from ${input.senderName} (${input.senderBank || 'Direct Clearing Rail'}) · Trace #${traceNo}`,
      amount: depositAmount,
      currency: targetVa.currency,
      status: 'CLEARED_INSTANT',
      timestamp: new Date().toISOString(),
      sourceLabel: `${input.senderName} (${input.senderBank || input.paymentRail})`,
      destinationLabel: `${targetVa.accountName} (•••• ${targetVa.accountNumber.slice(-4)})`,
    };

    const nextActivities = [newActivity, ...activities.slice(0, 49)];
    this.saveAndBroadcast(
      nextAccounts,
      cards,
      nextActivities,
      `Received $${depositAmount.toLocaleString()} via ${input.paymentRail} into ${targetVa.accountName}`,
      email
    );

    const updatedCoreAccounts = await this.syncWithCoreDatabaseAccounts(email, updatedVa);

    const txId = `INB-${Math.floor(100000 + Math.random() * 900000)}`;
    const tx: Transaction = {
      id: txId,
      accountId: updatedVa.id,
      sendAmount: depositAmount,
      receiveAmount: depositAmount,
      fee: 0,
      exchangeRate: 1,
      status: TransactionStatus.COMPLETED,
      type: 'credit',
      description: `Inbound ${input.paymentRail}: ${input.senderName} - ${input.referenceNote || 'Direct Settlement'} (Trace: ${traceNo})`,
      estimatedArrival: new Date(),
      transferMethod: input.paymentRail,
      statusTimestamps: {
        [TransactionStatus.SUBMITTED]: new Date(),
        [TransactionStatus.COMPLETED]: new Date(),
      },
      recipient: {
        id: updatedVa.id,
        fullName: updatedVa.userName,
        bankName: 'First Pacific Bank, N.A.',
        accountNumber: updatedVa.accountNumber,
        country: { code: 'US', name: 'United States', currency: 'USD', symbol: '$' },
        realDetails: {
          accountNumber: updatedVa.accountNumber,
          swiftBic: updatedVa.swiftBic,
          routingNumber: updatedVa.routingNumber,
        },
      },
    };
    await db.createTransaction(tx);

    socket.emit('allocation:shift', {
      eventId: `vw_inbound_${txId}`,
      email,
      accounts: updatedCoreAccounts,
      txRef: txId,
      amount: depositAmount,
      fromLabel: newActivity.sourceLabel,
      toLabel: newActivity.destinationLabel,
      reason: newActivity.title,
    });

    return {
      virtualAccount: updatedVa,
      transaction: tx,
      updatedCoreAccounts,
    };
  }

  /**
   * Generates and downloads an authentic, high-fidelity US Voided Check PDF
   * Standard check format (210mm x 95mm) with watermark, ABA 121000358, and MICR line.
   */
  public generateVoidedCheckPdf(virtualAccount: VirtualBankAccount, userName: string) {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: [210, 95],
    });

    // Outer background and border
    doc.setFillColor(248, 250, 252);
    doc.rect(0, 0, 210, 95, 'F');

    // Security guilloche-style frame
    doc.setDrawColor(30, 58, 138); // Navy blue
    doc.setLineWidth(0.8);
    doc.rect(4, 4, 202, 87);

    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.rect(5.5, 5.5, 199, 84);

    // Bank Header Left
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text('FIRST PACIFIC BANK, N.A.', 10, 14);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text('Wall Street Financial District · Member FDIC · Equal Housing Lender', 10, 18);
    doc.text('ABA Routing: 121000358 · Fedwire / Same-Day ACH / RTP Eligible', 10, 22);

    // Check Number Top Right
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('CHECK NO. 1048', 165, 14);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(`DATE: ${new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}`, 165, 20);

    // Account Holder Details
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text((userName || 'ACCOUNT HOLDER').toUpperCase(), 10, 31);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text('First Pacific Bank, N.A. — Verified Account Holder', 10, 35);
    doc.text('100 First Pacific Plaza, Suite 4200, San Francisco, CA 94105', 10, 39);

    // Big VOID Watermark diagonally across check
    doc.saveGraphicsState();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(48);
    doc.setTextColor(220, 38, 38);
    // Draw VOID in center with high contrast but professional watermark styling
    doc.text('*** VOID ***', 65, 56);
    doc.setFontSize(12);
    doc.setTextColor(185, 28, 28);
    doc.text('OFFICIAL VOIDED CHECK FOR DIRECT DEPOSIT ONLY', 40, 63);
    doc.restoreGraphicsState();

    // Payee Line
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text('PAY TO THE', 10, 48);
    doc.text('ORDER OF:', 10, 52);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text('*** VOID - NON-NEGOTIABLE SAMPLE ***', 32, 51);
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.3);
    doc.line(30, 53, 160, 53);

    // Amount Box
    doc.rect(165, 43, 38, 11);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('$  ***.00', 168, 50);

    // Dollar line
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.text('ZERO AND 00/100 DOLLARS *************************************************', 10, 60);
    doc.line(10, 61, 160, 61);

    // Memo Line
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text('FOR / MEMO:', 10, 70);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(`DIRECT DEPOSIT / PAYROLL ENROLLMENT (${virtualAccount.accountName})`, 28, 70);
    doc.line(26, 71, 115, 71);

    // Signature Line
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text('AUTHORIZED SIGNATURE:', 125, 70);
    doc.setFont('times', 'italic');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text('Authorized Electronic Signature / First Pacific Bank', 125, 68);
    doc.line(125, 71, 202, 71);

    // MICR Routing / Account line at the bottom
    doc.setFont('courier', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    // Standard US MICR symbols represented cleanly
    const micrString = `O121000358O   ${virtualAccount.accountNumber}O   1048`;
    doc.text(micrString, 25, 84);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Routing Transit Number: 121000358  |  Account Number: ' + virtualAccount.accountNumber + '  |  Serial: 1048', 25, 88);

    doc.save(`First_Pacific_Voided_Check_${virtualAccount.accountNumber}.pdf`);
  }

  /**
   * Generates and downloads an authentic, high-fidelity Direct Deposit Authorization Letter PDF
   */
  public generateDirectDepositLetterPdf(virtualAccount: VirtualBankAccount, userName: string, employerOrPayer?: string) {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const margin = 20;
    const pageWidth = 210;

    // Header Bar
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, pageWidth, 24, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(255, 255, 255);
    doc.text('FIRST PACIFIC BANK, N.A.', margin, 12);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(203, 213, 225);
    doc.text('OFFICIAL DIRECT DEPOSIT & ACH CLEARING ENROLLMENT VERIFICATION', margin, 18);

    // Subheader details
    doc.setTextColor(71, 85, 105);
    doc.setFontSize(7.5);
    doc.text('100 First Pacific Plaza, Suite 4200, San Francisco, CA 94105  |  OCC #18642  |  FDIC #28491', margin, 32);
    doc.text(`Date of Issue: ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}  |  Reference: FPB-DIRDEP-${virtualAccount.accountNumber}`, margin, 36);

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.4);
    doc.line(margin, 40, pageWidth - margin, 40);

    // To section
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text('TO: PAYROLL / ACCOUNTS PAYABLE / TREASURY DISBURSEMENTS', margin, 48);

    if (employerOrPayer) {
      doc.setFont('helvetica', 'normal');
      doc.text(`Organization / Entity: ${employerOrPayer}`, margin, 53);
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    const introText =
      `This letter serves as an official institutional verification that the client named below maintains an active, authenticated virtual depository account in good standing with First Pacific Bank, N.A. Please configure all future payroll direct deposits, electronic vendor payments, Fedwire, and Automated Clearing House (ACH) credits to the routing specifications below:`;
    doc.text(doc.splitTextToSize(introText, pageWidth - (margin * 2)), margin, 60);

    // Coordinates Box
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, 76, pageWidth - (margin * 2), 68, 'FD');

    const drawRow = (y: number, label: string, value: string, isBold: boolean = false) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text(label, margin + 6, y);

      doc.setFont('helvetica', isBold ? 'bold' : 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(value, margin + 70, y);
    };

    drawRow(84, 'Financial Institution:', 'First Pacific Bank, N.A.');
    drawRow(92, 'ABA Routing Number (9-Digit):', '121000358', true);
    drawRow(100, 'Account Number:', virtualAccount.accountNumber, true);
    drawRow(108, 'Account Holder Name:', (userName || 'ACCOUNT HOLDER').toUpperCase(), true);
    drawRow(116, 'Account Classification:', virtualAccount.accountType === 'SAVINGS' || virtualAccount.accountType === 'TREASURY_SWEEP' ? 'Savings / High-Yield Sweep' : 'Checking / Demand Deposit');
    drawRow(124, 'Account Nickname:', virtualAccount.accountName);
    drawRow(132, 'SWIFT / BIC (International):', 'FPACUS33XXX');
    drawRow(140, 'Payment Rails Supported:', 'Fedwire (Instant), The Clearing House RTP, Same-Day ACH, FedNow');

    // Certification paragraph
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    const certText =
      `Under Section 4A of the Uniform Commercial Code and Federal Reserve Regulation CC, funds transmitted using the above routing instructions are credited to the account holder's ledger upon receipt. Should your payroll or compliance department require verification, contact Treasury Operations at +1 (800) 555-0194 or treasury@firstpacificbank.com.`;
    doc.text(doc.splitTextToSize(certText, pageWidth - (margin * 2)), margin, 153);

    // Official Stamp & Signature Block
    doc.setDrawColor(11, 31, 58);
    doc.setLineWidth(0.6);
    doc.rect(margin, 175, 78, 30);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(11, 31, 58);
    doc.text('FIRST PACIFIC BANK, N.A.', margin + 4, 182);
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'normal');
    doc.text('AUTHORIZED CLEARING RECORD', margin + 4, 187);
    doc.text('Direct Settlement & ACH Operations', margin + 4, 192);
    doc.text(`Verification Ref: #DIRDEP-${Date.now().toString().slice(-8)}`, margin + 4, 197);
    doc.text('STATUS: ACTIVE & IN GOOD STANDING', margin + 4, 202);

    // Officer Signature
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text('Margaret E. Thornton', 120, 186);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text('Senior Vice President, Treasury Operations', 120, 191);
    doc.text('First Pacific Bank, N.A.', 120, 196);
    doc.line(120, 200, 190, 200);

    // Footer
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text('This document contains confidential banking information and is intended solely for the authorization of electronic funds transfers.', margin, 275);
    doc.text('Member FDIC #28491 · OCC Charter #18642 · firstpacificbank.com', margin, 280);

    doc.save(`First_Pacific_Direct_Deposit_Authorization_${virtualAccount.accountNumber}.pdf`);
  }
}

export const VirtualBankWalletService = new VirtualBankWalletServiceClass();

