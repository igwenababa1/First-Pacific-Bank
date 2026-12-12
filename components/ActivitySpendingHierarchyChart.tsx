import React, { useState, useMemo, useRef, useEffect } from 'react';
import * as d3 from 'd3';
import { motion, AnimatePresence } from 'motion/react';
import { 
  PieChart as SunburstIcon, 
  LayoutGrid as TreemapIcon, 
  Calendar, 
  TrendingUp, 
  Filter, 
  ArrowUpRight, 
  DollarSign, 
  Sparkles, 
  ChevronRight, 
  Utensils, 
  Plane, 
  ShoppingBag, 
  Zap, 
  Film, 
  HeartPulse, 
  ArrowRightLeft, 
  Briefcase, 
  RefreshCw,
  Info,
  Clock,
  Layers,
  ChevronDown
} from 'lucide-react';
import { Transaction } from '../types';
import { useCurrency } from '../contexts/CurrencyContext';

interface ActivitySpendingHierarchyChartProps {
  transactions: Transaction[];
  onSelectCategory?: (categoryName: string) => void;
  onSelectMerchant?: (merchantName: string) => void;
  activeCategoryFilter?: string;
  className?: string;
}

type ChartType = 'sunburst' | 'treemap';
type TimeWindow = '30d' | '90d' | 'ytd' | 'all';
type HierarchyMode = 'category-merchant' | 'time-category';

interface HierarchyDatum {
  name: string;
  categoryKey?: string;
  value?: number;
  count?: number;
  color?: string;
  icon?: string;
  children?: HierarchyDatum[];
  date?: Date;
}

export const CATEGORY_META: Record<string, { label: string; color: string; icon: string }> = {
  food: { label: 'Food & Dining', color: '#F59E0B', icon: 'utensils' },
  travel: { label: 'Travel & Transit', color: '#3B82F6', icon: 'plane' },
  shopping: { label: 'Shopping & Retail', color: '#EC4899', icon: 'shopping-bag' },
  utilities: { label: 'Utilities & Bills', color: '#06B6D4', icon: 'zap' },
  entertainment: { label: 'Entertainment & Media', color: '#8B5CF6', icon: 'film' },
  healthcare: { label: 'Healthcare & Wellness', color: '#10B981', icon: 'heart-pulse' },
  transfers: { label: 'Transfers & Fees', color: '#6366F1', icon: 'arrow-right-left' },
  general: { label: 'Services & General', color: '#64748B', icon: 'briefcase' },
};

export function resolveCategoryKey(t: Transaction): string {
  const text = `${t.category || ''} ${t.description || ''} ${t.purpose || ''} ${t.recipient?.fullName || ''} ${t.recipient?.nickname || ''}`.toLowerCase();

  if (
    text.includes('netflix') ||
    text.includes('spotify') ||
    text.includes('cinema') ||
    text.includes('movie') ||
    text.includes('gaming') ||
    text.includes('steam') ||
    text.includes('entertainment') ||
    text.includes('concert') ||
    text.includes('hulu') ||
    text.includes('disney')
  ) {
    return 'entertainment';
  }

  if (
    text.includes('electric') ||
    text.includes('water') ||
    text.includes('gas') ||
    text.includes('power') ||
    text.includes('internet') ||
    text.includes('utility') ||
    text.includes('utilities') ||
    text.includes('wifi') ||
    text.includes('phone bill') ||
    text.includes('telecom') ||
    text.includes('verizon') ||
    text.includes('at&t')
  ) {
    return 'utilities';
  }

  if (
    text.includes('food') ||
    text.includes('restaurant') ||
    text.includes('dining') ||
    text.includes('coffee') ||
    text.includes('starbucks') ||
    text.includes('uber eats') ||
    text.includes('doordash') ||
    text.includes('grocery') ||
    text.includes('groceries') ||
    text.includes('cafe') ||
    text.includes('bakery') ||
    text.includes('market') ||
    text.includes('trader joe') ||
    text.includes('whole foods')
  ) {
    return 'food';
  }

  if (
    text.includes('amazon') ||
    text.includes('apple') ||
    text.includes('shopping') ||
    text.includes('store') ||
    text.includes('retail') ||
    text.includes('cloth') ||
    text.includes('electronics') ||
    text.includes('fashion') ||
    text.includes('walmart') ||
    text.includes('target') ||
    text.includes('best buy')
  ) {
    return 'shopping';
  }

  if (
    text.includes('flight') ||
    text.includes('airline') ||
    text.includes('hotel') ||
    text.includes('airbnb') ||
    text.includes('travel') ||
    text.includes('uber') ||
    text.includes('lyft') ||
    text.includes('train') ||
    text.includes('transit') ||
    text.includes('aviation') ||
    text.includes('delta') ||
    text.includes('marriott') ||
    text.includes('hyatt')
  ) {
    return 'travel';
  }

  if (
    text.includes('health') ||
    text.includes('medical') ||
    text.includes('pharmacy') ||
    text.includes('cvs') ||
    text.includes('walgreens') ||
    text.includes('doctor') ||
    text.includes('dental') ||
    text.includes('hospital') ||
    text.includes('clinic') ||
    text.includes('wellness')
  ) {
    return 'healthcare';
  }

  if (
    text.includes('transfer') ||
    text.includes('wire') ||
    text.includes('clearing') ||
    text.includes('fee') ||
    text.includes('swift') ||
    text.includes('remittance') ||
    text.includes('deposit') ||
    t.transferMethod === 'wire'
  ) {
    return 'transfers';
  }

  return 'general';
}

function getMerchantName(t: Transaction): string {
  if (t.recipient?.nickname) return t.recipient.nickname;
  if (t.recipient?.fullName) return t.recipient.fullName;
  if (t.description && t.description.length < 32) return t.description;
  if (t.purpose) return t.purpose;
  return 'Direct Settlement';
}

function getCategoryIcon(iconKey: string) {
  switch (iconKey) {
    case 'utensils': return <Utensils className="w-3.5 h-3.5" />;
    case 'plane': return <Plane className="w-3.5 h-3.5" />;
    case 'shopping-bag': return <ShoppingBag className="w-3.5 h-3.5" />;
    case 'zap': return <Zap className="w-3.5 h-3.5" />;
    case 'film': return <Film className="w-3.5 h-3.5" />;
    case 'heart-pulse': return <HeartPulse className="w-3.5 h-3.5" />;
    case 'arrow-right-left': return <ArrowRightLeft className="w-3.5 h-3.5" />;
    default: return <Briefcase className="w-3.5 h-3.5" />;
  }
}

export const ActivitySpendingHierarchyChart: React.FC<ActivitySpendingHierarchyChartProps> = ({
  transactions,
  onSelectCategory,
  onSelectMerchant,
  activeCategoryFilter,
  className = '',
}) => {
  const { formatCurrency } = useCurrency();
  const [chartType, setChartType] = useState<ChartType>('sunburst');
  const [timeWindow, setTimeWindow] = useState<TimeWindow>('90d');
  const [hierarchyMode, setHierarchyMode] = useState<HierarchyMode>('category-merchant');
  const [hoveredNode, setHoveredNode] = useState<any | null>(null);
  const [selectedNode, setSelectedNode] = useState<any | null>(null);
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({ width: 640, height: 420 });

  // Handle responsive sizing
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width } = entry.contentRect;
        if (width > 0) {
          const clampedWidth = Math.max(300, width);
          const computedHeight = chartType === 'sunburst' 
            ? Math.min(460, Math.max(360, clampedWidth * 0.65))
            : Math.min(420, Math.max(320, clampedWidth * 0.55));
          setDimensions({ width: clampedWidth, height: computedHeight });
        }
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [chartType]);

  // Filter out spending transactions based on Time Window
  const filteredSpendingTransactions = useMemo(() => {
    const now = new Date();
    let cutoffDate: Date | null = null;

    if (timeWindow === '30d') {
      cutoffDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (timeWindow === '90d') {
      cutoffDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    } else if (timeWindow === 'ytd') {
      cutoffDate = new Date(now.getFullYear(), 0, 1);
    }

    return transactions.filter(t => {
      // Keep expenses / debits only
      const isExpense = t.type === 'debit' || (t.type as string) === 'expense' || t.sendAmount > 0;
      if (!isExpense) return false;

      if (!cutoffDate) return true;
      const txDate = t.statusTimestamps?.Submitted 
        ? new Date(t.statusTimestamps.Submitted) 
        : t.estimatedArrival ? new Date(t.estimatedArrival) : new Date();
      
      return txDate >= cutoffDate;
    });
  }, [transactions, timeWindow]);

  // Calculate total spending in window
  const totalSpending = useMemo(() => {
    return filteredSpendingTransactions.reduce((acc, t) => {
      const amount = t.sendAmount + (t.type === 'debit' ? (t.fee || 0) : 0);
      return acc + amount;
    }, 0);
  }, [filteredSpendingTransactions]);

  // Build Hierarchical Data structure for D3 (Category -> Merchant or Time Period -> Category -> Merchant)
  const hierarchyData: HierarchyDatum = useMemo(() => {
    if (hierarchyMode === 'time-category') {
      // Group by Month/Time Period -> Category -> Merchant
      const periodMap = new Map<string, Map<string, Map<string, { value: number; count: number }>>>();

      filteredSpendingTransactions.forEach(t => {
        const txDate = t.statusTimestamps?.Submitted ? new Date(t.statusTimestamps.Submitted) : new Date();
        const monthKey = txDate.toLocaleString('en-US', { month: 'short', year: '2-digit' });
        const catKey = resolveCategoryKey(t);
        const merchant = getMerchantName(t);
        const amount = t.sendAmount + (t.type === 'debit' ? (t.fee || 0) : 0);

        if (!periodMap.has(monthKey)) {
          periodMap.set(monthKey, new Map());
        }
        const catGroup = periodMap.get(monthKey)!;
        if (!catGroup.has(catKey)) {
          catGroup.set(catKey, new Map());
        }
        const merchGroup = catGroup.get(catKey)!;
        const current = merchGroup.get(merchant) || { value: 0, count: 0 };
        merchGroup.set(merchant, {
          value: current.value + amount,
          count: current.count + 1
        });
      });

      const periodChildren: HierarchyDatum[] = [];
      const periodPalette = ['#38BDF8', '#818CF8', '#A78BFA', '#F472B6', '#FB923C', '#34D399'];
      let pIdx = 0;

      periodMap.forEach((cats, periodName) => {
        const catChildren: HierarchyDatum[] = [];
        cats.forEach((merchants, catKey) => {
          const merchChildren: HierarchyDatum[] = [];
          merchants.forEach((stats, merchantName) => {
            merchChildren.push({
              name: merchantName,
              categoryKey: catKey,
              value: Math.round(stats.value * 100) / 100,
              count: stats.count,
              color: d3.color(CATEGORY_META[catKey]?.color || '#94A3B8')?.brighter(0.3)?.formatHex()
            });
          });
          catChildren.push({
            name: CATEGORY_META[catKey]?.label || catKey,
            categoryKey: catKey,
            color: CATEGORY_META[catKey]?.color || '#94A3B8',
            icon: CATEGORY_META[catKey]?.icon,
            children: merchChildren
          });
        });

        periodChildren.push({
          name: periodName,
          color: periodPalette[pIdx % periodPalette.length],
          children: catChildren
        });
        pIdx++;
      });

      return {
        name: 'Total Spending',
        children: periodChildren
      };
    }

    // Default 'category-merchant' hierarchy
    const catMap = new Map<string, Map<string, { value: number; count: number }>>();

    filteredSpendingTransactions.forEach(t => {
      const catKey = resolveCategoryKey(t);
      const merchant = getMerchantName(t);
      const amount = t.sendAmount + (t.type === 'debit' ? (t.fee || 0) : 0);

      if (!catMap.has(catKey)) {
        catMap.set(catKey, new Map());
      }
      const merchMap = catMap.get(catKey)!;
      const current = merchMap.get(merchant) || { value: 0, count: 0 };
      merchMap.set(merchant, {
        value: current.value + amount,
        count: current.count + 1
      });
    });

    const categoryChildren: HierarchyDatum[] = [];
    catMap.forEach((merchants, catKey) => {
      const merchChildren: HierarchyDatum[] = [];
      merchants.forEach((stats, merchantName) => {
        merchChildren.push({
          name: merchantName,
          categoryKey: catKey,
          value: Math.round(stats.value * 100) / 100,
          count: stats.count,
          color: d3.color(CATEGORY_META[catKey]?.color || '#94A3B8')?.brighter(0.4)?.formatHex()
        });
      });

      // Sort merchants descending
      merchChildren.sort((a, b) => (b.value || 0) - (a.value || 0));

      categoryChildren.push({
        name: CATEGORY_META[catKey]?.label || catKey,
        categoryKey: catKey,
        color: CATEGORY_META[catKey]?.color || '#94A3B8',
        icon: CATEGORY_META[catKey]?.icon,
        children: merchChildren
      });
    });

    // Sort categories descending by combined value
    categoryChildren.sort((a, b) => {
      const sumA = a.children?.reduce((sum, c) => sum + (c.value || 0), 0) || 0;
      const sumB = b.children?.reduce((sum, c) => sum + (c.value || 0), 0) || 0;
      return sumB - sumA;
    });

    return {
      name: 'Total Spending',
      children: categoryChildren
    };
  }, [filteredSpendingTransactions, hierarchyMode]);

  // Ranked Top Expense Categories for summary ranking cards
  const topExpenseCategories = useMemo(() => {
    if (!hierarchyData.children) return [];

    return hierarchyData.children
      .map(node => {
        const val = node.value || (node.children?.reduce((acc, c) => acc + (c.value || (c.children?.reduce((s, cc) => s + (cc.value || 0), 0) || 0)), 0)) || 0;
        const count = node.count || (node.children?.reduce((acc, c) => acc + (c.count || (c.children?.reduce((s, cc) => s + (cc.count || 0), 0) || 0)), 0)) || 0;
        const percentage = totalSpending > 0 ? (val / totalSpending) * 100 : 0;
        return {
          name: node.name,
          categoryKey: node.categoryKey,
          value: val,
          count,
          percentage,
          color: node.color || '#3B82F6',
          icon: node.icon || 'briefcase'
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [hierarchyData, totalSpending]);

  // Render D3 Sunburst or Treemap when dimensions, data, or chartType change
  useEffect(() => {
    if (!svgRef.current || !hierarchyData || !dimensions.width || !dimensions.height) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const { width, height } = dimensions;

    // Create Root Hierarchy
    const root = d3.hierarchy<HierarchyDatum>(hierarchyData)
      .sum(d => d.value || 0)
      .sort((a, b) => (b.value || 0) - (a.value || 0));

    // Helper to extract category name from any hierarchy node (shared by Sunburst & Treemap)
    const getCategoryNameFromNode = (d: any): string | null => {
      let curr = d;
      while (curr && curr.depth > 0) {
        if (curr.data.categoryKey) {
          return CATEGORY_META[curr.data.categoryKey]?.label || curr.data.name;
        }
        curr = curr.parent;
      }
      return d.depth === 1 ? d.data.name : (d.parent?.data?.name || null);
    };

    const isNodeMatchingActiveFilter = (d: any): boolean => {
      if (!activeCategoryFilter || activeCategoryFilter === 'All') return false;
      const nodeCat = getCategoryNameFromNode(d);
      if (!nodeCat) return false;
      const normFilter = activeCategoryFilter.toLowerCase();
      const normCat = nodeCat.toLowerCase();
      if (normCat === normFilter || normFilter.includes(normCat) || normCat.includes(normFilter)) return true;

      // Cross-match standard category tokens (e.g. 'Food & Dining' with 'Food & Drink')
      const tokens = ['food', 'dining', 'drink', 'travel', 'transit', 'shop', 'retail', 'util', 'bill', 'entertainment', 'media', 'film', 'health', 'wellness', 'transfer', 'fee'];
      for (const token of tokens) {
        if (normFilter.includes(token) && normCat.includes(token)) return true;
      }
      return false;
    };

    if (chartType === 'sunburst') {
      // ==================== SUNBURST CHART ====================
      const radius = Math.min(width, height) / 2 - 12;
      const g = svg.append('g')
        .attr('transform', `translate(${width / 2}, ${height / 2})`);

      const partition = d3.partition<HierarchyDatum>()
        .size([2 * Math.PI, radius]);

      const partitionedRoot = partition(root);

      const arc = d3.arc<d3.HierarchyRectangularNode<HierarchyDatum>>()
        .startAngle(d => d.x0)
        .endAngle(d => d.x1)
        .padAngle(d => Math.min((d.x1 - d.x0) / 2, 0.015))
        .padRadius(radius / 2)
        .innerRadius(d => d.y0 + (d.depth === 0 ? 0 : 6))
        .outerRadius(d => Math.max(d.y0, d.y1 - 2))
        .cornerRadius(4);

      // Defs for glowing drop shadows
      const defs = svg.append('defs');
      const filter = defs.append('filter')
        .attr('id', 'sunburst-glow')
        .attr('x', '-20%')
        .attr('y', '-20%')
        .attr('width', '140%')
        .attr('height', '140%');
      filter.append('feGaussianBlur')
        .attr('stdDeviation', '4')
        .attr('result', 'blur');
      filter.append('feComposite')
        .attr('in', 'SourceGraphic')
        .attr('in2', 'blur')
        .attr('operator', 'over');

      // Draw Arcs (descendants except depth 0 root, which is center hole)
      const arcsData = partitionedRoot.descendants().filter(d => d.depth > 0);

      const path = g.append('g')
        .selectAll('path')
        .data(arcsData)
        .join('path')
        .attr('fill', d => {
          if (d.data.color) return d.data.color;
          let ancestor: any = d;
          while (ancestor.depth > 1) ancestor = ancestor.parent;
          return ancestor.data.color || '#3B82F6';
        })
        .attr('fill-opacity', d => {
          if (activeCategoryFilter && activeCategoryFilter !== 'All') {
            return isNodeMatchingActiveFilter(d) ? 1.0 : 0.22;
          }
          return d.depth === 1 ? 0.92 : 0.72;
        })
        .attr('stroke', d => {
          if (activeCategoryFilter && activeCategoryFilter !== 'All' && isNodeMatchingActiveFilter(d)) {
            return '#FFFFFF';
          }
          return '#0F172A';
        })
        .attr('stroke-width', d => {
          if (activeCategoryFilter && activeCategoryFilter !== 'All' && isNodeMatchingActiveFilter(d)) {
            return '2.5';
          }
          return '1.5';
        })
        .attr('stroke-linejoin', 'round')
        .attr('cursor', 'pointer')
        .attr('d', arc as any)
        .on('mouseenter', (event, d) => {
          setHoveredNode(d);
          // Highlight ancestors
          const sequence = d.ancestors();
          path.attr('fill-opacity', node => sequence.includes(node) ? 1.0 : 0.22)
            .attr('stroke', node => sequence.includes(node) ? '#FFFFFF' : '#0F172A')
            .attr('stroke-width', node => sequence.includes(node) ? '2.5' : '1');
        })
        .on('mouseleave', () => {
          setHoveredNode(null);
          path.attr('fill-opacity', d => {
            if (activeCategoryFilter && activeCategoryFilter !== 'All') {
              return isNodeMatchingActiveFilter(d) ? 1.0 : 0.22;
            }
            return d.depth === 1 ? 0.92 : 0.72;
          })
            .attr('stroke', d => {
              if (activeCategoryFilter && activeCategoryFilter !== 'All' && isNodeMatchingActiveFilter(d)) {
                return '#FFFFFF';
              }
              return '#0F172A';
            })
            .attr('stroke-width', d => {
              if (activeCategoryFilter && activeCategoryFilter !== 'All' && isNodeMatchingActiveFilter(d)) {
                return '2.5';
              }
              return '1.5';
            });
        })
        .on('click', (event, d) => {
          event.stopPropagation();
          setSelectedNode(d);
          const catName = getCategoryNameFromNode(d);
          if (catName && onSelectCategory) {
            onSelectCategory(catName);
          }
          if ((!d.children || d.children.length === 0) && onSelectMerchant && d.data.name) {
            onSelectMerchant(d.data.name);
          }
        });

      // Arc Labels (only on arcs that are wide enough)
      g.append('g')
        .attr('pointer-events', 'none')
        .attr('text-anchor', 'middle')
        .selectAll('text')
        .data(arcsData.filter(d => (d.x1 - d.x0) > 0.25 && d.depth <= 2))
        .join('text')
        .attr('transform', d => {
          const x = (d.x0 + d.x1) / 2 * 180 / Math.PI;
          const y = (d.y0 + d.y1) / 2;
          return `rotate(${x - 90}) translate(${y},0) rotate(${x < 180 ? 0 : 180})`;
        })
        .attr('dy', '0.35em')
        .attr('fill', '#FFFFFF')
        .attr('font-size', d => d.depth === 1 ? '11px' : '9.5px')
        .attr('font-family', 'monospace')
        .attr('font-weight', d => d.depth === 1 ? '700' : '600')
        .attr('letter-spacing', '0.02em')
        .text(d => {
          const label = d.data.name;
          const maxChars = d.depth === 1 ? 14 : 10;
          return label.length > maxChars ? `${label.slice(0, maxChars)}…` : label;
        });

      // Center Circle Hub (Interactive Hole)
      const centerRadius = (partitionedRoot as any).y1 || 55;
      const isFilteredActive = Boolean(activeCategoryFilter && activeCategoryFilter !== 'All');

      const centerGroup = g.append('g')
        .attr('cursor', 'pointer')
        .on('click', (e) => {
          e.stopPropagation();
          setSelectedNode(null);
          if (onSelectCategory) onSelectCategory('All');
        });

      centerGroup.append('circle')
        .attr('r', centerRadius - 4)
        .attr('fill', isFilteredActive ? '#1E1B4B' : '#020617')
        .attr('stroke', isFilteredActive ? '#F59E0B' : '#334155')
        .attr('stroke-width', isFilteredActive ? '3' : '2')
        .attr('class', 'transition-all duration-300 hover:stroke-emerald-400');

      centerGroup.append('text')
        .attr('text-anchor', 'middle')
        .attr('dy', '-0.6em')
        .attr('fill', isFilteredActive ? '#FCD34D' : '#94A3B8')
        .attr('font-size', '8.5px')
        .attr('font-family', 'monospace')
        .attr('font-weight', '800')
        .attr('letter-spacing', '0.08em')
        .text(isFilteredActive ? 'FILTERED BY' : 'EXPENSE HUB');

      centerGroup.append('text')
        .attr('text-anchor', 'middle')
        .attr('dy', '0.85em')
        .attr('fill', '#FFFFFF')
        .attr('font-size', isFilteredActive ? '11px' : '13px')
        .attr('font-family', 'monospace')
        .attr('font-weight', '900')
        .text(isFilteredActive ? `${(activeCategoryFilter || '').slice(0, 12)}` : formatCurrency(totalSpending));

      centerGroup.append('text')
        .attr('text-anchor', 'middle')
        .attr('dy', '2.35em')
        .attr('fill', isFilteredActive ? '#F59E0B' : '#10B981')
        .attr('font-size', '8px')
        .attr('font-family', 'monospace')
        .attr('font-weight', '700')
        .text(isFilteredActive ? '✕ CLICK RESET' : `${filteredSpendingTransactions.length} TXS`);

    } else {
      // ==================== TREEMAP CHART ====================
      const treemapLayout = d3.treemap<HierarchyDatum>()
        .size([width, height])
        .paddingOuter(4)
        .paddingTop(22)
        .paddingInner(3)
        .round(true)
        .tile(d3.treemapSquarify.ratio(1.2));

      const treemapRoot = treemapLayout(root);

      // Category Headers & Groups
      const parents = svg.append('g')
        .selectAll('g')
        .data(treemapRoot.descendants().filter(d => d.depth === 1))
        .join('g')
        .attr('class', 'category-group');

      parents.append('rect')
        .attr('x', d => d.x0)
        .attr('y', d => d.y0)
        .attr('width', d => Math.max(0, d.x1 - d.x0))
        .attr('height', d => Math.max(0, d.y1 - d.y0))
        .attr('fill', '#0B132B')
        .attr('stroke', d => d.data.color || '#334155')
        .attr('stroke-width', '1.5')
        .attr('rx', 6);

      // Header Labels for Depth 1
      parents.append('text')
        .attr('x', d => d.x0 + 8)
        .attr('y', d => d.y0 + 15)
        .attr('fill', d => d.data.color || '#FFFFFF')
        .attr('font-size', '11px')
        .attr('font-family', 'monospace')
        .attr('font-weight', '800')
        .attr('letter-spacing', '0.04em')
        .text(d => {
          const w = d.x1 - d.x0;
          if (w < 60) return '';
          const percent = totalSpending > 0 ? ((d.value || 0) / totalSpending * 100).toFixed(0) : '0';
          const name = d.data.name;
          return `${name} (${percent}%)`;
        });

      // Leaves (Depth >= 2 or Depth 1 with no children)
      const leaves = treemapRoot.leaves();

      const leafGroup = svg.append('g')
        .selectAll('g')
        .data(leaves)
        .join('g')
        .attr('transform', d => `translate(${d.x0},${d.y0})`)
        .attr('cursor', 'pointer')
        .on('mouseenter', (event, d) => setHoveredNode(d))
        .on('mouseleave', () => setHoveredNode(null))
        .on('click', (event, d) => {
          event.stopPropagation();
          setSelectedNode(d);
          const catName = getCategoryNameFromNode(d);
          if (catName && onSelectCategory) {
            onSelectCategory(catName);
          }
          if (onSelectMerchant && d.data.name) {
            onSelectMerchant(d.data.name);
          }
        });

      leafGroup.append('rect')
        .attr('width', d => Math.max(0, d.x1 - d.x0))
        .attr('height', d => Math.max(0, d.y1 - d.y0))
        .attr('fill', d => {
          if (d.data.color) return d.data.color;
          let ancestor: any = d;
          while (ancestor.depth > 1) ancestor = ancestor.parent;
          return ancestor.data.color || '#3B82F6';
        })
        .attr('fill-opacity', d => {
          if (activeCategoryFilter && activeCategoryFilter !== 'All') {
            return isNodeMatchingActiveFilter(d) ? 1.0 : 0.25;
          }
          return 0.85;
        })
        .attr('stroke', d => {
          if (activeCategoryFilter && activeCategoryFilter !== 'All' && isNodeMatchingActiveFilter(d)) {
            return '#FFFFFF';
          }
          return '#0F172A';
        })
        .attr('stroke-width', d => {
          if (activeCategoryFilter && activeCategoryFilter !== 'All' && isNodeMatchingActiveFilter(d)) {
            return '2.5';
          }
          return '1';
        })
        .attr('rx', 4)
        .attr('class', 'transition-all duration-200 hover:fill-opacity-100 hover:stroke-white');

      // Leaf Labels
      leafGroup.append('text')
        .attr('x', 6)
        .attr('y', 14)
        .attr('fill', '#FFFFFF')
        .attr('font-size', '10px')
        .attr('font-family', 'monospace')
        .attr('font-weight', '700')
        .text(d => {
          const w = d.x1 - d.x0;
          const h = d.y1 - d.y0;
          if (w < 48 || h < 24) return '';
          return d.data.name.length > 12 ? `${d.data.name.slice(0, 11)}…` : d.data.name;
        });

      leafGroup.append('text')
        .attr('x', 6)
        .attr('y', 27)
        .attr('fill', '#E2E8F0')
        .attr('font-size', '9px')
        .attr('font-family', 'monospace')
        .attr('font-weight', '500')
        .text(d => {
          const w = d.x1 - d.x0;
          const h = d.y1 - d.y0;
          if (w < 55 || h < 38) return '';
          return formatCurrency(d.value || 0);
        });
    }
  }, [hierarchyData, chartType, dimensions, totalSpending, formatCurrency, onSelectCategory, onSelectMerchant, activeCategoryFilter]);

  // Readout details for hovered or selected node
  const activeDetailNode = hoveredNode || selectedNode;
  const activeDetail = useMemo(() => {
    if (!activeDetailNode) return null;
    const val = activeDetailNode.value || 0;
    const pct = totalSpending > 0 ? ((val / totalSpending) * 100).toFixed(1) : '0';
    const count = activeDetailNode.data.count || 
      (activeDetailNode.children?.reduce((acc: number, c: any) => acc + (c.data.count || 1), 0)) || 1;
    const avg = count > 0 ? val / count : val;

    // Breadcrumbs
    const pathNames = activeDetailNode.ancestors().reverse().map((a: any) => a.data.name);

    return {
      name: activeDetailNode.data.name,
      categoryKey: activeDetailNode.data.categoryKey,
      color: activeDetailNode.data.color,
      value: val,
      percentage: pct,
      count,
      avg,
      path: pathNames.join(' → '),
      depth: activeDetailNode.depth
    };
  }, [activeDetailNode, totalSpending]);

  const handleFilterLedger = (categoryOrName: string) => {
    if (onSelectCategory) {
      onSelectCategory(categoryOrName);
    }
  };

  return (
    <div className={`rounded-[2.5rem] bg-gradient-to-b from-slate-900 via-slate-950 to-[#030712] border border-slate-800/80 shadow-2xl p-6 sm:p-8 text-white relative overflow-hidden ${className}`}>
      {/* Background Ambient FX */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-80 h-80 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(#ffffff05_1px,transparent_1px)] [background-size:20px_20px] pointer-events-none opacity-40" />

      {/* HEADER CONTROLS */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-2 h-2 rounded-full bg-primary animate-ping" />
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-primary bg-primary/10 px-2.5 py-0.5 rounded-full border border-primary/20 flex items-center gap-1.5">
              <Sparkles className="w-3 h-3" />
              Hierarchical Spending Intelligence
            </span>
            <span className="text-[10px] font-mono text-slate-400 hidden sm:inline-flex items-center gap-1">
              • Temporal Classification
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <span>Spending Sunburst & Expense Treemap</span>
            {activeCategoryFilter && activeCategoryFilter !== 'All' && (
              <span className="text-xs font-mono font-bold text-amber-400 bg-amber-950/80 px-2 py-0.5 rounded-lg border border-amber-500/30">
                Filtered: {activeCategoryFilter}
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Categorizes user spending across time to quickly identify your top expense categories and merchant outflows.
          </p>
        </div>

        {/* CONTROLS TOOLBAR */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Chart Type Toggle: Sunburst vs Treemap */}
          <div className="flex items-center p-1 bg-slate-950 border border-slate-800 rounded-2xl shadow-inner">
            <button
              onClick={() => setChartType('sunburst')}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all flex items-center gap-1.5 ${
                chartType === 'sunburst'
                  ? 'bg-primary text-slate-950 font-black shadow-md shadow-primary/20'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="View Multi-ring Radial Sunburst Chart"
            >
              <SunburstIcon className="w-3.5 h-3.5" />
              <span>Sunburst</span>
            </button>
            <button
              onClick={() => setChartType('treemap')}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all flex items-center gap-1.5 ${
                chartType === 'treemap'
                  ? 'bg-primary text-slate-950 font-black shadow-md shadow-primary/20'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="View Squarified Hierarchical Treemap"
            >
              <TreemapIcon className="w-3.5 h-3.5" />
              <span>Treemap</span>
            </button>
          </div>

          {/* Time Window Switcher */}
          <div className="flex items-center p-1 bg-slate-950 border border-slate-800 rounded-2xl">
            {(['30d', '90d', 'ytd', 'all'] as TimeWindow[]).map(win => (
              <button
                key={win}
                onClick={() => setTimeWindow(win)}
                className={`px-2.5 py-1 text-[11px] font-mono rounded-xl transition-all uppercase font-bold ${
                  timeWindow === win
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {win === '30d' ? '30D' : win === '90d' ? '90D' : win === 'ytd' ? 'YTD' : 'ALL'}
              </button>
            ))}
          </div>

          {/* Hierarchy Grouping Mode */}
          <button
            onClick={() => setHierarchyMode(m => m === 'category-merchant' ? 'time-category' : 'category-merchant')}
            className="px-3 py-1.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 text-xs font-mono font-bold flex items-center gap-1.5 transition-all"
            title="Toggle between Category → Merchant and Time Period → Category"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">
              {hierarchyMode === 'category-merchant' ? 'By Category' : 'By Timeline'}
            </span>
          </button>

          {/* Minimize / Expand Toggle */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 rounded-2xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition-all"
            title={isExpanded ? 'Collapse Chart' : 'Expand Chart'}
          >
            <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {/* COLLAPSIBLE BODY */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="relative z-10 pt-6 space-y-6"
          >
            {/* TOP METRICS & QUICK SUMMARY STRIP */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80 shadow-sm">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Total Spent ({timeWindow.toUpperCase()})</span>
                <p className="text-lg font-mono font-black text-white mt-0.5">
                  {formatCurrency(totalSpending)}
                </p>
                <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1 mt-1 font-bold">
                  <TrendingUp className="w-3 h-3" />
                  {filteredSpendingTransactions.length} Settlements
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80 shadow-sm">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Top Category</span>
                <p className="text-lg font-mono font-black text-amber-400 mt-0.5 truncate">
                  {topExpenseCategories[0]?.name || 'None'}
                </p>
                <span className="text-[10px] font-mono text-slate-400 mt-1 block">
                  {topExpenseCategories[0] ? `${topExpenseCategories[0].percentage.toFixed(1)}% of spending` : 'No data'}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80 shadow-sm">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Avg Ticket Outflow</span>
                <p className="text-lg font-mono font-black text-white mt-0.5">
                  {formatCurrency(filteredSpendingTransactions.length > 0 ? totalSpending / filteredSpendingTransactions.length : 0)}
                </p>
                <span className="text-[10px] font-mono text-slate-400 mt-1 block">
                  Across {topExpenseCategories.length} Categories
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80 shadow-sm">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Active Lens</span>
                <p className="text-lg font-mono font-black text-cyan-400 mt-0.5 capitalize truncate">
                  {chartType} Chart
                </p>
                <span className="text-[10px] font-mono text-slate-400 mt-1 block">
                  Click arcs to filter
                </span>
              </div>
            </div>

            {/* DUAL-COLUMN LAYOUT: D3 CHART ON LEFT, TOP EXPENSE RANKING ON RIGHT */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* D3 Sunburst / Treemap Canvas */}
              <div 
                ref={containerRef}
                className="lg:col-span-7 bg-[#020617]/90 rounded-3xl border border-slate-800 p-4 relative flex flex-col items-center justify-center min-h-[360px] overflow-hidden"
              >
                {/* Visualizer Header Legend / Instructions */}
                <div className="w-full flex items-center justify-between text-[10px] font-mono text-slate-400 pb-2 mb-1 border-b border-slate-800/80">
                  <span className="flex items-center gap-1.5">
                    <Info className="w-3 h-3 text-cyan-400" />
                    {chartType === 'sunburst'
                      ? 'Inner Ring: Categories • Outer Ring: Merchants'
                      : 'Box Area: Spending Outflow Share'}
                  </span>
                  <span className="text-emerald-400 font-bold">
                    Interactive Drill-Down
                  </span>
                </div>

                {filteredSpendingTransactions.length === 0 ? (
                  <div className="py-20 text-center text-slate-500 font-mono text-xs">
                    No expense settlements recorded in this time horizon.
                  </div>
                ) : (
                  <svg 
                    ref={svgRef} 
                    width={dimensions.width} 
                    height={dimensions.height}
                    className="overflow-visible select-none"
                  />
                )}

                {/* Floating Node Details Readout */}
                {activeDetail && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-3 w-full bg-slate-950/90 border border-slate-800 p-3 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs font-mono"
                  >
                    <div className="flex items-center gap-2.5">
                      <span 
                        className="w-3 h-3 rounded-full shrink-0 shadow-sm"
                        style={{ backgroundColor: activeDetail.color || '#3B82F6' }}
                      />
                      <div>
                        <span className="text-white font-bold block">
                          {activeDetail.name}
                        </span>
                        <span className="text-[10px] text-slate-400 truncate max-w-[280px] block">
                          {activeDetail.path}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <span className="text-white font-mono font-bold block">
                          {formatCurrency(activeDetail.value)}
                        </span>
                        <span className="text-[10px] text-emerald-400 font-bold block">
                          {activeDetail.percentage}% ({activeDetail.count} txs)
                        </span>
                      </div>

                      <button
                        onClick={() => handleFilterLedger(activeDetail.name)}
                        className="px-2.5 py-1.5 bg-primary hover:bg-primary/90 text-slate-950 rounded-xl font-bold text-[10px] flex items-center gap-1 shadow-sm transition-all"
                        title="Filter ledger to this category"
                      >
                        <Filter className="w-3 h-3" />
                        <span>Filter Ledger</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* TOP EXPENSE CATEGORIES RANKING CARD */}
              <div className="lg:col-span-5 space-y-4">
                <div className="p-5 rounded-3xl bg-[#020617]/90 border border-slate-800 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
                    <h3 className="text-sm font-black font-mono uppercase tracking-wider text-white flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-emerald-400" />
                      Top Expense Categories
                    </h3>
                    <span className="text-[10px] font-mono text-slate-400">
                      Ranked by Total Outflow
                    </span>
                  </div>

                  <div className="space-y-3">
                    {topExpenseCategories.map((cat, idx) => {
                      const isSelected = activeCategoryFilter === cat.name;
                      return (
                        <div
                          key={cat.name}
                          onClick={() => handleFilterLedger(cat.name)}
                          className={`group p-3 rounded-2xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-primary/10 border-primary shadow-lg shadow-primary/10'
                              : 'bg-slate-950/60 hover:bg-slate-900 border-slate-800/80 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2.5">
                              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-black ${
                                idx === 0 ? 'bg-amber-400 text-slate-950' :
                                idx === 1 ? 'bg-slate-300 text-slate-950' :
                                idx === 2 ? 'bg-amber-700 text-white' :
                                'bg-slate-800 text-slate-400'
                              }`}>
                                #{idx + 1}
                              </span>
                              <span 
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: cat.color }}
                              />
                              <span className="text-xs font-mono font-bold text-white group-hover:text-primary transition-colors">
                                {cat.name}
                              </span>
                            </div>

                            <div className="text-right">
                              <span className="text-xs font-mono font-black text-white block">
                                {formatCurrency(cat.value)}
                              </span>
                              <span className="text-[10px] font-mono text-slate-400">
                                {cat.percentage.toFixed(1)}% of total
                              </span>
                            </div>
                          </div>

                          {/* Progress bar */}
                          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{ 
                                width: `${Math.min(100, Math.max(3, cat.percentage))}%`,
                                backgroundColor: cat.color 
                              }}
                            />
                          </div>

                          <div className="flex items-center justify-between text-[9px] font-mono text-slate-500 mt-1.5">
                            <span>{cat.count} recorded settlements</span>
                            <span className="text-slate-400 flex items-center gap-0.5 group-hover:text-primary transition-colors">
                              Filter records <ArrowUpRight className="w-2.5 h-2.5" />
                            </span>
                          </div>
                        </div>
                      );
                    })}

                    {topExpenseCategories.length === 0 && (
                      <p className="text-xs font-mono text-slate-500 py-6 text-center">
                        No category data found for this period.
                      </p>
                    )}
                  </div>

                  {activeCategoryFilter && activeCategoryFilter !== 'All' && (
                    <button
                      onClick={() => handleFilterLedger('All')}
                      className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-mono font-bold transition-all border border-slate-700 flex items-center justify-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Reset Category Filter (Show All)</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
