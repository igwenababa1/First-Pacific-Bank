import React, { useState, useMemo, useEffect } from 'react';
import { Account, Recipient, Transaction } from '../types';
import { SELF_RECIPIENT, STANDARD_FEE, EXCHANGE_RATES } from './constants';
import { 
    CheckCircleIcon, 
    getBankIcon, 
    UserCircleIcon, 
    SendIcon, 
    PlusIcon, 
    ChevronDownIcon, 
    WalletIcon,
    ArrowRightIcon
} from './Icons';
import { ComplianceHaltModal } from './ComplianceHaltModal';
import { RealTimePaymentVerification } from './RealTimePaymentVerification';
import { TransactionSuccessAnimation, TransactionSuccessData } from './TransactionSuccessAnimation';
import { CurrencyFlightTransferVisual } from './CurrencyFlightTransferVisual';
import { useCurrency } from '../contexts/CurrencyContext';
import { useSystemOptions } from '../hooks/useSystemOptions';
import { Haptics } from '../utils/haptics';
import { ContextTooltip } from './ContextTooltip';

interface QuickTransferProps {
    accounts: Account[];
    recipients: Recipient[];
    createTransaction: (transaction: Omit<Transaction, 'id' | 'status' | 'statusTimestamps' | 'type'>) => Promise<Transaction | null>;
    onContactSupport?: () => void;
    isAccountsLoading?: boolean;
}

export const QuickTransfer: React.FC<QuickTransferProps> = ({ accounts, recipients, createTransaction, onContactSupport, isAccountsLoading = false }) => {
    const { formatCurrency, displayCurrency } = useCurrency();
    const systemOptions = useSystemOptions();
    const availableAccounts = useMemo(
        () => accounts.filter(acc => acc?.status !== 'Suspended' && acc?.status !== 'Pending Verification' && (acc?.balance || 0) > 0),
        [accounts]
    );
    
    const quickRecipients = useMemo(() => {
        const uniqueRecipients = [SELF_RECIPIENT, ...recipients].reduce((acc, current) => {
            const x = acc.find(item => item.id === current.id);
            if (!x) {
                return acc.concat([current]);
            } else {
                return acc;
            }
        }, [] as Recipient[]);
        return uniqueRecipients.slice(0, 5);
    }, [recipients]);

    const [sourceAccountId, setSourceAccountId] = useState(availableAccounts[0]?.id || accounts[0]?.id || '');
    const [selectedRecipientId, setSelectedRecipientId] = useState(quickRecipients[0]?.id || '');
    const [amount, setAmount] = useState('');
    const [status, setStatus] = useState<'idle' | 'compliance' | 'verifying' | 'sending' | 'success'>('idle');
    const [error, setError] = useState('');
    const [showAccountDropdown, setShowAccountDropdown] = useState(false);
    const [isSuccessSeqOpen, setIsSuccessSeqOpen] = useState(false);
    const [successSeqData, setSuccessSeqData] = useState<TransactionSuccessData | null>(null);

    useEffect(() => {
        if (!accounts || accounts.length === 0) return;
        const matched = accounts.find(acc => acc.id === sourceAccountId && acc.status !== 'Suspended' && acc.status !== 'Pending Verification');
        const bestFunded = [...availableAccounts].sort((a, b) => (Number(b.balance) || 0) - (Number(a.balance) || 0))[0] || accounts[0];
        if (!matched || ((Number(matched.balance) || 0) <= 0 && bestFunded && (Number(bestFunded.balance) || 0) > 0)) {
            if (bestFunded?.id) {
                setSourceAccountId(bestFunded.id);
            }
        }
    }, [accounts, availableAccounts, sourceAccountId]);

    const sourceAccount = accounts.find(acc => acc.id === sourceAccountId) || availableAccounts[0] || accounts[0];
    const selectedRecipient = quickRecipients.find(rec => rec.id === selectedRecipientId) || quickRecipients[0];

    const numericAmount = parseFloat(amount) || 0;
    const exchangeRate = selectedRecipient ? (EXCHANGE_RATES[selectedRecipient.country.currency] || 1) : 1;
    const receiveAmount = numericAmount * exchangeRate;
    const totalCost = numericAmount > 0 ? numericAmount + STANDARD_FEE : 0;
    
    const PRESET_AMOUNTS = ['250', '1000', '2500', '5000'];

    const alternateFundedAccount = useMemo(
        () => availableAccounts.find(acc => acc.id !== sourceAccount?.id && (Number(acc.balance) || 0) >= totalCost),
        [availableAccounts, sourceAccount, totalCost]
    );

    const amountError = useMemo(() => {
        if (numericAmount <= 0 && amount !== '') return "Enter a valid amount";
        if (!sourceAccount) return "Select an account";
        if (totalCost > (sourceAccount?.balance || 0)) return "Insufficient available balance";
        return null;
    }, [numericAmount, amount, sourceAccount, totalCost]);
    
    const isAmountInvalid = amountError !== null || numericAmount <= 0;

    const handleSendClick = () => {
        if (isAmountInvalid || !selectedRecipient || !sourceAccount) return;
        setStatus('compliance');
    };

    const handleComplianceVerified = () => {
        setStatus('verifying');
        setError('');
    };

    const executeQuickTransfer = async () => {
        setStatus('sending');
        setError('');

        setTimeout(async () => {
            const newTransaction = await createTransaction({
                accountId: sourceAccount!.id,
                recipient: selectedRecipient!,
                sendAmount: numericAmount,
                receiveAmount: receiveAmount,
                receiveCurrency: selectedRecipient!.country.currency,
                fee: STANDARD_FEE,
                exchangeRate: exchangeRate,
                originalInputAmount: numericAmount,
                originalInputCurrencyCode: "USD",
                description: `Book transfer to ${selectedRecipient!.nickname || selectedRecipient!.fullName}`,
                purpose: 'Private Client Transfer',
                estimatedArrival: new Date(Date.now() + 1000 * 60 * 5),
            });

            if (newTransaction) {
                Haptics.medium().catch(() => {});
                setStatus('success');
                const animData: TransactionSuccessData = {
                    amount: numericAmount,
                    currency: displayCurrency,
                    targetCurrency: selectedRecipient?.country?.currency || displayCurrency,
                    receiveAmount: receiveAmount,
                    exchangeRate: exchangeRate,
                    sourceAccountName: sourceAccount?.nickname || sourceAccount?.type || 'Checking Account',
                    sourceAccountType: sourceAccount?.type || 'Checking',
                    sourceAccountNumber: `•••• ${sourceAccount?.accountNumber ? sourceAccount.accountNumber.slice(-4) : '4821'}`,
                    sourceInitialBalance: sourceAccount?.balance || 25000,
                    recipientName: selectedRecipient?.fullName || 'Recipient',
                    recipientBank: selectedRecipient?.bankName || 'Partner Bank',
                    recipientAccountNumber: `•••• ${selectedRecipient?.accountNumber ? selectedRecipient.accountNumber.slice(-4) : '9102'}`,
                    recipientInitialBalance: 3200,
                    referenceId: newTransaction.id || `TX-${Math.floor(10000000 + Math.random() * 90000000)}`,
                    network: selectedRecipient?.country?.currency && selectedRecipient.country.currency !== 'USD' ? 'SWIFT' : 'FedNow'
                };
                setSuccessSeqData(animData);
                setIsSuccessSeqOpen(true);

                setTimeout(() => {
                    setStatus('idle');
                    setAmount('');
                }, 3000);
            } else {
                setError('Transaction could not be completed. Please try again.');
                setStatus('idle');
            }
        }, 1600);
    };

    const RecipientAvatar: React.FC<{ recipient: Recipient }> = ({ recipient }) => {
        const isSelected = recipient.id === selectedRecipient?.id;
        const BankIconComponent = getBankIcon(recipient.bankName);

        return (
            <button
                type="button"
                onClick={() => setSelectedRecipientId(recipient.id)}
                className="group relative flex flex-col items-center space-y-2 min-w-[74px] transition-all duration-200 cursor-pointer"
                aria-label={`Select ${recipient.fullName}`}
                aria-pressed={isSelected}
            >
                <div className={`w-13 h-13 rounded-2xl flex items-center justify-center transition-all duration-200 border ${
                    isSelected 
                    ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-md' 
                    : 'bg-slate-100 dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-slate-400 dark:hover:border-white/25 hover:text-slate-950 dark:hover:text-white'
                }`}>
                    {recipient.id === SELF_RECIPIENT.id ? <UserCircleIcon className="w-7 h-7" /> : <BankIconComponent className="w-6 h-6" />}
                    
                    {isSelected && (
                        <div className="absolute -bottom-1 -right-1 bg-emerald-500 rounded-full p-0.5 border-2 border-white dark:border-[#0B0F19]">
                            <CheckCircleIcon className="w-3 h-3 text-white" />
                        </div>
                    )}
                </div>
                <span className={`text-xs font-medium truncate max-w-[74px] transition-colors ${isSelected ? 'text-slate-900 dark:text-white font-semibold' : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200'}`}>
                    {recipient.nickname?.split(' ')[0] || recipient.fullName.split(' ')[0]}
                </span>
            </button>
        );
    };

    return (
        <div id="quick-transfer-container" className="bank-widget-card bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 rounded-3xl shadow-widget hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-300 h-full flex flex-col relative w-full overflow-hidden z-10 text-slate-900 dark:text-white font-sans">
            {status === 'compliance' && (
                <ComplianceHaltModal 
                    isOpen={true}
                    amount={numericAmount}
                    onVerified={handleComplianceVerified}
                    onCancel={() => setStatus('idle')}
                    onContactSupport={onContactSupport || (() => {})}
                />
            )}

            {/* Header */}
            <div className="p-6 pb-3 flex justify-between items-center z-10 border-b border-slate-200 dark:border-slate-800">
                <div>
                    <ContextTooltip
                        title="Direct Book & Interbank Settlement"
                        category="SETTLEMENT"
                        formula="FedNow & Internal Ledger · Immediate Finality"
                        content="Direct transfers to verified beneficiaries settle immediately via internal book entry or Federal Reserve instant clearing rails."
                        side="bottom"
                        align="start"
                    >
                        <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2 cursor-help hover:text-amber-600 dark:hover:text-amber-300 transition-colors font-serif">
                            <SendIcon className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                            Instant Book & Wire Transfer
                        </h2>
                    </ContextTooltip>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Immediate disbursement to verified beneficiaries</p>
                </div>
                <div className="text-right text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">FedNow Active</span>
                </div>
            </div>

            <div className="flex-grow flex flex-col p-6 pt-4 z-10 space-y-5">
                {isAccountsLoading ? (
                    <div role="status" aria-label="Loading quick transfer" className="flex-grow flex flex-col justify-between space-y-5 animate-pulse py-2">
                        <div className="space-y-3">
                            <div className="h-3.5 w-32 rounded bg-white/10" />
                            <div className="flex gap-3">
                                {Array.from({ length: 4 }).map((_, i) => (
                                    <div key={i} className="w-13 h-13 rounded-2xl bg-white/10 shrink-0" />
                                ))}
                            </div>
                        </div>
                        <div className="space-y-3">
                            <div className="h-3.5 w-36 rounded bg-white/10" />
                            <div className="h-14 w-full rounded-xl bg-white/10" />
                            <div className="grid grid-cols-4 gap-2">
                                {Array.from({ length: 4 }).map((_, i) => (
                                    <div key={i} className="h-9 rounded-xl bg-white/10" />
                                ))}
                            </div>
                        </div>
                        <div className="h-14 w-full rounded-xl bg-white/10" />
                        <div className="h-12 w-full rounded-xl bg-white/15 mt-auto" />
                    </div>
                ) : status === 'success' ? (
                     <div className="flex-grow flex flex-col items-center justify-center text-center py-4 space-y-4">
                        <CurrencyFlightTransferVisual
                            senderName={sourceAccount?.nickname || sourceAccount?.type || 'Source Account'}
                            senderMask={sourceAccount?.accountNumber ? `•••• ${sourceAccount.accountNumber.slice(-4)}` : undefined}
                            senderCurrency={displayCurrency}
                            receiverName={selectedRecipient?.fullName || 'Recipient'}
                            receiverBank={selectedRecipient?.bankName}
                            receiverMask={selectedRecipient?.accountNumber ? `•••• ${selectedRecipient.accountNumber.slice(-4)}` : undefined}
                            receiverCurrency={selectedRecipient?.country?.currency || displayCurrency}
                            amount={numericAmount}
                            receiveAmount={receiveAmount}
                            exchangeRate={exchangeRate}
                            rail={selectedRecipient?.country?.currency && selectedRecipient.country.currency !== 'USD' ? 'SWIFT Global Corridor' : 'FedNow Instant Rail'}
                            status="completed"
                            variant="compact"
                            className="w-full text-left"
                        />
                        <div>
                            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1 font-serif">Transfer Dispatched</h3>
                            <p className="text-slate-600 dark:text-slate-300 text-xs max-w-xs leading-relaxed">
                                <span className="text-slate-900 dark:text-white font-semibold tabular-nums">{formatCurrency(numericAmount)}</span> has been credited to{' '}
                                <span className="text-slate-900 dark:text-white font-semibold">{selectedRecipient?.fullName}</span>.
                            </p>
                        </div>
                        <button 
                            onClick={() => { setStatus('idle'); setAmount(''); }}
                            className="px-5 py-2.5 bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-900 dark:text-white border border-slate-200 dark:border-white/10 rounded-xl text-xs font-semibold transition-colors"
                        >
                            Initiate Another Transfer
                        </button>
                    </div>
                ) : status === 'sending' ? (
                     <div className="flex-grow flex flex-col items-center justify-center py-4 space-y-4">
                         <CurrencyFlightTransferVisual
                            senderName={sourceAccount?.nickname || sourceAccount?.type || 'Source Account'}
                            senderMask={sourceAccount?.accountNumber ? `•••• ${sourceAccount.accountNumber.slice(-4)}` : undefined}
                            senderCurrency={displayCurrency}
                            receiverName={selectedRecipient?.fullName || 'Recipient'}
                            receiverBank={selectedRecipient?.bankName}
                            receiverMask={selectedRecipient?.accountNumber ? `•••• ${selectedRecipient.accountNumber.slice(-4)}` : undefined}
                            receiverCurrency={selectedRecipient?.country?.currency || displayCurrency}
                            amount={numericAmount}
                            receiveAmount={receiveAmount}
                            exchangeRate={exchangeRate}
                            rail={selectedRecipient?.country?.currency && selectedRecipient.country.currency !== 'USD' ? 'SWIFT Global Corridor' : 'FedNow Instant Rail'}
                            status="sending"
                            variant="compact"
                            className="w-full"
                         />
                         <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                            Transmitting settlement instructions...
                         </p>
                     </div>
                ) : status === 'verifying' ? (
                     <div className="flex-grow flex items-center justify-center -mx-4">
                         <RealTimePaymentVerification 
                            amount={numericAmount}
                            currency={selectedRecipient?.country.currency || 'USD'}
                            recipientName={selectedRecipient?.fullName || ''}
                            complianceFee={numericAmount * ((systemOptions?.complianceFeeRate !== undefined ? systemOptions.complianceFeeRate : 17) / 100)}
                            networkFee={STANDARD_FEE}
                            accountBalance={sourceAccount?.balance || 0}
                            onVerificationComplete={(success) => {
                                if (success) {
                                    executeQuickTransfer();
                                } else {
                                    setError('Verification cancelled');
                                    setStatus('idle');
                                }
                            }}
                         />
                     </div>
                ) : (
                    <>
                        {/* Beneficiary Selector */}
                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Select Beneficiary</label>
                                {selectedRecipient && (
                                    <span className="text-xs text-slate-500 dark:text-slate-400">
                                        {selectedRecipient.bankName} · {selectedRecipient.country.currency}
                                    </span>
                                )}
                            </div>
                            <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
                                {quickRecipients.map(rec => <RecipientAvatar key={rec.id} recipient={rec} />)}
                            </div>
                        </div>

                        {/* Amount Input */}
                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Transfer Amount (USD)</label>
                                {error && <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">{error}</span>}
                            </div>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                                    <span className="text-2xl font-semibold text-slate-400">$</span>
                                </div>
                                <input
                                    type="text"
                                    inputMode="decimal"
                                    autoComplete="off"
                                    value={amount}
                                    onChange={e => {
                                        setAmount(e.target.value);
                                        Haptics.selection();
                                    }}
                                    placeholder="0.00"
                                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-3.5 pl-10 pr-4 text-2xl font-bold text-slate-900 dark:text-white tabular-nums placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-amber-500 dark:focus:border-amber-400 transition-colors"
                                />
                                {amountError && (
                                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-700 dark:text-rose-200 font-medium bg-rose-50 dark:bg-rose-950/90 border border-rose-200 dark:border-rose-500/30 px-3 py-1.5 rounded-lg">
                                        <span>{amountError}</span>
                                        {alternateFundedAccount && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    Haptics.selection();
                                                    setSourceAccountId(alternateFundedAccount.id);
                                                }}
                                                className="text-amber-700 dark:text-amber-300 hover:underline font-semibold cursor-pointer"
                                            >
                                                Use {alternateFundedAccount.nickname || alternateFundedAccount.type} ({formatCurrency(alternateFundedAccount.balance)})
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                            
                            {/* Quick Presets */}
                            <div className="grid grid-cols-4 gap-2">
                                {PRESET_AMOUNTS.map(preset => (
                                    <button
                                        key={preset}
                                        type="button"
                                        onClick={() => {
                                            Haptics.tap();
                                            setAmount(preset);
                                        }}
                                        className="py-2 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white transition-colors tabular-nums cursor-pointer"
                                    >
                                        ${Number(preset).toLocaleString()}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Source Account Selector */}
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Funding Account</label>
                            <div className="relative">
                                <button 
                                    type="button"
                                    onClick={() => {
                                        Haptics.tap();
                                        setShowAccountDropdown(!showAccountDropdown);
                                    }}
                                    className="w-full flex items-center justify-between bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl p-3 transition-colors cursor-pointer"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-9 h-9 rounded-lg bg-amber-500/10 dark:bg-amber-400/15 border border-amber-500/30 dark:border-amber-400/30 flex items-center justify-center text-amber-600 dark:text-amber-300">
                                            <WalletIcon className="w-4 h-4" />
                                        </div>
                                        <div className="text-left">
                                            <p className="text-xs font-semibold text-slate-900 dark:text-white">{sourceAccount?.nickname || sourceAccount?.type}</p>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                                Available: {sourceAccount ? formatCurrency(sourceAccount.balance || 0) : '---'}
                                            </p>
                                        </div>
                                    </div>
                                    <ChevronDownIcon className={`w-4 h-4 text-slate-500 dark:text-slate-400 transition-transform ${showAccountDropdown ? 'rotate-180' : ''}`} />
                                </button>

                                {showAccountDropdown && (
                                    <div className="absolute bottom-full left-0 w-full mb-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/15 rounded-xl shadow-2xl overflow-hidden z-20">
                                        {availableAccounts.map(acc => (
                                            <button
                                                key={acc.id}
                                                type="button"
                                                onClick={() => {
                                                    Haptics.selection();
                                                    setSourceAccountId(acc.id);
                                                    setShowAccountDropdown(false);
                                                }}
                                                className="w-full flex items-center justify-between p-3 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors border-b border-slate-200 dark:border-white/10 last:border-0"
                                            >
                                                <div className="text-left">
                                                    <p className="text-xs font-semibold text-slate-900 dark:text-white">{acc.nickname || acc.type}</p>
                                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">{formatCurrency(acc?.balance || 0)}</p>
                                                </div>
                                                {acc.id === sourceAccount?.id && <CheckCircleIcon className="w-4 h-4 text-amber-500 dark:text-amber-400" />}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Action Button */}
                        <div className="mt-auto pt-2">
                            <button
                                type="button"
                                onClick={async () => {
                                    await Haptics.heavy();
                                    handleSendClick();
                                }}
                                disabled={isAmountInvalid}
                                className={`w-full py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors relative z-10 ${
                                    isAmountInvalid 
                                    ? 'bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-white/5 cursor-not-allowed' 
                                    : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-md cursor-pointer'
                                }`}
                            >
                                <span>Authorize Transfer {amount ? formatCurrency(numericAmount) : ''}</span>
                                <ArrowRightIcon className="w-4 h-4" />
                            </button>
                        </div>
                    </>
                )}
            </div>

            {successSeqData && (
                <TransactionSuccessAnimation
                    isOpen={isSuccessSeqOpen}
                    data={successSeqData}
                    onClose={() => setIsSuccessSeqOpen(false)}
                />
            )}
        </div>
    );
};
