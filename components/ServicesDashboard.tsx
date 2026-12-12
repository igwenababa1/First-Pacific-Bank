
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
    onPaySubscription,
    onUpdateSpendingLimits,
    onUpdateTransactionCategory,
    onContactSupport
}) => {
    const [activeTab, setActiveTab] = useState<'overview' | 'virtual_wallet' | 'reminders'>('overview');

    return (
        <div className="space-y-8 pb-20 max-w-[1600px] mx-auto px-4 sm:px-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-slate-200 dark:border-white/10 pb-6">
                <div>
                    <h2 className="text-3xl font-black text-[#0F172A] dark:text-white tracking-tight">Lifestyle & Services</h2>
                    <p className="text-[#0F172A] dark:text-white mt-2 font-bold">Manage subscriptions, access the digital mall, and control vendor cards.</p>
                </div>
            </div>

            {/* Elegant Tab Headers */}
            <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-white/10 pb-4">
                <button
                    id="services-tab-overview"
                    onClick={() => setActiveTab('overview')}
                    className={`px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                        activeTab === 'overview'
                        ? 'bg-primary text-[#0F172A] shadow-lg shadow-primary/10 scale-[1.02]'
                        : 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                >
                    Overview & Cards
                </button>
                <button
                    id="services-tab-virtual-wallet"
                    onClick={() => setActiveTab('virtual_wallet')}
                    className={`px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-300 flex items-center gap-2 cursor-pointer ${
                        activeTab === 'virtual_wallet'
                        ? 'bg-primary text-[#0F172A] shadow-lg shadow-primary/10 scale-[1.02]'
                        : 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                >
                    US Virtual Accounts & Cards
                </button>
                <button
                    id="services-tab-reminders"
                    onClick={() => setActiveTab('reminders')}
                    className={`px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-300 flex items-center gap-2 cursor-pointer ${
                        activeTab === 'reminders'
                        ? 'bg-primary text-[#0F172A] shadow-lg shadow-primary/10 scale-[1.02]'
                        : 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                >
                    Bill Reminders
                </button>
            </div>

            {activeTab === 'overview' ? (
                <div className="space-y-8 animate-fade-in">
                    {/* Embedded Primary Virtual Card Funding Source Banner */}
                    <div className="rounded-3xl border border-slate-200 dark:border-white/10 p-6 bg-slate-900 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
                        <div className="space-y-1">
                            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-emerald-400">
                                Primary Commercial Subscription Rail
                            </span>
                            <h3 className="text-xl font-bold">First Pacific Sovereign Virtual Card (•••• 8894)</h3>
                            <p className="text-xs text-slate-300">
                                Backing all recurrent vendor debits, AWS/GCP cloud billing, and lifestyle concierge orders with real-time dynamic CVV protection.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setActiveTab('virtual_wallet')}
                            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition shrink-0 cursor-pointer"
                        >
                            Manage Virtual Account & Cards →
                        </button>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
                        {/* Left: Subscriptions */}
                        <div className="xl:col-span-3 space-y-8">
                            <SubscriptionManager subscriptions={subscriptions} onPay={onPaySubscription} onContactSupport={onContactSupport} />
                            <SubscriptionCalendar subscriptions={subscriptions} />
                        </div>

                        {/* Center: The New Lifestyle Mall */}
                        <div className="xl:col-span-6">
                             <ConciergeShopping onContactSupport={onContactSupport} />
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

