export interface TradingPlan {
    id: 'plan-a' | 'plan-b' | 'plan-c';
    name: string;
    tier: string;
    minDeposit: number;
    maxDeposit: number | null; // null for unlimited
    dailyRoi: number; // e.g. 0.03 for 3%
    durationDays: number; // 6 days
    payoutIntervalHours: number; // 24 hours
    capitalReturn: boolean;
    referralBonus: number; // percentage
    badge?: string;
    features: string[];
}

export interface UserActivePlan {
    id: string;
    planId: 'plan-a' | 'plan-b' | 'plan-c';
    planName: string;
    depositAmount: number;
    dailyRoi: number;
    durationDays: number;
    startDate: string;
    endDate: string;
    earnedSoFar: number;
    totalExpectedProfit: number;
    status: 'ACTIVE' | 'COMPLETED';
    lastPayoutDate?: string;
}

export interface InvestmentSector {
    id: string;
    title: string;
    category: string;
    icon: string;
    heroImage: string;
    expectedRoi: string;
    riskLevel: 'Conservative' | 'Moderate' | 'Balanced' | 'Growth';
    minAllocation: number;
    description: string;
    keyHighlights: string[];
    quarterlyYield: number; // e.g. 8.4%
}

export interface UserSectorAllocation {
    id: string;
    sectorId: string;
    sectorTitle: string;
    amount: number;
    allocatedAt: string;
    accruedEarnings: number;
    annualizedYield: number;
}

export const FINTECH_TRADING_PLANS: TradingPlan[] = [
    {
        id: 'plan-a',
        name: 'Plan A (Starter Growth)',
        tier: 'Standard',
        minDeposit: 100,
        maxDeposit: 9999,
        dailyRoi: 0.03, // 3%
        durationDays: 6,
        payoutIntervalHours: 24,
        capitalReturn: true,
        referralBonus: 5,
        badge: 'Popular Entry',
        features: [
            '3% Daily Profit Return',
            'Payouts Every 24 Hours',
            '6-Day Fixed Term Cycle',
            '100% Capital Principal Returned',
            'Tier-1 Institutional Brokerage Rebate (5%)',
            '24/7 Automated System Monitoring',
            'Instant Automated Liquidity Withdrawal'
        ]
    },
    {
        id: 'plan-b',
        name: 'Plan B (Executive Alpha)',
        tier: 'Executive',
        minDeposit: 10000,
        maxDeposit: 19999,
        dailyRoi: 0.05, // 5%
        durationDays: 6,
        payoutIntervalHours: 24,
        capitalReturn: true,
        referralBonus: 8,
        badge: 'Highest Demand',
        features: [
            '5% Daily Profit Return',
            'Payouts Every 24 Hours',
            '6-Day High-Velocity Cycle',
            '100% Capital Principal Returned',
            'Volume Execution Liquidity Rebate (8%)',
            'Algorithmic Liquidity Router Access',
            'Senior Portfolio Strategist Assigned',
            'Priority Settlement Rail'
        ]
    },
    {
        id: 'plan-c',
        name: 'Plan C (Institutional VIP)',
        tier: 'Institutional',
        minDeposit: 20000,
        maxDeposit: null, // Unlimited
        dailyRoi: 0.07, // 7%
        durationDays: 6,
        payoutIntervalHours: 24,
        capitalReturn: true,
        referralBonus: 12,
        badge: 'Maximum Yield',
        features: [
            '7% Daily Profit Return',
            'Payouts Every 24 Hours',
            '6-Day High-Throughput Term',
            '100% Capital Principal Returned',
            'Prime Fiduciary Allocation Rebate (12%)',
            'Zero-Slippage Cross-Exchange Arbitrage',
            'Dedicated Private Wealth Director',
            'Bespoke Risk-Shield Insurance'
        ]
    }
];

export const FINTECH_PROFITABLE_SECTORS: InvestmentSector[] = [
    {
        id: 'crypto-trading-mining',
        title: 'Cryptocurrency Trading & Mining',
        category: 'Digital Assets & Compute',
        icon: '⚡',
        heroImage: 'https://images.unsplash.com/photo-1639762681485-074b7f938ba0?auto=format&fit=crop&w=800&q=80',
        expectedRoi: '32.4% - 48.0% APY',
        quarterlyYield: 9.8,
        riskLevel: 'Growth',
        minAllocation: 500,
        description: 'Algorithmic market-making, cross-exchange liquidity arbitrage, and renewable-powered ASIC hash mining operations across verified data centers.',
        keyHighlights: [
            '24/7 AI Arbitrage Bots Across Tier-1 Exchanges',
            'Hydroelectric & Geothermal Powered Mining Hubs',
            'Multi-Sig MPC Cold Custody Storage'
        ]
    },
    {
        id: 'gold-mining',
        title: 'Gold Mining & Physical Bullion',
        category: 'Tangible Commodities',
        icon: '💎',
        heroImage: 'https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&w=800&q=80',
        expectedRoi: '18.5% - 26.2% APY',
        quarterlyYield: 5.6,
        riskLevel: 'Conservative',
        minAllocation: 1000,
        description: 'Direct equity partnerships in high-yield gold extraction veins paired with insured LBMA-accredited physical bullion vault allocations.',
        keyHighlights: [
            'Audited Physical Reserves in Swiss & Zurich Vaults',
            'Hedge Against Inflation & Fiat Devaluation',
            'Quarterly Precious Bullion Dividend Liquidation'
        ]
    },
    {
        id: 'real-estate',
        title: 'Real Estate & Prime Commercial Property',
        category: 'Institutional Property',
        icon: '🏙️',
        heroImage: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80',
        expectedRoi: '16.8% - 24.5% APY',
        quarterlyYield: 4.9,
        riskLevel: 'Conservative',
        minAllocation: 2500,
        description: 'Fractionalized high-density commercial real estate, logistics distribution terminals, and prime metropolitan luxury multi-family developments.',
        keyHighlights: [
            'Consistent Rental Yield Distributions Every 30 Days',
            'Institutional Tenant Base (AAA Rated Leases)',
            'Full Asset Backing with Title Deeds & Insurance'
        ]
    },
    {
        id: 'renewable-energy',
        title: 'Renewable Clean Energy Infrastructure',
        category: 'Green Infrastructure',
        icon: '🌱',
        heroImage: 'https://images.unsplash.com/photo-1466611653911-95081537e5b7?auto=format&fit=crop&w=800&q=80',
        expectedRoi: '21.0% - 29.5% APY',
        quarterlyYield: 6.5,
        riskLevel: 'Balanced',
        minAllocation: 750,
        description: 'Capital deployment across utility-scale hydro, geothermal, biomass, tidal wave, and commercial solar energy generation networks.',
        keyHighlights: [
            'Government-Backed Feed-in Tariffs & Subsidies',
            'ESG Compliant Sustainable Clean Infrastructure',
            'Power Purchase Agreements (PPA) with 15-Year Terms'
        ]
    },
    {
        id: 'oil-gas',
        title: 'Oil & Gas Energy Logistics',
        category: 'Strategic Energy',
        icon: '🛢️',
        heroImage: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80',
        expectedRoi: '28.0% - 38.5% APY',
        quarterlyYield: 8.2,
        riskLevel: 'Moderate',
        minAllocation: 1500,
        description: 'Midstream transcontinental pipeline partnerships, maritime crude transportation logistics, and refined petroleum forward derivative hedges.',
        keyHighlights: [
            'Vital Global Energy Consumption Demand Cushion',
            'Strategic Storage & Hedged Forward Contracts',
            'High-Margin Cash-Flow Arbitrage Cycles'
        ]
    },
    {
        id: 'agriculture',
        title: 'Agriculture & Global Food Security',
        category: 'Agricultural Technology',
        icon: '🌾',
        heroImage: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80',
        expectedRoi: '17.2% - 25.0% APY',
        quarterlyYield: 5.2,
        riskLevel: 'Conservative',
        minAllocation: 500,
        description: 'Next-generation vertical indoor cultivation, automated drip-irrigation farms, and drought-resistant staple crop farming meeting surging global populations.',
        keyHighlights: [
            'Permanent Essential Human Demand Asset Class',
            'High-Tech Soil Conditioning & Sensor Automation',
            'Direct Off-Take Contracts with Supermarket Networks'
        ]
    }
];

// Helper to calculate plan returns
export function calculatePlanReturns(plan: TradingPlan, principal: number) {
    const dailyProfit = principal * plan.dailyRoi;
    const totalProfit = dailyProfit * plan.durationDays;
    const totalGrossReturn = principal + totalProfit;
    const totalRoiPercent = (plan.dailyRoi * plan.durationDays) * 100;
    return {
        dailyProfit,
        totalProfit,
        totalGrossReturn,
        totalRoiPercent
    };
}
