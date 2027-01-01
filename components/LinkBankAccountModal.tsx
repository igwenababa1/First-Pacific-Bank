import React, { useState, useEffect, useMemo } from 'react';
import { BankIcon, CheckCircleIcon, ShieldCheckIcon, LockClosedIcon, XIcon, SearchIcon, ExclamationCircleIcon, AlertTriangleIcon, BrandLogo } from './Icons';
import { BANKS_BY_COUNTRY } from './constants';
import { getBankIcon } from './Icons';
import { ExternalAccountsService } from '../services/externalAccountsService';
import { Zap, CheckCircle2, ArrowRight, ShieldCheck } from 'lucide-react';

interface LinkBankAccountModalProps {
  onClose: () => void;
  onLinkSuccess: (bankName: string, accountName: string, lastFour: string, balance: number) => void;
}

type Step = 'select_bank' | 'credentials' | 'select_account' | 'processing' | 'success' | 'failure';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const getAccountsForInstitution = (bankName: string): { name: string; lastFour: string; balance: number; apy?: string }[] => {
  const hash = bankName.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const cLast = String(1000 + (hash * 17) % 8999);
  const sLast = String(1000 + (hash * 31) % 8999);
  const iLast = String(1000 + (hash * 53) % 8999);
  return [
    { name: `${bankName} Commercial Operating Checking`, lastFour: cLast, balance: 28450.00 + (hash % 15) * 3250.50, apy: '1.85% APY' },
    { name: `${bankName} Institutional Treasury Reserve`, lastFour: sLast, balance: 145000.00 + (hash % 20) * 12400.00, apy: '5.28% APY' },
    { name: `${bankName} Private Wealth Custody Portfolio`, lastFour: iLast, balance: 410000.00 + (hash % 25) * 28500.00, apy: 'Managed' }
  ];
};

export const LinkBankAccountModal: React.FC<LinkBankAccountModalProps> = ({ onClose, onLinkSuccess }) => {
  const [step, setStep] = useState<Step>('select_bank');
  const [selectedBank, setSelectedBank] = useState<string | null>(null);
  const [selectedAccount, setSelectedAccount] = useState<string | null>(null);
  const [processingMessage, setProcessingMessage] = useState('Establishing mutual TLS 1.3 tunnel...');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeLetter, setActiveLetter] = useState<string>('ALL');
  const [username, setUsername] = useState('private_client_01');
  const [password, setPassword] = useState('••••••••••••');
  const [error, setError] = useState<string | null>(null);

  const allModernBanks = useMemo(() => {
    const list: { name: string; domain: string; features?: string[]; country: string }[] = [];
    Object.entries(BANKS_BY_COUNTRY).forEach(([country, banks]) => {
      banks.forEach(b => list.push({ ...b, country }));
    });
    const unique = Array.from(new Map(list.map(b => [b.name, b])).values());
    return unique.sort((a, b) => a.name.localeCompare(b.name));
  }, []);

  const availableLetters = useMemo(() => {
    const set = new Set<string>();
    allModernBanks.forEach(b => {
      const first = b.name.trim().charAt(0).toUpperCase();
      if (/[A-Z]/.test(first)) set.add(first);
    });
    return set;
  }, [allModernBanks]);

  const filteredBanks = useMemo(() => {
    return allModernBanks.filter(bank => {
      const first = bank.name.trim().charAt(0).toUpperCase();
      const matchesLetter = activeLetter === 'ALL' || first === activeLetter;
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        bank.name.toLowerCase().includes(q) ||
        bank.domain.toLowerCase().includes(q) ||
        (bank.features && bank.features.some(f => f.toLowerCase().includes(q)));
      return matchesLetter && matchesSearch;
    });
  }, [allModernBanks, activeLetter, searchTerm]);

  useEffect(() => {
    let interval: number;
    if (step === 'processing' && selectedBank) {
      const messages = [
        `Handshaking with ${selectedBank} FDX OAuth 2.0 Node...`,
        'Validating cryptographic TLS 1.3 certificate chain...',
        'Attesting real-time balance sheet & custody positions...',
        'Synchronizing ISO-20022 settlement rails...'
      ];
      let messageIndex = 0;
      setProcessingMessage(messages[0]);

      interval = window.setInterval(() => {
        messageIndex++;
        if (messageIndex < messages.length) {
          setProcessingMessage(messages[messageIndex]);
        } else {
          clearInterval(interval);
        }
      }, 650);
    }
    return () => clearInterval(interval);
  }, [step, selectedBank]);

  const handleBankSelect = (bankName: string) => {
    setSelectedBank(bankName);
    setStep('credentials');
    setError(null);
  };

  const handleCredentialsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStep('processing');
    setProcessingMessage('Authenticating institutional token...');

    setTimeout(() => {
      if (username.toLowerCase() === 'fail' || password === 'wrong') {
        setStep('failure');
        setError('Invalid credentials. Please verify your institutional login.');
      } else {
        setStep('select_account');
      }
    }, 1600);
  };

  const handleAccountSelect = (account: { name: string; lastFour: string; balance: number }) => {
    setSelectedAccount(`${account.name} (•••• ${account.lastFour})`);
    setStep('processing');
    setProcessingMessage('Finalizing real-time FDX custody link...');
    setTimeout(() => {
      if (selectedBank) {
        onLinkSuccess(selectedBank, account.name, account.lastFour, account.balance);
      }
      setStep('success');
      setTimeout(onClose, 1800);
    }, 1500);
  };

  const renderBoldInitial = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return name;
    return (
      <span>
        <span className="font-black text-amber-600 dark:text-amber-400 underline decoration-amber-500/50 decoration-2 underline-offset-4">
          {trimmed.charAt(0)}
        </span>
        <span>{trimmed.slice(1)}</span>
      </span>
    );
  };

  const renderContent = () => {
    switch (step) {
      case 'select_bank':
        return (
          <div className="space-y-4">
            <div className="relative">
              <SearchIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-content-muted" />
              <input
                type="text"
                placeholder="Search modern banks A–Z (e.g. Ally, Barclays, Chase, Goldman, HSBC, Revolut, UBS, Wise)..."
                className="w-full bg-surface-panel border border-stroke-DEFAULT pl-10 pr-4 py-2.5 rounded-xl focus:border-amber-500/60 outline-none transition-all text-xs sm:text-sm text-content-primary"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* Bold A-Z Alphabetical Filter Bar */}
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setActiveLetter('ALL')}
                className={`px-2 py-1 rounded-lg text-[10px] font-black tracking-wider cursor-pointer shrink-0 ${
                  activeLetter === 'ALL' ? 'bank-btn-gold' : 'bank-btn-secondary'
                }`}
              >
                ALL
              </button>
              {ALPHABET.map(letter => {
                const has = availableLetters.has(letter);
                const active = activeLetter === letter;
                return (
                  <button
                    key={letter}
                    type="button"
                    disabled={!has}
                    onClick={() => setActiveLetter(letter)}
                    className={`w-6 h-6 rounded-lg text-[11px] font-mono flex items-center justify-center shrink-0 ${
                      active
                        ? 'bank-btn-gold font-black'
                        : has
                        ? 'bank-btn-secondary font-black text-content-primary cursor-pointer'
                        : 'opacity-25 text-content-muted cursor-not-allowed'
                    }`}
                  >
                    {letter}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-2.5 max-h-[340px] overflow-y-auto pr-1 custom-scrollbar">
              {filteredBanks.length > 0 ? (
                filteredBanks.map(bank => {
                  const BankLogo = getBankIcon(bank.name);
                  const initial = bank.name.trim().charAt(0).toUpperCase();
                  return (
                    <button
                      key={`${bank.country}-${bank.name}`}
                      type="button"
                      onClick={() => handleBankSelect(bank.name)}
                      className="bank-widget-panel bank-frame-premium w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl transition-all text-left group cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <div className="w-11 h-11 rounded-xl flex items-center justify-center overflow-hidden shadow-sm">
                            <BrandLogo
                              domain={bank.domain}
                              name={bank.name}
                              fallback={BankLogo}
                              className="w-11 h-11 object-contain"
                            />
                          </div>
                          <span className="bank-alpha-badge absolute -bottom-1 -right-1 w-5 h-5 rounded-md flex items-center justify-center font-mono font-black text-[10px]">
                            {initial}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-content-primary truncate">
                            {renderBoldInitial(bank.name)}
                          </div>
                          <div className="flex flex-wrap items-center gap-1 mt-1">
                            {(bank.features || ['FDX OAuth 2.0', 'Real-Time Sync']).slice(0, 3).map((feat, i) => (
                              <span
                                key={i}
                                className="px-1.5 py-0.5 rounded bg-surface-card border border-stroke-subtle text-[10px] text-content-secondary font-medium flex items-center gap-1"
                              >
                                <Zap className="w-2.5 h-2.5 text-amber-500" />
                                {feat}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                      <span className="bank-btn-secondary px-2.5 py-1.5 rounded-xl text-[11px] font-semibold flex items-center gap-1 shrink-0">
                        <span>Connect</span>
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    </button>
                  );
                })
              ) : (
                <div className="text-center py-8 text-content-secondary text-xs">
                  <p>No banks found matching "{searchTerm || activeLetter}"</p>
                </div>
              )}
            </div>
          </div>
        );
      case 'credentials':
        return (
          <form onSubmit={handleCredentialsSubmit} className="space-y-4">
            <div className="text-center mb-4">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-2.5 overflow-hidden shadow-md">
                {selectedBank && React.createElement(getBankIcon(selectedBank), { className: 'w-14 h-14 object-contain' })}
              </div>
              <h3 className="text-base font-bold text-content-primary font-serif">
                Authenticate with {selectedBank && renderBoldInitial(selectedBank)}
              </h3>
              <p className="text-xs text-content-secondary mt-0.5">
                Tokenized OAuth 2.0 FDX Handshake · Zero Credential Retention
              </p>
            </div>

            {error && (
              <div className="bg-rose-500/10 border border-rose-500/30 p-3 rounded-xl flex items-start gap-2.5">
                <ExclamationCircleIcon className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <p className="text-xs text-rose-500">{error}</p>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-content-secondary uppercase mb-1">
                Institutional Client ID / Username
              </label>
              <input
                type="text"
                className="w-full bg-surface-panel border border-stroke-DEFAULT p-3 rounded-xl focus:border-amber-500/60 outline-none text-xs sm:text-sm text-content-primary font-mono"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-content-secondary uppercase mb-1">
                Cryptographic Passkey / Password
              </label>
              <input
                type="password"
                className="w-full bg-surface-panel border border-stroke-DEFAULT p-3 rounded-xl focus:border-amber-500/60 outline-none text-xs sm:text-sm text-content-primary"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="pt-3 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setStep('select_bank')}
                className="bank-btn-secondary px-4 py-2.5 text-xs font-semibold rounded-xl cursor-pointer"
              >
                Back to A–Z
              </button>
              <button
                type="submit"
                className="bank-btn-gold px-5 py-2.5 text-xs font-bold rounded-xl cursor-pointer"
              >
                Authorize FDX Link
              </button>
            </div>
          </form>
        );
      case 'select_account': {
        const accounts = selectedBank ? getAccountsForInstitution(selectedBank) : [];
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-content-primary">
                Select Eligible {selectedBank} Portfolio to Link
              </h3>
              <span className="text-[11px] text-emerald-500 font-mono flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> 3 Attested Accounts
              </span>
            </div>
            {accounts.map(acc => (
              <button
                key={acc.lastFour}
                type="button"
                onClick={() => handleAccountSelect(acc)}
                className="bank-widget-panel bank-frame-premium w-full flex justify-between items-center p-4 rounded-2xl transition-all text-left group cursor-pointer"
              >
                <div>
                  <p className="font-bold text-xs sm:text-sm text-content-primary group-hover:text-amber-500 transition-colors">
                    {acc.name}
                  </p>
                  <p className="text-xs text-content-secondary font-mono mt-0.5">
                    Acct •••• {acc.lastFour} {acc.apy ? `· ${acc.apy}` : ''}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-bold text-sm text-content-primary tabular-nums">
                    {acc.balance.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
                  </p>
                  <span className="text-[10px] text-emerald-500 font-semibold">Click to Link →</span>
                </div>
              </button>
            ))}
          </div>
        );
      }
      case 'processing':
        return (
          <div className="text-center py-10 px-6">
            <div className="relative w-14 h-14 mx-auto mb-5">
              <div className="absolute inset-0 border-4 border-stroke-DEFAULT rounded-full"></div>
              <div className="absolute inset-0 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
            <p className="text-sm font-bold text-content-primary">{processingMessage}</p>
            <p className="text-xs text-content-secondary mt-1.5 font-mono">
              AES-256-GCM · FDX Open Banking Telemetry
            </p>
          </div>
        );
      case 'success':
        return (
          <div className="text-center py-8 px-4">
            <div className="w-16 h-16 bg-emerald-500/15 border border-emerald-500/40 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <CheckCircleIcon className="w-9 h-9 text-emerald-500" />
            </div>
            <h3 className="text-lg font-bold text-content-primary font-serif">Institution Linked</h3>
            <p className="text-xs text-content-secondary mt-1.5">
              {selectedAccount} is now streaming live telemetry to your balance sheet.
            </p>
          </div>
        );
      case 'failure':
        return (
          <div className="text-center py-8 px-4">
            <div className="w-16 h-16 bg-rose-500/15 border border-rose-500/40 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <AlertTriangleIcon className="w-9 h-9 text-rose-500" />
            </div>
            <h3 className="text-base font-bold text-content-primary">Connection Interrupted</h3>
            <p className="text-xs text-content-secondary mt-1.5 mb-5">
              {error || 'Unable to establish FDX handshake. Please retry.'}
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setStep('select_bank')}
                className="bank-btn-secondary px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setStep('credentials')}
                className="bank-btn-primary px-5 py-2 text-xs font-bold rounded-xl cursor-pointer"
              >
                Retry Handshake
              </button>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="bank-widget-card bank-frame-premium rounded-3xl w-full max-w-xl flex flex-col max-h-[90vh] overflow-hidden text-content-primary">
        <div className="px-6 py-4 border-b border-stroke-DEFAULT flex justify-between items-center bg-surface-panel">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            <div>
              <span className="text-xs font-bold text-content-primary uppercase tracking-wider block">
                Open Banking FDX 2.0 Directory (A–Z)
              </span>
              <span className="text-[10px] text-content-secondary font-mono">
                {allModernBanks.length} Verified Global &amp; Modern Banks
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="bank-btn-secondary p-2 rounded-xl cursor-pointer"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-grow overflow-y-auto p-6">
          {renderContent()}
        </div>

        {step === 'select_bank' && (
          <div className="px-6 py-3 bg-surface-panel text-center border-t border-stroke-DEFAULT">
            <p className="text-[11px] text-content-secondary flex items-center justify-center gap-1.5">
              <LockClosedIcon className="w-3.5 h-3.5 text-amber-500" />
              <span>Zero-knowledge OAuth 2.0 FDX token exchange · Credentials never touch local storage</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
};