import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawPage = Number(req.query.page ?? 1);
  const rawPerPage = Number(req.query.per_page ?? 100);
  const page = Number.isFinite(rawPage) ? Math.min(Math.max(Math.floor(rawPage), 1), 10) : 1;
  const perPage = Number.isFinite(rawPerPage) ? Math.min(Math.max(Math.floor(rawPerPage), 10), 250) : 100;

  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${perPage}&page=${page}&sparkline=true&price_change_percentage=1h,24h,7d`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'FirstPacificBank/1.0',
      },
    });
    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`CoinGecko responded with HTTP ${response.status}`);
    }

    const rawCoins = await response.json();
    if (!Array.isArray(rawCoins) || rawCoins.length === 0) {
      throw new Error('Empty CoinGecko response');
    }

    const coins = rawCoins.map((c: any) => ({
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
    }));

    return res.status(200).json({
      coins,
      source: 'coingecko',
      updatedAt: new Date().toISOString(),
      page,
      perPage,
      hasMore: rawCoins.length >= perPage && page < 10,
    });
  } catch (err) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      const bnRes = await fetch('https://api.binance.com/api/v3/ticker/24hr', {
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!bnRes.ok) throw new Error(`Binance HTTP ${bnRes.status}`);
      const raw = await bnRes.json();
      if (!Array.isArray(raw)) throw new Error('Invalid Binance ticker payload');

      const excluded = new Set(['UP', 'DOWN', 'BULL', 'BEAR']);
      const usdtPairs = raw
        .filter(
          (t: any) =>
            typeof t.symbol === 'string' &&
            t.symbol.endsWith('USDT') &&
            !excluded.has(t.symbol.slice(-6, -4)) &&
            Number(t.quoteVolume) > 5_000_000 &&
            Number(t.lastPrice) > 0
        )
        .sort((a: any, b: any) => Number(b.quoteVolume) - Number(a.quoteVolume));

      const start = (page - 1) * perPage;
      const slice = usdtPairs.slice(start, start + perPage);
      const coins = slice.map((t: any, idx: number) => {
        const sym = t.symbol.replace(/USDT$/, '').toUpperCase();
        return {
          id: sym.toLowerCase(),
          symbol: sym,
          name: sym,
          rank: start + idx + 1,
          price: Number(t.lastPrice) || 0,
          marketCap: 0,
          volume24h: Number(t.quoteVolume) || 0,
          high24h: Number(t.highPrice) || undefined,
          low24h: Number(t.lowPrice) || undefined,
          change24h: Number(t.priceChangePercent) || 0,
          sparkline: [],
        };
      });

      return res.status(200).json({
        coins,
        source: 'binance',
        updatedAt: new Date().toISOString(),
        page,
        perPage,
        hasMore: start + perPage < usdtPairs.length,
      });
    } catch (fallbackErr) {
      return res.status(502).json({
        error: 'Live market feeds are temporarily unavailable.',
        details: err instanceof Error ? err.message : String(err),
        fallbackError: fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr),
      });
    }
  }
}
