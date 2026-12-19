import React, { useState, useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { RotateCw } from 'lucide-react';
import { VirtualCard, SpendingCategory } from '../types';
import { SPENDING_CATEGORIES } from './constants';
import { XIcon, EyeIcon, EyeSlashIcon } from './Icons';
import { SovereignPhysicalCard } from './SovereignPhysicalCard';

interface VirtualCardModalProps {
    card: VirtualCard;
    onClose: () => void;
    onUpdateControls: (cardId: string, updates: Partial<VirtualCard>) => void;
}

const ToggleSwitch: React.FC<{ label: string; description: string; checked: boolean; onChange: (val: boolean) => void }> = ({ label, description, checked, onChange }) => (
    <div className="flex justify-between items-center py-3">
        <div>
            <h4 className="text-sm font-semibold text-[#0F172A] dark:text-white">{label}</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
        </div>
        <label className="relative inline-flex items-center cursor-pointer">
            <input type="checkbox" className="sr-only peer" checked={checked} onChange={(e) => onChange(e.target.checked)} />
            <div className="w-11 h-6 bg-slate-300 dark:bg-slate-700 rounded-full peer shadow-inner peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all after:shadow-md peer-checked:bg-primary"></div>
        </label>
    </div>
);

export const VirtualCardModal: React.FC<VirtualCardModalProps> = ({ card, onClose, onUpdateControls }) => {
    const prefersReducedMotion = useReducedMotion();
    const [showDetails, setShowDetails] = useState(false);
    const [controls, setControls] = useState(card.controls);
    const [isFlipped, setIsFlipped] = useState(Boolean(card.controls?.isFrozen));
    const prevFrozenRef = useRef(Boolean(card.controls?.isFrozen));

    useEffect(() => {
        setControls(card.controls);
        const frozen = Boolean(card.controls?.isFrozen);
        prevFrozenRef.current = frozen;
        setIsFlipped(frozen);
    }, [card]);

    useEffect(() => {
        const frozen = Boolean(controls.isFrozen);
        if (prevFrozenRef.current !== frozen) {
            prevFrozenRef.current = frozen;
            setIsFlipped(frozen);
        }
    }, [controls.isFrozen]);

    const handleToggleFreezeControl = (val: boolean) => {
        setControls(p => ({ ...p, isFrozen: val }));
        setIsFlipped(val);
    };

    const handleSave = () => {
        onUpdateControls(card.id, { isFrozen: controls.isFrozen, controls });
        onClose();
    };

    const handleCategoryToggle = (category: SpendingCategory) => {
        setControls(prev => {
            const currentBlocked = new Set(prev.blockedCategories || []);
            if (currentBlocked.has(category)) {
                currentBlocked.delete(category);
            } else {
                currentBlocked.add(category);
            }
            return { ...prev, blockedCategories: Array.from(currentBlocked) };
        });
    };

    const formattedPan = showDetails
        ? card.fullNumber.replace(/(\d{4})/g, '$1  ').trim()
        : `••••  ••••  ••••  ${card.lastFour}`;

    return (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md relative overflow-hidden border border-slate-200 dark:border-white/10 animate-fade-in-up flex flex-col max-h-[90vh]">
                <div className="p-4 border-b border-slate-100 dark:border-white/10 flex justify-between items-center bg-slate-50 dark:bg-slate-900 flex-shrink-0">
                    <h3 className="font-bold text-lg text-[#0F172A] dark:text-white">{card.nickname}</h3>
                    <button onClick={onClose} className="p-2 text-[#0F172A] dark:text-white rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer">
                        <XIcon className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 flex-grow overflow-y-auto">
                    <div className="mb-4 relative" style={{ perspective: '1200px' }}>
                        <motion.div
                            data-keep-dark="true"
                            onClick={() => setIsFlipped(f => !f)}
                            animate={{ rotateY: isFlipped ? 180 : 0 }}
                            transition={
                                prefersReducedMotion
                                    ? { duration: 0 }
                                    : { type: 'spring', stiffness: 170, damping: 24, mass: 0.9 }
                            }
                            style={{ transformStyle: 'preserve-3d' }}
                            className="relative w-full aspect-[1.586/1] cursor-pointer select-none"
                        >
                            {/* Front Face */}
                            <div
                                className="absolute inset-0"
                                style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
                            >
                                <SovereignPhysicalCard
                                    side="front"
                                    currency="USD"
                                    tierWordmark="virtual"
                                    cardTypeLabel="VIRTUAL CARD"
                                    cardholderName={card.nickname.toUpperCase()}
                                    cardNumberFormatted={formattedPan}
                                    issueDate="01/26"
                                    expiryDate={card.expiryDate}
                                    cvc={card.cvc}
                                    lastFour={card.lastFour}
                                    network="Mastercard"
                                    isFrozen={Boolean(controls.isFrozen)}
                                    theme="obsidian-matte"
                                    topActionSlot={
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setIsFlipped(true);
                                            }}
                                            className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors cursor-pointer"
                                            title="Flip Card"
                                        >
                                            <RotateCw className="w-3.5 h-3.5" />
                                        </button>
                                    }
                                    numberActionSlot={
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setShowDetails(!showDetails);
                                            }}
                                            className="p-1 rounded-md bg-white/10 hover:bg-white/20 text-white/80 hover:text-white cursor-pointer"
                                            title={showDetails ? 'Hide Details' : 'Reveal Details'}
                                        >
                                            {showDetails ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
                                        </button>
                                    }
                                />
                            </div>

                            {/* Reverse Face */}
                            <div
                                className="absolute inset-0"
                                style={{
                                    transform: 'rotateY(180deg)',
                                    backfaceVisibility: 'hidden',
                                    WebkitBackfaceVisibility: 'hidden',
                                }}
                            >
                                <SovereignPhysicalCard
                                    side="back"
                                    currency="USD"
                                    cardholderName={card.nickname.toUpperCase()}
                                    cardNumberFormatted={formattedPan}
                                    cvc={card.cvc}
                                    showCvc={showDetails}
                                    lastFour={card.lastFour}
                                    isFrozen={Boolean(controls.isFrozen)}
                                    theme="obsidian-matte"
                                    onToggleFreeze={(e) => {
                                        e.stopPropagation();
                                        handleToggleFreezeControl(!controls.isFrozen);
                                    }}
                                />
                            </div>
                        </motion.div>
                    </div>

                    {/* Quick Reveal & Regenerate CVC row */}
                    <div className="flex items-center justify-between text-xs mb-6 px-1">
                        <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                            CVC: <strong className="text-slate-900 dark:text-white">{showDetails ? card.cvc : '•••'}</strong>
                        </span>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setShowDetails(s => !s)}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                            >
                                {showDetails ? 'Mask' : 'Reveal'}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const newCvc = Math.floor(100 + Math.random() * 900).toString();
                                    onUpdateControls(card.id, { cvc: newCvc });
                                }}
                                className="px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                            >
                                Rotate CVC
                            </button>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div>
                            <h4 className="text-xs font-bold text-[#0F172A] dark:text-white uppercase tracking-wider mb-3">Security Controls</h4>
                            <div className="bg-slate-50 dark:bg-slate-800/80 rounded-xl p-4 border border-slate-200 dark:border-white/10">
                                <ToggleSwitch label="Freeze Card" description="Temporarily disable all transactions." checked={controls.isFrozen} onChange={handleToggleFreezeControl} />
                                <div className="h-px bg-slate-200 dark:bg-slate-700 my-1"></div>
                                <ToggleSwitch label="Online Purchases" description="Allow card for online payments." checked={controls.onlinePurchases} onChange={(val) => setControls(p => ({...p, onlinePurchases: val}))} />
                                <div className="h-px bg-slate-200 dark:bg-slate-700 my-1"></div>
                                <ToggleSwitch label="International Use" description="Allow transactions outside your country." checked={controls.internationalTransactions} onChange={(val) => setControls(p => ({...p, internationalTransactions: val}))} />
                            </div>
                        </div>

                        <div>
                            <h4 className="text-xs font-bold text-[#0F172A] dark:text-white uppercase tracking-wider mb-3">Blocked Categories</h4>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                {SPENDING_CATEGORIES.map(category => {
                                    const isBlocked = controls.blockedCategories?.includes(category);
                                    return (
                                        <label key={category} className={`flex items-center space-x-2 p-2 rounded-lg cursor-pointer transition-colors ${isBlocked ? 'bg-red-100 dark:bg-red-900/40 text-red-800 dark:text-red-300' : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>
                                            <input type="checkbox" checked={isBlocked} onChange={() => handleCategoryToggle(category)} className={`h-4 w-4 rounded transition-colors ${isBlocked ? 'text-red-500 focus:ring-red-500' : 'text-primary focus:ring-primary'}`} />
                                            <span className="text-sm font-bold text-[#0F172A] dark:text-white">{category}</span>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="p-4 border-t border-slate-100 dark:border-white/10 bg-slate-50 dark:bg-slate-900 flex-shrink-0 flex justify-end">
                    <button onClick={handleSave} className="px-6 py-2 bg-primary text-white dark:text-zinc-950 font-bold text-sm rounded-lg shadow-md hover:shadow-lg transition-all cursor-pointer">
                        Save Changes
                    </button>
                </div>
            </div>
        </div>
    );
};
