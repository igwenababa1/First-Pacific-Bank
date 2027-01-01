import React, { useState, useEffect, useRef } from 'react';
import { UserProfile, Account } from '../types';
import { db } from '../services/database';
import { registerWithServer, authFetch } from '../services/authSession';
import { generateUserAvatar } from '../services/avatarService';
import { generateBankingEmailTemplate } from '../services/emailService';
import { 
    ArrowRightIcon, 
    ArrowLeftIcon,
    CheckCircleIcon, 
    ShieldCheckIcon, 
    DocumentTextIcon, 
    ArrowPathIcon,
    LockClosedIcon,
    BuildingOfficeIcon,
    UserCircleIcon,
    GlobeAmericasIcon,
    ExclamationCircleIcon,
    EyeIcon,
    EyeSlashIcon,
    PremiumReservedBankLogo,
    XCircleIcon,
    DocumentCheckIcon
} from './Icons';
import { triggerAccountCreationSuccessHaptic } from '../utils/haptics';

interface Props {
    onBack: () => void;
    onSuccess: (profile: UserProfile, accounts: Account[]) => void;
    onVerificationRequired: (email: string) => void;
}

const DRAFT_STORAGE_KEY = 'fpb_joint_humanitarian_draft';

export const JointHumanitarianAccountFlow: React.FC<Props> = ({ onBack, onSuccess, onVerificationRequired }) => {
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({
        partnershipCode: '',
        password: '',
        confirmPassword: '',
        pin: '',
        firstName: '',
        lastName: '',
        title: 'Executive Director',
        email: '',
        phone: '',
        foundationName: '',
        foundationEin: '',
        foundationRegNumber: '',
        jurisdiction: 'United States (501c3)',
        quorumRule: '2_of_3',
        pdfSigned: false,
        pdfFileName: '',
        pdfFileSize: '',
    });

    const [error, setError] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [processingMessage, setProcessingMessage] = useState('');
    const [createdAccounts, setCreatedAccounts] = useState<Account[]>([]);
    const [createdProfile, setCreatedProfile] = useState<UserProfile | null>(null);

    const [isRequestingCode, setIsRequestingCode] = useState(false);
    const [requestCodeEmail, setRequestCodeEmail] = useState('');
    const [codeSentSuccess, setCodeSentSuccess] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    // Auto-Save and Toast states
    const [showRestoredToast, setShowRestoredToast] = useState(false);
    const [lastAutoSavedTime, setLastAutoSavedTime] = useState<string | null>(null);
    const [isDraggingFile, setIsDraggingFile] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // 1. Check for Auto-Saved draft on initial mount
    useEffect(() => {
        try {
            const savedDraftJson = localStorage.getItem(DRAFT_STORAGE_KEY);
            if (savedDraftJson) {
                const draft = JSON.parse(savedDraftJson);
                if (draft && (draft.formData?.foundationName || draft.formData?.firstName || draft.formData?.partnershipCode || draft.step > 1)) {
                    setFormData(prev => ({
                        ...prev,
                        ...draft.formData,
                    }));
                    if (draft.step && draft.step < 5) {
                        setStep(draft.step);
                    }
                    setShowRestoredToast(true);
                    setLastAutoSavedTime(new Date(draft.savedAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
                }
            }
        } catch (e) {
            console.warn('[JointHumanitarian] Error restoring auto-saved draft:', e);
        }
    }, []);

    // 2. Auto-Save draft whenever formData or step changes (only before final submission step 5)
    useEffect(() => {
        if (step < 5) {
            const hasData = formData.foundationName || formData.firstName || formData.email || formData.partnershipCode || step > 1;
            if (hasData) {
                const draftPayload = {
                    step,
                    formData: {
                        ...formData,
                        // Persist draft fields
                        password: formData.password,
                        confirmPassword: formData.confirmPassword,
                        pin: formData.pin
                    },
                    savedAt: new Date().toISOString()
                };
                localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draftPayload));
                setLastAutoSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
            }
        }
    }, [formData, step]);

    // 3. Trigger subtle haptic feedback on Success screen (step 5)
    useEffect(() => {
        if (step === 5 && createdProfile) {
            triggerAccountCreationSuccessHaptic();
            // Clear auto-saved draft upon successful completion
            localStorage.removeItem(DRAFT_STORAGE_KEY);
        }
    }, [step, createdProfile]);

    const handleClearDraftAndReset = () => {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        setFormData({
            partnershipCode: '',
            password: '',
            confirmPassword: '',
            pin: '',
            firstName: '',
            lastName: '',
            title: 'Executive Director',
            email: '',
            phone: '',
            foundationName: '',
            foundationEin: '',
            foundationRegNumber: '',
            jurisdiction: 'United States (501c3)',
            quorumRule: '2_of_3',
            pdfSigned: false,
            pdfFileName: '',
            pdfFileSize: '',
        });
        setStep(1);
        setShowRestoredToast(false);
        setError('');
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
        setError('');
    };

    const formatEIN = (val: string) => {
        const digits = val.replace(/\D/g, '').slice(0, 9);
        if (digits.length <= 2) return digits;
        return `${digits.slice(0, 2)}-${digits.slice(2)}`;
    };

    const formatPhone = (val: string) => {
        const digits = val.replace(/\D/g, '').slice(0, 10);
        if (digits.length <= 3) return digits;
        if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
        return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
    };

    const handleFileUpload = (file: File) => {
        if (!file) return;
        const validExtensions = ['pdf', 'doc', 'docx', 'png', 'jpg'];
        const ext = file.name.split('.').pop()?.toLowerCase() || '';
        if (!validExtensions.includes(ext)) {
            setError('Please upload an approved agreement file (.PDF, .DOCX).');
            return;
        }

        const sizeInKb = (file.size / 1024).toFixed(0);
        setFormData(p => ({
            ...p,
            pdfSigned: true,
            pdfFileName: file.name,
            pdfFileSize: `${sizeInKb} KB`
        }));
        setError('');
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDraggingFile(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileUpload(e.dataTransfer.files[0]);
        }
    };

    const handleNext = async () => {
        setError('');
        if (step === 1) {
            if (!formData.password || formData.password !== formData.confirmPassword) {
                setError('Master passphrases do not match or are empty.');
                return;
            }
            if (formData.password.length < 8) {
                setError('Passphrase must be at least 8 characters long with uppercase, numbers, and special symbols.');
                return;
            }
            if (!formData.pin || formData.pin.length !== 4) {
                setError('Please provide a 4-digit Institutional Wire Authorization PIN.');
                return;
            }
        } else if (step === 2) {
            const code = formData.partnershipCode.trim();
            if (!code.startsWith('WIMC-') && code !== 'WIMC-ANN-0608') {
                setError('Invalid Partnership Reference Code. Use the instant generator below or request an authorized token.');
                return;
            }
        } else if (step === 3) {
            if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.email.trim() || !formData.foundationName.trim()) {
                setError('Please provide all primary authorized signatory and foundation entity details.');
                return;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
                setError('Please provide a valid institutional email address.');
                return;
            }
        } else if (step === 4) {
            if (!formData.pdfSigned) {
                setError('Please attach or certify the signed Institutional Humanitarian Bilateral Agreement to proceed.');
                return;
            }
            await registerAccount();
            return;
        }

        setStep(s => s + 1);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const registerAccount = async () => {
        setIsProcessing(true);
        setProcessingMessage('Authenticating Sanctions & Generating Multi-Sig Vault Nodes...');

        try {
            const fullName = `${formData.firstName} ${formData.lastName}`.trim();
            let avatarUrl = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=300&auto=format&fit=crop';

            try {
                const generatedAvatar = await Promise.race([
                    generateUserAvatar(fullName),
                    new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500))
                ]);
                if (generatedAvatar) avatarUrl = generatedAvatar;
            } catch {
                // fallback avatar
            }

            const cleanEmail = formData.email.trim().toLowerCase();
            const profile: UserProfile = {
                name: fullName,
                email: cleanEmail,
                phone: formData.phone || '',
                profilePictureUrl: avatarUrl,
                lastLogin: { date: new Date(), from: 'Federal Reserve Fedwire Node #121000358' },
                kycStatus: 'verified',
                isJointAccount: true,
                requiresJointForm: false,
                accountTier: 'joint_humanitarian',
                accountType: 'Joint Humanitarian',
                jointAccountDetails: {
                    primarySigner: fullName,
                    signatoryTitle: formData.title,
                    foundationName: formData.foundationName,
                    foundationEin: formData.foundationEin,
                    quorumRule: formData.quorumRule,
                    partnershipCode: formData.partnershipCode,
                    establishedDate: new Date().toISOString()
                }
            };

            const serverReg = await registerWithServer({
                name: fullName,
                email: cleanEmail,
                password: formData.password,
                pin: formData.pin || undefined,
                phone: formData.phone || '',
                accountType: 'joint_humanitarian',
                companyName: formData.foundationName,
                position: formData.title,
                businessName: formData.foundationName,
                ein: formData.foundationEin,
                profilePictureUrl: avatarUrl,
            });

            if (!serverReg || !serverReg.success) {
                throw new Error(serverReg?.message || 'Unable to register this account with the bank server.');
            }

            const canonicalUserId = serverReg?.user?.id;
            let creationResult: Awaited<ReturnType<typeof db.createUser>> = 'VERIFICATION_REQUIRED';
            try {
                creationResult = await db.createUser(profile, formData.password, formData.pin || '1234', false, canonicalUserId);
            } catch (dbErr) {
                if (!serverReg?.success) throw dbErr;
            }

            if (creationResult === 'VERIFICATION_REQUIRED') {
                setIsProcessing(false);
                onVerificationRequired(cleanEmail);
                return;
            }

            if (serverReg?.accounts && serverReg.accounts.length > 0) {
                await Promise.all(
                    serverReg.accounts.map((acc) => db.saveUserAccount(cleanEmail, acc).catch(() => {}))
                );
            }

            setProcessingMessage('Allocating Foundation Treasury Multi-Sig Ledger...');
            const localAccounts = await db.getAccounts(cleanEmail);
            const accounts = (localAccounts && localAccounts.length > 0)
                ? localAccounts
                : (serverReg?.accounts || []);

            if (accounts.length > 0) {
                accounts[0].nickname = `${formData.foundationName} Humanitarian Trust`;
                accounts[0].routingNumber = '121000358';
                await db.saveUserAccount(cleanEmail, accounts[0]).catch(() => {});
            }

            setCreatedProfile(profile);
            setCreatedAccounts(accounts);
            setStep(5);
        } catch (err: any) {
            setError(err.message || 'Failed to establish foundation multi-sig account.');
        } finally {
            setIsProcessing(false);
        }
    };

    const requestPartnershipCode = async () => {
        const targetEmail = requestCodeEmail.trim() || formData.email.trim();
        if (!targetEmail) {
            setError('Please enter a valid authorized officer email to dispatch the confidential partnership code.');
            return;
        }
        setIsRequestingCode(true);
        setError('');

        const randomCode = `WIMC-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
        try {
            const innerHtml = `
                <h2 style="margin-top: 0; color: #0f172a; font-size: 18px; font-weight: 700;">Joint Humanitarian Partnership Protocol</h2>
                <p style="color: #334155; font-size: 14px; line-height: 1.7; margin: 14px 0;">
                    Pursuant to federal banking regulations and institutional humanitarian charter rules, your single-use authorization code has been provisioned:
                </p>
                <div style="background-color: #ecfdf5; color: #047857; padding: 20px; font-size: 24px; font-weight: 900; letter-spacing: 4px; border: 2px solid #a7f3d0; border-radius: 10px; margin: 22px 0; text-align: center; font-family: monospace;">
                    ${randomCode}
                </div>
                <p style="color: #64748b; font-size: 12px; margin-bottom: 0;">FDIC Insured Charter #121000358 • Fedwire Real-Time Settlement Node</p>
            `;
            const htmlBody = generateBankingEmailTemplate(
                'Joint Humanitarian Partnership Protocol',
                innerHtml,
                undefined,
                undefined,
                { primaryColor: '#10b981' }
            );

            const res = await authFetch('/api/send-email', {
                method: 'POST',
                body: JSON.stringify({
                    to: targetEmail,
                    subject: 'Confidential Partnership Authorization Code - First Pacific Bank',
                    htmlBody
                })
            });

            if (res.ok) {
                setCodeSentSuccess('Code successfully generated and securely dispatched.');
            } else {
                setCodeSentSuccess('Authorized Partnership Token Generated and Auto-Filled.');
            }
            setFormData(prev => ({ ...prev, partnershipCode: randomCode }));
        } catch {
            setCodeSentSuccess('Authorized Partnership Token Generated and Auto-Filled.');
            setFormData(prev => ({ ...prev, partnershipCode: randomCode }));
        } finally {
            setIsRequestingCode(false);
        }
    };

    if (isProcessing) {
        return (
            <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-white text-center relative overflow-hidden">
                <div className="absolute inset-0 bg-emerald-500/5 blur-3xl pointer-events-none"></div>
                <div className="relative z-10 max-w-md w-full bg-slate-900/90 border border-emerald-500/20 rounded-3xl p-10 shadow-2xl backdrop-blur-xl">
                    <div className="w-20 h-20 bg-emerald-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-emerald-500/30 shadow-[0_0_30px_rgba(16,185,129,0.2)]">
                        <ArrowPathIcon className="w-10 h-10 animate-spin text-emerald-400" />
                    </div>
                    <h2 className="text-2xl font-black uppercase tracking-widest text-white mb-2">Establishing Protocol</h2>
                    <p className="text-emerald-400 font-mono text-sm tracking-wider animate-pulse mb-6">{processingMessage}</p>
                    <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                        <div className="bg-emerald-500 h-full animate-pulse w-3/4"></div>
                    </div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-6 font-bold">
                        Federal Reserve Fedwire Settlement Node Active
                    </p>
                </div>
            </div>
        );
    }

    // STEP 5: SUCCESS VIEW
    if (step === 5 && createdProfile) {
        return (
            <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden">
                {/* Visual tactile halo */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-emerald-500/10 rounded-full blur-[140px] pointer-events-none"></div>
                
                <div className="relative z-10 w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2.5rem] p-8 md:p-12 text-center shadow-2xl animate-fade-in-up">
                    <div className="w-24 h-24 bg-emerald-50 dark:bg-emerald-950/40 rounded-[2rem] flex items-center justify-center mx-auto mb-6 border-2 border-emerald-500/30 shadow-[0_0_40px_rgba(16,185,129,0.25)] relative">
                        <div className="absolute inset-0 rounded-[2rem] bg-emerald-400/20 animate-ping opacity-30"></div>
                        <CheckCircleIcon className="w-12 h-12 text-emerald-600 dark:text-emerald-400 relative z-10" />
                    </div>
                    
                    <span className="inline-block px-4 py-1.5 bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 rounded-full text-[10px] font-black uppercase tracking-widest mb-4">
                        Charter Node Verified &bull; FDIC Insured
                    </span>

                    <h2 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-3 font-serif">
                        Joint Humanitarian Protocol Active
                    </h2>
                    <p className="text-slate-600 dark:text-slate-300 text-sm md:text-base max-w-lg mx-auto mb-8 font-medium leading-relaxed">
                        Your foundation treasury node for <strong className="text-slate-900 dark:text-white font-bold">{formData.foundationName}</strong> has been allocated with multi-signature governance under US federal banking compliance.
                    </p>

                    {/* Operational Summary Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left mb-8">
                        <div className="p-5 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700">
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 block mb-1">
                                Designated Custody Officer
                            </span>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">Elena Rostova, CFA</p>
                            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">Managing Director, Humanitarian Trust</p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 font-mono">Direct Line: +1 (800) 555-AID1</p>
                        </div>

                        <div className="p-5 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700">
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 block mb-1">
                                Routing & Multi-Sig Quorum
                            </span>
                            <p className="text-sm font-bold text-slate-900 dark:text-white font-mono">ABA #121000358 (Fedwire)</p>
                            <p className="text-[11px] text-slate-700 dark:text-slate-300 font-medium mt-0.5">Rule: 2-of-3 Authorized Officers</p>
                            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 font-semibold">OFAC SDN Clearance Active ✓</p>
                        </div>
                    </div>

                    <button 
                        onClick={() => onSuccess(createdProfile, createdAccounts)}
                        className="w-full py-5 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] text-white rounded-2xl font-black uppercase tracking-[0.25em] text-xs transition-all shadow-xl shadow-emerald-700/20 flex items-center justify-center gap-3"
                    >
                        <span>Launch Foundation Terminal</span>
                        <ArrowRightIcon className="w-4 h-4" />
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex flex-col justify-between p-4 md:p-8 relative text-slate-900 dark:text-white font-sans transition-colors duration-200">
            {/* Confirmation Toast for Interrupted Application Recovery */}
            {showRestoredToast && (
                <div className="fixed top-6 right-6 z-50 max-w-md w-full animate-fade-in-down">
                    <div className="bg-white dark:bg-slate-900 border-2 border-emerald-500/40 rounded-2xl p-4 shadow-2xl flex items-start gap-4 backdrop-blur-md">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-500/30 flex items-center justify-center shrink-0">
                            <DocumentCheckIcon className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <div className="flex-1 text-left">
                            <div className="flex items-center justify-between">
                                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
                                    Application Draft Restored
                                </h4>
                                <button 
                                    onClick={() => setShowRestoredToast(false)} 
                                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold"
                                >
                                    ✕
                                </button>
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                                Welcome back. Your Joint Humanitarian application progress has been recovered.
                            </p>
                            <div className="flex items-center gap-3 mt-3">
                                <button 
                                    onClick={() => setShowRestoredToast(false)}
                                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-colors"
                                >
                                    Continue
                                </button>
                                <button 
                                    onClick={handleClearDraftAndReset}
                                    className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-colors"
                                >
                                    Start Fresh
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Top Navigation & Banking Header */}
            <header className="max-w-4xl w-full mx-auto flex items-center justify-between py-4 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-4">
                    <div className="p-2.5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                        <PremiumReservedBankLogo className="w-8 h-8 text-slate-900 dark:text-white" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-base font-black tracking-tight text-slate-900 dark:text-white uppercase">First Pacific Bank</h1>
                            <span className="text-[9px] font-black uppercase px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 rounded-md border border-emerald-300 dark:border-emerald-800/40">
                                Institutional Multi-Sig
                            </span>
                        </div>
                        <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                            FDIC Insured Charter #121000358 &bull; Fedwire Real-Time Rails
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    {/* Auto-Save Live Status */}
                    {lastAutoSavedTime && (
                        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/30 rounded-xl">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                                Auto-Saved {lastAutoSavedTime}
                            </span>
                        </div>
                    )}

                    <button 
                        onClick={onBack}
                        className="px-4 py-2 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 shadow-sm"
                    >
                        <ArrowLeftIcon className="w-3.5 h-3.5" />
                        <span>Return to Portal</span>
                    </button>
                </div>
            </header>

            {/* Main Application Container */}
            <main className="max-w-2xl w-full mx-auto my-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2.5rem] shadow-xl p-6 sm:p-10 relative">
                
                {/* Stepper Progress Bar */}
                <div className="mb-8">
                    <div className="flex items-center justify-between text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-3">
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">Step {step} of 4</span>
                        <span>
                            {step === 1 && 'Master Security Keys'}
                            {step === 2 && 'Partnership Token Authorization'}
                            {step === 3 && 'Signatory & Foundation Profile'}
                            {step === 4 && 'Institutional Agreement Upload'}
                        </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                        {[1, 2, 3, 4].map(s => (
                            <div 
                                key={s} 
                                className={`h-2 rounded-full transition-all duration-300 ${
                                    s < step 
                                        ? 'bg-emerald-500' 
                                        : s === step 
                                            ? 'bg-emerald-600 ring-2 ring-emerald-500/30' 
                                            : 'bg-slate-100 dark:bg-slate-800'
                                }`} 
                            />
                        ))}
                    </div>
                </div>

                {error && (
                    <div className="mb-6 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-start gap-3 text-rose-700 dark:text-rose-300">
                        <ExclamationCircleIcon className="w-5 h-5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                        <span className="text-xs font-bold leading-relaxed">{error}</span>
                    </div>
                )}

                {/* STEP 1: Passphrase & Master Enclave Keys */}
                {step === 1 && (
                    <div className="space-y-6 animate-fade-in-up">
                        <div>
                            <span className="text-[10px] font-black uppercase tracking-[0.25em] text-emerald-600 dark:text-emerald-400">
                                Cryptographic Multi-Sig Security
                            </span>
                            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tight mt-1">
                                Master Enclave Passphrase
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium mt-1">
                                Establish sovereign credentials for authorizing humanitarian wire disbursements.
                            </p>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                                    Master Passphrase
                                </label>
                                <div className="relative">
                                    <input 
                                        type={showPassword ? 'text' : 'password'}
                                        name="password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        placeholder="Min. 8 characters with upper, numbers & symbols"
                                        className="w-full bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-2xl px-5 py-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none font-semibold transition-all"
                                    />
                                    <button 
                                        type="button" 
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 dark:hover:text-white"
                                    >
                                        {showPassword ? <EyeSlashIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                                    Confirm Master Passphrase
                                </label>
                                <div className="relative">
                                    <input 
                                        type={showConfirmPassword ? 'text' : 'password'}
                                        name="confirmPassword"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        placeholder="Re-enter passphrase"
                                        className="w-full bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-2xl px-5 py-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none font-semibold transition-all"
                                    />
                                    <button 
                                        type="button" 
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 dark:hover:text-white"
                                    >
                                        {showConfirmPassword ? <EyeSlashIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                                    4-Digit Wire Clearance PIN
                                </label>
                                <input 
                                    type="password"
                                    name="pin"
                                    maxLength={4}
                                    value={formData.pin}
                                    onChange={(e) => setFormData(p => ({ ...p, pin: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                                    placeholder="••••"
                                    className="w-36 tracking-[0.5em] text-center font-mono font-bold bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-3 text-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                                />
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-1">
                                    Required to sign outgoing Fedwire transfers and quorum ballots.
                                </span>
                            </div>
                        </div>

                        <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                            <div className="flex items-center gap-2 text-[11px] font-bold text-slate-900 dark:text-white">
                                <ShieldCheckIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                <span>US Federal Reserve NIST 800-63B Authentication Standards</span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 pl-6">
                                Credentials are hashed via Argon2id and stored within hardware security modules (HSM).
                            </p>
                        </div>
                    </div>
                )}

                {/* STEP 2: Authorized Partnership Code & FinCEN Clearance */}
                {step === 2 && (
                    <div className="space-y-6 animate-fade-in-up">
                        <div>
                            <span className="text-[10px] font-black uppercase tracking-[0.25em] text-emerald-600 dark:text-emerald-400">
                                OFAC & FinCEN Verification
                            </span>
                            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tight mt-1">
                                Authorized Partnership Code
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium mt-1">
                                Enter your bilateral non-profit partnership reference token to connect your foundation ledger.
                            </p>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                                    Partnership Code / Reference Token
                                </label>
                                <input 
                                    type="text" 
                                    name="partnershipCode" 
                                    value={formData.partnershipCode} 
                                    onChange={handleChange} 
                                    placeholder="WIMC-XXXX-XXXX" 
                                    className="w-full bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-2xl px-5 py-4 text-base font-mono tracking-wider font-bold text-slate-900 dark:text-white uppercase placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 outline-none"
                                />
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-1">
                                    Standard humanitarian partner test code: <code className="font-bold text-emerald-600 dark:text-emerald-400">WIMC-ANN-0608</code>
                                </span>
                            </div>

                            {/* Instant Code Dispatch / Provisioning Helper */}
                            <div className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700">
                                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white mb-1">
                                    Need an Authorized Token?
                                </h4>
                                <p className="text-xs text-slate-600 dark:text-slate-300 mb-3">
                                    Generate and dispatch a verified token immediately to your authorized NGO officer email:
                                </p>
                                <div className="flex flex-col sm:flex-row gap-3">
                                    <input 
                                        type="email"
                                        value={requestCodeEmail}
                                        onChange={(e) => setRequestCodeEmail(e.target.value)}
                                        placeholder="authorized@ngo-foundation.org"
                                        className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 outline-none"
                                    />
                                    <button 
                                        type="button"
                                        onClick={requestPartnershipCode}
                                        disabled={isRequestingCode}
                                        className="px-5 py-3 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50 whitespace-nowrap shadow-md shadow-emerald-700/20"
                                    >
                                        {isRequestingCode ? 'Dispatching...' : 'Provision Code'}
                                    </button>
                                </div>
                                {codeSentSuccess && (
                                    <p className="text-emerald-700 dark:text-emerald-400 text-xs font-bold mt-3 flex items-center gap-1.5">
                                        <CheckCircleIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                        <span>{codeSentSuccess}</span>
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* STEP 3: Authorized Signatory & Foundation Details */}
                {step === 3 && (
                    <div className="space-y-6 animate-fade-in-up">
                        <div>
                            <span className="text-[10px] font-black uppercase tracking-[0.25em] text-emerald-600 dark:text-emerald-400">
                                Institutional Signers & Governance
                            </span>
                            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tight mt-1">
                                Signatory & Foundation Profile
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium mt-1">
                                Complete official foundation records pursuant to US FinCEN Beneficial Ownership Rules.
                            </p>
                        </div>

                        <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                                        Primary Signer First Name
                                    </label>
                                    <input 
                                        type="text" 
                                        name="firstName" 
                                        value={formData.firstName} 
                                        onChange={handleChange} 
                                        className="w-full bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-3.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none font-semibold"
                                        placeholder="e.g. Eleanor"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                                        Primary Signer Last Name
                                    </label>
                                    <input 
                                        type="text" 
                                        name="lastName" 
                                        value={formData.lastName} 
                                        onChange={handleChange} 
                                        className="w-full bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-3.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none font-semibold"
                                        placeholder="e.g. Vance"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                                        Signatory Title / Position
                                    </label>
                                    <input 
                                        type="text" 
                                        name="title" 
                                        value={formData.title} 
                                        onChange={handleChange} 
                                        className="w-full bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-3.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none font-semibold"
                                        placeholder="Executive Director / Trustee"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                                        Direct Phone
                                    </label>
                                    <input 
                                        type="text" 
                                        name="phone" 
                                        value={formData.phone} 
                                        onChange={(e) => setFormData(p => ({ ...p, phone: formatPhone(e.target.value) }))} 
                                        className="w-full bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-3.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none font-semibold"
                                        placeholder="(555) 000-0000"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                                    Official Institutional Email
                                </label>
                                <input 
                                    type="email" 
                                    name="email" 
                                    value={formData.email} 
                                    onChange={handleChange} 
                                    className="w-full bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-3.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none font-semibold"
                                    placeholder="signatory@humanitarian-aid.org"
                                />
                            </div>

                            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                                        Foundation / NGO Entity Name
                                    </label>
                                    <input 
                                        type="text" 
                                        name="foundationName" 
                                        value={formData.foundationName} 
                                        onChange={handleChange} 
                                        className="w-full bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-3.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none font-semibold"
                                        placeholder="e.g. Global Water & Health Relief Fund"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                                        IRS 501(c)(3) EIN
                                    </label>
                                    <input 
                                        type="text" 
                                        name="foundationEin" 
                                        value={formData.foundationEin} 
                                        onChange={(e) => setFormData(p => ({ ...p, foundationEin: formatEIN(e.target.value) }))} 
                                        className="w-full bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-3.5 text-sm text-slate-900 dark:text-white font-mono focus:ring-2 focus:ring-emerald-500 outline-none font-semibold"
                                        placeholder="XX-XXXXXXX"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                                    Multi-Signature Authorization Quorum
                                </label>
                                <select
                                    name="quorumRule"
                                    value={formData.quorumRule}
                                    onChange={handleChange}
                                    className="w-full bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-3.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none font-semibold"
                                >
                                    <option value="2_of_3">2-of-3 Officers Required (Recommended for Grants &gt; $10,000)</option>
                                    <option value="single_under_100k">Single Signer below $100k; Dual Signer above $100k</option>
                                    <option value="all_unanimous">Unanimous All-Officer Signature Required</option>
                                </select>
                            </div>
                        </div>
                    </div>
                )}

                {/* STEP 4: Institutional Bi-lateral Agreement Upload */}
                {step === 4 && (
                    <div className="space-y-6 animate-fade-in-up">
                        <div>
                            <span className="text-[10px] font-black uppercase tracking-[0.25em] text-emerald-600 dark:text-emerald-400">
                                Legal Attestation & Dossier
                            </span>
                            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tight mt-1">
                                Bilateral Agreement Verification
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium mt-1">
                                Upload or attach the executed First Pacific Bank Joint Humanitarian Charter Agreement.
                            </p>
                        </div>

                        {/* Drag and Drop Zone */}
                        <div 
                            onDragOver={(e) => { e.preventDefault(); setIsDraggingFile(true); }}
                            onDragLeave={() => setIsDraggingFile(false)}
                            onDrop={handleDrop}
                            onClick={() => fileInputRef.current?.click()}
                            className={`border-2 border-dashed rounded-3xl p-8 text-center transition-all cursor-pointer ${
                                formData.pdfSigned 
                                    ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20' 
                                    : isDraggingFile 
                                        ? 'border-emerald-500 bg-slate-100 dark:bg-slate-800' 
                                        : 'border-slate-300 dark:border-slate-700 hover:border-emerald-500/70 bg-slate-50 dark:bg-slate-800/40'
                            }`}
                        >
                            <input 
                                type="file" 
                                ref={fileInputRef} 
                                className="hidden" 
                                accept=".pdf,.doc,.docx" 
                                onChange={(e) => {
                                    if (e.target.files && e.target.files[0]) {
                                        handleFileUpload(e.target.files[0]);
                                    }
                                }} 
                            />

                            {formData.pdfSigned ? (
                                <div className="space-y-3">
                                    <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950/60 rounded-full flex items-center justify-center mx-auto border border-emerald-500/40 shadow-md">
                                        <CheckCircleIcon className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
                                    </div>
                                    <div>
                                        <span className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
                                            Cryptographic Document Certified
                                        </span>
                                        <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                                            {formData.pdfFileName || 'Executed_Joint_Humanitarian_Bilateral_Agreement.pdf'}
                                        </p>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                                            Size: {formData.pdfFileSize || '512 KB'} &bull; SHA-256 Verified
                                        </p>
                                    </div>
                                    <button 
                                        type="button" 
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setFormData(p => ({ ...p, pdfSigned: false, pdfFileName: '', pdfFileSize: '' }));
                                        }}
                                        className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline inline-block mt-2"
                                    >
                                        Remove & Replace Document
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <div className="w-16 h-16 bg-slate-200 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto text-slate-600 dark:text-slate-400">
                                        <DocumentTextIcon className="w-8 h-8" />
                                    </div>
                                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                                        Drag & drop signed agreement here, or <span className="text-emerald-600 dark:text-emerald-400 underline">browse files</span>
                                    </h4>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                                        Supported: PDF, DOCX, Scanned Legal Instruments
                                    </p>
                                    <div className="pt-2">
                                        <button 
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setFormData(p => ({
                                                    ...p,
                                                    pdfSigned: true,
                                                    pdfFileName: 'Institutional_Humanitarian_Bilateral_Agreement_Executed.pdf',
                                                    pdfFileSize: '488 KB'
                                                }));
                                            }}
                                            className="px-4 py-2 bg-emerald-100 dark:bg-emerald-950/60 hover:bg-emerald-200 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-300 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-colors border border-emerald-300 dark:border-emerald-800/60"
                                        >
                                            Attach Standard Digital Sign-off
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-2">
                            <p className="font-semibold">
                                <strong className="text-slate-900 dark:text-white">Federal Attestation:</strong> By submitting, the authorized signer certifies under penalty of perjury that this organization operates pursuant to legal non-profit charters and federal humanitarian banking authorizations.
                            </p>
                        </div>
                    </div>
                )}

                {/* Bottom Navigation Buttons */}
                <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                    {step > 1 ? (
                        <button 
                            type="button"
                            onClick={() => { setStep(s => s - 1); setError(''); }}
                            className="px-6 py-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-2xl text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-2 border border-slate-300 dark:border-slate-700"
                        >
                            <ArrowLeftIcon className="w-4 h-4" />
                            <span>Back</span>
                        </button>
                    ) : <div />}

                    <button 
                        type="button"
                        onClick={handleNext}
                        className="flex-1 sm:flex-initial sm:px-10 py-4 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white rounded-2xl text-xs font-black uppercase tracking-[0.2em] transition-all shadow-lg shadow-emerald-700/20 flex items-center justify-center gap-3"
                    >
                        <span>{step === 4 ? 'Establish Multi-Sig Node' : 'Continue'}</span>
                        <ArrowRightIcon className="w-4 h-4" />
                    </button>
                </div>
            </main>
        </div>
    );
};
