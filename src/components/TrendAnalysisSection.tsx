import React, { useState, useMemo } from 'react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend 
} from 'recharts';
import { 
  TrendingUp, 
  BarChart3, 
  Activity, 
  Package, 
  Calendar, 
  ArrowUpRight, 
  ArrowDownRight, 
  Sparkles, 
  Filter, 
  Download, 
  AlertTriangle, 
  CheckCircle2, 
  Layers, 
  Eye, 
  EyeOff, 
  Info, 
  Coins, 
  Boxes,
  ShoppingCart,
  ChevronRight,
  RotateCcw,
  Check
} from 'lucide-react';
import { InventoryItem, StockMovement, ItemCategory } from '../types';
import { CATEGORY_LABELS } from '../data/mockData';

export interface TrendAnalysisSectionProps {
  items?: InventoryItem[];
  movements?: StockMovement[];
  schoolYear?: string;
  onNavigateToInventory?: () => void;
  onNavigateToOrders?: () => void;
  onResetTrend?: () => void;
}

// Preset color palette for the top moved goods
const ITEM_COLORS = [
  { stroke: '#4f46e5', fill: '#6366f1', light: 'bg-indigo-50 text-indigo-700 border-indigo-200' }, // Indigo
  { stroke: '#059669', fill: '#10b981', light: 'bg-emerald-50 text-emerald-700 border-emerald-200' }, // Emerald
  { stroke: '#d97706', fill: '#f59e0b', light: 'bg-amber-50 text-amber-700 border-amber-200' }, // Amber
  { stroke: '#0284c7', fill: '#38bdf8', light: 'bg-sky-50 text-sky-700 border-sky-200' }, // Sky
  { stroke: '#9333ea', fill: '#a855f7', light: 'bg-purple-50 text-purple-700 border-purple-200' }, // Purple
  { stroke: '#e11d48', fill: '#f43f5e', light: 'bg-rose-50 text-rose-700 border-rose-200' }, // Rose
];

// Baseline historical monthly consumption - Inizializzato a ZERO per il nuovo anno scolastico
// Tutti i consumi partiranno da 0 e si popoleranno dinamicamente con le registrazioni di scarico merce.
interface MonthlyBaselineItem {
  code: string;
  name: string;
  category: ItemCategory;
  unit: string;
  unitCost: number;
  monthlyQuantities: Record<string, number>; // monthKey -> quantity discharged (inizializzato a 0)
}

const HISTORICAL_ITEM_BASELINES: MonthlyBaselineItem[] = [
  {
    code: 'CAN-001',
    name: 'Risme Carta A4 Navigator Universal 80g (Box 5 risme)',
    category: 'cancelleria',
    unit: 'scatole',
    unitCost: 24.50,
    monthlyQuantities: {}
  },
  {
    code: 'IGI-002',
    name: 'Detergente Disinfettante Pavimenti Presidio Medico Chirurgico 5L',
    category: 'igiene_sanificazione',
    unit: 'flaconi',
    unitCost: 14.50,
    monthlyQuantities: {}
  },
  {
    code: 'INF-003',
    name: 'Toner Originale HP LaserJet Pro M404n (Nero CF258A)',
    category: 'informatica_digitale',
    unit: 'pz',
    unitCost: 85.00,
    monthlyQuantities: {}
  },
  {
    code: 'IGI-001',
    name: 'Bobine Carta Mani Asciugatutto 2 Veli (Conf. 6 rotoli)',
    category: 'igiene_sanificazione',
    unit: 'confezioni',
    unitCost: 18.00,
    monthlyQuantities: {}
  },
  {
    code: 'CAN-002',
    name: 'Marcatori per Lavagna Bianca a Secco Inchiostro Liquido (Set 12)',
    category: 'cancelleria',
    unit: 'confezioni',
    unitCost: 12.50,
    monthlyQuantities: {}
  },
  {
    code: 'MED-001',
    name: 'Kit Reintegro Valigetta Pronto Soccorso D.Lgs 81/08',
    category: 'pronto_soccorso',
    unit: 'kit',
    unitCost: 65.00,
    monthlyQuantities: {}
  }
];

const MONTH_LABELS_MAP: Record<string, { short: string; full: string }> = {
  '2026-05': { short: 'Mag 26', full: 'Maggio 2026' },
  '2026-06': { short: 'Giu 26', full: 'Giugno 2026' },
  '2026-07': { short: 'Lug 26', full: 'Luglio 2026' },
  '2026-08': { short: 'Ago 26', full: 'Agosto 2026' },
  '2026-09': { short: 'Set 26', full: 'Settembre 2026' },
  '2026-10': { short: 'Ott 26', full: 'Ottobre 2026' },
  '2026-11': { short: 'Nov 26', full: 'Novembre 2026' },
  '2026-12': { short: 'Dic 26', full: 'Dicembre 2026' },
  '2027-01': { short: 'Gen 27', full: 'Gennaio 2027' },
  '2027-02': { short: 'Feb 27', full: 'Febbraio 2027' },
  '2027-03': { short: 'Mar 27', full: 'Marzo 2027' },
  '2027-04': { short: 'Apr 27', full: 'Aprile 2027' },
  '2027-05': { short: 'Mag 27', full: 'Maggio 2027' },
  '2027-06': { short: 'Giu 27', full: 'Giugno 2027' },
};

export const TrendAnalysisSection: React.FC<TrendAnalysisSectionProps> = ({
  items = [],
  movements = [],
  schoolYear = '2026/27',
  onNavigateToInventory,
  onNavigateToOrders,
  onResetTrend
}) => {
  // View states
  const [chartType, setChartType] = useState<'area' | 'bar' | 'line'>('area');
  const [metric, setMetric] = useState<'quantity' | 'value'>('quantity');
  const [timeframe, setTimeframe] = useState<'school_year' | 'last_6_months' | 'recent_quarter'>('school_year');
  const [visibleItems, setVisibleItems] = useState<Record<string, boolean>>({});
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null);
  const [resetFeedback, setResetFeedback] = useState<boolean>(false);

  // Timeframe months definition
  const monthsInScope = useMemo(() => {
    if (timeframe === 'recent_quarter') {
      return ['2026-08', '2026-09', '2026-10'];
    }
    if (timeframe === 'last_6_months') {
      return ['2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10'];
    }
    // Full school year
    return [
      '2026-09', '2026-10', '2026-11', '2026-12',
      '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06'
    ];
  }, [timeframe]);

  // Aggregate live movements of type 'scarico' by (itemCode or itemId) and monthKey
  const liveDischargesByItemAndMonth = useMemo(() => {
    const acc: Record<string, Record<string, number>> = {}; // itemKey -> { monthKey: qty }

    movements.forEach(m => {
      if (m.type === 'scarico') {
        const itemKey = m.itemCode || m.itemId;
        const monthKey = m.date.substring(0, 7);
        if (!acc[itemKey]) {
          acc[itemKey] = {};
        }
        acc[itemKey][monthKey] = (acc[itemKey][monthKey] || 0) + (m.quantity || 0);
      }
    });

    return acc;
  }, [movements]);

  // Build unified list of top goods combining catalog items and baselines
  const analyzedGoods = useMemo(() => {
    return HISTORICAL_ITEM_BASELINES.map((baseline, index) => {
      // Find matching live catalog item if present
      const matchedCatalog = items.find(
        i => i.code === baseline.code || i.name.toLowerCase().includes(baseline.name.toLowerCase().substring(0, 15))
      );

      const colorObj = ITEM_COLORS[index % ITEM_COLORS.length];
      const unitCost = matchedCatalog?.unitCostEstimate || baseline.unitCost;
      const currentStock = matchedCatalog?.quantity ?? 12;
      const minThreshold = matchedCatalog?.minThreshold ?? 10;

      // Compute consumption for every month in scope (starts strictly at 0)
      const monthlyBreakdown: Record<string, { qty: number; value: number }> = {};
      let totalQty = 0;

      monthsInScope.forEach(mKey => {
        const baseQty = baseline.monthlyQuantities[mKey] || 0;
        const liveQty = (liveDischargesByItemAndMonth[baseline.code]?.[mKey] || 0) +
                        (matchedCatalog ? (liveDischargesByItemAndMonth[matchedCatalog.id]?.[mKey] || 0) : 0);
        const qty = baseQty + liveQty;
        const val = qty * unitCost;

        monthlyBreakdown[mKey] = { qty, value: val };
        totalQty += qty;
      });

      const totalValue = totalQty * unitCost;
      const monthlyAvgQty = Math.round((totalQty / (monthsInScope.length || 1)) * 10) / 10;
      const monthlyAvgVal = Math.round((totalValue / (monthsInScope.length || 1)) * 10) / 10;

      // Peak month identification
      let peakMonthKey = monthsInScope[0] || '2026-09';
      let peakQty = 0;
      monthsInScope.forEach(mKey => {
        if ((monthlyBreakdown[mKey]?.qty || 0) > peakQty) {
          peakQty = monthlyBreakdown[mKey].qty;
          peakMonthKey = mKey;
        }
      });

      // Stock status assessment
      let stockStatus: 'optimal' | 'warning' | 'critical' = 'optimal';
      if (currentStock <= minThreshold) {
        stockStatus = 'critical';
      } else if (currentStock <= minThreshold * 1.5) {
        stockStatus = 'warning';
      }

      return {
        id: matchedCatalog?.id || baseline.code,
        code: baseline.code,
        name: baseline.name,
        shortName: baseline.name.split('(')[0].trim(),
        category: baseline.category,
        unit: matchedCatalog?.unit || baseline.unit,
        unitCost,
        currentStock,
        minThreshold,
        stockStatus,
        color: colorObj,
        totalQty,
        totalValue,
        monthlyAvgQty,
        monthlyAvgVal,
        peakMonthKey,
        peakMonthLabel: peakQty > 0 ? (MONTH_LABELS_MAP[peakMonthKey]?.short || peakMonthKey) : '-',
        peakQty,
        monthlyBreakdown
      };
    }).sort((a, b) => b.totalQty - a.totalQty);
  }, [items, monthsInScope, liveDischargesByItemAndMonth]);

  // Selected top goods to plot (top 6)
  const topGoods = analyzedGoods.slice(0, 6);

  // Active items based on visibility toggles
  const activeTopGoods = useMemo(() => {
    return topGoods.filter(g => visibleItems[g.id] !== false);
  }, [topGoods, visibleItems]);

  // Prepare Recharts dataset
  const chartData = useMemo(() => {
    return monthsInScope.map(mKey => {
      const monthMeta = MONTH_LABELS_MAP[mKey] || { short: mKey, full: mKey };
      const row: Record<string, any> = {
        monthKey: mKey,
        monthLabel: monthMeta.short,
        monthFull: monthMeta.full,
        totalMonthQty: 0,
        totalMonthValue: 0
      };

      topGoods.forEach(g => {
        const itemMonthData = g.monthlyBreakdown[mKey] || { qty: 0, value: 0 };
        row[g.id] = metric === 'quantity' ? itemMonthData.qty : Math.round(itemMonthData.value);
        row[`${g.id}_qty`] = itemMonthData.qty;
        row[`${g.id}_val`] = Math.round(itemMonthData.value);

        row.totalMonthQty += itemMonthData.qty;
        row.totalMonthValue += itemMonthData.value;
      });

      row.totalMonthValue = Math.round(row.totalMonthValue);
      return row;
    });
  }, [monthsInScope, topGoods, metric]);

  // Overall statistics for KPI cards
  const stats = useMemo(() => {
    const totalConsumedQty = topGoods.reduce((sum, g) => sum + g.totalQty, 0);
    const totalEconomicValue = topGoods.reduce((sum, g) => sum + g.totalValue, 0);
    const topItem = topGoods.find(g => g.totalQty > 0) || topGoods[0];

    // Find overall peak month
    let maxMonthQty = 0;
    let peakMonthName = totalConsumedQty > 0 ? 'Settembre 2026' : 'Nessun picco (0 consumi)';
    if (totalConsumedQty > 0) {
      chartData.forEach(d => {
        if (d.totalMonthQty > maxMonthQty) {
          maxMonthQty = d.totalMonthQty;
          peakMonthName = d.monthFull;
        }
      });
    }

    const avgMonthlyDischarges = Math.round(totalConsumedQty / (monthsInScope.length || 1));

    return {
      totalConsumedQty,
      totalEconomicValue,
      topItem,
      peakMonthName,
      maxMonthQty,
      avgMonthlyDischarges
    };
  }, [topGoods, chartData, monthsInScope]);

  // Maximum chart value for clean Y-axis scale when starting from 0
  const maxChartValue = useMemo(() => {
    let max = 0;
    chartData.forEach(d => {
      topGoods.forEach(g => {
        const val = d[g.id] ?? 0;
        if (val > max) max = val;
      });
    });
    return max;
  }, [chartData, topGoods]);

  // Toggle item visibility
  const toggleItemVisibility = (itemId: string) => {
    setVisibleItems(prev => ({
      ...prev,
      [itemId]: prev[itemId] === false ? true : false
    }));
  };

  const selectAllItems = () => {
    setVisibleItems({});
  };

  const isolateItem = (itemId: string) => {
    const next: Record<string, boolean> = {};
    topGoods.forEach(g => {
      next[g.id] = g.id === itemId;
    });
    setVisibleItems(next);
  };

  // CSV Export for trend analysis
  const handleExportTrendCSV = () => {
    const headerRow = ['Mese', 'Mese_Esteso', ...topGoods.map(g => `${g.name} (${metric === 'quantity' ? g.unit : '€'})`), 'Totale_Complessivo'];
    const rows = chartData.map(d => {
      const itemValues = topGoods.map(g => d[g.id] ?? 0);
      const total = metric === 'quantity' ? d.totalMonthQty : d.totalMonthValue;
      return [d.monthKey, d.monthFull, ...itemValues, total];
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + 
      [headerRow.join(';'), ...rows.map(r => r.join(';'))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Analisi_Trend_Consumi_Magazzino_${schoolYear.replace('/', '-')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Custom rich Recharts Tooltip
  const CustomChartTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || !payload.length) return null;

    const rowData = payload[0]?.payload;
    const isVal = metric === 'value';

    return (
      <div className="bg-slate-900/95 text-white p-3.5 rounded-xl shadow-2xl border border-slate-700 max-w-xs text-xs backdrop-blur-xs animate-in fade-in zoom-in-95 duration-100">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
          <span className="font-bold text-slate-200 flex items-center space-x-1.5">
            <Calendar className="w-3.5 h-3.5 text-indigo-400" />
            <span>{rowData?.monthFull || label}</span>
          </span>
          <span className="text-[10px] text-slate-400 uppercase font-mono tracking-wider">
            {isVal ? 'Valore Speso' : 'Unità Prelevate'}
          </span>
        </div>

        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
          {payload.map((entry: any) => {
            const good = topGoods.find(g => g.id === entry.dataKey);
            if (!good) return null;
            const val = entry.value;

            return (
              <div key={entry.dataKey} className="flex items-center justify-between space-x-3 text-[11px]">
                <div className="flex items-center space-x-2 truncate">
                  <span 
                    className="w-2.5 h-2.5 rounded-full shrink-0" 
                    style={{ backgroundColor: entry.color }} 
                  />
                  <span className="text-slate-300 truncate" title={good.name}>
                    {good.shortName}
                  </span>
                </div>
                <div className="text-right shrink-0 font-mono font-bold">
                  {isVal ? `€ ${val.toLocaleString('it-IT')}` : `${val} ${good.unit}`}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-2.5 pt-2 border-t border-slate-800 flex items-center justify-between font-bold text-slate-100 text-xs">
          <span>Totale Mese:</span>
          <span className="text-indigo-300 font-mono">
            {isVal 
              ? `€ ${rowData?.totalMonthValue?.toLocaleString('it-IT')}` 
              : `${rowData?.totalMonthQty} unità`}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-2xl shadow-lg border border-indigo-900/40 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-indigo-500/10 via-transparent to-transparent pointer-events-none" />
        
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 flex items-center space-x-1">
                <Sparkles className="w-3 h-3 text-indigo-400" />
                <span>Analisi Recharts</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/10 text-slate-200 border border-white/10">
                A.S. {schoolYear}
              </span>
              <span className="text-[11px] text-slate-400">
                I.S.I.S. "Leopoldo II di Lorena"
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center space-x-2.5">
              <TrendingUp className="w-6 h-6 text-indigo-400" />
              <span>Analisi Trend — Consumi dei Beni più Movimentati</span>
            </h2>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Monitoraggio andamentale e stagionalità delle uscite di magazzino per i materiali ad alta rotazione. 
              Supporta l'Ufficio Acquisti e il DSGA nell'ottimizzazione degli ordini quadro e nella prevenzione dei colli di bottiglia.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onResetTrend && (
              <button
                id="btn-reset-trend"
                type="button"
                onClick={() => {
                  onResetTrend();
                  setResetFeedback(true);
                  setTimeout(() => setResetFeedback(false), 3000);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/30 transition-all flex items-center space-x-1.5 cursor-pointer shadow-xs"
                title="Azzera le movimentazioni e i grafici di trend"
              >
                {resetFeedback ? <Check className="w-4 h-4 text-emerald-400" /> : <RotateCcw className="w-4 h-4 text-rose-300" />}
                <span>{resetFeedback ? 'Trend Azzerato!' : 'Azzera Trend'}</span>
              </button>
            )}

            <button
              onClick={handleExportTrendCSV}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-all flex items-center space-x-1.5 cursor-pointer shadow-xs"
              title="Esporta i dati mensili in formato CSV"
            >
              <Download className="w-4 h-4 text-indigo-300" />
              <span>Esporta Trend CSV</span>
            </button>

            {onNavigateToOrders && (
              <button
                onClick={onNavigateToOrders}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-md flex items-center space-x-1.5 cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Gestione Ordini CIG</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Top Consumed Item */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-indigo-200 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Bene #1 per Consumo
            </span>
            <span className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </span>
          </div>
          <p className="text-base font-bold text-slate-900 mt-2 truncate" title={stats.topItem?.name}>
            {stats.totalConsumedQty > 0 ? (stats.topItem?.shortName || stats.topItem?.name) : 'Nessun bene movimentato'}
          </p>
          <div className="flex items-center space-x-2 mt-1">
            <span className="text-xl font-black text-indigo-950">
              {stats.totalConsumedQty > 0 ? stats.topItem?.totalQty : 0} {stats.topItem?.unit || 'unità'}
            </span>
            <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded border flex items-center ${
              stats.totalConsumedQty > 0 
                ? 'text-emerald-600 bg-emerald-50 border-emerald-200' 
                : 'text-slate-500 bg-slate-50 border-slate-200'
            }`}>
              {stats.totalConsumedQty > 0 ? (
                <>
                  <ArrowUpRight className="w-3 h-3 mr-0.5" />
                  Top Movimentato
                </>
              ) : (
                'Inizializzato a 0'
              )}
            </span>
          </div>
          <span className="text-[11px] text-slate-400 block mt-1">
            Controvalore: € {(stats.totalConsumedQty > 0 ? stats.topItem?.totalValue : 0)?.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>

        {/* Peak Month */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-amber-200 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Mese di Massimo Fabbisogno
            </span>
            <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl font-black text-slate-900 mt-2">
            {stats.totalConsumedQty > 0 ? stats.peakMonthName : 'Nessun Picco'}
          </p>
          <div className="flex items-center space-x-2 mt-1">
            <span className="text-xs font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
              {stats.maxMonthQty} unità complessive
            </span>
          </div>
          <span className="text-[11px] text-slate-400 block mt-1">
            {stats.totalConsumedQty > 0 ? 'Picco registrato nel periodo' : `Dati azzerati per l'A.S. ${schoolYear}`}
          </span>
        </div>

        {/* Average Monthly Volume */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-emerald-200 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Media Mensile Scarichi
            </span>
            <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">
            {stats.avgMonthlyDischarges} <span className="text-xs font-normal text-slate-500">unità / mese</span>
          </p>
          <span className="text-[11px] text-slate-500 block mt-1">
            {stats.totalConsumedQty > 0 ? 'Ripartite tra didattica, laboratori e igiene plessi' : 'Nessuno scarico registrato finora'}
          </span>
          <span className="text-[11px] text-emerald-700 font-semibold block mt-0.5">
            {stats.totalConsumedQty > 0 ? 'Turnover regolare e continuo' : 'Pronto per nuove registrazioni'}
          </span>
        </div>

        {/* Total Consumed Economic Value */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-sky-200 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Valore Totale Consumato
            </span>
            <span className="w-7 h-7 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
              <Coins className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-indigo-950 mt-2">
            € {stats.totalEconomicValue.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <span className="text-[11px] text-slate-400 block mt-1">
            Calcolato su {topGoods.length} tipologie di beni monitorate
          </span>
          <span className="text-[11px] text-indigo-600 font-semibold block mt-0.5">
            {stats.totalConsumedQty} movimenti totali
          </span>
        </div>
      </div>

      {/* Chart Controls & Configuration Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                <BarChart3 className="w-4 h-4 text-indigo-600" />
                <span>Andamento Mensile di Consumo</span>
              </h3>
              <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
                {metric === 'quantity' ? 'Quantità Scaricata' : 'Valore (€)'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Seleziona la modalità di visualizzazione grafica, l'unità di misura e l'intervallo temporale
            </p>
          </div>

          {/* Interactive controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Chart Type Selector */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => setChartType('area')}
                className={`px-3 py-1 rounded-lg font-bold flex items-center space-x-1.5 transition-all ${
                  chartType === 'area'
                    ? 'bg-white text-indigo-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Grafico ad aree graduate con andamento continuo"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Area</span>
              </button>
              <button
                type="button"
                onClick={() => setChartType('bar')}
                className={`px-3 py-1 rounded-lg font-bold flex items-center space-x-1.5 transition-all ${
                  chartType === 'bar'
                    ? 'bg-white text-indigo-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Grafico a barre mensili raggruppate"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Barre</span>
              </button>
              <button
                type="button"
                onClick={() => setChartType('line')}
                className={`px-3 py-1 rounded-lg font-bold flex items-center space-x-1.5 transition-all ${
                  chartType === 'line'
                    ? 'bg-white text-indigo-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Linee puntuali con indicatori"
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Linee</span>
              </button>
            </div>

            {/* Metric Toggle: Quantità vs Valore € */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => setMetric('quantity')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  metric === 'quantity'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Quantità
              </button>
              <button
                type="button"
                onClick={() => setMetric('value')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  metric === 'value'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Controvalore (€)
              </button>
            </div>

            {/* Timeframe Selector */}
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value as any)}
              className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="school_year">Anno Scolastico (Set - Giu)</option>
              <option value="last_6_months">Ultimi 6 Mesi</option>
              <option value="recent_quarter">Trimestre Recente</option>
            </select>
          </div>
        </div>

        {/* Goods Filter Pills (Toggle items on/off) */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-semibold text-slate-500 flex items-center space-x-1 mr-1">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span>Filtra Beni:</span>
          </span>

          {topGoods.map((good) => {
            const isVisible = visibleItems[good.id] !== false;
            return (
              <button
                key={good.id}
                type="button"
                onClick={() => toggleItemVisibility(good.id)}
                className={`text-xs px-2.5 py-1 rounded-lg border font-semibold flex items-center space-x-2 transition-all cursor-pointer ${
                  isVisible
                    ? `${good.color.light} shadow-2xs`
                    : 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100 opacity-60'
                }`}
              >
                <span 
                  className="w-2.5 h-2.5 rounded-full" 
                  style={{ backgroundColor: good.color.stroke }} 
                />
                <span className="truncate max-w-[160px] sm:max-w-none">{good.shortName}</span>
                <span className="text-[10px] opacity-75 font-mono">
                  {metric === 'quantity' ? `${good.totalQty} ${good.unit}` : `€${Math.round(good.totalValue)}`}
                </span>
                {isVisible ? (
                  <Eye className="w-3 h-3 ml-0.5 opacity-60" />
                ) : (
                  <EyeOff className="w-3 h-3 ml-0.5 opacity-40" />
                )}
              </button>
            );
          })}

          <div className="ml-auto flex items-center space-x-2">
            <button
              type="button"
              onClick={selectAllItems}
              className="text-[11px] font-bold text-indigo-700 hover:text-indigo-900 px-2 py-1 rounded hover:bg-indigo-50 transition-colors"
            >
              Tutti i beni
            </button>
          </div>
        </div>

        {/* Zero baseline indicator banner */}
        {stats.totalConsumedQty === 0 && (
          <div className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
            <div className="flex items-center space-x-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
              <p className="text-slate-700 font-medium">
                <strong>Trend e statistiche azzerati</strong> per l'avvio dell'A.S. {schoolYear}. Tutti i grafici partono da quota 0 e registreranno in tempo reale ogni operazione di scarico effettuata dal magazziniere.
              </p>
            </div>
            <span className="text-[11px] font-mono text-slate-500 font-bold bg-white px-2 py-0.5 rounded border border-slate-200 shrink-0">
              Base: 0 uscite
            </span>
          </div>
        )}

        {/* The Main Recharts Container */}
        <div className="pt-2 pb-2">
          {activeTopGoods.length === 0 ? (
            <div className="py-16 text-center space-y-3 bg-slate-50/60 rounded-xl border border-dashed border-slate-300">
              <EyeOff className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-600">
                Nessun bene selezionato per la visualizzazione grafica.
              </p>
              <button
                onClick={selectAllItems}
                className="px-3 py-1.5 text-xs font-bold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                Mostra tutti i beni
              </button>
            </div>
          ) : (
            <div className="w-full h-[360px] relative">
              <ResponsiveContainer width="100%" height={360}>
                {chartType === 'area' ? (
                  <AreaChart data={chartData} margin={{ top: 15, right: 15, left: -10, bottom: 0 }}>
                    <defs>
                      {activeTopGoods.map((item) => (
                        <linearGradient key={item.id} id={`colorGrad_${item.id}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={item.color.stroke} stopOpacity={0.35} />
                          <stop offset="95%" stopColor={item.color.stroke} stopOpacity={0.0} />
                        </linearGradient>
                      ))}
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis 
                      dataKey="monthLabel" 
                      stroke="#94a3b8" 
                      fontSize={11} 
                      tickLine={false} 
                      axisLine={{ stroke: '#e2e8f0' }} 
                    />
                    <YAxis 
                      stroke="#94a3b8" 
                      fontSize={11} 
                      tickLine={false} 
                      axisLine={{ stroke: '#e2e8f0' }}
                      domain={[0, maxChartValue > 0 ? 'auto' : (metric === 'value' ? 50 : 10)]}
                      tickFormatter={(val) => metric === 'value' ? `€${val}` : `${val}`}
                    />
                    <Tooltip content={<CustomChartTooltip />} />
                    <Legend 
                      verticalAlign="top" 
                      align="right"
                      height={36}
                      iconType="circle"
                      wrapperStyle={{ fontSize: '11px', paddingBottom: '10px' }}
                      formatter={(value) => {
                        const good = topGoods.find(g => g.id === value);
                        return <span className="text-slate-700 font-semibold">{good?.shortName || value}</span>;
                      }}
                    />
                    {activeTopGoods.map((item) => (
                      <Area
                        key={item.id}
                        type="monotone"
                        dataKey={item.id}
                        stroke={item.color.stroke}
                        strokeWidth={2.5}
                        fillOpacity={1}
                        fill={`url(#colorGrad_${item.id})`}
                        activeDot={{ r: 6, stroke: item.color.stroke, strokeWidth: 2, fill: '#ffffff' }}
                      />
                    ))}
                  </AreaChart>
                ) : chartType === 'bar' ? (
                  <BarChart data={chartData} margin={{ top: 15, right: 15, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis 
                      dataKey="monthLabel" 
                      stroke="#94a3b8" 
                      fontSize={11} 
                      tickLine={false} 
                      axisLine={{ stroke: '#e2e8f0' }} 
                    />
                    <YAxis 
                      stroke="#94a3b8" 
                      fontSize={11} 
                      tickLine={false} 
                      axisLine={{ stroke: '#e2e8f0' }}
                      domain={[0, maxChartValue > 0 ? 'auto' : (metric === 'value' ? 50 : 10)]}
                      tickFormatter={(val) => metric === 'value' ? `€${val}` : `${val}`}
                    />
                    <Tooltip content={<CustomChartTooltip />} />
                    <Legend 
                      verticalAlign="top" 
                      align="right"
                      height={36}
                      iconType="rect"
                      wrapperStyle={{ fontSize: '11px', paddingBottom: '10px' }}
                      formatter={(value) => {
                        const good = topGoods.find(g => g.id === value);
                        return <span className="text-slate-700 font-semibold">{good?.shortName || value}</span>;
                      }}
                    />
                    {activeTopGoods.map((item) => (
                      <Bar
                        key={item.id}
                        dataKey={item.id}
                        fill={item.color.stroke}
                        radius={[4, 4, 0, 0]}
                        maxBarSize={30}
                      />
                    ))}
                  </BarChart>
                ) : (
                  <LineChart data={chartData} margin={{ top: 15, right: 15, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis 
                      dataKey="monthLabel" 
                      stroke="#94a3b8" 
                      fontSize={11} 
                      tickLine={false} 
                      axisLine={{ stroke: '#e2e8f0' }} 
                    />
                    <YAxis 
                      stroke="#94a3b8" 
                      fontSize={11} 
                      tickLine={false} 
                      axisLine={{ stroke: '#e2e8f0' }}
                      domain={[0, maxChartValue > 0 ? 'auto' : (metric === 'value' ? 50 : 10)]}
                      tickFormatter={(val) => metric === 'value' ? `€${val}` : `${val}`}
                    />
                    <Tooltip content={<CustomChartTooltip />} />
                    <Legend 
                      verticalAlign="top" 
                      align="right"
                      height={36}
                      iconType="plainline"
                      wrapperStyle={{ fontSize: '11px', paddingBottom: '10px' }}
                      formatter={(value) => {
                        const good = topGoods.find(g => g.id === value);
                        return <span className="text-slate-700 font-semibold">{good?.shortName || value}</span>;
                      }}
                    />
                    {activeTopGoods.map((item) => (
                      <Line
                        key={item.id}
                        type="monotone"
                        dataKey={item.id}
                        stroke={item.color.stroke}
                        strokeWidth={2.5}
                        dot={{ r: 4, stroke: item.color.stroke, strokeWidth: 1.5, fill: '#ffffff' }}
                        activeDot={{ r: 7, stroke: item.color.stroke, strokeWidth: 2, fill: '#ffffff' }}
                      />
                    ))}
                  </LineChart>
                )}
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Detailed Ranking & Consumption Dynamics Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <Layers className="w-4 h-4 text-indigo-600" />
              <span>Classifica Dettagliata dei Beni più Movimentati</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Rotazione di magazzino, giacenza attuale, media mensile di scarico e previsione di riordino
            </p>
          </div>

          <span className="text-xs text-slate-500 font-medium bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs">
            {topGoods.length} beni analizzati nel periodo
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <th className="py-3 px-4 text-center">Rank</th>
                <th className="py-3 px-4">Articolo & Categoria</th>
                <th className="py-3 px-4 text-center">Giacenza Magazzino</th>
                <th className="py-3 px-4 text-right">Consumo Totale</th>
                <th className="py-3 px-4 text-right">Media Mensile</th>
                <th className="py-3 px-4 text-center">Mese di Picco</th>
                <th className="py-3 px-4 text-right">Controvalore (€)</th>
                <th className="py-3 px-4 text-center">Stato Scorta</th>
                <th className="py-3 px-4 text-center">Azione</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {topGoods.map((good, index) => {
                const categoryInfo = CATEGORY_LABELS[good.category];
                const isIsolated = visibleItems[good.id] === true && Object.values(visibleItems).filter(v => v === true).length === 1;

                return (
                  <tr 
                    key={good.id} 
                    className={`hover:bg-indigo-50/40 transition-colors ${
                      highlightedItemId === good.id ? 'bg-indigo-50/60' : ''
                    }`}
                    onMouseEnter={() => setHighlightedItemId(good.id)}
                    onMouseLeave={() => setHighlightedItemId(null)}
                  >
                    {/* Rank */}
                    <td className="py-3.5 px-4 text-center">
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full font-extrabold text-xs ${
                        index === 0 
                          ? 'bg-amber-100 text-amber-800 border border-amber-300' 
                          : index === 1 
                          ? 'bg-slate-200 text-slate-700' 
                          : index === 2 
                          ? 'bg-amber-50 text-amber-900 border border-amber-200' 
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        #{index + 1}
                      </span>
                    </td>

                    {/* Article & Category */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-start space-x-2.5">
                        <span 
                          className="w-2.5 h-2.5 rounded-full mt-1 shrink-0" 
                          style={{ backgroundColor: good.color.stroke }} 
                        />
                        <div>
                          <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                            <span>{good.name}</span>
                          </div>
                          <div className="flex items-center space-x-2 mt-0.5">
                            <span className="font-mono text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200">
                              {good.code}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-600">
                              {categoryInfo?.label || good.category}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Current Stock vs Threshold */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="inline-block text-center">
                        <span className={`font-mono font-bold text-xs ${
                          good.stockStatus === 'critical' ? 'text-rose-600' : 'text-slate-800'
                        }`}>
                          {good.currentStock} {good.unit}
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          soglia: {good.minThreshold}
                        </span>
                      </div>
                    </td>

                    {/* Total Consumed */}
                    <td className="py-3.5 px-4 text-right">
                      <span className="font-mono font-black text-sm text-indigo-950">
                        {good.totalQty}
                      </span>
                      <span className="text-[10px] text-slate-500 ml-1">
                        {good.unit}
                      </span>
                    </td>

                    {/* Monthly Average */}
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-700">
                      ~{good.monthlyAvgQty} <span className="text-[10px] text-slate-400">{good.unit}/m</span>
                    </td>

                    {/* Peak Month */}
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
                        {good.peakMonthLabel} ({good.peakQty})
                      </span>
                    </td>

                    {/* Total Economic Value */}
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                      € {good.totalValue.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>

                    {/* Stock Alert Badge */}
                    <td className="py-3.5 px-4 text-center">
                      {good.stockStatus === 'critical' ? (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          <AlertTriangle className="w-3 h-3" />
                          <span>Riordino Urgente</span>
                        </span>
                      ) : good.stockStatus === 'warning' ? (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          <AlertTriangle className="w-3 h-3" />
                          <span>Attenzione Scorta</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Scorta Regolare</span>
                        </span>
                      )}
                    </td>

                    {/* Quick Isolation / View Action */}
                    <td className="py-3.5 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => isolateItem(good.id)}
                        className="px-2 py-1 text-[11px] font-semibold text-indigo-700 hover:text-indigo-900 hover:bg-indigo-100/60 rounded-md transition-colors"
                        title="Isola questo articolo nel grafico"
                      >
                        {isIsolated ? 'Ripristina' : 'Isola'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Strategic Insights Card for Purchasing & DSGA */}
      <div className="bg-gradient-to-br from-indigo-50/80 via-white to-indigo-50/40 p-5 rounded-2xl border border-indigo-200/80 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start space-x-3.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Sparkles className="w-5 h-5 text-indigo-100" />
          </div>
          <div className="space-y-1">
            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-900">
              {stats.totalConsumedQty > 0 
                ? 'Analisi Stagionale & Consiglio di Riordino per Ufficio Acquisti e DSGA' 
                : 'Pianificazione Fabbisogno Iniziale & Monitoraggio Consumi'}
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
              {stats.totalConsumedQty > 0 ? (
                <>
                  I consumi evidenziano una forte stagionalità con picchi concentrati a <strong>Settembre e Ottobre</strong> (apertura anno scolastico) 
                  e a <strong>Gennaio</strong> (avvio secondo quadrimestre). Si raccomanda di anticipare gli ordinativi MePA per Carta A4, Toner e Igienizzanti 
                  almeno 30 giorni prima dei picchi previsti per garantire la continuità didattica ed evitare acquisti in urgenza fuori convenzione.
                </>
              ) : (
                <>
                  Tutti i report e i trend sono azzerati per l'A.S. <strong>{schoolYear}</strong>. Non appena il Magazziniere registrerà le prime operazioni di scarico merce (cancelleria per docenti, toner per segreteria, igienizzanti per plessi), il sistema elaborerà automaticamente i grafici andamentali Recharts e le proiezioni di consumo.
                </>
              )}
            </p>
          </div>
        </div>

        {onNavigateToInventory && (
          <button
            type="button"
            onClick={onNavigateToInventory}
            className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center space-x-1.5 shrink-0"
          >
            <Boxes className="w-4 h-4 text-indigo-600" />
            <span>Verifica Scorte Magazzino</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          </button>
        )}
      </div>
    </div>
  );
};
