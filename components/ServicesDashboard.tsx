
import React, { useState } from 'react';
import { SubscriptionService, AppleCardDetails, AppleCardTransaction, SpendingLimit, SpendingCategory, Transaction } from '../types.ts';
import { SubscriptionManager } from './SubscriptionManager.tsx';
import { AppleCardManager } from './AppleCardManager.tsx';
import { ConciergeShopping } from './ConciergeShopping.tsx';
import { SubscriptionCalendar } from './SubscriptionCalendar.tsx';
import { BillRemindersTab } from './BillRemindersTab.tsx';
import { VirtualBankWalletCommandCenter } from './VirtualBankWalletCommandCenter.tsx';

interface ServicesDashboardProps {
    subscriptions: SubscriptionService[];
    appleCardDetails: AppleCardDetails;
    appleCardTransactions: AppleCardTransaction[];
    transactions?: Transaction[];
    accounts?: any[];
    onUpdateAccount?: (id: string, updates: any) => void;
    onAddTransaction?: (tx: any) => void;
    addNotification?: (type: any, title: string, message: string) => void;
    userEmail?: string;
    userName?: string;
    onPaySubscription: (subscriptionId: string) => boolean;
    onUpdateSpendingLimits: (limits: SpendingLimit[]) => void;
    onUpdateTransactionCategory: (transactionId: string, category: SpendingCategory) => void;
    onContactSupport: () => void;
}

export const ServicesDashboard: React.FC<ServicesDashboardProps> = ({ 
    subscriptions, 
    appleCardDetails, 
    appleCardTransactions, 
    transactions,
    accounts,
    onUpdateAccount,
    onAddTransaction,
    addNotification,
    userEmail,
    userName,
    onPaySubscription,
    onUpdateSpendingLimits,
    onUpdateTransactionCategory,
    onContactSupport
}) => {
    const [activeTab, setActiveTab] = useState<'overview' | 'virtual_wallet' | 'reminders'>('overview');

    return (
        <div className="space-y-8 pb-20 max-w-[1600px] mx-auto px-4 sm:px-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
                <div>
                    <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white tracking-tight">Services & Gift Cards</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Manage subscriptions, buy official gift cards, and control virtual cards.</p>
                </div>
            </div>

            {/* Minimal Tab Headers */}
            <div className="flex flex-wrap gap-1 border-b border-slate-200 dark:border-slate-800 pb-3">
                <button
                    id="services-tab-overview"
                    onClick={() => setActiveTab('overview')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        activeTab === 'overview'
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70'
                    }`}
                >
                    Overview & Gift Cards
                </button>
                <button
                    id="services-tab-virtual-wallet"
                    onClick={() => setActiveTab('virtual_wallet')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        activeTab === 'virtual_wallet'
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70'
                    }`}
                >
                    Virtual Accounts & Cards
                </button>
                <button
                    id="services-tab-reminders"
                    onClick={() => setActiveTab('reminders')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        activeTab === 'reminders'
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70'
                    }`}
                >
                    Bill Reminders
                </button>
            </div>

            {activeTab === 'overview' ? (
                <div className="space-y-8 animate-fade-in">
                    {/* Clean Virtual Card Funding Banner */}
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5 bg-white dark:bg-[#0f141d] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div className="space-y-1">
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Default subscription funding card
                            </p>
                            <h3 className="text-base font-semibold text-slate-900 dark:text-white">First Pacific Virtual Card · •••• 8894</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Used for recurring bills, cloud services, and digital gift card orders.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setActiveTab('virtual_wallet')}
                            className="px-4 py-2 rounded-lg text-xs font-medium bg-slate-900 text-white dark:bg-white dark:text-slate-950 hover:opacity-90 transition shrink-0 cursor-pointer whitespace-nowrap"
                        >
                            Manage card
                        </button>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                        {/* Left: Subscriptions */}
                        <div className="xl:col-span-3 space-y-6">
                            <SubscriptionManager subscriptions={subscriptions} onPay={onPaySubscription} onContactSupport={onContactSupport} />
                            <SubscriptionCalendar subscriptions={subscriptions} />
                        </div>

                        {/* Center: Gift Cards & Shopping */}
                        <div className="xl:col-span-6">
                             <ConciergeShopping
                                onContactSupport={onContactSupport}
                                accounts={accounts}
                                onUpdateAccount={onUpdateAccount}
                                onAddTransaction={onAddTransaction}
                                addNotification={addNotification}
                                userEmail={userEmail}
                                userName={userName}
                             />
                        </div>

                        {/* Right: Apple Card */}
                        <div className="xl:col-span-3">
                            <AppleCardManager 
                                card={appleCardDetails} 
                                transactions={appleCardTransactions}
                                onUpdateLimits={onUpdateSpendingLimits}
                                onUpdateCategory={onUpdateTransactionCategory}
                            />
                        </div>
                    </div>
                </div>
            ) : activeTab === 'virtual_wallet' ? (
                <div className="animate-fade-in">
                    <VirtualBankWalletCommandCenter mode="wallet" />
                </div>
            ) : (
                <BillRemindersTab transactions={transactions || []} />
            )}
        </div>
    );
};

