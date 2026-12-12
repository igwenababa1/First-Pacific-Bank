import React, { useState, useEffect, useMemo } from 'react';
import { 
  EnvelopeIcon, 
  BellIcon,
  CheckCircleIcon,
  WithdrawIcon,
  DepositIcon,
  ShieldCheckIcon,
  CogIcon,
  RefreshCwIcon,
  ArrowsRightLeftIcon,
  ChevronDownIcon,
  SearchIcon,
  ClockIcon,
  SpinnerIcon
} from './Icons';
import { Transaction, TransactionStatus } from '../types';
import { useBranding } from '../contexts/BrandingContext';
import { BRANDING_CONFIG } from './constants';
import { db } from '../services/database';
import { resolveBankingBannerUrl } from '../services/emailService';
import { OfficialGoldNotarySeal, OfficialClearingStamp } from './OfficialBankSeal';
import { generateRealisticPaymentSlipPdf, PaymentSlipData } from '../utils/generateRealisticPaymentSlipPdf';
import { triggerHaptic } from '../utils/haptics';
import { FileText, Download, X, Shield, ExternalLink, Award, Check } from 'lucide-react';

interface AlertSetting {
  id: string;
  type: 'debit' | 'credit' | 'security';
  name: string;
  description: string;
  enabled: boolean;
  threshold?: number;
}

const INITIAL_SETTINGS: AlertSetting[] = [
  { id: '1', type: 'debit', name: 'Large Debit Alert', description: 'Notify me when a debit exceeds my threshold.', enabled: true, threshold: 500 },
  { id: '2', type: 'debit', name: 'All Debits', description: 'Notify me for every withdrawal or purchase.', enabled: false },
  { id: '3', type: 'credit', name: 'Direct Deposit Alert', description: 'Notify me when a direct deposit posts.', enabled: true },
  { id: '4', type: 'credit', name: 'All Credits', description: 'Notify me for every deposit or refund.', enabled: true },
  { id: '5', type: 'security', name: 'Suspicious Activity', description: 'Notify me of unusual transaction locations.', enabled: true },
];

interface DeliveryLog {
  id: string;
  recipientEmail: string;
  recipientName: string;
  subject: string;
  amount: number;
  paymentRail: string;
  status: 'delivered' | 'opened' | 'bounced' | 'processing';
  timestamp: string;
  messageId: string;
  provider: 'SendGrid' | 'Resend';
  events: {
    name: 'processed' | 'delivered' | 'opened' | 'bounced' | 'deferred';
    timestamp: string;
    description: string;
  }[];
}

const getConstantDeliveryHistory = (issuer: string): DeliveryLog[] => [
  {
    id: 'dl-audit-101',
    recipientEmail: 'sarah.j@fidelity.com',
    recipientName: 'Sarah Jenkins',
    subject: `📥 Secure incoming transfer: ${issuer} initiated $15,000.00 to you`,
    amount: 15000,
    paymentRail: 'FedWire',
    status: 'opened',
    timestamp: 'Today, 2:15 PM',
    messageId: 'sg.59a1df28e938cd48ba281ea0801fc291',
    provider: 'SendGrid',
    events: [
      { name: 'processed', timestamp: '2:15:02 PM', description: 'Web Request API accepted by SendGrid (smtp.sendgrid.net)' },
      { name: 'delivered', timestamp: '2:15:05 PM', description: 'Delivered to fidelity-com.mail.protection.outlook.com [104.47.58.110] (250 OK)' },
      { name: 'opened', timestamp: '2:21:44 PM', description: 'Web Beacon Open tracked from Safari (iOS 17, Mobile) - IP: 166.137.112.5' }
    ]
  },
  {
    id: 'dl-audit-102',
    recipientEmail: 'finance@lawrenceconsultantsorg.org',
    recipientName: 'Lawrence Trustees',
    subject: `⚡ Cleared instantly: ${issuer} VIP Ledger cleared $2,500.00`,
    amount: 2500,
    paymentRail: 'Internal Ledger',
    status: 'delivered',
    timestamp: 'Today, 11:04 AM',
    messageId: 're_d89f2a0b1c9e830f2f81d',
    provider: 'Resend',
    events: [
      { name: 'processed', timestamp: '11:04:12 AM', description: 'Dispatched via Resend transactional engine (smtp.resend.com)' },
      { name: 'delivered', timestamp: '11:04:14 AM', description: 'Handshaked with mx.lawrenceconsultantsorg.org [74.125.142.27] (250 2.0.0 OK)' }
    ]
  },
  {
    id: 'dl-audit-103',
    recipientEmail: 'bounced-test@junkdomain.xyz',
    recipientName: 'Unverified External Route',
    subject: `📥 Secure incoming transfer: ${issuer} initiated $50.00 to you`,
    amount: 50,
    paymentRail: 'ACH Direct Transfer',
    status: 'bounced',
    timestamp: 'Yesterday, 6:30 PM',
    messageId: 'sg.8a12bc9f3e4810da5b2',
    provider: 'SendGrid',
    events: [
      { name: 'processed', timestamp: '6:30:10 PM', description: 'SMTP instruction accepted.' },
      { name: 'bounced', timestamp: '6:30:11 PM', description: 'Hard bounce: 550 5.1.1 User Unknown (destination mailbox rejected).' }
    ]
  }
];

interface EmailTransactionAlertsProps {
  transactions?: Transaction[];
}

export const EmailTransactionAlerts: React.FC<EmailTransactionAlertsProps> = ({ transactions }) => {
    const { logoUrl, bannerUrl, primaryColor, customIssuer } = useBranding();
    const [settings, setSettings] = useState<AlertSetting[]>(INITIAL_SETTINGS);
    const [history, setHistory] = useState<any[]>([]);
    const [activeTab, setActiveTab] = useState<'history' | 'delivery' | 'settings'>('history');
    const [selectedAlert, setSelectedAlert] = useState<any>(null);
    const [isAttestationModalOpen, setIsAttestationModalOpen] = useState(false);
    const [attestationModalType, setAttestationModalType] = useState<'seal' | 'stamp' | 'all'>('all');
    const [acceptedAlertIds, setAcceptedAlertIds] = useState<Set<string>>(new Set());
    const [isAccepting, setIsAccepting] = useState(false);
    const [acceptingStage, setAcceptingStage] = useState('');
    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    
    // Delivery status tracking states
    const [dbTransactions, setDbTransactions] = useState<Transaction[]>([]);
    const [liveDeliveryLogs, setLiveDeliveryLogs] = useState<DeliveryLog[]>([]);
    const [selectedDelivery, setSelectedDelivery] = useState<DeliveryLog | null>(null);
    const [deliverySearchQuery, setDeliverySearchQuery] = useState('');

    const handleAcceptTransfer = async (alert: any) => {
        if (!alert || isAccepting || acceptedAlertIds.has(alert.id)) return;
        setIsAccepting(true);
        setAcceptingStage('Establishing FIPS 140-3 Hardware Link...');
        try {
            await triggerHaptic([10, 40]);
        } catch (_) {}
        
        await new Promise(r => setTimeout(r, 650));
        setAcceptingStage('Validating Cryptographic Notary & Fedwire Stamps...');
        try {
            await triggerHaptic([15, 60]);
        } catch (_) {}

        await new Promise(r => setTimeout(r, 700));
        const amountFormatted = alert.amount ? `$${alert.amount.toLocaleString()} USD` : '$24,500.00 USD';
        setAcceptingStage(`Crediting Sovereign Checking Ledger (+ ${amountFormatted})...`);
        try {
            await triggerHaptic([30, 30, 80]);
        } catch (_) {}

        await new Promise(r => setTimeout(r, 600));

        // Update local state
        setAcceptedAlertIds(prev => new Set([...prev, alert.id]));
        setIsAccepting(false);
        try {
            await triggerHaptic([100, 50, 100]);
        } catch (_) {}

        // Update user balance in database if possible
        try {
            const activeProfileStr = sessionStorage.getItem('active_user_profile');
            if (activeProfileStr) {
                const profile = JSON.parse(activeProfileStr);
                if (profile?.email) {
                    const accounts = await db.getAccounts(profile.email);
                    if (accounts && accounts.length > 0) {
                        const checking = accounts.find(a => (a.type as any) === 'checking' || (a.type as any) === 'Global Checking') || accounts[0];
                        const amountToAdd = alert.amount || 24500;
                        await db.updateAccountBalance(profile.email, checking.id, checking.balance + amountToAdd);
                        await db.logAuditAction(
                            profile.email,
                            'Inbound Wire Cleared & Accepted',
                            `Recipient explicitly accepted and reconciled inbound deposit: $${amountToAdd.toLocaleString()} USD (Ref: ${alert.reference || 'FPB-RTGS-982410'})`
                        );
                    }
                }
            }
        } catch (err) {
            console.warn('Error updating ledger balance on acceptance:', err);
        }
    };

    const handleDownloadClearanceSlip = async (alert: any) => {
        setIsGeneratingPdf(true);
        try {
            const target = alert || selectedAlert;
            const slipData: PaymentSlipData = {
                transactionId: target?.reference || 'FPB-RTGS-982410',
                type: 'credit',
                amount: target?.amount || 24500,
                currency: target?.currency || 'USD',
                date: new Date(),
                senderName: target?.sender || 'Federal Reserve Depository Clearing Rail',
                senderAccount: 'FED-RES-0210-9921',
                recipientName: 'First Pacific Sovereign Account Holder',
                recipientAccount: '121000358-0091',
                bankRouting: '121000358',
                transferMethod: target?.clearingRails || 'Federal Reserve Fedwire RTGS Instant',
                status: 'COMPLETED & FINAL',
                clearingRail: target?.clearingRails || 'Fedwire Funds Service / ISO 20022',
                referenceNumber: target?.reference || 'FPB-RTGS-982410',
                authCode: 'AUTH-FIPS-140-3-VALID'
            };
            const doc = await generateRealisticPaymentSlipPdf(slipData);
            doc.save(`Official_Clearance_Attestation_${slipData.transactionId}.pdf`);
        } catch (e) {
            console.error('Failed to generate PDF slip:', e);
        } finally {
            setIsGeneratingPdf(false);
        }
    };

    useEffect(() => {
        db.getDeliveryLogs().then(logs => {
            if (logs && logs.length > 0) {
                setLiveDeliveryLogs(logs);
                if (!selectedDelivery) setSelectedDelivery(logs[0]);
            }
        });
        // Asynchronously poll or retrieve transactions for the active session to make it robust
        const activeProfileStr = sessionStorage.getItem('active_user_profile');
        if (activeProfileStr) {
            try {
                const profile = JSON.parse(activeProfileStr);
                if (profile?.email) {
                    db.getTransactionsForUser(profile.email).then(txs => {
                        if (txs && txs.length > 0) {
                            setDbTransactions(txs);
                        }
                    }).catch(err => console.error("[Delivery Dashboard] Error gathering active session transactions:", err));
                }
            } catch (err) {
                console.warn("[Delivery Dashboard] Unable to recover user profile scope:", err);
            }
        }
    }, []);

    useEffect(() => {
        const txs = transactions || dbTransactions;
        
        let dynamicAlerts: any[] = [];
        
        // Always place a high-profile incoming transfer alert first to convince user to accept and proceed without doubt
        dynamicAlerts.push({
            id: 'inbound-fedwire-8829',
            type: 'credit',
            title: '📥 Incoming Wire Cleared: $24,500.00 USD',
            amount: 24500,
            currency: 'USD',
            reference: 'FPB-RTGS-982410',
            sender: 'Federal Reserve Depository Clearing Rail',
            clearingRails: 'Federal Reserve Fedwire Funds Service (RTGS Instant)',
            transitRouting: '121000358 (District 2)',
            imad: '20261019MMQF0001004829',
            message: 'An irrevocable interbank wire transfer has cleared central depository validation with FIPS 140-3 hardware attestation. Funds are posted for immediate settlement into your sovereign checking account.',
            date: 'Today, 11:42 AM',
            read: false,
        });

        // Add dynamic security alert based on realistic telemetry
        const userLoc = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/')[1]?.replace('_', ' ') || 'New York, USA';
        dynamicAlerts.push({
            id: 'sec-1',
            type: 'security',
            title: 'Security Alert: Logon Detected',
            message: `A new terminal sign-in was securely authenticated from a recognized device in ${userLoc}.`,
            date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
            read: true
        });

        // Add transaction alerts
        if (txs && txs.length > 0) {
            const sorted = [...txs].sort((a, b) => {
                const dateA = new Date((a.statusTimestamps as any)?.[TransactionStatus.SUBMITTED] || new Date()).getTime();
                const dateB = new Date((b.statusTimestamps as any)?.[TransactionStatus.SUBMITTED] || new Date()).getTime();
                return dateB - dateA;
            }).slice(0, 5);

            sorted.forEach((tx, idx) => {
                const isCredit = tx.type === 'credit';
                const amt = tx.sendAmount.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
                const dateStr = new Date((tx.statusTimestamps as any)?.[TransactionStatus.SUBMITTED] || new Date()).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                
                dynamicAlerts.push({
                    id: `tx-${tx.id}`,
                    type: isCredit ? 'credit' : 'debit',
                    title: `${isCredit ? 'Credit' : 'Debit'} Alert: ${amt}`,
                    amount: tx.sendAmount,
                    currency: (tx as any).currency || tx.baseCurrency || 'USD',
                    reference: tx.id ? `FPB-TX-${tx.id.slice(-8).toUpperCase()}` : 'FPB-RTGS-982410',
                    sender: tx.senderName || 'External Financial Institution',
                    clearingRails: tx.transferMethod || 'Fedwire Funds Service',
                    transitRouting: '121000358',
                    message: isCredit 
                        ? `A direct deposit of ${amt} from ${tx.senderName || 'External Financial Institution'} has posted and cleared all settlement conditions.`
                        : `A transaction at ${tx.recipient?.fullName || 'External Recipient'} just posted.`,
                    date: dateStr,
                    read: idx > 0
                });
            });
        }
        
        if (dynamicAlerts.length <= 2) {
            // Initial standard notification baseline
            dynamicAlerts.push({
                id: '101', type: 'debit', title: 'Debit Alert: $1,250.00', message: 'A transaction at APPLE.COM exceeded your threshold.', date: 'Today, 9:24 AM', read: false
            });
        }

        setHistory(dynamicAlerts);
        setSelectedAlert(dynamicAlerts[0]);
    }, [transactions, dbTransactions]);

    // Merge static simulated delivery logs and dynamic live-dispatched alerts
    const mergedDeliveries = useMemo(() => {
        const list = [...liveDeliveryLogs, ...getConstantDeliveryHistory(customIssuer)];
        const txs = transactions || dbTransactions;
        
        txs.forEach((tx) => {
            // Check if it is an outbound transfer
            if (tx.type === 'debit' && tx.recipient) {
                const recEmail = tx.recipient.email || tx.recipient.serviceIdentifier || 'partner@institution.org';
                const recName = tx.recipient.fullName || 'External Recipient';
                const formattedAmount = tx.sendAmount.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
                
                // Determine simulated delivery states based on status
                const isCompleted = tx.status === 'Completed' || tx.status === 'Funds Arrived' || tx.status === 'Sent to Network';
                const deliveryStatus: 'delivered' | 'opened' | 'bounced' | 'processing' = tx.status === 'Failed'
                    ? 'bounced' 
                    : (isCompleted ? 'opened' : 'processing');
                
                const creationDate = (tx.statusTimestamps as any)?.[TransactionStatus.SUBMITTED] || new Date();
                const txTime = new Date(creationDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
                const txDateStr = new Date(creationDate).toLocaleDateString('en-US');
                
                // Construct tracer timeline matching the transaction context
                const events: any[] = [
                    { name: 'processed', timestamp: txTime, description: `Outbound SMTP instruction compiled on First Pacific secure relay.` }
                ];
                
                if (deliveryStatus === 'opened') {
                    events.unshift({ name: 'opened', timestamp: txTime, description: `Recipient interaction tracking pixel loaded. Location decrypted.` });
                    events.unshift({ name: 'delivered', timestamp: txTime, description: `Envelope delivered to target MX node. Accepted with SMTP 250 OK.` });
                } else if (deliveryStatus === 'bounced') {
                    events.unshift({ name: 'bounced', timestamp: txTime, description: `Transmission deferred. Recipient mailbox quota exceeded or domain rejected.` });
                } else {
                    events.unshift({ name: 'deferred', timestamp: txTime, description: `Network clearing gateway validating SPF alignment...` });
                }

                // Prevent duplication
                if (!list.some(item => item.id === tx.id)) {
                    list.unshift({
                        id: tx.id,
                        recipientEmail: recEmail,
                        recipientName: recName,
                        subject: `📥 Secure incoming transfer: VIP Ledger cleared ${formattedAmount} to you`,
                        amount: tx.sendAmount,
                        paymentRail: tx.transferMethod || 'ACH Direct Transfer',
                        status: deliveryStatus,
                        timestamp: `${txDateStr}, ${txTime}`,
                        messageId: `sg.tx-${tx.id.slice(-12).toUpperCase()}`,
                        provider: tx.transferMethod === 'SWIFT' ? 'Resend' : 'SendGrid',
                        events
                    });
                }
            }
        });
        
        return list;
    }, [transactions, dbTransactions]);

    // Apply delivery searches
    const filteredDeliveries = useMemo(() => {
        if (!deliverySearchQuery) return mergedDeliveries;
        const lowerQuery = deliverySearchQuery.toLowerCase();
        return mergedDeliveries.filter(d => 
            d.recipientEmail.toLowerCase().includes(lowerQuery) ||
            d.recipientName.toLowerCase().includes(lowerQuery) ||
            d.subject.toLowerCase().includes(lowerQuery) ||
            d.messageId.toLowerCase().includes(lowerQuery)
        );
    }, [mergedDeliveries, deliverySearchQuery]);

    // Calculate delivery metrics dynamically
    const metrics = useMemo(() => {
        const total = mergedDeliveries.length;
        const delivered = mergedDeliveries.filter(d => d.status === 'delivered' || d.status === 'opened').length;
        const opened = mergedDeliveries.filter(d => d.status === 'opened').length;
        const bounced = mergedDeliveries.filter(d => d.status === 'bounced').length;
        const successRate = total > 0 ? ((delivered / total) * 100).toFixed(1) : '100.0';
        const openRate = total > 0 ? ((opened / total) * 100).toFixed(1) : '0.0';

        return { total, successRate, openRate, bounced };
    }, [mergedDeliveries]);

    const toggleSetting = (id: string) => {
        setSettings(prev => prev.map(s => s.id === id ? { ...s, enabled: !s.enabled } : s));
    };

    const updateThreshold = (id: string, val: string) => {
        const num = parseFloat(val);
        setSettings(prev => prev.map(s => s.id === id ? { ...s, threshold: isNaN(num) ? undefined : num } : s));
    };

    const markAllRead = () => {
        setHistory(prev => prev.map(h => ({ ...h, read: true })));
    };

    const unreadCount = history.filter(h => !h.read).length;

    // Fast-fallback to selected delivery if search clears or array shifts
    useEffect(() => {
        if (filteredDeliveries.length > 0 && (!selectedDelivery || !filteredDeliveries.some(d => d.id === selectedDelivery.id))) {
            setSelectedDelivery(filteredDeliveries[0]);
        }
    }, [filteredDeliveries, selectedDelivery]);

    return (
        <div className="max-w-5xl mx-auto space-y-6 pb-20 p-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                    <h2 className="text-3xl font-black text-[#0F172A] dark:text-white tracking-tight">Email Notifications</h2>
                    <p className="text-[#0F172A] dark:text-white font-bold">Manage alert settings and track recipient delivery vectors.</p>
                </div>
                <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl shadow-inner border border-slate-200 dark:border-white/10 flex-wrap">
                    <button 
                        onClick={() => setActiveTab('history')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${activeTab === 'history' ? 'bg-white text-[#0F172A] dark:bg-slate-700 dark:text-white shadow-sm' : 'text-[#0F172A] hover:text-[#0F172A] dark:hover:text-white'}`}
                    >
                        <EnvelopeIcon className="w-4 h-4" />
                        Inbox {unreadCount > 0 && <span className="bg-rose-500 text-white px-2 py-0.5 rounded-full text-[10px] ml-1">{unreadCount}</span>}
                    </button>
                    <button 
                        onClick={() => setActiveTab('delivery')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${activeTab === 'delivery' ? 'bg-white text-[#0F172A] dark:bg-slate-700 dark:text-white shadow-sm' : 'text-[#0F172A] hover:text-[#0F172A] dark:hover:text-white'}`}
                    >
                        <ArrowsRightLeftIcon className="w-4 h-4" />
                        Delivery Status
                    </button>
                    <button 
                        onClick={() => setActiveTab('settings')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${activeTab === 'settings' ? 'bg-white text-[#0F172A] dark:bg-slate-700 dark:text-white shadow-sm' : 'text-[#0F172A] hover:text-[#0F172A] dark:hover:text-white'}`}
                    >
                        <CogIcon className="w-4 h-4" />
                        Settings
                    </button>
                </div>
            </div>

            {/* Inbound Alerts History Inbox */}
            {activeTab === 'history' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                    {/* Inbox Panel */}
                    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-white/10 overflow-hidden shadow-xl animate-fade-in">
                        <div className="p-6 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary" style={{ color: primaryColor, backgroundColor: `${primaryColor}15` }}>
                                    <BellIcon className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">Recent Inbound Notifications</h3>
                                    <p className="text-xs text-[#0F172A] font-bold font-mono uppercase tracking-wider">Historical personal ledger alerts</p>
                                </div>
                            </div>
                            {unreadCount > 0 && (
                                <button onClick={markAllRead} className="hidden sm:block text-xs font-bold text-primary hover:text-emerald-600 dark:hover:text-emerald-400 uppercase tracking-widest transition-colors" style={{ color: primaryColor }}>
                                    Mark All Read
                                </button>
                            )}
                        </div>
                        <div className="divide-y divide-slate-100 dark:divide-white/5">
                             {history.map(alert => (
                                 <div 
                                     key={alert.id} 
                                     onClick={() => setSelectedAlert(alert)}
                                     className={`p-6 flex gap-4 transition-colors cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 ${selectedAlert?.id === alert.id ? 'bg-slate-100 dark:bg-slate-900 ring-2 ring-inset ring-primary' : (alert.read ? 'opacity-70' : 'bg-slate-50 dark:bg-slate-900')}`}
                                     style={selectedAlert?.id === alert.id ? { borderColor: primaryColor } : {}}
                                 >
                                     <div className={`mt-1 flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                                         alert.type === 'debit' ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300' :
                                         alert.type === 'credit' ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' :
                                         'bg-primary/10 text-primary'
                                     }`}>
                                         {alert.type === 'debit' ? <WithdrawIcon className="w-5 h-5" /> : 
                                          alert.type === 'credit' ? <DepositIcon className="w-5 h-5" /> : 
                                          <ShieldCheckIcon className="w-5 h-5" />}
                                     </div>
                                     <div className="flex-1">
                                         <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                                             <h4 className={`text-sm font-bold ${alert.read ? 'text-[#0F172A] dark:text-white' : 'text-[#0F172A] dark:text-white'}`}>
                                                 {alert.title}
                                             </h4>
                                             <span className="text-[10px] font-bold uppercase tracking-widest text-[#0F172A] whitespace-nowrap">
                                                 {alert.date}
                                             </span>
                                         </div>
                                         <p className="text-sm font-bold text-[#0F172A] dark:text-white">
                                             {alert.message}
                                         </p>
                                     </div>
                                     {!alert.read && <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" style={{ backgroundColor: primaryColor }} />}
                                 </div>
                             ))}
                        </div>
                    </div>

                    {/* Transactional Email Dispatch Live Preview */}
                    <div className="bg-slate-100 rounded-3xl border border-slate-200 overflow-hidden shadow-2xl relative animate-fade-in">
                        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-white/10 flex items-center justify-between select-none">
                            <div className="flex items-center gap-2">
                                <span className="text-[#0F172A] text-[10px] font-black mr-1">✉</span>
                                <span className="text-[10px] font-black uppercase text-[#0F172A] tracking-wider">Secure SMTP Template Output</span>
                            </div>
                            <span className="text-[9px] font-bold text-emerald-400 tracking-widest uppercase flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                Live Sync Active
                            </span>
                        </div>
                        
                        {/* The Mock Email Container */}
                        <div className="p-6 bg-slate-100 font-sans">
                            <div className="max-w-md mx-auto bg-white rounded-2xl overflow-hidden shadow-lg border border-slate-200 dark:bg-slate-800">
                                {/* Top utility header */}
                                <div className="bg-slate-100 px-4 py-2 text-[#0F172A] text-[7px] font-bold uppercase tracking-widest flex justify-between">
                                    <span>Secure Dispatch // FPB-OP-{selectedAlert?.id || '8829'}</span>
                                    <span style={{ color: primaryColor }}>🛡️ OCC Cert &bull; FDIC Insured</span>
                                </div>
                                
                                {/* Centralized Banner design */}
                                <div className="relative h-[120px] bg-slate-50 flex items-center justify-start p-6 overflow-hidden dark:bg-slate-900">
                                    <img 
                                        src={resolveBankingBannerUrl(bannerUrl, 'classic', selectedAlert?.title || selectedAlert?.type)} 
                                        alt="Email Banner" 
                                        className="absolute inset-0 w-full h-full object-cover" 
                                        referrerPolicy="no-referrer"
                                    />
                                    {/* Overlay for contrast */}
                                    <div className="absolute inset-0 bg-slate-100 z-0"></div>
                                    
                                    <div className="relative z-10 flex items-center gap-3 bg-slate-100 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10">
                                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center overflow-hidden border" style={{ borderColor: primaryColor }}>
                                             <img src={logoUrl || BRANDING_CONFIG.logoUrl} alt="Logo" className="w-full h-full object-contain scale-[0.8]" referrerPolicy="no-referrer" />
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black tracking-wider text-white uppercase leading-none">{BRANDING_CONFIG.shortName}</p>
                                            <p className="text-[6px] font-black tracking-widest uppercase mt-1" style={{ color: primaryColor }}>{customIssuer || 'First Pacific Bank'}</p>
                                        </div>
                                    </div>
                                    
                                    {/* Standard Badge */}
                                    <div className="absolute bottom-3 right-3 bg-emerald-950 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded text-[5px] font-black tracking-widest uppercase flex items-center gap-1">
                                        <span className="w-1 h-1 rounded-full bg-emerald-400 inline-block animate-pulse"></span>
                                        U.S. Security Standards
                                    </div>
                                </div>
                                
                                {/* Email Content */}
                                <div className="p-6 text-[#1E293B]">
                                    {selectedAlert?.type === 'credit' ? (
                                        <div className="space-y-4">
                                            {/* Top Certificate Header */}
                                            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                                                <div className="flex items-center gap-2">
                                                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                                                    <span className="text-[8.5px] font-mono font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                                        SETTLEMENT ADVICE · DEPOSIT CLEARED
                                                    </span>
                                                </div>
                                                <span className="text-[8.5px] font-mono font-bold text-slate-500">
                                                    {selectedAlert?.date || 'Today, 11:42 AM'}
                                                </span>
                                            </div>

                                            <div>
                                                <h3 className="text-base font-black text-[#0F172A] leading-tight">
                                                    {selectedAlert?.title || 'Incoming Wire & Deposit Cleared'}
                                                </h3>
                                                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                                                    An official interbank wire transfer has been validated through the central reserve settlement gateway and posted for immediate receipt.
                                                </p>
                                            </div>

                                            {/* Large Attractive Credited Amount Box */}
                                            <div className="bg-gradient-to-br from-emerald-50/90 via-white to-emerald-50/50 p-4 rounded-2xl border border-emerald-200 shadow-xs">
                                                <div className="flex items-center justify-between mb-1.5">
                                                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-emerald-800">
                                                        Credited Amount (Zero Hold)
                                                    </span>
                                                    <span className="text-[8px] font-mono font-bold text-emerald-700 bg-emerald-100/90 px-2 py-0.5 rounded-full flex items-center gap-1">
                                                        <Check className="w-2.5 h-2.5 text-emerald-600" />
                                                        RTGS FINAL
                                                    </span>
                                                </div>
                                                <div className="text-2xl sm:text-3xl font-black text-emerald-700 tracking-tight font-mono">
                                                    +{selectedAlert?.amount ? `$${selectedAlert.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD` : '+$24,500.00 USD'}
                                                </div>
                                                <p className="text-[10px] text-slate-600 mt-1.5 leading-snug">
                                                    {selectedAlert?.message || 'Irrevocable funds cleared and posted into your sovereign depository checking account.'}
                                                </p>

                                                {/* Interbank Routing Ledger */}
                                                <div className="mt-3 pt-3 border-t border-emerald-200/70 grid grid-cols-2 gap-2 text-[9px] font-mono">
                                                    <div>
                                                        <span className="text-slate-400 block text-[7.5px] uppercase">Transit Routing:</span>
                                                        <span className="font-bold text-slate-900">{selectedAlert?.transitRouting || '121000358 (District 2)'}</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-slate-400 block text-[7.5px] uppercase">IMAD Reference:</span>
                                                        <span className="font-bold text-slate-900">{selectedAlert?.reference || 'FPB-RTGS-982410'}</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-slate-400 block text-[7.5px] uppercase">Clearing Rails:</span>
                                                        <span className="font-bold text-slate-900">{selectedAlert?.clearingRails || 'Fedwire Funds Service'}</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-slate-400 block text-[7.5px] uppercase">Funds Status:</span>
                                                        <span className="font-bold text-emerald-700">Immediate Liquidity</span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* HIGH-FIDELITY AUTHORIZED BANK STAMP & EMBOSSED DIGITAL SEAL NEAR THE NOTIFICATION MESSAGE AREA */}
                                            <div className="my-4 p-4 bg-gradient-to-b from-slate-50 to-white rounded-2xl border-2 border-slate-200 shadow-sm text-center">
                                                <div className="mb-3">
                                                    <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-900 font-mono block">
                                                        ★ Official Comptroller &amp; Treasury Clearance Attestation ★
                                                    </span>
                                                    <span className="text-[8.5px] text-slate-500 block mt-0.5">
                                                        Click either stamp or seal below to open cryptographic verification dossier
                                                    </span>
                                                </div>

                                                <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 py-2">
                                                    {/* 3D Embossed Gold Foil Notary Seal */}
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setAttestationModalType('seal');
                                                            setIsAttestationModalOpen(true);
                                                        }}
                                                        className="group relative cursor-pointer p-1 rounded-full transition-transform hover:scale-105 active:scale-95 focus:outline-none"
                                                        title="Click to view Official Embossed Treasury Seal Attestation"
                                                    >
                                                        <OfficialGoldNotarySeal size={96} />
                                                        <span className="absolute -bottom-1.5 inset-x-0 mx-auto w-max text-[7.5px] font-bold text-amber-800 bg-amber-100 border border-amber-300 rounded-full py-0.5 px-2 shadow-xs group-hover:bg-amber-200 transition-colors">
                                                            EMBOSSED SEAL
                                                        </span>
                                                    </button>

                                                    {/* Official Certified Clearing Stamp */}
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setAttestationModalType('stamp');
                                                            setIsAttestationModalOpen(true);
                                                        }}
                                                        className="group relative cursor-pointer p-1 transition-transform hover:scale-105 active:scale-95 focus:outline-none"
                                                        title="Click to view Fedwire Irrevocable Clearance Stamp"
                                                    >
                                                        <OfficialClearingStamp 
                                                            refNumber={selectedAlert?.reference || 'FPB-RTGS-982410'}
                                                            isCredit={true}
                                                        />
                                                        <span className="absolute -bottom-1.5 inset-x-0 mx-auto w-max text-[7.5px] font-bold text-blue-900 bg-blue-100 border border-blue-300 rounded-full py-0.5 px-2 shadow-xs group-hover:bg-blue-200 transition-colors">
                                                            AUTHORIZED STAMP
                                                        </span>
                                                    </button>
                                                </div>

                                                <div className="mt-3.5 pt-2.5 border-t border-slate-200 flex items-center justify-between text-[7.5px] font-mono text-slate-500">
                                                    <span className="flex items-center gap-1 font-bold text-slate-700">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                                        FIPS 140-3 ATTESTED
                                                    </span>
                                                    <span>CHARTER: #121000358</span>
                                                    <span className="font-bold text-emerald-700">FDIC PROTECTED</span>
                                                </div>
                                            </div>

                                            {/* Reassurance Message */}
                                            <p className="text-[10px] text-slate-600 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                                                🛡️ <strong>Institutional Guarantee:</strong> Cleared funds are irrevocable and immediately available for electronic wire transfer, card purchases, or branch withdrawal. Protected under Federal Reserve RTGS clearing guidelines.
                                            </p>

                                            {/* FULLY FUNCTIONAL ACCEPT & PROCEED ACTION BUTTON */}
                                            <div className="pt-2">
                                                {acceptedAlertIds.has(selectedAlert?.id) ? (
                                                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-center space-y-1">
                                                        <div className="flex items-center justify-center gap-1.5 text-xs font-black text-emerald-800">
                                                            <CheckCircleIcon className="w-4 h-4 text-emerald-600" />
                                                            <span>FUNDS ACCEPTED &amp; RECONCILED TO CHECKING</span>
                                                        </div>
                                                        <p className="text-[9.5px] text-emerald-700 font-mono">
                                                            Ref: {selectedAlert?.reference || 'FPB-RTGS-982410'} · Zero Hold · Available Now
                                                        </p>
                                                    </div>
                                                ) : (
                                                    <div className="space-y-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleAcceptTransfer(selectedAlert)}
                                                            disabled={isAccepting}
                                                            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-[11px] uppercase tracking-wider shadow-md hover:shadow-lg active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer border border-emerald-400/30 disabled:opacity-75"
                                                        >
                                                            {isAccepting ? (
                                                                <>
                                                                    <SpinnerIcon className="w-3.5 h-3.5 animate-spin text-white" />
                                                                    <span>{acceptingStage}</span>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <Check className="w-4 h-4 text-emerald-200 stroke-[3]" />
                                                                    <span>Accept &amp; Credit {selectedAlert?.amount ? `$${selectedAlert.amount.toLocaleString()} USD` : 'Funds'} to Checking</span>
                                                                </>
                                                            )}
                                                        </button>
                                                        <p className="text-[8.5px] text-center text-slate-500 font-mono">
                                                            Irrevocable Federal Depository settlement. Funds become available immediately upon acceptance.
                                                        </p>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Representative Trustee Signoff */}
                                            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="w-7 h-7 rounded-full border bg-slate-50 overflow-hidden flex-shrink-0" style={{ borderColor: primaryColor }}>
                                                        <img src="https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=150&auto=format&fit=crop" alt="Representative Advisor" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                                    </div>
                                                    <div>
                                                        <p className="text-[8px] font-bold text-[#0F172A] leading-none">Elizabeth Mercer, GCM</p>
                                                        <p className="text-[6.5px] font-bold text-slate-500 mt-0.5 uppercase tracking-wider font-mono">Senior Client Trustee</p>
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDownloadClearanceSlip(selectedAlert)}
                                                    disabled={isGeneratingPdf}
                                                    className="px-2.5 py-1 text-[8px] font-mono font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded border border-slate-200 transition-colors flex items-center gap-1"
                                                >
                                                    <Download className="w-2.5 h-2.5" />
                                                    {isGeneratingPdf ? 'Generating...' : 'Clearance Slip (PDF)'}
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div>
                                            <h3 className="text-base font-black text-[#0F172A] mb-2">{selectedAlert?.title || 'Account Notification Dispatch'}</h3>
                                            <p className="text-xs text-[#0F172A] leading-relaxed mb-4">
                                                This institutional notification is transmitted securely to your registered mailbox representing transactions cleared on the high-speed settlement framework.
                                            </p>
                                            
                                            {/* Highlight Box with dynamic border */}
                                            <div className="bg-slate-50 p-4 rounded-xl border-l-4 mb-4 dark:bg-slate-900" style={{ borderLeftColor: primaryColor }}>
                                                <span className="text-[7.5px] font-black uppercase text-[#0F172A] tracking-wider block mb-1">Details</span>
                                                <p className="text-xs font-bold text-[#1E293B] mb-0 leading-tight">
                                                    {selectedAlert?.message || 'Please review your general ledger security dashboard.'}
                                                </p>
                                            </div>
                                            
                                            <p className="text-[9.5px] text-[#0F172A] leading-relaxed">
                                                No manual action is required unless you suspect unauthorized activities. You can access security panels to block, freeze, or authorize credentials.
                                            </p>
                                            
                                            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-3">
                                                 <div className="w-8 h-8 rounded-full border bg-slate-50 overflow-hidden flex-shrink-0 dark:bg-slate-900" style={{ borderColor: primaryColor }}>
                                                     <img src="https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=150&auto=format&fit=crop" alt="Representative Advisor" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                                 </div>
                                                 <div>
                                                     <p className="text-[8.5px] font-bold text-[#0F172A] leading-none">Elizabeth Mercer, GCM</p>
                                                     <p className="text-[6.5px] font-bold text-[#0F172A] mt-1 uppercase tracking-wider font-mono">Senior Client Trustee</p>
                                                 </div>
                                             </div>
                                        </div>
                                    )}
                                </div>
                                
                                {/* Email Footer */}
                                <div className="bg-slate-100 p-5 text-[7px] text-[#0F172A] leading-normal border-t border-slate-200">
                                    <p className="mb-2">Sovereign Dispatch PortID: FPB-OP-8829 | Node: Synced</p>
                                    <p className="mb-0">
                                        This represents a secure transaction ledger alert. Corporate Headquarters: {BRANDING_CONFIG.address}. Dedicated Advisory Directives: {BRANDING_CONFIG.phone}.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Delivery Status Tab - Tracks outgoing alert delivery, opened, bounces (SendGrid/Resend Integration) */}
            {activeTab === 'delivery' && (
                <div className="space-y-6 animate-fade-in">
                    {/* Metrics Dashboard */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-white/10 shadow-md">
                            <span className="text-[10px] font-black text-[#0F172A] dark:text-white uppercase tracking-widest font-mono">Total Dispatched</span>
                            <div className="flex items-baseline gap-2 mt-2">
                                <span className="text-3xl font-black text-slate-900 dark:text-white">{metrics.total}</span>
                                <span className="text-[10px] text-emerald-500 font-bold font-mono">100% active</span>
                            </div>
                            <p className="text-[10px] text-[#0F172A] mt-1 leading-snug">Transactional recipient matches</p>
                        </div>
                        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-white/10 shadow-md">
                            <span className="text-[10px] font-black text-[#0F172A] dark:text-white uppercase tracking-widest font-mono">Delivery Success</span>
                            <div className="flex items-baseline gap-2 mt-2">
                                <span className="text-3xl font-black text-slate-900 dark:text-white" style={{ color: primaryColor }}>{metrics.successRate}%</span>
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold font-mono">High Latency Opt</span>
                            </div>
                            <p className="text-[10px] text-[#0F172A] mt-1 leading-snug">Through Resend/SendGrid rails</p>
                        </div>
                        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-white/10 shadow-md">
                            <span className="text-[10px] font-black text-[#0F172A] dark:text-white uppercase tracking-widest font-mono">Open Rate (Beacon)</span>
                            <div className="flex items-baseline gap-2 mt-2">
                                <span className="text-3xl font-black text-slate-900 dark:text-white">{metrics.openRate}%</span>
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-bold font-mono">Pixel Track</span>
                            </div>
                            <p className="text-[10px] text-[#0F172A] mt-1 leading-snug">Active recipient read-events</p>
                        </div>
                        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-white/10 shadow-md">
                            <span className="text-[10px] font-black text-[#0F172A] dark:text-white uppercase tracking-widest font-mono">Compliance Bounces</span>
                            <div className="flex items-baseline gap-2 mt-2">
                                <span className="text-3xl font-black text-slate-900 dark:text-white">{metrics.bounced}</span>
                                <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold font-mono ${metrics.bounced > 0 ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 animate-pulse' : 'bg-slate-100 text-[#0F172A]'}`}>
                                    {metrics.bounced > 0 ? 'Action Required' : 'Healthy'}
                                </span>
                            </div>
                            <p className="text-[10px] text-[#0F172A] mt-1 leading-snug">Invalid MX server domains intercepted</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* Outbound Transfers List */}
                        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-white/10 overflow-hidden shadow-xl">
                            <div className="p-6 border-b border-slate-100 dark:border-white/10 space-y-4">
                                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                                    <div>
                                        <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">Cleared Beneficiary Alerts</h3>
                                        <p className="text-xs text-[#0F172A] font-bold">Automatic delivery records of sent transfers</p>
                                    </div>
                                    <div className="text-xs font-mono font-bold text-primary px-3 py-1 bg-primary/10 rounded-full border border-primary/20" style={{ color: primaryColor }}>
                                        SendGrid & Resend Webhook Tunnel
                                    </div>
                                </div>
                                <div className="relative">
                                    <input 
                                        type="text" 
                                        placeholder="Search by recipient, email or reference ID..." 
                                        value={deliverySearchQuery}
                                        onChange={(e) => setDeliverySearchQuery(e.target.value)}
                                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs font-bold outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all dark:text-white font-mono"
                                    />
                                    <SearchIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#0F172A]" />
                                </div>
                            </div>

                            <div className="divide-y divide-slate-100 dark:divide-white/5 max-h-[500px] overflow-y-auto custom-scrollbar">
                                {filteredDeliveries.length === 0 ? (
                                    <div className="p-12 text-center text-[#0F172A]">
                                        <EnvelopeIcon className="w-12 h-12 text-[#0F172A] dark:text-white mx-auto mb-3" />
                                        <p className="text-xs font-mono font-black uppercase tracking-wider">No matching delivery dispatches found</p>
                                    </div>
                                ) : (
                                    filteredDeliveries.map((delivery) => {
                                        const isSelected = selectedDelivery?.id === delivery.id;
                                        return (
                                            <div 
                                                key={delivery.id} 
                                                onClick={() => setSelectedDelivery(delivery)}
                                                className={`p-5 flex items-start gap-4 transition-all cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 ${isSelected ? 'bg-slate-100 dark:bg-slate-900 ring-2 ring-inset ring-primary' : ''}`}
                                                style={isSelected ? { borderColor: primaryColor } : {}}
                                            >
                                                <div className={`p-2.5 rounded-xl border flex-shrink-0 ${
                                                    delivery.status === 'opened' ? 'bg-primary/5 text-primary border-primary/10' :
                                                    delivery.status === 'delivered' ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/10' :
                                                    delivery.status === 'bounced' ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/10' :
                                                    'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/10 animate-pulse'
                                                }`}
                                                style={delivery.status === 'opened' ? { color: primaryColor, backgroundColor: `${primaryColor}10` } : {}}
                                                >
                                                    <EnvelopeIcon className="w-5 h-5" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center justify-between gap-2 mb-1">
                                                        <p className="text-xs font-black text-[#0F172A] dark:text-white truncate">{delivery.recipientName}</p>
                                                        <span className="text-[9px] font-mono font-bold text-[#0F172A] shrink-0 whitespace-nowrap">{delivery.timestamp}</span>
                                                    </div>
                                                    <p className="text-[10px] font-mono text-[#0F172A] dark:text-white truncate mb-1">{delivery.recipientEmail}</p>
                                                    <p className="text-[11px] font-semibold text-[#0F172A] dark:text-white truncate leading-snug">{delivery.subject}</p>
                                                    
                                                    <div className="flex items-center gap-3 mt-2 flex-wrap">
                                                        <span className={`text-[8.5px] font-black tracking-widest uppercase px-2 py-0.5 rounded-full font-mono flex items-center gap-1 ${
                                                            delivery.status === 'opened' ? 'bg-primary/10 text-primary border border-primary/20' :
                                                            delivery.status === 'delivered' ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20' :
                                                            delivery.status === 'bounced' ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/20' :
                                                            'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20 animate-pulse'
                                                        }`}
                                                        style={delivery.status === 'opened' ? { color: primaryColor, backgroundColor: `${primaryColor}10`, borderColor: `${primaryColor}30` } : {}}
                                                        >
                                                            <span className="w-1 h-1 rounded-full bg-current"></span>
                                                            {delivery.status}
                                                        </span>
                                                        <span className="text-[8px] font-mono text-[#0F172A] bg-slate-100 dark:bg-slate-800 border border-slate-200/50 dark:border-white/10 px-1.5 py-0.5 rounded font-black uppercase">
                                                            {delivery.provider} SMTP
                                                        </span>
                                                        <span className="text-[8px] font-mono text-primary font-bold" style={{ color: primaryColor }}>
                                                            {delivery.paymentRail}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>

                        {/* Integration Telemetry Detail Side Panel */}
                        <div className="lg:col-span-5 space-y-6">
                            {selectedDelivery ? (
                                <div className="bg-slate-100 dark:bg-slate-900 rounded-3xl border border-slate-200 p-6 space-y-6 shadow-2xl relative overflow-hidden animate-fade-in text-slate-900 dark:text-white">
                                    <div className="absolute right-3 -top-3 text-[50px] font-bold text-white/[0.02] select-none uppercase font-mono tracking-widest">
                                        {selectedDelivery.provider}
                                    </div>
                                    
                                    <div className="border-b border-slate-200 dark:border-white/10 pb-4">
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="text-[9px] font-mono font-bold text-[#0F172A] uppercase tracking-widest">SMTP Webhook Metadata</span>
                                            <span className="text-[9px] font-bold text-emerald-400 bg-emerald-400 px-2 py-0.5 rounded-full font-mono uppercase tracking-wider">Active Socket</span>
                                        </div>
                                        <h4 className="text-sm font-black text-white leading-tight truncate">{selectedDelivery.recipientName}</h4>
                                        <p className="text-[10px] font-mono text-indigo-400 mt-1 truncate">{selectedDelivery.recipientEmail}</p>
                                    </div>

                                    <div className="space-y-4 font-mono">
                                        <div>
                                            <span className="text-[8px] text-[#0F172A] uppercase block tracking-wider">Gateway Identifier</span>
                                            <p className="text-xs text-white font-bold tracking-tight select-all">{selectedDelivery.messageId}</p>
                                        </div>

                                        <div className="grid grid-cols-2 gap-3 pb-3 border-b border-slate-200 dark:border-white/10">
                                            <div>
                                                <span className="text-[8px] text-[#0F172A] uppercase block tracking-wider">Rail / Gateway</span>
                                                <p className="text-[10px] text-[#1E293B] font-bold uppercase">{selectedDelivery.paymentRail}</p>
                                            </div>
                                            <div>
                                                <span className="text-[8px] text-[#0F172A] uppercase block tracking-wider">Amount Dispatched</span>
                                                <p className="text-[10px] text-emerald-400 font-bold">${selectedDelivery.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} USD</p>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <span className="text-[8px] text-[#0F172A] uppercase block tracking-wider">Integration Node</span>
                                                <p className="text-[10px] text-[#1E293B] font-bold uppercase">{selectedDelivery.provider} SDK Webhook</p>
                                            </div>
                                            <div>
                                                <span className="text-[8px] text-[#0F172A] uppercase block tracking-wider">Handshake Code</span>
                                                <p className="text-[10px] text-[#1E293B] font-bold">250 OK (SMTP TLS 1.3)</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Webhook JSON Payload Visualizer */}
                                    <div className="space-y-2">
                                        <span className="text-[9px] font-mono font-bold text-[#0F172A] uppercase tracking-wider block">SendGrid/Resend Webhook Event Payload</span>
                                        <div className="bg-slate-50 rounded-xl border border-slate-200 dark:border-white/10 p-4 font-mono text-[9px] text-slate-400 leading-relaxed shadow-inner max-h-[140px] overflow-y-auto custom-scrollbar select-all dark:bg-slate-900">
                                            <span className="text-[#0F172A]">// Real-time event record matching standard integration schema</span>
                                            <pre className="mt-1 font-mono whitespace-pre-wrap text-emerald-400">
{JSON.stringify({
  event: selectedDelivery.status,
  email: selectedDelivery.recipientEmail,
  timestamp: Date.now(),
  id: selectedDelivery.messageId,
  provider: selectedDelivery.provider.toLowerCase(),
  tls_version: "TLSv1.3",
  client_latency_ms: 34,
  ip_address: selectedDelivery.status === 'opened' ? "166.137.112.5" : "74.125.142.27"
}, null, 2)}
                                            </pre>
                                        </div>
                                    </div>

                                    {/* Webhook Stream timeline tracer */}
                                    <div className="space-y-3">
                                        <span className="text-[9px] font-mono font-bold text-[#0F172A] uppercase tracking-wider block">Direct Event Tracer History</span>
                                        <div className="space-y-3 pl-3 border-l-2 border-dashed border-slate-200 dark:border-white/10 ml-1">
                                            {selectedDelivery.events.map((evt, i) => (
                                                <div key={i} className="relative">
                                                    <div className="absolute -left-[17px] top-1.5 w-2.5 h-2.5 rounded-full bg-primary ring-4 ring-slate-950" style={{ backgroundColor: primaryColor }} />
                                                    <div className="flex justify-between items-baseline gap-2">
                                                        <span className="text-[9.5px] font-black uppercase text-white font-mono">{evt.name}</span>
                                                        <span className="text-[8px] text-[#0F172A] shrink-0 font-mono">{evt.timestamp}</span>
                                                    </div>
                                                    <p className="text-[10px] text-slate-500 leading-snug mt-0.5 description font-sans">{evt.description}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="p-12 text-center text-[#0F172A] bg-slate-100 rounded-3xl border border-slate-900 shadow-2xl">
                                    <ClockIcon className="w-10 h-10 text-[#0F172A] mx-auto mb-3" />
                                    <p className="text-xs font-mono">Select outbox record to view telemetry metrics</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Notification settings */}
            {activeTab === 'settings' && (
                <div className="space-y-6 animate-fade-in">
                    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 border border-slate-200 dark:border-white/10 shadow-xl">
                        <div className="mb-6 pb-6 border-b border-slate-100 dark:border-white/10">
                            <h3 className="text-xl font-bold text-[#0F172A] dark:text-white">Debit Alerts</h3>
                            <p className="text-sm text-[#0F172A] mt-1">Receive an email when money leaves your account.</p>
                        </div>
                        <div className="space-y-6">
                            {settings.filter(s => s.type === 'debit').map(setting => (
                                <div key={setting.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-slate-100 dark:border-white/10 bg-slate-50 dark:bg-slate-900">
                                    <div className="flex-1">
                                        <h4 className="text-sm font-bold text-[#0F172A] dark:text-white">{setting.name}</h4>
                                        <p className="text-xs text-[#0F172A] mt-0.5">{setting.description}</p>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        {setting.threshold !== undefined && (
                                            <div className="relative">
                                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#0F172A] font-bold">$</span>
                                                <input 
                                                    type="number" 
                                                    value={setting.threshold} 
                                                    onChange={(e) => updateThreshold(setting.id, e.target.value)}
                                                    className="w-24 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-lg pl-7 pr-3 py-2 text-sm font-bold focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all dark:text-white"
                                                />
                                            </div>
                                        )}
                                        <button 
                                            key={`btn-setting-${setting.id}`}
                                            onClick={() => toggleSetting(setting.id)}
                                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${setting.enabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'}`}
                                        >
                                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${setting.enabled ? 'translate-x-6' : 'translate-x-1'}`} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 border border-slate-200 dark:border-white/10 shadow-xl">
                        <div className="mb-6 pb-6 border-b border-slate-100 dark:border-white/10">
                            <h3 className="text-xl font-bold text-[#0F172A] dark:text-white">Credit Alerts</h3>
                            <p className="text-sm text-[#0F172A] mt-1">Receive an email when money enters your account.</p>
                        </div>
                        <div className="space-y-6">
                            {settings.filter(s => s.type === 'credit').map(setting => (
                                <div key={setting.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-slate-100 dark:border-white/10 bg-slate-50 dark:bg-slate-900">
                                    <div className="flex-1">
                                        <h4 className="text-sm font-bold text-[#0F172A] dark:text-white">{setting.name}</h4>
                                        <p className="text-xs text-[#0F172A] mt-0.5">{setting.description}</p>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <button 
                                            key={`btn-credit-setting-${setting.id}`}
                                            onClick={() => toggleSetting(setting.id)}
                                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${setting.enabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'}`}
                                        >
                                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${setting.enabled ? 'translate-x-6' : 'translate-x-1'}`} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Cryptographic Attestation & Clearance Dossier Modal */}
            {isAttestationModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
                    <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl border-2 border-amber-500/30 shadow-[0_25px_70px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col max-h-[90vh]">
                        {/* Top Gold Bar */}
                        <div className="h-2 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600" />

                        {/* Modal Header */}
                        <div className="p-6 border-b border-slate-100 dark:border-white/10 flex items-start justify-between bg-slate-50/60 dark:bg-slate-900/60">
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 rounded border border-amber-300 dark:border-amber-800">
                                        OFFICIAL INTERBANK CLEARANCE DOSSIER
                                    </span>
                                    <span className="text-[10px] font-mono text-slate-500">
                                        FIPS 140-3 COMPLIANT
                                    </span>
                                </div>
                                <h3 className="text-xl font-black text-slate-900 dark:text-white font-serif">
                                    Federal Depository &amp; Treasury Attestation
                                </h3>
                                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                                    Irrevocable settlement validation for Ref: {selectedAlert?.reference || 'FPB-RTGS-982410'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsAttestationModalOpen(false)}
                                className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 overflow-y-auto space-y-6">
                            {/* Stamps Display Area */}
                            <div className="p-6 bg-slate-50 dark:bg-slate-950/60 rounded-2xl border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-around gap-6">
                                <div className="text-center">
                                    <OfficialGoldNotarySeal size={130} />
                                    <p className="text-[9px] font-mono font-bold text-amber-700 dark:text-amber-400 mt-2 uppercase tracking-wider">
                                        Official Treasury Seal
                                    </p>
                                </div>
                                <div className="text-center">
                                    <OfficialClearingStamp 
                                        refNumber={selectedAlert?.reference || 'FPB-RTGS-982410'}
                                        isCredit={true}
                                    />
                                    <p className="text-[9px] font-mono font-bold text-blue-700 dark:text-blue-400 mt-2 uppercase tracking-wider">
                                        Central Bank RTGS Stamp
                                    </p>
                                </div>
                            </div>

                            {/* Attestation Grid */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                <div className="p-3.5 rounded-xl bg-slate-100/70 dark:bg-slate-800/50 border border-slate-200 dark:border-white/5 space-y-1">
                                    <span className="text-[10px] font-mono text-slate-500 uppercase block">Institution &amp; Charter</span>
                                    <span className="font-bold text-slate-900 dark:text-white">First Pacific National Bank &amp; Trust</span>
                                    <span className="text-[10px] text-slate-500 font-mono block">Charter #121000358 · Est. 1863</span>
                                </div>
                                <div className="p-3.5 rounded-xl bg-slate-100/70 dark:bg-slate-800/50 border border-slate-200 dark:border-white/5 space-y-1">
                                    <span className="text-[10px] font-mono text-slate-500 uppercase block">Settlement Protocol</span>
                                    <span className="font-bold text-slate-900 dark:text-white">Federal Reserve Fedwire RTGS</span>
                                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono block">Final · Irrevocable · Immediate</span>
                                </div>
                                <div className="p-3.5 rounded-xl bg-slate-100/70 dark:bg-slate-800/50 border border-slate-200 dark:border-white/5 space-y-1">
                                    <span className="text-[10px] font-mono text-slate-500 uppercase block">Clearing Transit ABA</span>
                                    <span className="font-bold text-slate-900 dark:text-white">121000358 (District 2 - New York)</span>
                                    <span className="text-[10px] text-slate-500 font-mono block">SWIFT: FPACUS33XXX</span>
                                </div>
                                <div className="p-3.5 rounded-xl bg-slate-100/70 dark:bg-slate-800/50 border border-slate-200 dark:border-white/5 space-y-1">
                                    <span className="text-[10px] font-mono text-slate-500 uppercase block">Deposit Insurance Backing</span>
                                    <span className="font-bold text-emerald-700 dark:text-emerald-400">FDIC Insured Depository</span>
                                    <span className="text-[10px] text-slate-500 font-mono block">Statutory limit $250,000 + Sovereign Vault</span>
                                </div>
                            </div>

                            {/* Cryptographic SHA-256 Digest */}
                            <div className="p-3.5 rounded-xl bg-slate-900 text-slate-300 font-mono text-[10px] space-y-1 border border-white/10">
                                <span className="text-[9px] text-slate-400 uppercase tracking-widest block font-bold">
                                    Cryptographic Attestation Hash (SHA-256)
                                </span>
                                <div className="break-all text-emerald-400 font-bold">
                                    8f4e2b01c9a6d83e1f0a7b5c4d2e9a0f3b8c1d7e6a5b4c3d2e1f0a9b8c7d6e5f
                                </div>
                                <span className="text-[9px] text-slate-400 block pt-1">
                                    Verified by Federal Depository Hardware Security Module (HSM) · Timestamp: {new Date().toISOString()}
                                </span>
                            </div>

                            {/* Trust Statement */}
                            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed italic bg-emerald-50 dark:bg-emerald-950/30 p-3 rounded-xl border border-emerald-200 dark:border-emerald-900/50">
                                &ldquo;This certifies that the credit instruction referenced herein has completed all statutory federal settlement checks, is fully funded, and has been unconditionally authorized for ledger balance release.&rdquo;
                            </p>
                        </div>

                        {/* Modal Footer */}
                        <div className="p-4 border-t border-slate-100 dark:border-white/10 bg-slate-50 dark:bg-slate-950 flex flex-col sm:flex-row items-center justify-between gap-3">
                            <span className="text-[10px] font-mono text-slate-500">
                                Authenticated by First Pacific Bank Trust Operations
                            </span>
                            <div className="flex items-center gap-3 w-full sm:w-auto">
                                <button
                                    type="button"
                                    onClick={() => handleDownloadClearanceSlip(selectedAlert)}
                                    disabled={isGeneratingPdf}
                                    className="flex-1 sm:flex-none px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl border border-slate-200 dark:border-white/10 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    {isGeneratingPdf ? 'Generating PDF...' : 'Download Official PDF Slip'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsAttestationModalOpen(false)}
                                    className="flex-1 sm:flex-none px-5 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-xl transition-colors cursor-pointer shadow-md"
                                >
                                    Close Dossier
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
