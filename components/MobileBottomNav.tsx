
import React, { useState, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
    HomeIcon, 
    WalletIcon, 
    CreditCardIcon, 
    MenuIcon,
    ArrowsRightLeftIcon,
    SendIcon,
    QrCodeIcon,
    ArrowPathIcon
} from './Icons';
import { Haptics } from '../utils/haptics';

interface MobileBottomNavProps {
    onOpenSendMoneyFlow: () => void;
    onToggleMenu: () => void;
    onOpenQrScan?: () => void;
    onSyncLedger?: () => Promise<void> | void;
    isSyncing?: boolean;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ 
    onOpenSendMoneyFlow, 
    onToggleMenu,
    onOpenQrScan,
    onSyncLedger,
    isSyncing = false
}) => {
    const location = useLocation();
    const [pullUpDistance, setPullUpDistance] = useState(0);
    const [isPulling, setIsPulling] = useState(false);
    const startYRef = useRef<number | null>(null);

    const handleTouchStart = (e: React.TouchEvent) => {
        if (isSyncing) return;
        startYRef.current = e.touches[0].clientY;
        setIsPulling(true);
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        if (startYRef.current === null || isSyncing) return;
        const currentY = e.touches[0].clientY;
        const diff = startYRef.current - currentY; // Pulling upward
        if (diff > 0) {
            const distance = Math.min(45, diff * 0.5);
            setPullUpDistance(distance);
        } else {
            setPullUpDistance(0);
        }
    };

    const handleTouchEnd = async () => {
        if (startYRef.current === null || isSyncing) return;
        startYRef.current = null;
        setIsPulling(false);

        if (pullUpDistance > 25 && onSyncLedger) {
            Haptics.medium();
            setPullUpDistance(0);
            try {
                await onSyncLedger();
            } catch (err) {
                console.error(err);
            }
        } else {
            setPullUpDistance(0);
        }
    };

    const handleTapSync = async () => {
        if (isSyncing || !onSyncLedger) return;
        Haptics.tap();
        try {
            await onSyncLedger();
        } catch (err) {
            console.error(err);
        }
    };

    const NavItem = ({ to, icon: Icon, label }: { to: string; icon: any; label: string }) => {
        const isActive = location.pathname === to || (to === '/dashboard' && location.pathname === '/');
        return (
            <NavLink 
                to={to} 
                className={`relative flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${isActive ? 'text-slate-950 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'}`}
            >
                {isActive && (
                    <motion.div 
                        layoutId="activeTabMobile" 
                        className="absolute top-0 w-10 h-1 bg-slate-950 dark:bg-white rounded-b-full shadow-[0_2px_8px_rgba(0,0,0,0.2)] dark:shadow-[0_2px_8px_rgba(255,255,255,0.4)]" 
                        transition={{ type: "spring", stiffness: 350, damping: 30 }}
                    />
                )}
                <Icon className={`w-5 h-5 transition-all duration-300 ${isActive ? 'scale-110 text-slate-950 dark:text-white drop-shadow-sm' : 'scale-100'}`} />
                <span className={`text-[9px] uppercase tracking-widest ${isActive ? 'font-black text-slate-950 dark:text-white' : 'font-semibold'}`}>{label}</span>
            </NavLink>
        );
    };

    return (
        <div 
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="lg:hidden fixed bottom-0 left-0 right-0 z-[60] select-none"
        >
            {/* Pull-to-Refresh / Ledger Sync Mini Top Strip */}
            <div className="flex justify-center -mb-2 relative z-10 pointer-events-auto">
                <button
                    type="button"
                    onClick={handleTapSync}
                    id="mobile-pull-to-sync-bar"
                    title="Pull up or tap to refresh ledger"
                    className={`group px-3 py-1 rounded-full text-[9px] font-mono font-black uppercase tracking-wider transition-all duration-300 flex items-center gap-1.5 shadow-md border cursor-pointer ${
                        isSyncing 
                            ? 'bg-slate-950 dark:bg-white text-white dark:text-zinc-950 border-slate-700 dark:border-white animate-pulse' 
                            : 'bg-white/95 dark:bg-[#12141c]/95 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-white/10 hover:border-slate-400 hover:text-slate-950 dark:hover:text-white'
                    }`}
                    style={{
                        transform: `translateY(-${pullUpDistance}px)`,
                    }}
                >
                    <ArrowPathIcon className={`w-3 h-3 ${isSyncing ? 'animate-spin text-white dark:text-zinc-950' : 'text-slate-500 group-hover:rotate-180 transition-transform duration-500'}`} />
                    <span>{isSyncing ? 'Syncing Ledger...' : pullUpDistance > 20 ? 'Release to Sync' : 'Sync Ledger'}</span>
                </button>
            </div>

            {/* Glowing active ledger sync progress beam */}
            {isSyncing && (
                <div className="h-0.5 w-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
                    <motion.div 
                        initial={{ x: '-100%' }}
                        animate={{ x: '100%' }}
                        transition={{ repeat: Infinity, duration: 1, ease: 'easeInOut' }}
                        className="h-full w-1/2 bg-gradient-to-r from-transparent via-slate-950 dark:via-white to-transparent"
                    />
                </div>
            )}

            <div className="h-[80px] bg-white dark:bg-[#0c0e14] border-t border-slate-200 dark:border-white/10 px-2 pb-safe-area shadow-[0_-5px_30px_rgba(0,0,0,0.06)] dark:shadow-[0_-8px_30px_rgba(0,0,0,0.5)] flex flex-col">
                <div className="grid grid-cols-5 h-full items-center">
                    <NavItem to="/dashboard" icon={HomeIcon} label="Home" />
                    <NavItem to="/accounts" icon={WalletIcon} label="Accounts" />
                    
                    {/* Center Action Button with QR Pay Companion */}
                    <div className="relative -top-6 flex justify-center w-full group items-center">
                        {/* Quick Scan QR Mini Trigger Button */}
                        {onOpenQrScan && (
                            <button
                                type="button"
                                onClick={onOpenQrScan}
                                id="mobile-nav-qr-scan-btn"
                                title="Scan QR Code for Quick Payment"
                                className="absolute -left-5 top-2.5 w-8 h-8 rounded-full bg-slate-100 dark:bg-[#181b24] text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white border border-slate-300 dark:border-white/20 shadow-md flex items-center justify-center active:scale-90 transition-transform z-20 cursor-pointer"
                            >
                                <QrCodeIcon className="w-4 h-4" />
                            </button>
                        )}

                        <button 
                            onClick={onOpenSendMoneyFlow}
                            className="relative z-10 w-14 h-14 rounded-full bg-slate-950 hover:bg-slate-900 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 flex items-center justify-center border-[4px] border-white dark:border-[#0c0e14] transition-all transform active:scale-95 shadow-xl cursor-pointer focus:outline-none"
                            id="mobile-nav-send-btn"
                        >
                            <ArrowsRightLeftIcon className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500 ease-in-out" />
                        </button>
                    </div>

                    <NavItem to="/cards" icon={CreditCardIcon} label="Cards" />
                    
                    <button 
                        onClick={onToggleMenu}
                        className="relative flex flex-col items-center justify-center w-full h-full space-y-1 text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white transition-colors focus:outline-none cursor-pointer"
                        id="mobile-nav-menu-btn"
                    >
                        <MenuIcon className="w-5 h-5 transition-transform duration-300 active:scale-110" />
                        <span className="text-[9px] font-semibold uppercase tracking-widest">Menu</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

