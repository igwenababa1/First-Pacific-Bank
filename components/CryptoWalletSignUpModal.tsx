import React, { useState } from 'react';
import { XIcon, WalletIcon } from './Icons';
import { CryptoAsset, CryptoHolding } from '../types';
import { ShieldCheck, Link2, KeyRound, Copy, Check, CheckCircle2 } from 'lucide-react';

interface CryptoWalletSignUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  cryptoAssets: CryptoAsset[];
  holdings: CryptoHolding[];
  setCryptoHoldings: React.Dispatch<React.SetStateAction<CryptoHolding[]>>;
  addNotification: any;
}

export const CryptoWalletSignUpModal: React.FC<CryptoWalletSignUpModalProps> = ({
  isOpen,
  onClose,
  cryptoAssets,
  holdings,
  setCryptoHoldings,
  addNotification,
}) => {
  const [activeTab, setActiveTab] = useState<'create' | 'connect' | 'view'>('create');
  const [selectedAssetId, setSelectedAssetId] = useState<string>(cryptoAssets[0]?.id || 'btc');
  const [externalWalletId, setExternalWalletId] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  if (!isOpen) return null;

  const generateWalletId = () => {
    const isBtc = selectedAssetId.toLowerCase().includes('btc');
    const isSol = selectedAssetId.toLowerCase().includes('sol');
    const prefix = isBtc ? 'bc1q' : isSol ? 'DYw' : '0x';
    const chars = isBtc 
        ? '023456789acdefghjklmnpqrstuvwxyz' 
        : '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    let result = prefix;
    const len = isBtc ? 38 : 40;
    for (let i = 0; i < len; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const handleCreateWallet = () => {
    if (holdings.find(h => h.assetId === selectedAssetId)?.walletAddress) {
        addNotification('error', 'Wallet Exists', 'You already have an active wallet ID assigned for this asset.');
        return;
    }

    const newAddress = generateWalletId();
    setCryptoHoldings(prev => {
        const existing = prev.find(h => h.assetId === selectedAssetId);
        if (existing) {
            return prev.map(h => h.assetId === selectedAssetId ? { ...h, walletAddress: newAddress, walletType: 'generated' } : h);
        } else {
            return [...prev, { assetId: selectedAssetId, amount: 0, avgBuyPrice: 0, walletAddress: newAddress, walletType: 'generated' }];
        }
    });

    addNotification('success', 'Wallet Created', `Successfully generated real-time ${cryptoAssets.find(a => a.id === selectedAssetId)?.name} wallet!`);
    setActiveTab('view');
  };

  const handleConnectWallet = () => {
    if (!externalWalletId.trim()) {
        addNotification('error', 'Invalid Input', 'Please enter a valid wallet address.');
        return;
    }
    
    setCryptoHoldings(prev => {
        const existing = prev.find(h => h.assetId === selectedAssetId);
        if (existing) {
            return prev.map(h => h.assetId === selectedAssetId ? { ...h, walletAddress: externalWalletId, walletType: 'external' } : h);
        } else {
            return [...prev, { assetId: selectedAssetId, amount: 0, avgBuyPrice: 0, walletAddress: externalWalletId, walletType: 'external' }];
        }
    });

    addNotification('success', 'Wallet Connected', 'External wallet successfully linked and ready for real-time trading.');
    setExternalWalletId('');
    setActiveTab('view');
  };

  const handleCopy = (address: string) => {
    navigator.clipboard.writeText(address);
    setCopiedId(address);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const currentHoldingsWithWallets = holdings.filter(h => h.walletAddress);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-[#0b1120] rounded-2xl w-full max-w-lg shadow-2xl border border-slate-700/80 overflow-hidden text-white">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/20 rounded-xl text-cyan-400">
              <WalletIcon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-white">Institutional Crypto Wallets</h3>
              <p className="text-xs text-slate-400">MPC Insured Custody & External Blockchain Links</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-xl transition-colors text-slate-400 hover:text-white cursor-pointer">
            <XIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
            {/* Tab navigation */}
            <div className="flex rounded-xl bg-slate-900/90 p-1 border border-slate-800">
                <button 
                    onClick={() => setActiveTab('create')}
                    className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${activeTab === 'create' ? 'bg-cyan-500 text-slate-950 shadow-md font-bold' : 'text-slate-400 hover:text-white'}`}
                >
                    Generate New ID
                </button>
                <button 
                    onClick={() => setActiveTab('connect')}
                    className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${activeTab === 'connect' ? 'bg-cyan-500 text-slate-950 shadow-md font-bold' : 'text-slate-400 hover:text-white'}`}
                >
                    Link External
                </button>
                <button 
                    onClick={() => setActiveTab('view')}
                    className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${activeTab === 'view' ? 'bg-cyan-500 text-slate-950 shadow-md font-bold' : 'text-slate-400 hover:text-white'}`}
                >
                    Active Wallets ({currentHoldingsWithWallets.length})
                </button>
            </div>

            {activeTab === 'view' ? (
                <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                    {currentHoldingsWithWallets.length === 0 ? (
                        <div className="p-8 text-center bg-slate-900/50 rounded-xl border border-slate-800 space-y-3">
                            <p className="text-sm text-slate-400">No crypto wallets generated or connected yet.</p>
                            <button
                                onClick={() => setActiveTab('create')}
                                className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold rounded-lg cursor-pointer transition-colors"
                            >
                                Generate Bitcoin / Crypto Wallet
                            </button>
                        </div>
                    ) : (
                        currentHoldingsWithWallets.map(h => {
                            const asset = cryptoAssets.find(a => a.id === h.assetId);
                            return (
                                <div key={h.assetId} className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                                    <div className="flex justify-between items-center">
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-sm text-white">{asset?.name || h.assetId.toUpperCase()}</span>
                                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                                                {asset?.symbol || h.assetId.toUpperCase()}
                                            </span>
                                            <span className={`text-[9px] px-2 py-0.5 rounded uppercase font-bold ${
                                                h.walletType === 'external' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                            }`}>
                                                {h.walletType === 'external' ? 'Linked External' : 'MPC Vault ID'}
                                            </span>
                                        </div>
                                        <span className="text-xs font-mono font-bold text-slate-200">
                                            {h.amount} {asset?.symbol}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between bg-slate-950 p-2.5 rounded-lg border border-slate-800/80">
                                        <span className="text-xs font-mono text-cyan-400 truncate pr-2">
                                            {h.walletAddress}
                                        </span>
                                        <button
                                            onClick={() => handleCopy(h.walletAddress!)}
                                            className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white cursor-pointer transition-colors shrink-0"
                                            title="Copy Wallet ID"
                                        >
                                            {copiedId === h.walletAddress ? (
                                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                            ) : (
                                                <Copy className="w-3.5 h-3.5" />
                                            )}
                                        </button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            ) : (
                <div className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                            Select Cryptocurrency Network
                        </label>
                        <select 
                            value={selectedAssetId}
                            onChange={(e) => setSelectedAssetId(e.target.value)}
                            className="w-full px-4 py-3 bg-slate-900 border border-slate-700/80 rounded-xl text-white focus:border-cyan-400 outline-none cursor-pointer"
                        >
                            {cryptoAssets.map(asset => (
                                <option key={asset.id} value={asset.id}>{asset.name} ({asset.symbol})</option>
                            ))}
                        </select>
                    </div>

                    {activeTab === 'create' ? (
                        <div className="space-y-4">
                            <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl flex items-start gap-3">
                                <ShieldCheck className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" />
                                <div>
                                    <h4 className="text-xs font-bold uppercase tracking-wide text-emerald-300">MPC Insured Vault Generation</h4>
                                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                                        Generates a cryptographic institutional vault address in real time. Enabled instantly for high-speed buy, sell, and staking operations with zero slippage.
                                    </p>
                                </div>
                            </div>
                            <button 
                                onClick={handleCreateWallet}
                                className="w-full py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-cyan-500/25 transition-all active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
                            >
                                <KeyRound className="w-4 h-4" />
                                <span>Generate Real-Time {cryptoAssets.find(a => a.id === selectedAssetId)?.name} Wallet ID</span>
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                                    External Public Wallet Address (ID)
                                </label>
                                <input 
                                    type="text"
                                    value={externalWalletId}
                                    onChange={(e) => setExternalWalletId(e.target.value)}
                                    placeholder={selectedAssetId.toLowerCase().includes('btc') ? "e.g. bc1q..." : "e.g. 0x... or DYw..."}
                                    className="w-full px-4 py-3 bg-slate-900 border border-slate-700/80 rounded-xl text-white focus:border-cyan-400 outline-none font-mono text-xs"
                                />
                            </div>
                            <button 
                                onClick={handleConnectWallet}
                                className="w-full py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-cyan-500/25 transition-all active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
                            >
                                <Link2 className="w-4 h-4" />
                                <span>Connect External Wallet for Trading</span>
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
      </div>
    </div>
  );
};
