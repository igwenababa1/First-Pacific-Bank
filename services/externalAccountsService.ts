export interface ExternalHolding {
  symbol: string;
  name: string;
  shares: number;
  price: number;
  totalValue: number;
}

export interface ExternalAccount {
  id: string;
  institution: string;
  name: string;
  accountType: 'checking' | 'savings' | 'investment' | 'crypto' | 'credit';
  mask: string;
  balance: number;
  currency: string;
  status: 'connected' | 'syncing' | 'error' | 'reauth_required';
  lastSync: string;
  syncFrequency: 'realtime' | 'hourly' | 'daily';
  securityProtocol: 'OAuth 2.0 FDX' | 'Plaid Link Direct' | 'ISO 20022 Open Banking';
  holdings?: ExternalHolding[];
}

const STORAGE_KEY = 'prb_linked_external_accounts_v2';
const LEGACY_SEED_IDS = new Set(['ext_chase_01', 'ext_fidelity_02', 'ext_schwab_03']);

export class ExternalAccountsService {
  public static getAccounts(): ExternalAccount[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          // Strip legacy hardcoded demo/default accounts so new users always start at $0.00
          const cleaned = parsed.filter((acc: ExternalAccount) => acc && !LEGACY_SEED_IDS.has(acc.id));
          if (cleaned.length !== parsed.length) {
            this.saveAccounts(cleaned);
          }
          return cleaned;
        }
      }
    } catch (e) {
      console.warn('Failed to parse external accounts from localStorage', e);
    }
    return [];
  }

  public static saveAccounts(accounts: ExternalAccount[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
      window.dispatchEvent(new Event('external-accounts-updated'));
    } catch (e) {
      console.error('Failed to save external accounts to localStorage', e);
    }
  }

  public static addAccount(account: Omit<ExternalAccount, 'id' | 'lastSync' | 'status'>): ExternalAccount {
    const current = this.getAccounts();
    const newAcc: ExternalAccount = {
      ...account,
      id: `ext_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      lastSync: new Date().toISOString(),
      status: 'connected'
    };
    const updated = [newAcc, ...current];
    this.saveAccounts(updated);
    return newAcc;
  }

  public static removeAccount(id: string): void {
    const current = this.getAccounts();
    const updated = current.filter(a => a.id !== id);
    this.saveAccounts(updated);
  }

  public static syncAllAccounts(): Promise<ExternalAccount[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const current = this.getAccounts();
        const updated = current.map(acc => {
          // Micro-fluctuation simulation for real-time API sync
          const delta = (Math.random() - 0.48) * (acc.balance * 0.005);
          const newBalance = Math.max(100, parseFloat((acc.balance + delta).toFixed(2)));
          return {
            ...acc,
            balance: newBalance,
            lastSync: new Date().toISOString(),
            status: 'connected' as const
          };
        });
        this.saveAccounts(updated);
        resolve(updated);
      }, 1500);
    });
  }

  public static getTotalExternalPortfolioValue(): number {
    const accounts = this.getAccounts();
    return accounts.reduce((sum, a) => sum + a.balance, 0);
  }
}
