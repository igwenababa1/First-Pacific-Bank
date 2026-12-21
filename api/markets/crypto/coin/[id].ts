import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawId = String(Array.isArray(req.query.id) ? req.query.id[0] : req.query.id || '')
    .toLowerCase()
    .trim();
  if (!/^[a-z0-9-]{1,64}$/.test(rawId)) {
    return res.status(400).json({ error: 'Invalid coin identifier' });
  }

  res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    const url = `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(rawId)}?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false&sparkline=false`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'FirstPacificBank/1.0',
      },
    });
    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`CoinGecko coin detail HTTP ${response.status}`);
    }

    const raw: any = await response.json();
    const homepage: string[] = Array.isArray(raw.links?.homepage)
      ? raw.links.homepage.filter((u: unknown) => typeof u === 'string' && /^https?:\/\//i.test(u))
      : [];
    const explorers: string[] = Array.isArray(raw.links?.blockchain_site)
      ? raw.links.blockchain_site.filter((u: unknown) => typeof u === 'string' && /^https?:\/\//i.test(u))
      : [];
    const rawDesc = typeof raw.description?.en === 'string' ? raw.description.en : '';
    const cleanDesc = rawDesc
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 320);

    return res.status(200).json({
      id: rawId,
      website: homepage[0] || undefined,
      whitepaper:
        typeof raw.links?.whitepaper === 'string' && /^https?:\/\//i.test(raw.links.whitepaper)
          ? raw.links.whitepaper
          : undefined,
      explorer: explorers[0] || undefined,
      description: cleanDesc || undefined,
      categories: Array.isArray(raw.categories) ? raw.categories.slice(0, 4) : [],
      updatedAt: new Date().toISOString(),
    });
  } catch {
    return res.status(404).json({ error: 'Official coin metadata unavailable' });
  }
}
