import React, { useState, useEffect, FormEvent, useCallback } from 'react';
import { SystemUpdate, UserProfile, Account, Transaction } from '../types';
import { BANK_IDENTITY } from '../config/bankIdentity';
import { getSystemUpdates } from '../services/geminiService';
import { getSupportAiResponse } from '../services/aiChatService';
import { db as firestore } from '../services/firebase';
import { collection, addDoc, query, where, orderBy, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { 
    SearchIcon, 
    SpinnerIcon, 
    InfoIcon, 
    SparklesIcon, 
    CheckCircleIcon, 
    LightBulbIcon, 
    ArrowsRightLeftIcon, 
    ShieldCheckIcon, 
    ChatBubbleLeftRightIcon, 
    PhoneIcon, 
    EnvelopeIcon, 
    ArrowPathIcon,
    DocumentTextIcon,
    ArrowDownTrayIcon,
    BuildingOfficeIcon,
    VerifiedBadgeIcon,
    ScaleIcon,
    ClipboardDocumentIcon
} from './Icons';
import { 
    generateDirectDepositFormPDF, 
    generateAccountVerificationLetterPDF, 
    generateWireTraceConfirmationPDF 
} from '../utils/bankDocumentGenerators';
import { triggerSuccessHaptic } from '../utils/haptics';
import { VirtualBankWalletCommandCenter } from './VirtualBankWalletCommandCenter';

interface SupportProps {
    userProfile: UserProfile | null;
    accounts?: Account[];
    transactions?: Transaction[];
    onContactSupport: () => void;
}

const SystemUpdateCard: React.FC<{ update: SystemUpdate }> = ({ update }) => {
    const categoryStyles = {
        'New Feature': 'bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/20',
        'Improvement': 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
        'Maintenance': 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
    };
    return (
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 transition-all shadow-sm">
            <div className="flex justify-between items-center mb-2">
                <h4 className="font-bold text-slate-900 dark:text-white text-sm">{update.title}</h4>
                <span className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full border ${categoryStyles[update.category] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>{update.category}</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{update.description}</p>
            <p className="text-[11px] text-slate-400 mt-3">{new Date(update.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>
    );
};

const FormattedAnswer: React.FC<{ text: string }> = ({ text }) => {
    const formattedText = text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\n\*/g, '\n•');

    const paragraphs = formattedText.split('\n').map((paragraph, index) => {
        if (paragraph.startsWith('•')) {
            return (
                <li key={index} className="ml-5 list-disc">{paragraph.substring(1).trim()}</li>
            );
        }
        return paragraph ? <p key={index} dangerouslySetInnerHTML={{ __html: paragraph }}></p> : <br key={index} />;
    });

    return <div className="space-y-2 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{paragraphs}</div>;
};

const supportTopics = [
    { title: "Direct Deposit & Routing", icon: BuildingOfficeIcon, query: "Where do I find my official ABA Routing Number and Direct Deposit form?" },
    { title: "Wire Settlement & IMAD", icon: ArrowsRightLeftIcon, query: "How do I trace an incoming or outgoing Fedwire transfer using IMAD/OMAD?" },
    { title: "Proof of Funds Letter", icon: DocumentTextIcon, query: "How do I obtain a certified Bank Verification of Deposit (VOD) letter?" },
    { title: "FDIC Insurance & Safety", icon: ShieldCheckIcon, query: "What are the FDIC deposit insurance limits and account protections?" },
];

export const Support: React.FC<SupportProps> = ({ 
    userProfile, 
    accounts = [], 
    transactions = [], 
    onContactSupport 
}) => {
    const [updates, setUpdates] = useState<SystemUpdate[]>([]);
    const [isLoadingUpdates, setIsLoadingUpdates] = useState(true);
    const [updatesError, setUpdatesError] = useState(false);
    
    const [queryAI, setQueryAI] = useState('');
    const [answer, setAnswer] = useState('');
    const [isLoadingAnswer, setIsLoadingAnswer] = useState(false);
    const [answerError, setAnswerError] = useState(false);

    const [complaints, setComplaints] = useState<any[]>([]);
    const [newComplaint, setNewComplaint] = useState('');
    const [submittingComplaint, setSubmittingComplaint] = useState(false);

    // Document Generation State
    const [isGeneratingDoc, setIsGeneratingDoc] = useState<string | null>(null);
    const [docSuccessMessage, setDocSuccessMessage] = useState<string | null>(null);
    const [copiedKey, setCopiedKey] = useState<string | null>(null);

    const primaryAccount = accounts[0] || null;

    useEffect(() => {
        if (!userProfile?.email) return;
        const q = query(
            collection(firestore, "complaints"),
            where("userEmail", "==", userProfile.email),
            orderBy("createdAt", "desc")
        );
        const unsub = onSnapshot(q, (snap) => {
            const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setComplaints(list);
        }, (err) => {
            console.error("Failed to fetch complaints:", err);
        });
        return () => unsub();
    }, [userProfile?.email]);

    const handleSubmitComplaint = async (e: FormEvent) => {
        e.preventDefault();
        const cleanedText = newComplaint.replace(/<[^>]*>/g, '').trim();
        if (!cleanedText || !userProfile?.email) return;
        setSubmittingComplaint(true);
        try {
            await addDoc(collection(firestore, "complaints"), {
                userEmail: userProfile.email,
                text: newComplaint,
                status: 'Open',
                createdAt: serverTimestamp(),
            });
            setNewComplaint('');
        } catch (err) {
            console.error("Error submitting complaint:", err);
        }
        setSubmittingComplaint(false);
    };

    const fetchUpdates = useCallback(async () => {
        setIsLoadingUpdates(true);
        setUpdatesError(false);
        const { updates: fetchedUpdates, isError } = await getSystemUpdates();
        if (isError) {
            setUpdatesError(true);
        } else {
            setUpdates(fetchedUpdates);
        }
        setIsLoadingUpdates(false);
    }, []);

    useEffect(() => {
        fetchUpdates();
    }, [fetchUpdates]);

    const handleSubmitAI = async (e: FormEvent, newQuery?: string) => {
        e.preventDefault();
        const currentQuery = newQuery || queryAI;
        if (!currentQuery.trim()) return;

        setIsLoadingAnswer(true);
        setAnswer('');
        setAnswerError(false);
        setQueryAI(currentQuery);

        const { answer: newAnswer, isError } = await getSupportAiResponse(currentQuery);
        if (isError) {
            setAnswerError(true);
        } else {
            setAnswer(newAnswer);
        }
        setIsLoadingAnswer(false);
    };

    const handleCopy = (text: string, key: string) => {
        navigator.clipboard.writeText(text);
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(null), 2500);
    };

    // Document Download Handlers
    const handleDownloadDirectDeposit = async () => {
        try {
            setIsGeneratingDoc('direct-deposit');
            const doc = await generateDirectDepositFormPDF(userProfile, primaryAccount);
            doc.save(`FPB_Direct_Deposit_Authorization_${new Date().getFullYear()}.pdf`);
            triggerSuccessHaptic(80);
            setDocSuccessMessage('Official Direct Deposit & Voided Check PDF generated successfully.');
            setTimeout(() => setDocSuccessMessage(null), 4000);
        } catch (err) {
            console.error('Error generating direct deposit form:', err);
        } finally {
            setIsGeneratingDoc(null);
        }
    };

    const handleDownloadVerificationLetter = async () => {
        try {
            setIsGeneratingDoc('vod');
            const doc = await generateAccountVerificationLetterPDF(userProfile, primaryAccount, accounts);
            doc.save(`FPB_Bank_Verification_Letter_${userProfile?.name?.replace(/\s+/g, '_') || 'Client'}.pdf`);
            triggerSuccessHaptic(80);
            setDocSuccessMessage('Certified Bank Verification of Deposit (VOD) letter generated successfully.');
            setTimeout(() => setDocSuccessMessage(null), 4000);
        } catch (err) {
            console.error('Error generating verification letter:', err);
        } finally {
            setIsGeneratingDoc(null);
        }
    };

    const handleDownloadWireTrace = async () => {
        try {
            setIsGeneratingDoc('wire-trace');
            const latestTx = transactions[0] || {
                id: '90481204',
                type: 'credit',
                sendAmount: 25000,
                baseCurrency: 'USD',
                transferMethod: 'Fedwire Funds Service',
                description: 'Interbank Liquidity Settlement',
                recipient: {
                    fullName: userProfile?.name || 'Private Wealth Client',
                    routingNumber: '121000358',
                    accountNumber: primaryAccount?.accountNumber || '84920194821',
                    bankName: 'First Pacific Bank, N.A.'
                }
            } as Transaction;
            
            const doc = await generateWireTraceConfirmationPDF(latestTx, userProfile, primaryAccount);
            doc.save(`FPB_Fedwire_Settlement_Trace_${latestTx.id || 'ADVICE'}.pdf`);
            triggerSuccessHaptic(80);
            setDocSuccessMessage('Official Federal Reserve Wire Trace Advice generated successfully.');
            setTimeout(() => setDocSuccessMessage(null), 4000);
        } catch (err) {
            console.error('Error generating wire trace:', err);
        } finally {
            setIsGeneratingDoc(null);
        }
    };

    return (
        <div className="space-y-8 max-w-6xl mx-auto pb-12">
            {/* Top Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <span className="px-2.5 py-0.5 text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 rounded-full uppercase tracking-wider">
                            Official Treasury Support Desk
                        </span>
                        <span className="px-2.5 py-0.5 text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-full uppercase tracking-wider">
                            {BANK_IDENTITY.fdicCertificate}
                        </span>
                    </div>
                    <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Financial Support & Regulatory Center</h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                        Certified bank documents, regulatory disclosures, wire routing instructions, and client support.
                    </p>
                </div>
                <div className="flex gap-3">
                    <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                        <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Fedwire & FedNow Operational</span>
                    </div>
                </div>
            </div>

            {/* Notification Banner */}
            {docSuccessMessage && (
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex items-center justify-between animate-fade-in">
                    <div className="flex items-center gap-3">
                        <CheckCircleIcon className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                        <span className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">{docSuccessMessage}</span>
                    </div>
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">Official Stamp Included</span>
                </div>
            )}

            {/* 1. Official Certified Bank Documents Hub */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 text-white rounded-3xl p-6 md:p-8 border border-amber-500/20 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
                
                <div className="relative z-10">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                        <div>
                            <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-widest mb-1">
                                <VerifiedBadgeIcon className="w-4 h-4" />
                                Instant Self-Service Banking Documents
                            </div>
                            <h3 className="text-2xl font-bold text-white tracking-tight">Official Bank Documents & Letters</h3>
                            <p className="text-sm text-slate-300 mt-1">
                                Download pre-filled, legally certified PDFs with 3D gold seals, cashier notary stamps, and live QR audit ledgers.
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        {/* Doc 1: Direct Deposit & Voided Check */}
                        <div className="bg-slate-800/80 backdrop-blur border border-slate-700/80 hover:border-amber-500/50 rounded-2xl p-5 flex flex-col justify-between transition-all group">
                            <div>
                                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-4 group-hover:scale-110 transition-transform">
                                    <DocumentTextIcon className="w-5 h-5" />
                                </div>
                                <h4 className="font-bold text-white text-base mb-1">Direct Deposit & Voided Check</h4>
                                <p className="text-xs text-slate-300 leading-relaxed mb-4">
                                    Pre-filled NACHA/ACH authorization form with verified routing, account number, and simulated voided check specimen.
                                </p>
                            </div>
                            <button
                                onClick={handleDownloadDirectDeposit}
                                disabled={isGeneratingDoc === 'direct-deposit'}
                                className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-60 shadow-lg shadow-amber-500/20"
                            >
                                {isGeneratingDoc === 'direct-deposit' ? (
                                    <>
                                        <SpinnerIcon className="w-4 h-4 text-slate-950" />
                                        <span>Generating PDF...</span>
                                    </>
                                ) : (
                                    <>
                                        <ArrowDownTrayIcon className="w-4 h-4" />
                                        <span>Download Official Form</span>
                                    </>
                                )}
                            </button>
                        </div>

                        {/* Doc 2: Verification of Deposit (VOD) Letter */}
                        <div className="bg-slate-800/80 backdrop-blur border border-slate-700/80 hover:border-amber-500/50 rounded-2xl p-5 flex flex-col justify-between transition-all group">
                            <div>
                                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-4 group-hover:scale-110 transition-transform">
                                    <BuildingOfficeIcon className="w-5 h-5" />
                                </div>
                                <h4 className="font-bold text-white text-base mb-1">Proof of Funds / VOD Letter</h4>
                                <p className="text-xs text-slate-300 leading-relaxed mb-4">
                                    Formal bank letter for mortgages, visas, and escrow underwriters signed by the VP of Treasury with live balance attestation.
                                </p>
                            </div>
                            <button
                                onClick={handleDownloadVerificationLetter}
                                disabled={isGeneratingDoc === 'vod'}
                                className="w-full py-2.5 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-60 shadow-lg shadow-emerald-500/20"
                            >
                                {isGeneratingDoc === 'vod' ? (
                                    <>
                                        <SpinnerIcon className="w-4 h-4 text-slate-950" />
                                        <span>Generating Letter...</span>
                                    </>
                                ) : (
                                    <>
                                        <ArrowDownTrayIcon className="w-4 h-4" />
                                        <span>Download VOD Letter</span>
                                    </>
                                )}
                            </button>
                        </div>

                        {/* Doc 3: Fedwire IMAD/OMAD Trace Advice */}
                        <div className="bg-slate-800/80 backdrop-blur border border-slate-700/80 hover:border-amber-500/50 rounded-2xl p-5 flex flex-col justify-between transition-all group">
                            <div>
                                <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 mb-4 group-hover:scale-110 transition-transform">
                                    <ArrowsRightLeftIcon className="w-5 h-5" />
                                </div>
                                <h4 className="font-bold text-white text-base mb-1">Fedwire RTGS Trace Advice</h4>
                                <p className="text-xs text-slate-300 leading-relaxed mb-4">
                                    Federal Reserve wire network confirmation breakdown featuring IMAD/OMAD tracking numbers and clearing stamps.
                                </p>
                            </div>
                            <button
                                onClick={handleDownloadWireTrace}
                                disabled={isGeneratingDoc === 'wire-trace'}
                                className="w-full py-2.5 px-4 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-60 shadow-lg shadow-sky-500/20"
                            >
                                {isGeneratingDoc === 'wire-trace' ? (
                                    <>
                                        <SpinnerIcon className="w-4 h-4 text-slate-950" />
                                        <span>Generating Trace...</span>
                                    </>
                                ) : (
                                    <>
                                        <ArrowDownTrayIcon className="w-4 h-4" />
                                        <span>Download Wire Advice</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* 2. Institutional Routing & Transit Directory */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 border border-slate-200 dark:border-white/10 shadow-sm">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-6">
                    <div>
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <BuildingOfficeIcon className="w-5 h-5 text-amber-500" />
                            Institutional Wire Transit & Clearing Directory
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            Official clearing codes for receiving domestic ACH, Federal Reserve wires, and international SWIFT transfers.
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/5 flex flex-col justify-between">
                        <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Domestic ACH Routing</span>
                            <p className="text-lg font-mono font-bold text-slate-900 dark:text-white mt-1">121000358</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">Direct Deposit & Payroll</p>
                        </div>
                        <button
                            onClick={() => handleCopy('121000358', 'ach')}
                            className="mt-3 text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1.5"
                        >
                            <ClipboardDocumentIcon className="w-3.5 h-3.5" />
                            {copiedKey === 'ach' ? 'Copied!' : 'Copy ABA Routing'}
                        </button>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/5 flex flex-col justify-between">
                        <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Fedwire RTGS Transit</span>
                            <p className="text-lg font-mono font-bold text-slate-900 dark:text-white mt-1">121000358</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">Same-Day Wire Clearing</p>
                        </div>
                        <button
                            onClick={() => handleCopy('121000358', 'wire')}
                            className="mt-3 text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1.5"
                        >
                            <ClipboardDocumentIcon className="w-3.5 h-3.5" />
                            {copiedKey === 'wire' ? 'Copied!' : 'Copy Fedwire Code'}
                        </button>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/5 flex flex-col justify-between">
                        <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">SWIFT / BIC Code</span>
                            <p className="text-lg font-mono font-bold text-slate-900 dark:text-white mt-1">{BANK_IDENTITY.swiftBic}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">Cross-Border FX Inbound</p>
                        </div>
                        <button
                            onClick={() => handleCopy(BANK_IDENTITY.swiftBic, 'swift')}
                            className="mt-3 text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1.5"
                        >
                            <ClipboardDocumentIcon className="w-3.5 h-3.5" />
                            {copiedKey === 'swift' ? 'Copied!' : 'Copy SWIFT Code'}
                        </button>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/5 flex flex-col justify-between">
                        <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">OCC Charter & FDIC</span>
                            <p className="text-lg font-mono font-bold text-slate-900 dark:text-white mt-1">{BANK_IDENTITY.charterNumber} / {BANK_IDENTITY.fdicCertificate}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">National Bank Charter</p>
                        </div>
                        <button
                            onClick={() => handleCopy('948201', 'chips')}
                            className="mt-3 text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1.5"
                        >
                            <ClipboardDocumentIcon className="w-3.5 h-3.5" />
                            {copiedKey === 'chips' ? 'Copied!' : 'Copy CHIPS UID'}
                        </button>
                    </div>
                </div>
            </div>

            {/* 3. AI Banking Concierge & Quick Answers */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 border border-slate-200 dark:border-white/10 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>
                
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3 relative z-10">
                    <div className="p-2 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-xl">
                        <SparklesIcon className="w-5 h-5" />
                    </div>
                    AI Sovereign Banking Concierge
                </h3>
                
                <form onSubmit={handleSubmitAI} className="relative z-10 mb-6">
                    <div className="relative group">
                        <SearchIcon className="w-5 h-5 text-slate-400 absolute top-1/2 left-4 -translate-y-1/2 transition-colors group-focus-within:text-amber-500" />
                        <input
                            type="text"
                            value={queryAI}
                            onChange={(e) => setQueryAI(e.target.value)}
                            placeholder="e.g. 'How do I wire funds internationally without foreign exchange markups?'"
                            className="w-full bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white p-4 pl-12 pr-28 rounded-2xl border border-slate-200 dark:border-white/10 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 focus:outline-none transition-all text-sm"
                        />
                        <button 
                            type="submit" 
                            disabled={isLoadingAnswer || !queryAI.trim()} 
                            className="absolute right-2 top-1/2 -translate-y-1/2 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl font-bold text-xs shadow-md disabled:opacity-60 transition-all flex items-center gap-1.5"
                        >
                            {isLoadingAnswer ? <SpinnerIcon className="w-4 h-4 text-slate-950"/> : 'Consult AI'}
                        </button>
                    </div>
                </form>

                {(isLoadingAnswer || answer || answerError) && (
                    <div className="mb-6 p-6 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-white/10 relative z-10 animate-fade-in-up">
                        {isLoadingAnswer ? (
                            <div className="flex items-center space-x-3 text-slate-600 dark:text-slate-300">
                                <SpinnerIcon className="w-5 h-5 text-amber-500" />
                                <span className="text-sm font-medium">Analyzing Treasury guidelines and regulatory statutes...</span>
                            </div>
                        ) : answerError ? (
                            <div className="flex flex-col gap-3">
                                <div className="flex items-center space-x-2 text-amber-600 dark:text-amber-400">
                                    <InfoIcon className="w-5 h-5"/>
                                    <span className="text-sm font-semibold">Our AI assistant is temporarily synchronizing with the core ledger.</span>
                                </div>
                                <button onClick={(e) => handleSubmitAI(e as any)} className="self-start px-4 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-2">
                                    <ArrowPathIcon className="w-4 h-4" /> Retry Request
                                </button>
                            </div>
                        ) : (
                            <div className="flex gap-4">
                                <div className="p-2.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-xl h-fit">
                                    <LightBulbIcon className="w-5 h-5" />
                                </div>
                                <div>
                                    <FormattedAnswer text={answer} />
                                    <div className="mt-4 flex gap-2">
                                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Treasury AI Model v4.2 Verified</span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Quick Topics Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {supportTopics.map(topic => {
                        const Icon = topic.icon;
                        return (
                            <button 
                                key={topic.title} 
                                onClick={(e) => handleSubmitAI(e, topic.query)} 
                                className="flex items-start space-x-3 p-3.5 text-left bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-white/5 hover:border-amber-500/40 hover:bg-amber-500/5 transition-all group"
                            >
                                <div className="p-2 bg-white dark:bg-slate-700 rounded-xl text-slate-700 dark:text-slate-300 group-hover:text-amber-500 group-hover:bg-amber-500/10 transition-colors">
                                    <Icon className="w-4 h-4" />
                                </div>
                                <div>
                                    <span className="font-bold text-slate-900 dark:text-white block text-xs mb-0.5">{topic.title}</span>
                                    <span className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">{topic.query}</span>
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* 3.5. Customer Care Live Virtual Account & External Bank Card Desk */}
            <VirtualBankWalletCommandCenter
                userEmail={userProfile?.email}
                userName={userProfile?.name}
                mode="support"
            />

            {/* 4. Regulatory Disclosures & Compliance Desk */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Regulatory Accordions */}
                <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 border border-slate-200 dark:border-white/10 shadow-sm space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                        <ScaleIcon className="w-5 h-5 text-amber-500" />
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">Federal Regulatory Disclosures & Protections</h3>
                    </div>
                    
                    <div className="space-y-3">
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/5">
                            <h4 className="text-xs font-bold uppercase text-slate-900 dark:text-white mb-1">Regulation E (Electronic Fund Transfers)</h4>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                Provides formal liability protection against unauthorized electronic withdrawals. Accountholders are protected with zero-liability coverage when reported within 60 days of statement issuance.
                            </p>
                        </div>

                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/5">
                            <h4 className="text-xs font-bold uppercase text-slate-900 dark:text-white mb-1">Regulation CC (Funds Availability Policy)</h4>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                Incoming Fedwire and FedNow transfers are made available immediately upon ledger receipt. Electronic direct deposits are credited same-day without administrative hold delays.
                            </p>
                        </div>

                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/5">
                            <h4 className="text-xs font-bold uppercase text-slate-900 dark:text-white mb-1">FDIC Insurance & ICS Multi-Million Sweep</h4>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                Standard accounts are insured up to $250,000 per depositor. Sovereign Wealth accounts leverage automated IntraFi / ICS sweeps extending full coverage up to $5,000,000 across network banks.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Priority Channels */}
                <div className="lg:col-span-1 bg-slate-900 text-white rounded-3xl p-6 md:p-8 border border-white/10 shadow-sm flex flex-col justify-between">
                    <div>
                        <span className="text-[10px] font-bold uppercase text-amber-400 tracking-wider">Dedicated Support</span>
                        <h3 className="text-xl font-bold text-white mt-1 mb-4">Direct Banker Access</h3>
                        <p className="text-xs text-slate-300 mb-6 leading-relaxed">
                            Private wealth and commercial clients have access to priority telephone and encrypted concierge channels 24/7.
                        </p>

                        <div className="space-y-3">
                            <button onClick={onContactSupport} className="w-full flex items-center gap-3 p-3 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors text-left border border-slate-700">
                                <ChatBubbleLeftRightIcon className="w-5 h-5 text-amber-400" />
                                <div>
                                    <span className="text-xs font-bold block text-white">Live Concierge Chat</span>
                                    <span className="text-[10px] text-slate-400">Typical response &lt; 45 seconds</span>
                                </div>
                            </button>

                            <div className="flex items-center gap-3 p-3 bg-slate-800 rounded-xl border border-slate-700">
                                <PhoneIcon className="w-5 h-5 text-emerald-400" />
                                <div>
                                    <span className="text-xs font-bold block text-white">+1 (800) 555-0199</span>
                                    <span className="text-[10px] text-slate-400">Toll-Free Priority Wire Desk</span>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 p-3 bg-slate-800 rounded-xl border border-slate-700">
                                <EnvelopeIcon className="w-5 h-5 text-sky-400" />
                                <div>
                                    <span className="text-xs font-bold block text-white">treasury@firstpacificbank.com</span>
                                    <span className="text-[10px] text-slate-400">Encrypted Regulatory Compliance</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <p className="text-[10px] text-slate-500 mt-6 text-center">
                        First Pacific Bank, N.A. • 500 Park Avenue, New York, NY 10022
                    </p>
                </div>
            </div>

            {/* 5. Real-time Inquiry & Ticket Resolution */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-white/10 overflow-hidden">
                <div className="p-6 md:p-8 border-b border-slate-200 dark:border-white/10">
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                        <ChatBubbleLeftRightIcon className="w-5 h-5 text-amber-500" />
                        Formal Inquiries & Case Tracking
                    </h3>
                    <p className="text-slate-600 dark:text-slate-300 mt-1 text-xs">Submit official dispute filings or compliance inquiries. Cases are assigned an auditor in real time.</p>
                </div>
                
                <div className="p-6 md:p-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-3">Open a New Case</h4>
                        <form onSubmit={handleSubmitComplaint} className="space-y-4">
                            <div className="bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden">
                                <textarea
                                    value={newComplaint}
                                    onChange={(e) => setNewComplaint(e.target.value)}
                                    placeholder="Provide detailed information regarding your inquiry, transfer reference, or dispute..."
                                    className="w-full min-h-[140px] p-4 bg-transparent outline-none text-slate-900 dark:text-white resize-none text-sm"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={submittingComplaint || !newComplaint.trim()}
                                className="w-full py-3 bg-slate-900 hover:bg-slate-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 font-bold rounded-xl text-xs transition-colors flex justify-center items-center gap-2 shadow-md disabled:opacity-60"
                            >
                                {submittingComplaint ? <SpinnerIcon className="w-4 h-4" /> : 'Submit Formal Case'}
                            </button>
                        </form>
                    </div>
                    
                    <div className="lg:border-l border-slate-100 dark:border-white/10 lg:pl-8 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-3">Your Case History</h4>
                        <div className="space-y-3">
                            {complaints.length === 0 ? (
                                <div className="p-6 text-center bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-white/5">
                                    <CheckCircleIcon className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                                    <p className="text-xs font-bold text-slate-900 dark:text-white">Account in Good Standing</p>
                                    <p className="text-[11px] text-slate-400 mt-1">No active regulatory disputes or inquiries on file.</p>
                                </div>
                            ) : (
                                complaints.map((comp) => (
                                    <div key={comp.id} className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 rounded-2xl">
                                        <div className="flex justify-between items-start mb-2">
                                            <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${comp.status === 'Open' ? 'bg-amber-500/10 text-amber-600 border-amber-500/20' : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'}`}>
                                                {comp.status || 'Pending Review'}
                                            </span>
                                            <span className="text-[10px] text-slate-400">{comp.createdAt?.toDate ? comp.createdAt.toDate().toLocaleDateString() : 'Just now'}</span>
                                        </div>
                                        <div className="text-xs text-slate-700 dark:text-slate-200" dangerouslySetInnerHTML={{ __html: comp.text }} />
                                        {comp.response && (
                                            <div className="mt-3 pt-3 border-t border-slate-200 dark:border-white/10 bg-amber-500/5 p-3 rounded-xl">
                                                <p className="text-[10px] text-amber-600 dark:text-amber-400 font-bold mb-1">Auditor Response:</p>
                                                <div className="text-xs text-slate-700 dark:text-slate-200" dangerouslySetInnerHTML={{ __html: comp.response }} />
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* 6. System Updates */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 border border-slate-200 dark:border-white/10 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">Core Clearing & Infrastructure Updates</h3>
                    {updatesError ? (
                        <button onClick={fetchUpdates} className="text-amber-500 text-xs font-bold hover:underline">Retry</button>
                    ) : (
                        <span className="text-xs text-slate-400 font-mono">Build v2.4.0-FedReady</span>
                    )}
                </div>
                <div>
                    {isLoadingUpdates ? (
                        <div className="flex justify-center p-8"><SpinnerIcon className="w-8 h-8 text-amber-500" /></div>
                    ) : updatesError ? (
                        <div className="flex items-center space-x-3 text-amber-600 bg-amber-500/10 p-4 rounded-xl"><InfoIcon className="w-5 h-5"/><span>Could not load system updates.</span></div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {updates.map(update => <SystemUpdateCard key={update.id} update={update} />)}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
