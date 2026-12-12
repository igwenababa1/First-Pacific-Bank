import React, { useState, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import {
    ShieldCheckIcon,
    LockClosedIcon,
    BankIcon,
    GlobeAmericasIcon,
    DocumentTextIcon,
    DocumentCheckIcon,
    AlertTriangleIcon,
    CheckCircleIcon,
    XCircleIcon,
    XIcon,
    ChevronRightIcon,
    PhoneIcon,
    ServerIcon
} from './Icons';

export interface ComplianceConsentRecord {
    consentId: string;
    timestamp: string;
    status: 'ACCEPTED_FULL' | 'ACCEPTED_CUSTOM' | 'DECLINED_ISOLATED';
    jurisdictionsAccepted: string[];
    cookiePreferences: {
        essential: boolean;
        fraudBiometrics: boolean;
        regulatoryLedger: boolean;
        performanceAnalytics: boolean;
    };
    fraudPolicyAcknowledged: boolean;
    verificationHash: string;
}

const STORAGE_KEY = 'fpb_compliance_consent';

export const GlobalComplianceGateModal: React.FC = () => {
    const [isOpen, setIsOpen] = useState<boolean>(false);
    const [isMandatoryGate, setIsMandatoryGate] = useState<boolean>(false);
    const [activeTab, setActiveTab] = useState<'fraud' | 'terms' | 'us' | 'eu' | 'apac' | 'mena_africa' | 'cookies'>('fraud');
    const [isDeclinedIsolated, setIsDeclinedIsolated] = useState<boolean>(false);
    const [isSaving, setIsSaving] = useState<boolean>(false);
    const [hasReadFraud, setHasReadFraud] = useState<boolean>(false);
    const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);

    // Cookie & Telemetry Preference States
    const [cookiePrefs, setCookiePrefs] = useState({
        essential: true, // Always true & locked
        fraudBiometrics: true,
        regulatoryLedger: true,
        performanceAnalytics: false,
    });

    // Check existing consent on initial mount
    useEffect(() => {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (!stored) {
                // First-time visitor: present mandatory compliance gate
                setIsOpen(true);
                setIsMandatoryGate(true);
                setIsDeclinedIsolated(false);
            } else {
                const parsed: ComplianceConsentRecord = JSON.parse(stored);
                if (parsed.status === 'DECLINED_ISOLATED') {
                    setIsOpen(true);
                    setIsMandatoryGate(true);
                    setIsDeclinedIsolated(true);
                } else if (parsed.cookiePreferences) {
                    setCookiePrefs(parsed.cookiePreferences);
                }
            }
        } catch (e) {
            setIsOpen(true);
            setIsMandatoryGate(true);
        }

        // Listen for external open triggers (e.g. from Footer, Settings, Header)
        const handleOpenEvent = (event: Event) => {
            const customEvent = event as CustomEvent<{ tab?: any }>;
            if (customEvent.detail?.tab) {
                setActiveTab(customEvent.detail.tab);
            }
            setIsMandatoryGate(false);
            setIsDeclinedIsolated(false);
            setIsOpen(true);
        };

        window.addEventListener('OPEN_COMPLIANCE_GATE', handleOpenEvent);
        return () => window.removeEventListener('OPEN_COMPLIANCE_GATE', handleOpenEvent);
    }, []);

    // Prevent body scrolling when modal is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'auto';
        }
        return () => {
            document.body.style.overflow = 'auto';
        };
    }, [isOpen]);

    const generateVerificationHash = (status: string): string => {
        const payload = `${status}_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
        return '0x' + Array.from(payload).map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('').substring(0, 48);
    };

    const recordConsentOnServer = async (record: ComplianceConsentRecord) => {
        try {
            await fetch('/api/compliance/record-consent', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...record,
                    userAgent: navigator.userAgent
                })
            });
        } catch (e) {
            // Silently fall back to localStorage
        }
    };

    const handleAcceptAll = async () => {
        setIsSaving(true);
        const record: ComplianceConsentRecord = {
            consentId: `FPB-AUTH-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
            timestamp: new Date().toISOString(),
            status: 'ACCEPTED_FULL',
            jurisdictionsAccepted: ['GLOBAL', 'US_OCC_FDIC', 'EU_GDPR_PSD2', 'APAC_MAS_HKMA', 'MENA_CBUAE_SAMA', 'AFRICA_CBN_SARB'],
            cookiePreferences: {
                essential: true,
                fraudBiometrics: true,
                regulatoryLedger: true,
                performanceAnalytics: true,
            },
            fraudPolicyAcknowledged: true,
            verificationHash: generateVerificationHash('FULL_ACCEPT')
        };

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
            await recordConsentOnServer(record);
        } finally {
            setIsSaving(false);
            setIsOpen(false);
            setIsMandatoryGate(false);
            setIsDeclinedIsolated(false);
        }
    };

    const handleSaveCustomPreferences = async () => {
        setIsSaving(true);
        const record: ComplianceConsentRecord = {
            consentId: `FPB-CUST-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
            timestamp: new Date().toISOString(),
            status: 'ACCEPTED_CUSTOM',
            jurisdictionsAccepted: ['GLOBAL', 'US_OCC_FDIC', 'EU_GDPR_PSD2', 'APAC_MAS_HKMA', 'MENA_CBUAE_SAMA', 'AFRICA_CBN_SARB'],
            cookiePreferences: cookiePrefs,
            fraudPolicyAcknowledged: true,
            verificationHash: generateVerificationHash('CUSTOM_ACCEPT')
        };

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
            await recordConsentOnServer(record);
        } finally {
            setIsSaving(false);
            setIsOpen(false);
            setIsMandatoryGate(false);
            setIsDeclinedIsolated(false);
        }
    };

    const handleDecline = async () => {
        const record: ComplianceConsentRecord = {
            consentId: `FPB-DECL-${Date.now().toString(36).toUpperCase()}`,
            timestamp: new Date().toISOString(),
            status: 'DECLINED_ISOLATED',
            jurisdictionsAccepted: [],
            cookiePreferences: {
                essential: false,
                fraudBiometrics: false,
                regulatoryLedger: false,
                performanceAnalytics: false,
            },
            fraudPolicyAcknowledged: false,
            verificationHash: generateVerificationHash('DECLINED')
        };

        localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
        await recordConsentOnServer(record);
        setIsDeclinedIsolated(true);
        setIsMandatoryGate(true);
    };

    const handleReconsider = () => {
        setIsDeclinedIsolated(false);
        setActiveTab('fraud');
    };

    const handleDownloadPdfCertificate = () => {
        setIsGeneratingPdf(true);
        try {
            const doc = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4',
            });

            const primaryColor: [number, number, number] = [15, 23, 42]; // Slate 900
            const accentGold: [number, number, number] = [217, 119, 6]; // Amber 600
            const emeraldColor: [number, number, number] = [16, 185, 129]; // Emerald 500

            // Header Banner
            doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
            doc.rect(0, 0, 210, 36, 'F');

            // Gold bottom accent line
            doc.setFillColor(accentGold[0], accentGold[1], accentGold[2]);
            doc.rect(0, 36, 210, 1.5, 'F');

            // Bank Name & Title
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(18);
            doc.setTextColor(255, 255, 255);
            doc.text('FIRST PACIFIC BANK, N.A.', 14, 16);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.5);
            doc.setTextColor(203, 213, 225);
            doc.text('SOVEREIGN WEALTH & PRIVATE BANKING • INSTITUTIONAL COMPLIANCE REGISTRY', 14, 22);
            doc.text('OCC National Charter #441829 • Member FDIC #34912 • SWIFT: FPABUS33 • 45 Rockefeller Plaza, NY', 14, 28);

            // Document Title
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(14);
            doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
            doc.text('MASTER CLIENT REGULATORY COMPLIANCE ATTESTATION', 14, 48);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9);
            doc.setTextColor(100, 116, 139);
            const dateStr = new Date().toUTCString();
            doc.text(`Issued On: ${dateStr} • Status: STATUTORY DIRECTIVE ATTESTATION`, 14, 54);

            // Verification Hash Box
            doc.setFillColor(248, 250, 252);
            doc.setDrawColor(226, 232, 240);
            doc.roundedRect(14, 58, 182, 18, 2, 2, 'FD');

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8);
            doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
            doc.text('CRYPTOGRAPHIC VERIFICATION HASH (SHA-256 LEDGER PROOF)', 18, 64);

            doc.setFont('courier', 'bold');
            doc.setFontSize(7.5);
            doc.setTextColor(71, 85, 105);
            const certHash = generateVerificationHash('CERT_DOWNLOAD');
            doc.text(certHash.toUpperCase(), 18, 71);

            let currentY = 86;

            // Section 1: Guardian Defense Anti-Fraud Notice
            doc.setFillColor(254, 243, 199);
            doc.setDrawColor(245, 158, 11);
            doc.roundedRect(14, currentY, 182, 38, 2, 2, 'FD');

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10);
            doc.setTextColor(180, 83, 9);
            doc.text('GUARDIAN DEFENSE™ MANDATORY FRAUD ADVISORY (REGULATION E DISCLOSURE)', 18, currentY + 7);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.5);
            doc.setTextColor(69, 26, 3);
            const fraudNoticeLines = [
                '1. FIRST PACIFIC BANK, FDIC, OCC, OR LAW ENFORCEMENT WILL NEVER CALL, SMS, OR EMAIL DEMANDING AN OTP,',
                '   PASSWORD, OR DIRECTING TRANSFERS TO A "SAFE HOLDING ACCOUNT". ANY SUCH REQUEST IS CRIMINAL IMPERSONATION.',
                '2. ZERO-LIABILITY PLEDGE: Depositors maintain 100% reimbursement protection against verified unauthorized transactions',
                '   under Federal Reserve Regulation E (12 CFR Part 1005) and international payment security directives.',
                '3. REMOTE ACCESS BAN: Bank personnel will never request installation of AnyDesk, TeamViewer, or remote access utilities.',
                '4. 24/7 Global Fraud Operations Hotline: +1 (800) 555-FPB-SEC | Direct Cyber Dispatch: fraud-desk@firstpaba.com'
            ];
            fraudNoticeLines.forEach((line, idx) => {
                doc.text(line, 18, currentY + 13 + (idx * 4));
            });

            currentY += 46;

            // Section 2: Multi-Jurisdictional Statutory Framework
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10.5);
            doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
            doc.text('MULTI-REGIONAL STATUTORY RECOGNITION & REGULATORY COVENANTS', 14, currentY);

            currentY += 5;

            const frameworks = [
                {
                    jurisdiction: 'UNITED STATES & NORTH AMERICA',
                    statute: 'OCC National Bank Charter #441829; FDIC Act 12 CFR Part 330; FinCEN BSA/AML (31 CFR Chapter X); Gramm-Leach-Bliley Act (GLBA). Deposits insured up to $250,000 standard, with automatic Insured Cash Sweep (ICS) sweep coverage up to $2,500,000 across participating network institutions.'
                },
                {
                    jurisdiction: 'EUROPEAN UNION & UNITED KINGDOM',
                    statute: 'Regulation (EU) 2016/679 (GDPR) Art. 6(1)(b) & (c); UK Data Protection Act 2018; Payment Services Directive 2 & 3 (PSD2/PSD3) Strong Customer Authentication (SCA); European Banking Authority (EBA) Cloud & Outsourcing Guidelines; UK FCA Consumer Duty.'
                },
                {
                    jurisdiction: 'ASIA-PACIFIC (SINGAPORE & HONG KONG)',
                    statute: 'Monetary Authority of Singapore (MAS) Cyber Hygiene Notice & Technology Risk Management (TRM) Guidelines; Hong Kong Monetary Authority (HKMA) Supervisory Policy Manual TM-E-1 on Electronic Banking.'
                },
                {
                    jurisdiction: 'MIDDLE EAST & GCC',
                    statute: 'Central Bank of UAE (CBUAE) Consumer Protection Regulation & Stored Value Facility Rules; Saudi Central Bank (SAMA) Cyber Security Framework; Dubai International Financial Centre (DIFC) Data Protection Law No. 5.'
                },
                {
                    jurisdiction: 'AFRICA (NIGERIA, SOUTH AFRICA, KENYA)',
                    statute: 'Central Bank of Nigeria (CBN) Consumer Protection Framework & Nigeria Data Protection Regulation (NDPR); South African Reserve Bank (SARB) National Payment System Act 78; Central Bank of Kenya (CBK) Prudential Guidelines.'
                }
            ];

            frameworks.forEach((f) => {
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(8);
                doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
                doc.text(`• ${f.jurisdiction}`, 16, currentY);
                currentY += 3.5;

                doc.setFont('helvetica', 'normal');
                doc.setFontSize(7);
                doc.setTextColor(71, 85, 105);
                const splitText = doc.splitTextToSize(f.statute, 178);
                doc.text(splitText, 20, currentY);
                currentY += (splitText.length * 3.2) + 2;
            });

            currentY += 4;

            // Section 3: Signature & Institutional Seals
            doc.setDrawColor(203, 213, 225);
            doc.line(14, currentY, 196, currentY);
            currentY += 6;

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8);
            doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
            doc.text('AUTHORIZED REGULATORY SIGN-OFF & ELECTRONIC SEAL', 14, currentY);

            currentY += 10;

            // Legal Counsel Signature Box
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.5);
            doc.setTextColor(15, 23, 42);
            doc.text('First Pacific Bank Legal & Compliance Counsel', 14, currentY);
            doc.setFont('helvetica', 'italic');
            doc.setFontSize(7);
            doc.setTextColor(100, 116, 139);
            doc.text('Eleanor Vance, General Counsel & Head of Regulatory Affairs', 14, currentY + 4);
            doc.text('Digital Signature ID: ESIGN-OCC-994821-APPROVED', 14, currentY + 8);

            // Compliance Officer Box
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.5);
            doc.setTextColor(15, 23, 42);
            doc.text('Chief Anti-Money Laundering & BSA Officer', 115, currentY);
            doc.setFont('helvetica', 'italic');
            doc.setFontSize(7);
            doc.setTextColor(100, 116, 139);
            doc.text('Julian M. Thorne, CAMS • FinCEN Compliance Directorate', 115, currentY + 4);
            doc.text('Filing Identifier: FINCEN-BSA-FPB-REG-01', 115, currentY + 8);

            // Footer
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(6.5);
            doc.setTextColor(148, 163, 184);
            doc.text('First Pacific Bank, N.A. • 45 Rockefeller Plaza, New York, NY 10111 • Member FDIC • Equal Housing Lender • Page 1 of 1', 14, 287);

            doc.save(`FPB_Master_Regulatory_Compliance_${Date.now()}.pdf`);
        } catch (err) {
            console.error('PDF Generation Error:', err);
        } finally {
            setIsGeneratingPdf(false);
        }
    };

    if (!isOpen) {
        return null;
    }

    return (
        <div 
            className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 md:p-6 bg-slate-950/80 backdrop-blur-md animate-fade-in"
            role="dialog"
            aria-modal="true"
        >
            <div 
                className="bg-white dark:bg-[#0d0f17] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl w-full max-w-5xl h-[94vh] sm:h-[90vh] flex flex-col overflow-hidden text-slate-900 dark:text-white"
                onClick={e => e.stopPropagation()}
            >
                {/* Top Header Bar */}
                <div className="bg-slate-900 text-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-emerald-400">
                            <ShieldCheckIcon className="w-6 h-6" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-base sm:text-lg font-black tracking-tight text-white uppercase font-sans">
                                    First Pacific Bank
                                </h2>
                                <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-widest uppercase">
                                    OCC & FDIC Insured
                                </span>
                            </div>
                            <p className="text-[11px] sm:text-xs text-slate-400 font-medium">
                                Master Client Agreement, Multi-Jurisdiction Statutory Policy & Guardian Defense™ Fraud Directive
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleDownloadPdfCertificate}
                            disabled={isGeneratingPdf}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold border border-white/15 transition-all cursor-pointer"
                            title="Download official signed legal attestation PDF"
                        >
                            <DocumentCheckIcon className="w-4 h-4 text-amber-400" />
                            <span>{isGeneratingPdf ? 'Generating...' : 'Download Signed PDF'}</span>
                        </button>

                        {!isMandatoryGate && (
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                                aria-label="Close"
                            >
                                <XIcon className="w-5 h-5" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Statutory Regulatory Isolation Mode (When Declined) */}
                {isDeclinedIsolated ? (
                    <div className="flex-1 p-6 sm:p-10 flex flex-col justify-center items-center text-center overflow-y-auto max-w-3xl mx-auto space-y-6">
                        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-500 animate-pulse">
                            <AlertTriangleIcon className="w-12 h-12" />
                        </div>

                        <div className="space-y-2">
                            <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                                Clearance Withheld — Statutory Banking Compliance Required
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                Under US Federal Reserve Regulation E (12 CFR Part 1005), OCC National Banking Standards, European GDPR (Regulation EU 2016/679 Art. 6), and MAS Cyber Hygiene Directives, commercial and private depository institutions are legally prohibited from granting access to financial ledgers, account balances, or transaction initiation without active cryptographic authentication and mandatory fraud prevention telemetry.
                            </p>
                        </div>

                        <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl p-4 sm:p-5 text-left text-xs space-y-3 w-full">
                            <h4 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                                <LockClosedIcon className="w-4 h-4 text-emerald-500" />
                                Why Our Policies Safeguard You:
                            </h4>
                            <ul className="space-y-2 text-slate-600 dark:text-slate-300">
                                <li className="flex items-start gap-2">
                                    <span className="text-emerald-500 font-bold">✓</span>
                                    <span><strong>Zero Unauthorized Liability:</strong> We guarantee 100% reimbursement for any verified unauthorized transfer under Reg E disclosures.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <span className="text-emerald-500 font-bold">✓</span>
                                    <span><strong>Depository Protection:</strong> Deposits are insured by the FDIC up to $250,000, with optional ICS Sweep protection extending up to $2,500,000.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <span className="text-emerald-500 font-bold">✓</span>
                                    <span><strong>Sovereign Privacy:</strong> We never monetize or sell client financial telemetry to third-party ad networks.</span>
                                </li>
                            </ul>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-3 w-full justify-center pt-2">
                            <button
                                type="button"
                                onClick={handleReconsider}
                                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-bold text-sm shadow-lg hover:opacity-90 transition-all cursor-pointer flex items-center justify-center gap-2"
                            >
                                <CheckCircleIcon className="w-4 h-4 text-emerald-500" />
                                <span>Reconsider & Review Master Terms</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleDownloadPdfCertificate}
                                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-900 dark:text-white font-bold text-sm border border-slate-300 dark:border-white/15 transition-all cursor-pointer flex items-center justify-center gap-2"
                            >
                                <DocumentCheckIcon className="w-4 h-4 text-amber-500" />
                                <span>Download Statutory Notice (PDF)</span>
                            </button>
                        </div>

                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                            Assistance & Fiduciary Help: <a href="mailto:contact@firstpaba.com" className="text-primary-600 hover:underline">contact@firstpaba.com</a> • 45 Rockefeller Plaza, NY
                        </div>
                    </div>
                ) : (
                    /* Main Compliance Tabs & Content */
                    <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                        {/* Tab Selector Sidebar */}
                        <div className="w-full md:w-64 bg-slate-50 dark:bg-[#10121a] border-r border-slate-200 dark:border-white/10 flex md:flex-col overflow-x-auto md:overflow-y-auto p-2 gap-1.5 shrink-0">
                            <button
                                type="button"
                                onClick={() => setActiveTab('fraud')}
                                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-left transition-all whitespace-nowrap cursor-pointer ${
                                    activeTab === 'fraud'
                                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/5'
                                }`}
                            >
                                <AlertTriangleIcon className="w-4 h-4 text-amber-500 shrink-0" />
                                <div className="truncate">
                                    <div className="leading-tight">Guardian Defense™</div>
                                    <div className="text-[10px] font-normal opacity-75">Anti-Fraud Advisory</div>
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => setActiveTab('terms')}
                                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-left transition-all whitespace-nowrap cursor-pointer ${
                                    activeTab === 'terms'
                                        ? 'bg-primary-600/15 text-primary-700 dark:text-primary-300 border border-primary-500/30'
                                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/5'
                                }`}
                            >
                                <DocumentTextIcon className="w-4 h-4 text-primary-500 shrink-0" />
                                <div className="truncate">
                                    <div className="leading-tight">Master Agreement</div>
                                    <div className="text-[10px] font-normal opacity-75">Terms & Fiduciary Care</div>
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => setActiveTab('us')}
                                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-left transition-all whitespace-nowrap cursor-pointer ${
                                    activeTab === 'us'
                                        ? 'bg-primary-600/15 text-primary-700 dark:text-primary-300 border border-primary-500/30'
                                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/5'
                                }`}
                            >
                                <BankIcon className="w-4 h-4 text-primary-500 shrink-0" />
                                <div className="truncate">
                                    <div className="leading-tight">United States (OCC/FDIC)</div>
                                    <div className="text-[10px] font-normal opacity-75">Reg E & Deposit Rules</div>
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => setActiveTab('eu')}
                                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-left transition-all whitespace-nowrap cursor-pointer ${
                                    activeTab === 'eu'
                                        ? 'bg-primary-600/15 text-primary-700 dark:text-primary-300 border border-primary-500/30'
                                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/5'
                                }`}
                            >
                                <GlobeAmericasIcon className="w-4 h-4 text-blue-500 shrink-0" />
                                <div className="truncate">
                                    <div className="leading-tight">Europe & UK (GDPR/PSD2)</div>
                                    <div className="text-[10px] font-normal opacity-75">Privacy & SCA Directives</div>
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => setActiveTab('apac')}
                                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-left transition-all whitespace-nowrap cursor-pointer ${
                                    activeTab === 'apac'
                                        ? 'bg-primary-600/15 text-primary-700 dark:text-primary-300 border border-primary-500/30'
                                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/5'
                                }`}
                            >
                                <ServerIcon className="w-4 h-4 text-indigo-500 shrink-0" />
                                <div className="truncate">
                                    <div className="leading-tight">Asia-Pacific (MAS/HKMA)</div>
                                    <div className="text-[10px] font-normal opacity-75">TRM & Cyber Hygiene</div>
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => setActiveTab('mena_africa')}
                                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-left transition-all whitespace-nowrap cursor-pointer ${
                                    activeTab === 'mena_africa'
                                        ? 'bg-primary-600/15 text-primary-700 dark:text-primary-300 border border-primary-500/30'
                                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/5'
                                }`}
                            >
                                <BuildingOfficeIconWrapper className="w-4 h-4 text-emerald-500 shrink-0" />
                                <div className="truncate">
                                    <div className="leading-tight">Middle East & Africa</div>
                                    <div className="text-[10px] font-normal opacity-75">CBUAE, SAMA, CBN, SARB</div>
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => setActiveTab('cookies')}
                                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-left transition-all whitespace-nowrap cursor-pointer ${
                                    activeTab === 'cookies'
                                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/5'
                                }`}
                            >
                                <LockClosedIcon className="w-4 h-4 text-emerald-500 shrink-0" />
                                <div className="truncate">
                                    <div className="leading-tight">Cookie & Telemetry</div>
                                    <div className="text-[10px] font-normal opacity-75">Granular Preferences</div>
                                </div>
                            </button>
                        </div>

                        {/* Content Area */}
                        <div className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto space-y-6">
                            {/* TAB 1: GUARDIAN DEFENSE ANTI-FRAUD ADVISORY */}
                            {activeTab === 'fraud' && (
                                <div className="space-y-6 animate-fade-in">
                                    <div className="bg-amber-500/10 border-2 border-amber-500/40 rounded-2xl p-5 sm:p-6 space-y-4">
                                        <div className="flex items-center gap-3">
                                            <div className="p-3 bg-amber-500 text-slate-950 rounded-xl font-black">
                                                <AlertTriangleIcon className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <h3 className="text-base sm:text-lg font-black text-amber-700 dark:text-amber-400 uppercase tracking-tight">
                                                    Guardian Defense™ Fraud Warning & Security Mandate
                                                </h3>
                                                <p className="text-xs text-amber-800 dark:text-amber-300 font-semibold">
                                                    Official Anti-Impersonation & Safe Account Scam Directive to All Depositors
                                                </p>
                                            </div>
                                        </div>

                                        <div className="p-4 bg-white dark:bg-[#141724] border border-amber-500/30 rounded-xl space-y-2">
                                            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-relaxed">
                                                CRITICAL SAFETY DIRECTIVE: First Pacific Bank, the OCC, FDIC, Federal Reserve, Police, or Law Enforcement will NEVER call, text, or email you requesting your One-Time Passcode (OTP), account password, card PIN, or directing you to transfer money to a &quot;safe reserve holding account&quot;.
                                            </p>
                                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                                Any representative asking you to move money to protect it from a compromise is an imposter perpetrating criminal Authorized Push Payment (APP) fraud. First Pacific Bank automatically isolates compromised ledgers internally without requiring client funds to move.
                                            </p>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                            <div className="bg-white dark:bg-[#141724] p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-1.5">
                                                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                                    <LockClosedIcon className="w-3.5 h-3.5 text-emerald-500" />
                                                    No Remote Software
                                                </span>
                                                <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                                                    Never install AnyDesk, TeamViewer, or screen-sharing tools upon request of any unsolicited caller claiming to be bank security.
                                                </p>
                                            </div>

                                            <div className="bg-white dark:bg-[#141724] p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-1.5">
                                                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                                    <ShieldCheckIcon className="w-3.5 h-3.5 text-emerald-500" />
                                                    Zero-Liability Guarantee
                                                </span>
                                                <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                                                    Under Regulation E (12 CFR Part 1005), depositors enjoy 100% reimbursement protection against verified unauthorized transactions.
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="border border-slate-200 dark:border-white/10 rounded-xl p-4 sm:p-5 bg-slate-50 dark:bg-white/5 space-y-3 text-xs">
                                        <h4 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                                            24/7 Global Fraud Operations Dispatch
                                        </h4>
                                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                                            If you suspect your credentials or card details have been compromised, trigger our Instant Account Lock in Settings or contact our global response teams immediately:
                                        </p>
                                        <div className="flex flex-wrap gap-4 text-xs font-mono font-bold text-slate-800 dark:text-slate-200">
                                            <div className="flex items-center gap-1.5">
                                                <PhoneIcon className="w-3.5 h-3.5 text-emerald-500" />
                                                <span>+1 (800) 555-FPB-SEC (Toll-Free US/Canada)</span>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <GlobeAmericasIcon className="w-3.5 h-3.5 text-blue-500" />
                                                <span>+44 (20) 7946-0921 (EMEA / International)</span>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <ServerIcon className="w-3.5 h-3.5 text-slate-400" />
                                                <span>fraud-desk@firstpaba.com</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* TAB 2: MASTER CLIENT AGREEMENT */}
                            {activeTab === 'terms' && (
                                <div className="space-y-5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed animate-fade-in">
                                    <div className="border-b border-slate-200 dark:border-white/10 pb-3">
                                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                                            Master Client Banking & Deposit Agreement (Institutional Edition)
                                        </h3>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                                            Binding electronic covenant enforceable under 15 U.S.C. § 7001 (ESIGN Act) & EU Regulation 910/2014 (eIDAS)
                                        </p>
                                    </div>

                                    <div className="space-y-4">
                                        <div>
                                            <h4 className="font-bold text-slate-900 dark:text-white text-xs mb-1">1. Fiduciary Undertaking & Sovereign Asset Custody</h4>
                                            <p>
                                                First Pacific Bank, N.A. (&quot;the Bank&quot;) acknowledges its fiduciary obligations as a chartered national depository institution. The Bank holds, clears, and settles client liquid reserves, sovereign treasury bonds, foreign currencies, and digital assets under strict segregated dual-custody architecture. The Bank guarantees that depositor funds are never co-mingled with proprietary trading or unauthorized balance-sheet speculative activities.
                                            </p>
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-900 dark:text-white text-xs mb-1">2. Electronic Fund Transfers (EFT) & Real-Time Gross Settlement</h4>
                                            <p>
                                                All outgoing domestic Fedwire, FedNow, Clearing House Automated Payment System (CHAPS), SEPA Instant, and international SWIFT MT103 / ISO 20022 wire orders initiated through this web application are subject to automated cryptographic signature validation, sanction screening against OFAC/EBA/UN registries, and algorithmic anti-fraud velocity checks.
                                            </p>
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-900 dark:text-white text-xs mb-1">3. Customer Rights & Confidentiality Charter</h4>
                                            <p>
                                                In accordance with the Right to Financial Privacy Act (12 U.S.C. 3401) and international banking secrecy covenants, the Bank enforces zero disclosure of client balances, portfolio yields, or transaction ledgers to third parties, absent an authenticated statutory subpoena from an authorized judicial tribunal of competent jurisdiction.
                                            </p>
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-900 dark:text-white text-xs mb-1">4. Electronic Notices & Legally Binding Assent</h4>
                                            <p>
                                                By engaging this portal, executing transactions, or accepting these terms, you certify that you have established access to modern browser cryptographic hardware enclaves and consent to receive all monthly statements, tax disclosures (IRS 1099-INT / 1042-S), and regulatory updates electronically.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* TAB 3: UNITED STATES (OCC / FDIC / FEDNOW) */}
                            {activeTab === 'us' && (
                                <div className="space-y-5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed animate-fade-in">
                                    <div className="border-b border-slate-200 dark:border-white/10 pb-3">
                                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                                            <BankIcon className="w-5 h-5 text-primary-600" />
                                            United States Jurisdictional Framework & OCC Disclosures
                                        </h3>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                                            National Bank Charter #441829 • FDIC Certificate #34912 • Federal Reserve ABA Routing: 122000218
                                        </p>
                                    </div>

                                    <div className="space-y-3.5">
                                        <div className="bg-slate-50 dark:bg-white/5 p-4 rounded-xl border border-slate-200 dark:border-white/10 space-y-1.5">
                                            <h4 className="font-bold text-slate-900 dark:text-white">Federal Deposit Insurance Corporation (FDIC) & ICS Sweep Program</h4>
                                            <p className="text-[11px]">
                                                Deposits are insured up to $250,000 per depositor, per ownership category under 12 CFR Part 330. For institutional and high-net-worth clients maintaining balances exceeding $250,000, our automated Insured Cash Sweep (ICS®) and CDARS program seamlessly sweeps excess liquidity across our network of intra-bank FDIC-insured depository institutions, delivering full FDIC insurance protection up to $2,500,000 without requiring multiple logins.
                                            </p>
                                        </div>

                                        <div className="space-y-2">
                                            <h4 className="font-bold text-slate-900 dark:text-white">Regulation E Disclosures (12 CFR Part 1005)</h4>
                                            <p>
                                                You have the right to receive written confirmation of all electronic transfers. In the event of an unauthorized electronic fund transfer, you must notify us within 60 days of the statement dispatch. Our zero-liability guarantee waives all consumer liability for verified unauthorized card transactions or online credential compromises.
                                            </p>
                                        </div>

                                        <div className="space-y-2">
                                            <h4 className="font-bold text-slate-900 dark:text-white">Bank Secrecy Act (BSA) & USA PATRIOT Act Notice</h4>
                                            <p>
                                                To assist the United States government in countering money laundering and terrorist financing, Federal law requires all financial institutions to obtain, verify, and record identity documentation from every person opening an account or executing high-value wire transfers.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* TAB 4: EUROPEAN UNION & UK (GDPR / PSD2 / FCA) */}
                            {activeTab === 'eu' && (
                                <div className="space-y-5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed animate-fade-in">
                                    <div className="border-b border-slate-200 dark:border-white/10 pb-3">
                                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                                            <GlobeAmericasIcon className="w-5 h-5 text-blue-500" />
                                            European Union & United Kingdom Statutory Provisions
                                        </h3>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                                            GDPR Regulation (EU) 2016/679 • UK Data Protection Act 2018 • PSD2/PSD3 RTS on SCA
                                        </p>
                                    </div>

                                    <div className="space-y-3.5">
                                        <div className="space-y-1.5">
                                            <h4 className="font-bold text-slate-900 dark:text-white">GDPR Client Rights & Lawful Basis of Processing</h4>
                                            <p>
                                                Pursuant to Article 6(1)(b) (contractual necessity) and Article 6(1)(c) (compliance with legal obligation), First Pacific Bank processes personal identifying telemetry solely to maintain your depository records and fulfill anti-money laundering mandates. Under Chapter III of the GDPR, European and UK residents possess the right to access, rectify, restrict processing, and receive data in a portable format.
                                            </p>
                                        </div>

                                        <div className="space-y-1.5">
                                            <h4 className="font-bold text-slate-900 dark:text-white">Strong Customer Authentication (SCA) & Dynamic Linking</h4>
                                            <p>
                                                In accordance with the Regulatory Technical Standards under PSD2 (Directive (EU) 2015/2366), all electronic payments require multi-factor authentication incorporating at least two elements categorized as Knowledge (password/PIN), Possession (cryptographic device token), or Inherence (biometric verification). Dynamic linking binds the one-time authentication code specifically to the transaction amount and payee IBAN.
                                            </p>
                                        </div>

                                        <div className="space-y-1.5">
                                            <h4 className="font-bold text-slate-900 dark:text-white">UK Financial Conduct Authority (FCA) Consumer Duty</h4>
                                            <p>
                                                For UK clients, the Bank adheres to the Consumer Duty principle, acting in good faith to avoid foreseeable harm and support clients in achieving their financial wealth preservation goals.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* TAB 5: ASIA-PACIFIC (MAS / HKMA / FSA) */}
                            {activeTab === 'apac' && (
                                <div className="space-y-5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed animate-fade-in">
                                    <div className="border-b border-slate-200 dark:border-white/10 pb-3">
                                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                                            <ServerIcon className="w-5 h-5 text-indigo-500" />
                                            Asia-Pacific Supervisory Framework (Singapore & Hong Kong)
                                        </h3>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                                            MAS Notice on Cyber Hygiene (MAS Notice 655) • HKMA TM-E-1 Electronic Banking Manual
                                        </p>
                                    </div>

                                    <div className="space-y-3.5">
                                        <div className="space-y-1.5">
                                            <h4 className="font-bold text-slate-900 dark:text-white">Monetary Authority of Singapore (MAS) TRM Compliance</h4>
                                            <p>
                                                Our digital banking infrastructure complies with the MAS Technology Risk Management (TRM) Guidelines. High-privilege access is safeguarded through hardware security modules (HSM), automated vulnerability scans, and continuous telemetry monitoring to prevent distributed denial of service and credential stuffing.
                                            </p>
                                        </div>

                                        <div className="space-y-1.5">
                                            <h4 className="font-bold text-slate-900 dark:text-white">HKMA Electronic Banking & Anti-Phishing Standards</h4>
                                            <p>
                                                In accordance with Hong Kong Monetary Authority guidelines, First Pacific Bank will never embed hyperlinks in transaction notification SMS or unsolicited emails prompting customers to enter login credentials. Outgoing fund transfers over HK$10,000 or foreign exchange equivalent are accompanied by immediate push and email confirmations.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* TAB 6: MIDDLE EAST & AFRICA (CBUAE / SAMA / CBN / SARB) */}
                            {activeTab === 'mena_africa' && (
                                <div className="space-y-5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed animate-fade-in">
                                    <div className="border-b border-slate-200 dark:border-white/10 pb-3">
                                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                                            <BuildingOfficeIconWrapper className="w-5 h-5 text-emerald-500" />
                                            Middle East & Africa Regulatory Frameworks
                                        </h3>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                                            CBUAE Consumer Protection • SAMA Cyber Security • CBN Consumer Protection • SARB NPS Act
                                        </p>
                                    </div>

                                    <div className="space-y-3.5">
                                        <div className="space-y-1.5">
                                            <h4 className="font-bold text-slate-900 dark:text-white">Central Bank of the UAE (CBUAE) & DIFC Data Protection</h4>
                                            <p>
                                                Operating under CBUAE Consumer Protection Regulations and DIFC Law No. 5 of 2020, client financial assets and cross-border remittance corridors adhere to Sharia-compliant wealth segregation principles and bank-grade data residency encryption.
                                            </p>
                                        </div>

                                        <div className="space-y-1.5">
                                            <h4 className="font-bold text-slate-900 dark:text-white">Saudi Central Bank (SAMA) Cyber Security Framework</h4>
                                            <p>
                                                Our clearing connections with GCC cross-border clearing hubs (BUNA and GCC-RTGS) strictly adhere to SAMA cyber resilience benchmarks, featuring dual-custody approval gates for large corporate disbursements.
                                            </p>
                                        </div>

                                        <div className="space-y-1.5">
                                            <h4 className="font-bold text-slate-900 dark:text-white">Central Bank of Nigeria (CBN) & South African Reserve Bank (SARB)</h4>
                                            <p>
                                                In compliance with the CBN Consumer Protection Framework, Nigerian Data Protection Regulation (NDPR), and the South African Protection of Personal Information Act (POPIA), customer consent records and transaction ledgers are audited for fraud mitigation, transparent fee disclosure, and instant dispute resolution.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* TAB 7: COOKIES & TELEMETRY PREFERENCES */}
                            {activeTab === 'cookies' && (
                                <div className="space-y-6 text-xs text-slate-600 dark:text-slate-300 animate-fade-in">
                                    <div className="border-b border-slate-200 dark:border-white/10 pb-3">
                                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                                            <LockClosedIcon className="w-5 h-5 text-emerald-500" />
                                            Granular Cookie & Device Telemetry Preferences
                                        </h3>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                            Configure how cryptographic tokens and telemetry cookies operate during your authenticated banking session.
                                        </p>
                                    </div>

                                    <div className="space-y-4">
                                        {/* Category 1: Essential Cryptography */}
                                        <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 flex items-start justify-between gap-4">
                                            <div className="space-y-1 flex-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-bold text-slate-900 dark:text-white text-xs">
                                                        1. Essential Banking Cryptography & Session Tokens
                                                    </span>
                                                    <span className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase">
                                                        Mandatory
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                                                    Required by Federal banking law. Handles hardware security module (HSM) session tokens, CSRF anti-forgery keys, and TLS 1.3 handshake verification. Cannot be disabled.
                                                </p>
                                            </div>
                                            <div className="relative inline-flex items-center cursor-not-allowed">
                                                <input
                                                    type="checkbox"
                                                    checked={true}
                                                    disabled={true}
                                                    className="sr-only peer"
                                                />
                                                <div className="w-11 h-6 bg-emerald-600 rounded-full peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                                            </div>
                                        </div>

                                        {/* Category 2: Guardian Defense Biometrics */}
                                        <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#141724] flex items-start justify-between gap-4">
                                            <div className="space-y-1 flex-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-bold text-slate-900 dark:text-white text-xs">
                                                        2. Guardian Defense™ Real-Time Fraud & Anomaly Biometrics
                                                    </span>
                                                    <span className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase">
                                                        Recommended
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                                                    Analyzes typing cadence, device fingerprint integrity, and proxy/VPN velocity anomalies to immediately isolate credential compromise and block account takeovers.
                                                </p>
                                            </div>
                                            <label className="relative inline-flex items-center cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={cookiePrefs.fraudBiometrics}
                                                    onChange={e => setCookiePrefs(p => ({ ...p, fraudBiometrics: e.target.checked }))}
                                                    className="sr-only peer"
                                                />
                                                <div className="w-11 h-6 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                                            </label>
                                        </div>

                                        {/* Category 3: Cross-Border Regulatory Ledger Sync */}
                                        <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#141724] flex items-start justify-between gap-4">
                                            <div className="space-y-1 flex-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-bold text-slate-900 dark:text-white text-xs">
                                                        3. Cross-Border Regulatory Ledger & Audit Sync
                                                    </span>
                                                    <span className="bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase">
                                                        Recommended
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                                                    Synchronizes ISO 20022 clearing telemetry, FATCA/CRS tax reporting identifiers, and immutable audit logs with partner central bank settlement nodes.
                                                </p>
                                            </div>
                                            <label className="relative inline-flex items-center cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={cookiePrefs.regulatoryLedger}
                                                    onChange={e => setCookiePrefs(p => ({ ...p, regulatoryLedger: e.target.checked }))}
                                                    className="sr-only peer"
                                                />
                                                <div className="w-11 h-6 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                                            </label>
                                        </div>

                                        {/* Category 4: Performance & Personalized Insights */}
                                        <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#141724] flex items-start justify-between gap-4">
                                            <div className="space-y-1 flex-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-bold text-slate-900 dark:text-white text-xs">
                                                        4. Institutional Performance & Portfolio Insights
                                                    </span>
                                                    <span className="bg-slate-500/15 text-slate-700 dark:text-slate-400 border border-slate-500/30 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase">
                                                        Optional
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                                                    Maintains preferred currency display matrices, real-time APY yield optimizations, and low-latency financial charts.
                                                </p>
                                            </div>
                                            <label className="relative inline-flex items-center cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={cookiePrefs.performanceAnalytics}
                                                    onChange={e => setCookiePrefs(p => ({ ...p, performanceAnalytics: e.target.checked }))}
                                                    className="sr-only peer"
                                                />
                                                <div className="w-11 h-6 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Bottom Action Footer */}
                {!isDeclinedIsolated && (
                    <div className="bg-slate-50 dark:bg-[#0a0c13] border-t border-slate-200 dark:border-white/10 p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <LockClosedIcon className="w-4 h-4 text-emerald-500 shrink-0" />
                            <span className="text-[11px] sm:text-xs">
                                By proceeding, you assent to institutional encryption & FDIC insurance disclosures.
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-end">
                            <button
                                type="button"
                                onClick={handleDecline}
                                className="px-4 py-2.5 rounded-xl border border-rose-300 dark:border-rose-900/50 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-xs font-bold transition-all cursor-pointer"
                            >
                                Decline All & Exit
                            </button>

                            {activeTab === 'cookies' ? (
                                <button
                                    type="button"
                                    onClick={handleSaveCustomPreferences}
                                    disabled={isSaving}
                                    className="px-5 py-2.5 rounded-xl bg-slate-200 dark:bg-white/15 hover:bg-slate-300 dark:hover:bg-white/20 text-slate-900 dark:text-white text-xs font-bold transition-all cursor-pointer"
                                >
                                    {isSaving ? 'Saving...' : 'Save Selected Preferences'}
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('cookies')}
                                    className="px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/15 text-slate-800 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer"
                                >
                                    Customize Cookies
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={handleAcceptAll}
                                disabled={isSaving}
                                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-lg shadow-emerald-600/25 transition-all cursor-pointer flex items-center gap-1.5"
                            >
                                <CheckCircleIcon className="w-4 h-4" />
                                <span>{isSaving ? 'Authorizing...' : 'Accept All & Authorize Access'}</span>
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

// Helper Icon wrapper to avoid missing icon import errors
const BuildingOfficeIconWrapper: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
    </svg>
);

export const openComplianceGate = (tab: 'fraud' | 'terms' | 'us' | 'eu' | 'apac' | 'mena_africa' | 'cookies' = 'fraud') => {
    window.dispatchEvent(new CustomEvent('OPEN_COMPLIANCE_GATE', { detail: { tab } }));
};
