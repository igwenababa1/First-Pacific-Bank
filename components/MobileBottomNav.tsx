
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
                className={`relative flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${isActive ? 'text-[#012169] dark:text-[#93C5FD]' : 'text-[#4B5563] dark:text-[#CBD5E1] hover:text-[#012169] dark:hover:text-white'}`}
            >
                {isActive && (
                    <motion.div 
                        layoutId="activeTabMobile" 
                        className="absolute top-0 w-10 h-1 bg-[#012169] dark:bg-[#3B82F6] rounded-b-full" 
                        transition={{ type: "spring", stiffness: 350, damping: 30 }}
                    />
                )}
                <Icon className={`w-5 h-5 transition-all duration-300 ${isActive ? 'scale-110 text-[#012169] dark:text-[#93C5FD]' : 'scale-100 text-[#4B5563] dark:text-[#CBD5E1]'}`} />
                <span className={`text-[9px] uppercase tracking-widest ${isActive ? 'font-black text-[#012169] dark:text-[#93C5FD]' : 'font-semibold text-[#4B5563] dark:text-[#CBD5E1]'}`}>{label}</span>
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
                    className={`group px-3 py-1 rounded-full text-[9px] font-mono font-black uppercase tracking-wider transition-all duration-300 flex items-center gap-1.5 shadow-sm border cursor-pointer ${
                        isSyncing 
                            ? 'bg-[#012169] dark:bg-[#2563EB] text-white border-[#012169] dark:border-[#3B82F6] animate-pulse' 
                            : 'bg-[#FFFFFF] dark:bg-[#111827] text-[#012169] dark:text-[#93C5FD] border-[#D1D5DB] dark:border-[#334155] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B]'
                    }`}
                    style={{
                        transform: `translateY(-${pullUpDistance}px)`,
                    }}
                >
                    <ArrowPathIcon className={`w-3 h-3 ${isSyncing ? 'animate-spin text-white' : 'text-[#012169] dark:text-[#93C5FD] group-hover:rotate-180 transition-transform duration-500'}`} />
                    <span>{isSyncing ? 'Syncing Ledger...' : pullUpDistance > 20 ? 'Release to Sync' : 'Sync Ledger'}</span>
                </button>
            </div>

            {/* Glowing active ledger sync progress beam */}
            {isSyncing && (
                <div className="h-0.5 w-full bg-[#E5E7EB] dark:bg-[#1F2937] overflow-hidden">
                    <motion.div 
                        initial={{ x: '-100%' }}
                        animate={{ x: '100%' }}
                        transition={{ repeat: Infinity, duration: 1, ease: 'easeInOut' }}
                        className="h-full w-1/2 bg-[#012169] dark:bg-[#3B82F6]"
                    />
                </div>
            )}

            <div className="h-[80px] bg-[#FFFFFF] dark:bg-[#111827] border-t border-[#E5E7EB] dark:border-[#1F2937] px-2 pb-safe-area shadow-[0_-4px_20px_rgba(17,24,39,0.06)] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.45)] flex flex-col">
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
                                className="absolute -left-5 top-2.5 w-8 h-8 rounded-full bg-[#F3F4F6] dark:bg-[#1E293B] text-[#012169] dark:text-[#93C5FD] hover:bg-[#E5E7EB] dark:hover:bg-[#334155] border border-[#D1D5DB] dark:border-[#475569] shadow-md flex items-center justify-center active:scale-90 transition-transform z-20 cursor-pointer"
                            >
                                <QrCodeIcon className="w-4 h-4" />
                            </button>
                        )}

                        <button 
                            onClick={onOpenSendMoneyFlow}
                            className="relative z-10 w-14 h-14 rounded-full bg-[#012169] dark:bg-[#2563EB] hover:bg-[#00184d] dark:hover:bg-[#1D4ED8] text-white flex items-center justify-center border-[4px] border-[#FFFFFF] dark:border-[#111827] transition-all transform active:scale-95 shadow-lg cursor-pointer focus:outline-none"
                            id="mobile-nav-send-btn"
                        >
                            <ArrowsRightLeftIcon className="w-5 h-5 text-white group-hover:rotate-180 transition-transform duration-500 ease-in-out" />
                        </button>
                    </div>

                    <NavItem to="/cards" icon={CreditCardIcon} label="Cards" />
                    
                    <button 
                        onClick={onToggleMenu}
                        className="relative flex flex-col items-center justify-center w-full h-full space-y-1 text-[#4B5563] dark:text-[#CBD5E1] hover:text-[#012169] dark:hover:text-white transition-colors focus:outline-none cursor-pointer"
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

