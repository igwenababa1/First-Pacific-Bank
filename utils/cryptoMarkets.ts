import type { CryptoAsset } from '../types';

export interface LiveMarketCoin {
  id: string;
  symbol: string;
  name: string;
  image?: string;
  rank?: number;
  price: number;
  marketCap: number;
  volume24h: number;
  high24h?: number;
  low24h?: number;
  change1h?: number;
  change24h: number;
  change7d?: number;
  circulatingSupply?: number;
  maxSupply?: number | null;
  ath?: number;
  athChangePercentage?: number;
  sparkline: number[];
  website?: string;
  explorer?: string;
  category?: CoinCategory;
}

export interface LiveCoinDetail {
  id: string;
  website?: string;
  whitepaper?: string;
  explorer?: string;
  description?: string;
  categories?: string[];
  updatedAt?: string;
}

export type CoinCategory =
  | 'Layer 1'
  | 'Layer 2'
  | 'DeFi'
  | 'Stablecoin'
  | 'Payments'
  | 'AI & Infra'
  | 'Exchange'
  | 'Meme'
  | 'Other';

export interface OfficialCoinMeta {
  website: string;
  explorer?: string;
  category: CoinCategory;
  name?: string;
}

export const OFFICIAL_COIN_REGISTRY: Record<string, OfficialCoinMeta> = {
  BTC: { name: 'Bitcoin', website: 'https://bitcoin.org', explorer: 'https://mempool.space', category: 'Layer 1' },
  ETH: { name: 'Ethereum', website: 'https://ethereum.org', explorer: 'https://etherscan.io', category: 'Layer 1' },
  USDT: { name: 'Tether USD', website: 'https://tether.to', explorer: 'https://etherscan.io/token/0xdac17f958d2ee523a2206206994597c13d831ec7', category: 'Stablecoin' },
  XRP: { name: 'XRP', website: 'https://xrpl.org', explorer: 'https://livenet.xrpl.org', category: 'Payments' },
  BNB: { name: 'BNB', website: 'https://www.bnbchain.org', explorer: 'https://bscscan.com', category: 'Exchange' },
  SOL: { name: 'Solana', website: 'https://solana.com', explorer: 'https://solscan.io', category: 'Layer 1' },
  USDC: { name: 'USD Coin', website: 'https://www.circle.com/usdc', explorer: 'https://etherscan.io/token/0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48', category: 'Stablecoin' },
  DOGE: { name: 'Dogecoin', website: 'https://dogecoin.com', explorer: 'https://dogechain.info', category: 'Meme' },
  ADA: { name: 'Cardano', website: 'https://cardano.org', explorer: 'https://cardanoscan.io', category: 'Layer 1' },
  TRX: { name: 'TRON', website: 'https://tron.network', explorer: 'https://tronscan.org', category: 'Layer 1' },
  AVAX: { name: 'Avalanche', website: 'https://www.avax.network', explorer: 'https://snowtrace.io', category: 'Layer 1' },
  LINK: { name: 'Chainlink', website: 'https://chain.link', explorer: 'https://etherscan.io/token/0x514910771af9ca656af840dff83e8264ecf986ca', category: 'DeFi' },
  DOT: { name: 'Polkadot', website: 'https://polkadot.com', explorer: 'https://polkadot.subscan.io', category: 'Layer 1' },
  TON: { name: 'Toncoin', website: 'https://ton.org', explorer: 'https://tonscan.org', category: 'Layer 1' },
  SUI: { name: 'Sui', website: 'https://sui.io', explorer: 'https://suiscan.xyz', category: 'Layer 1' },
  XLM: { name: 'Stellar', website: 'https://stellar.org', explorer: 'https://stellar.expert', category: 'Payments' },
  SHIB: { name: 'Shiba Inu', website: 'https://shibatoken.com', explorer: 'https://etherscan.io/token/0x95ad61b0a150d79219dcf64e1e6cc01f0b64c4ce', category: 'Meme' },
  HBAR: { name: 'Hedera', website: 'https://hedera.com', explorer: 'https://hashscan.io', category: 'Layer 1' },
  BCH: { name: 'Bitcoin Cash', website: 'https://bitcoincash.org', explorer: 'https://blockchair.com/bitcoin-cash', category: 'Payments' },
  LTC: { name: 'Litecoin', website: 'https://litecoin.org', explorer: 'https://litecoinspace.org', category: 'Payments' },
  UNI: { name: 'Uniswap', website: 'https://uniswap.org', explorer: 'https://etherscan.io/token/0x1f9840a85d5af5bf1d1762f925bdaddc4201f984', category: 'DeFi' },
  AAVE: { name: 'Aave', website: 'https://aave.com', explorer: 'https://etherscan.io/token/0x7fc66500c84a76ad7e9c93437bfc5ac33e2ddae9', category: 'DeFi' },
  NEAR: { name: 'NEAR Protocol', website: 'https://near.org', explorer: 'https://nearblocks.io', category: 'AI & Infra' },
  ICP: { name: 'Internet Computer', website: 'https://internetcomputer.org', explorer: 'https://dashboard.internetcomputer.org', category: 'AI & Infra' },
  APT: { name: 'Aptos', website: 'https://aptosfoundation.org', explorer: 'https://explorer.aptoslabs.com', category: 'Layer 1' },
  ETC: { name: 'Ethereum Classic', website: 'https://ethereumclassic.org', explorer: 'https://etc.blockscout.com', category: 'Layer 1' },
  PEPE: { name: 'Pepe', website: 'https://www.pepe.vip', explorer: 'https://etherscan.io/token/0x6982508145454ce325ddbe47a25d4ec3d2311933', category: 'Meme' },
  ARB: { name: 'Arbitrum', website: 'https://arbitrum.io', explorer: 'https://arbiscan.io', category: 'Layer 2' },
  OP: { name: 'Optimism', website: 'https://www.optimism.io', explorer: 'https://optimistic.etherscan.io', category: 'Layer 2' },
  POL: { name: 'Polygon', website: 'https://polygon.technology', explorer: 'https://polygonscan.com', category: 'Layer 2' },
  MATIC: { name: 'Polygon', website: 'https://polygon.technology', explorer: 'https://polygonscan.com', category: 'Layer 2' },
  FIL: { name: 'Filecoin', website: 'https://filecoin.io', explorer: 'https://filfox.info', category: 'AI & Infra' },
  ATOM: { name: 'Cosmos', website: 'https://cosmos.network', explorer: 'https://www.mintscan.io/cosmos', category: 'Layer 1' },
  RENDER: { name: 'Render', website: 'https://rendernetwork.com', explorer: 'https://solscan.io', category: 'AI & Infra' },
  TAO: { name: 'Bittensor', website: 'https://bittensor.com', explorer: 'https://taostats.io', category: 'AI & Infra' },
  VET: { name: 'VeChain', website: 'https://www.vechain.org', explorer: 'https://explore.vechain.org', category: 'Layer 1' },
  ALGO: { name: 'Algorand', website: 'https://algorand.co', explorer: 'https://explorer.perawallet.app', category: 'Layer 1' },
  INJ: { name: 'Injective', website: 'https://injective.com', explorer: 'https://explorer.injective.network', category: 'DeFi' },
  KAS: { name: 'Kaspa', website: 'https://kaspa.org', explorer: 'https://explorer.kaspa.org', category: 'Layer 1' },
  STX: { name: 'Stacks', website: 'https://www.stacks.co', explorer: 'https://explorer.hiro.so', category: 'Layer 2' },
  IMX: { name: 'Immutable', website: 'https://www.immutable.com', explorer: 'https://explorer.immutable.com', category: 'Layer 2' },
  MKR: { name: 'Maker', website: 'https://makerdao.com', explorer: 'https://etherscan.io/token/0x9f8f72aa9304c8b593d555f12ef6589cc3a579a2', category: 'DeFi' },
  SKY: { name: 'Sky', website: 'https://sky.money', explorer: 'https://etherscan.io', category: 'DeFi' },
  CRV: { name: 'Curve DAO', website: 'https://curve.fi', explorer: 'https://etherscan.io/token/0xd533a949740bb3306d119cc777fa900ba034cd52', category: 'DeFi' },
  LDO: { name: 'Lido DAO', website: 'https://lido.fi', explorer: 'https://etherscan.io/token/0x5a98fcbea516cf06857215779fd812ca3bef1b32', category: 'DeFi' },
  GRT: { name: 'The Graph', website: 'https://thegraph.com', explorer: 'https://etherscan.io/token/0xc944e90c64b2c07662a292be6244bdf05cda44a7', category: 'AI & Infra' },
  XMR: { name: 'Monero', website: 'https://www.getmonero.org', explorer: 'https://www.exploremonero.com', category: 'Payments' },
  DAI: { name: 'Dai', website: 'https://makerdao.com', explorer: 'https://etherscan.io/token/0x6b175474e89094c44da98b954eedeac495271d0f', category: 'Stablecoin' },
  USDE: { name: 'Ethena USDe', website: 'https://ethena.fi', explorer: 'https://etherscan.io', category: 'Stablecoin' },
  FDUSD: { name: 'First Digital USD', website: 'https://firstdigitallabs.com', explorer: 'https://etherscan.io', category: 'Stablecoin' },
  ENA: { name: 'Ethena', website: 'https://ethena.fi', explorer: 'https://etherscan.io', category: 'DeFi' },
  ONDO: { name: 'Ondo Finance', website: 'https://ondo.finance', explorer: 'https://etherscan.io', category: 'DeFi' },
  JUP: { name: 'Jupiter', website: 'https://jup.ag', explorer: 'https://solscan.io', category: 'DeFi' },
  HYPE: { name: 'Hyperliquid', website: 'https://hyperfoundation.org', explorer: 'https://purrsec.com', category: 'DeFi' },
  OKB: { name: 'OKB', website: 'https://www.okx.com/okb', explorer: 'https://etherscan.io', category: 'Exchange' },
  CRO: { name: 'Cronos', website: 'https://cronos.org', explorer: 'https://explorer.cronos.org', category: 'Exchange' },
  LEO: { name: 'UNUS SED LEO', website: 'https://www.bitfinex.com/leo', explorer: 'https://etherscan.io', category: 'Exchange' },
  BGB: { name: 'Bitget Token', website: 'https://www.bitget.com/token', explorer: 'https://etherscan.io', category: 'Exchange' },
  WIF: { name: 'dogwifhat', website: 'https://dogwifcoin.org', explorer: 'https://solscan.io', category: 'Meme' },
  BONK: { name: 'Bonk', website: 'https://bonkcoin.com', explorer: 'https://solscan.io', category: 'Meme' },
  FLOKI: { name: 'Floki', website: 'https://floki.com', explorer: 'https://etherscan.io', category: 'Meme' },
  SEI: { name: 'Sei', website: 'https://www.sei.io', explorer: 'https://seitrace.com', category: 'Layer 1' },
  TIA: { name: 'Celestia', website: 'https://celestia.org', explorer: 'https://celenium.io', category: 'AI & Infra' },
  FTM: { name: 'Fantom', website: 'https://fantom.foundation', explorer: 'https://ftmscan.com', category: 'Layer 1' },
  S: { name: 'Sonic', website: 'https://www.soniclabs.com', explorer: 'https://sonicscan.org', category: 'Layer 1' },
  QNT: { name: 'Quant', website: 'https://quant.network', explorer: 'https://etherscan.io', category: 'AI & Infra' },
  FET: { name: 'Artificial Superintelligence', website: 'https://superintelligence.io', explorer: 'https://etherscan.io', category: 'AI & Infra' },
  WLD: { name: 'Worldcoin', website: 'https://world.org', explorer: 'https://optimistic.etherscan.io', category: 'AI & Infra' },
  PYUSD: { name: 'PayPal USD', website: 'https://www.paypal.com/pyusd', explorer: 'https://etherscan.io', category: 'Stablecoin' },
  USD1: { name: 'USD1', website: 'https://www.worldlibertyfinancial.com', category: 'Stablecoin' },
  MNT: { name: 'Mantle', website: 'https://www.mantle.xyz', explorer: 'https://mantlescan.xyz', category: 'Layer 2' },
  RUNE: { name: 'THORChain', website: 'https://thorchain.org', explorer: 'https://runescan.io', category: 'DeFi' },
  PENDLE: { name: 'Pendle', website: 'https://www.pendle.finance', explorer: 'https://etherscan.io', category: 'DeFi' },
};

const SYMBOL_TO_COINGECKO_ID: Record<string, string> = {
  BTC: 'bitcoin',
  ETH: 'ethereum',
  USDT: 'tether',
  USDC: 'usd-coin',
  BNB: 'binancecoin',
  SOL: 'solana',
  XRP: 'ripple',
  ADA: 'cardano',
  AVAX: 'avalanche-2',
  DOT: 'polkadot',
  LINK: 'chainlink',
  TRX: 'tron',
  DOGE: 'dogecoin',
};

export function getOfficialCoinMeta(symbol: string): OfficialCoinMeta | undefined {
  return OFFICIAL_COIN_REGISTRY[symbol.toUpperCase()];
}

export function getOfficialWebsiteFallback(coin: Pick<LiveMarketCoin, 'id' | 'symbol' | 'website'>): string {
  if (coin.website) return coin.website;
  const meta = getOfficialCoinMeta(coin.symbol);
  if (meta?.website) return meta.website;
  return `https://www.coingecko.com/en/coins/${encodeURIComponent(coin.id)}`;
}

export function formatCoinPrice(price: number): string {
  if (!Number.isFinite(price)) return '$0.00';
  const abs = Math.abs(price);
  if (abs === 0) return '$0.00';
  if (abs >= 1000) {
    return `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (abs >= 1) {
    return `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (abs >= 0.01) {
    return `$${price.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}`;
  }
  if (abs >= 0.0001) {
    return `$${price.toLocaleString('en-US', { minimumFractionDigits: 6, maximumFractionDigits: 6 })}`;
  }
  return `$${price.toLocaleString('en-US', { minimumFractionDigits: 8, maximumFractionDigits: 8 })}`;
}

export function formatCompactUsd(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '—';
  if (value >= 1_000_000_000_000) return `$${(value / 1_000_000_000_000).toFixed(2)}T`;
  if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
  return `$${value.toFixed(0)}`;
}

export function formatSupply(value?: number | null, symbol?: string): string {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return '—';
  let num = '';
  if (value >= 1_000_000_000_000) num = `${(value / 1_000_000_000_000).toFixed(2)}T`;
  else if (value >= 1_000_000_000) num = `${(value / 1_000_000_000).toFixed(2)}B`;
  else if (value >= 1_000_000) num = `${(value / 1_000_000).toFixed(2)}M`;
  else if (value >= 1_000) num = `${(value / 1_000).toFixed(1)}K`;
  else num = value.toLocaleString('en-US', { maximumFractionDigits: 0 });
  return symbol ? `${num} ${symbol.toUpperCase()}` : num;
}

export function enrichCoin(coin: LiveMarketCoin): LiveMarketCoin {
  const meta = getOfficialCoinMeta(coin.symbol);
  return {
    ...coin,
    name: coin.name && coin.name !== coin.symbol ? coin.name : meta?.name || coin.name || coin.symbol,
    website: coin.website || meta?.website,
    explorer: coin.explorer || meta?.explorer,
    category: coin.category || meta?.category || 'Other',
  };
}

export function seedCoinsFromAssets(assets: CryptoAsset[]): LiveMarketCoin[] {
  return assets.map((asset, idx) => {
    const sym = asset.symbol.toUpperCase();
    const meta = getOfficialCoinMeta(sym);
    return {
      id: asset.id || SYMBOL_TO_COINGECKO_ID[sym] || sym.toLowerCase(),
      symbol: sym,
      name: asset.name,
      image: asset.image,
      rank: asset.rank ?? idx + 1,
      price: asset.price,
      marketCap: asset.marketCap,
      volume24h: asset.volume24h ?? 0,
      high24h: asset.high24h,
      low24h: asset.low24h,
      change24h: asset.change24h,
      change7d: asset.change7d,
      sparkline: Array.isArray(asset.priceHistory) ? asset.priceHistory : [],
      website: asset.website || meta?.website,
      explorer: meta?.explorer,
      category: meta?.category || 'Other',
    };
  });
}

export interface FetchMarketsResult {
  coins: LiveMarketCoin[];
  source: string;
  updatedAt: string;
  page: number;
  hasMore: boolean;
}

export async function fetchLiveCryptoMarkets(page = 1, perPage = 100): Promise<FetchMarketsResult> {
  try {
    const res = await fetch(`/api/markets/crypto?page=${page}&per_page=${perPage}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data?.coins) || data.coins.length === 0) {
      throw new Error('No coins returned');
    }
    return {
      coins: data.coins.map(enrichCoin),
      source: data.source || 'coingecko',
      updatedAt: data.updatedAt || new Date().toISOString(),
      page: data.page || page,
      hasMore: Boolean(data.hasMore),
    };
  } catch {
    // Client-side direct CoinGecko fallback if proxy is unreachable
    const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${perPage}&page=${page}&sparkline=true&price_change_percentage=1h,24h,7d`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Live market feed HTTP ${res.status}`);
    const raw = await res.json();
    if (!Array.isArray(raw)) throw new Error('Invalid CoinGecko payload');
    const coins: LiveMarketCoin[] = raw.map((c: any) =>
      enrichCoin({
        id: String(c.id || '').toLowerCase(),
        symbol: String(c.symbol || '').toUpperCase(),
        name: String(c.name || ''),
        image: typeof c.image === 'string' ? c.image : undefined,
        rank: typeof c.market_cap_rank === 'number' ? c.market_cap_rank : undefined,
        price: Number(c.current_price) || 0,
        marketCap: Number(c.market_cap) || 0,
        volume24h: Number(c.total_volume) || 0,
        high24h: typeof c.high_24h === 'number' ? c.high_24h : undefined,
        low24h: typeof c.low_24h === 'number' ? c.low_24h : undefined,
        change1h:
          typeof c.price_change_percentage_1h_in_currency === 'number'
            ? c.price_change_percentage_1h_in_currency
            : undefined,
        change24h:
          typeof c.price_change_percentage_24h_in_currency === 'number'
            ? c.price_change_percentage_24h_in_currency
            : Number(c.price_change_percentage_24h) || 0,
        change7d:
          typeof c.price_change_percentage_7d_in_currency === 'number'
            ? c.price_change_percentage_7d_in_currency
            : undefined,
        circulatingSupply:
          typeof c.circulating_supply === 'number' ? c.circulating_supply : undefined,
        maxSupply: typeof c.max_supply === 'number' ? c.max_supply : null,
        ath: typeof c.ath === 'number' ? c.ath : undefined,
        athChangePercentage:
          typeof c.ath_change_percentage === 'number' ? c.ath_change_percentage : undefined,
        sparkline: Array.isArray(c.sparkline_in_7d?.price)
          ? c.sparkline_in_7d.price
              .filter((n: unknown) => typeof n === 'number' && Number.isFinite(n))
              .filter((_: number, idx: number, arr: number[]) =>
                arr.length <= 42 ? true : idx % Math.ceil(arr.length / 42) === 0 || idx === arr.length - 1
              )
          : [],
      })
    );
    return {
      coins,
      source: 'coingecko',
      updatedAt: new Date().toISOString(),
      page,
      hasMore: raw.length >= perPage && page < 10,
    };
  }
}

export async function fetchLiveCoinDetail(id: string): Promise<LiveCoinDetail | null> {
  try {
    const res = await fetch(`/api/markets/crypto/coin/${encodeURIComponent(id)}`);
    if (!res.ok) return null;
    return (await res.json()) as LiveCoinDetail;
  } catch {
    return null;
  }
}

export const WATCHLIST_PINNED_KEY = 'fpb_live_watchlist_pinned_v1';
const DEFAULT_PINNED = ['BTC', 'ETH', 'SOL', 'XRP', 'BNB', 'USDC'];

export function readPinnedSymbols(): string[] {
  try {
    const raw = localStorage.getItem(WATCHLIST_PINNED_KEY);
    if (!raw) return DEFAULT_PINNED;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((s): s is string => typeof s === 'string').map((s) => s.toUpperCase());
    }
  } catch {
    // Restricted storage fallback
  }
  return DEFAULT_PINNED;
}

export function writePinnedSymbols(symbols: string[]): void {
  try {
    localStorage.setItem(WATCHLIST_PINNED_KEY, JSON.stringify(Array.from(new Set(symbols.map((s) => s.toUpperCase())))));
  } catch {
    // Restricted storage fallback
  }
}
