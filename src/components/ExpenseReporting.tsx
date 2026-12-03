import React, { useState, useMemo } from 'react';
import { PurchaseOrder, SchoolBudget, ItemCategory } from '../types';
import { CATEGORY_LABELS, HISTORICAL_MONTHLY_EXPENSES } from '../data/mockData';
import { 
  BarChart3, 
  TrendingUp, 
  PieChart, 
  Download, 
  Printer, 
  Calendar, 
  Building2, 
  FileCheck, 
  Coins, 
  Layers, 
  ArrowUpRight, 
  ArrowDownRight, 
  Info, 
  X, 
  RotateCcw, 
  Check,
  Sparkles
} from 'lucide-react';
import { InventoryItem, StockMovement } from '../types';
import { TrendAnalysisSection } from './TrendAnalysisSection';

interface ExpenseReportingProps {
  orders: PurchaseOrder[];
  budget: SchoolBudget;
  items?: InventoryItem[];
  movements?: StockMovement[];
  onOpenBudgetModal?: () => void;
  onResetExpenses?: () => void;
  onNavigateToInventory?: () => void;
  onNavigateToOrders?: () => void;
}

export const ExpenseReporting: React.FC<ExpenseReportingProps> = ({
  orders,
  budget,
  items = [],
  movements = [],
  onOpenBudgetModal,
  onResetExpenses,
  onNavigateToInventory,
  onNavigateToOrders
}) => {
  const [activeReportTab, setActiveReportTab] = useState<'trend' | 'spese' | 'tutto'>('trend');
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>('all');
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [resetFeedback, setResetFeedback] = useState<boolean>(false);

  // Compute live monthly data incorporating completed orders
  const monthlyData = useMemo(() => {
    // Start with historical baseline
    const map: Record<string, {
      monthKey: string;
      monthLabel: string;
      totalAmount: number;
      ordersCount: number;
      byCategory: Record<ItemCategory, number>;
    }> = {};

    HISTORICAL_MONTHLY_EXPENSES.forEach(m => {
      map[m.monthKey] = {
        monthKey: m.monthKey,
        monthLabel: m.monthLabel,
        totalAmount: m.totalAmount,
        ordersCount: m.ordersCount,
        byCategory: { ...m.byCategory }
      };
    });

    // Add current live delivered orders
    orders.forEach(ord => {
      if (ord.status === 'consegnato_caricato' && ord.actualDeliveryDate) {
        const monthKey = ord.actualDeliveryDate.substring(0, 7);
        if (!map[monthKey]) {
          map[monthKey] = {
            monthKey,
            monthLabel: `${monthKey}`,
            totalAmount: 0,
            ordersCount: 0,
            byCategory: {
              cancelleria: 0,
              igiene_sanificazione: 0,
              informatica_digitale: 0,
              laboratorio_scienze: 0,
              pronto_soccorso: 0,
              arredi_manutenzione: 0
            }
          };
        }
        // Note: ord-029 is already in historical data, so prevent double counting
        if (ord.id !== 'ord-029') {
          map[monthKey].totalAmount += ord.totalAmount;
          map[monthKey].ordersCount += 1;
          ord.items.forEach(it => {
            map[monthKey].byCategory.cancelleria += it.total;
          });
        }
      }
    });

    return Object.values(map).sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  }, [orders]);

  // Aggregate totals
  const totalExpenditure = useMemo(() => {
    return monthlyData.reduce((sum, m) => sum + m.totalAmount, 0);
  }, [monthlyData]);

  const totalOrdersCount = useMemo(() => {
    return monthlyData.reduce((sum, m) => sum + m.ordersCount, 0);
  }, [monthlyData]);

  const averageMonthlyExpense = totalExpenditure / (monthlyData.length || 1);

  // Category totals across all months
  const categoryTotals = useMemo(() => {
    const res: Record<ItemCategory, number> = {
      cancelleria: 0,
      igiene_sanificazione: 0,
      informatica_digitale: 0,
      laboratorio_scienze: 0,
      pronto_soccorso: 0,
      arredi_manutenzione: 0
    };

    monthlyData.forEach(m => {
      (Object.keys(res) as ItemCategory[]).forEach(cat => {
        res[cat] += (m.byCategory[cat] || 0);
      });
    });

    return res;
  }, [monthlyData]);

  const maxMonthExpense = Math.max(...monthlyData.map(m => m.totalAmount), 1);

  // CSV Export handler
  const handleExportCSV = () => {
    const headers = ['Mese', 'Importo Totale Speso (€)', 'N. Ordini Evaso', 'Cancelleria (€)', 'Igiene (€)', 'Informatica (€)', 'Laboratori (€)', 'Pronto Soccorso (€)'];
    const rows = monthlyData.map(m => [
      m.monthLabel,
      m.totalAmount.toFixed(2),
      m.ordersCount,
      (m.byCategory.cancelleria || 0).toFixed(2),
      (m.byCategory.igiene_sanificazione || 0).toFixed(2),
      (m.byCategory.informatica_digitale || 0).toFixed(2),
      (m.byCategory.laboratorio_scienze || 0).toFixed(2),
      (m.byCategory.pronto_soccorso || 0).toFixed(2)
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + 
      [headers.join(';'), ...rows.map(e => e.join(';'))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Rendicontazione_Spese_Magazzino_${budget.schoolYear.replace('/', '-')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Sub-tab Navigation */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center flex-wrap gap-1 sm:gap-2">
          <button
            id="subtab-trend"
            type="button"
            onClick={() => setActiveReportTab('trend')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 cursor-pointer ${
              activeReportTab === 'trend'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <TrendingUp className="w-4 h-4 text-indigo-200" />
            <span>Analisi Trend Consumi (Recharts)</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
              activeReportTab === 'trend' ? 'bg-indigo-500 text-white' : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
            }`}>
              Beni Magazzino
            </span>
          </button>

          <button
            id="subtab-spese"
            type="button"
            onClick={() => setActiveReportTab('spese')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 cursor-pointer ${
              activeReportTab === 'spese'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Coins className="w-4 h-4" />
            <span>Rendicontazione Spese & Bilancio P.A.</span>
          </button>

          <button
            id="subtab-tutto"
            type="button"
            onClick={() => setActiveReportTab('tutto')}
            className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all hidden md:flex items-center space-x-1.5 cursor-pointer ${
              activeReportTab === 'tutto'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Vista Completa</span>
          </button>
        </div>

        <div className="px-3 py-1 text-right hidden lg:block">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Esercizio Finanziario
          </span>
          <span className="text-xs font-bold text-indigo-900">
            A.S. {budget.schoolYear} • Grosseto
          </span>
        </div>
      </div>

      {/* Area 1: Analisi Trend Consumi (Recharts) */}
      {(activeReportTab === 'trend' || activeReportTab === 'tutto') && (
        <TrendAnalysisSection
          items={items}
          movements={movements}
          schoolYear={budget.schoolYear}
          onNavigateToInventory={onNavigateToInventory}
          onNavigateToOrders={onNavigateToOrders}
          onResetTrend={onResetExpenses}
        />
      )}

      {/* Area 2: Rendicontazione Spese Mensili & Bilancio P.A. */}
      {(activeReportTab === 'spese' || activeReportTab === 'tutto') && (
        <div className="space-y-6 pt-2">
          {/* Top Banner with Actions */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-bold text-slate-900">Reportistica Dettagliata Spese Mensili</h2>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  A.S. {budget.schoolYear}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 max-w-2xl">
                Monitoraggio andamentale delle uscite scolastiche, ripartizione per capitolo di bilancio e categorie merceologiche di magazzino.
              </p>
            </div>

        <div className="flex flex-wrap items-center gap-2">
          {onResetExpenses && (
            <button
              id="btn-reset-expenses"
              onClick={() => {
                onResetExpenses();
                setResetFeedback(true);
                setTimeout(() => setResetFeedback(false), 3000);
              }}
              className="px-3.5 py-2 border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold rounded-lg flex items-center space-x-1.5 transition-colors"
              title="Azzera tutti i report di spesa per il nuovo anno scolastico"
            >
              {resetFeedback ? <Check className="w-4 h-4 text-emerald-600" /> : <RotateCcw className="w-4 h-4 text-rose-600" />}
              <span>{resetFeedback ? 'Spese Azzerate!' : 'Azzera Report Spese'}</span>
            </button>
          )}

          {onOpenBudgetModal && (
            <button
              onClick={onOpenBudgetModal}
              className="px-3.5 py-2 border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 text-xs font-bold rounded-lg flex items-center space-x-1.5 transition-colors"
              title="Modifica lo stanziamento totale, l'anno scolastico e i capitoli di bilancio"
            >
              <Coins className="w-4 h-4 text-indigo-700" />
              <span>Modifica Budget P.A.</span>
            </button>
          )}

          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-lg flex items-center space-x-1.5 transition-colors"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Esporta CSV</span>
          </button>

          <button
            onClick={() => setShowExportModal(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-xs flex items-center space-x-2 transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Scheda Contabile DSGA</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {(() => {
          const persistedSpent = Number(budget.totalSpent) || 0;
          const freeBudget = budget.totalAllocated - persistedSpent;
          const freePerc =
            budget.totalAllocated > 0
              ? Math.round((freeBudget / budget.totalAllocated) * 100)
              : 0;
          return (
            <>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Spesa Complessiva Scaricata</span>
                <p className="text-2xl font-bold text-indigo-950 mt-1">
                  € {persistedSpent.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <span className="text-[11px] text-slate-400">su € {budget.totalAllocated.toLocaleString('it-IT')} stanziati (fino a nuova integrazione DSGA)</span>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Media Spesa Mensile</span>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  € {averageMonthlyExpense.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <span className="text-[11px] text-slate-400">su {monthlyData.length} mensilità rendicontate</span>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Residuo di Bilancio Libero</span>
                <p className={`text-2xl font-bold mt-1 ${freeBudget >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  € {freeBudget.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <span className={`text-[11px] font-semibold ${freeBudget >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {budget.totalAllocated > 0 ? `${freePerc}% del totale ancora disponibile` : 'Stanziamento P.A. da impostare'}
                </span>
              </div>
            </>
          );
        })()}

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Ordini Totali Liquidati</span>
          <p className="text-2xl font-bold text-slate-900 mt-1">{totalOrdersCount}</p>
          <span className="text-[11px] text-slate-400">Tutti con CIG e verifica conformità</span>
        </div>
      </div>

      {/* Interactive Monthly Expenses Chart */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <BarChart3 className="w-4 h-4 text-indigo-600" />
              <span>Andamento delle Spese per Mese di Esercizio</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Valori in Euro (€) per gli approvvigionamenti di cancelleria, didattica e servizi scolastici
            </p>
          </div>
          <div className="flex items-center space-x-2 text-xs">
            <span className="inline-block w-3 h-3 rounded-xs bg-indigo-600" />
            <span className="text-slate-600">Spesa Mensile</span>
            <span className="inline-block w-3 h-0.5 bg-amber-500 ml-2" />
            <span className="text-slate-600">Media ({Math.round(averageMonthlyExpense)} €)</span>
          </div>
        </div>

        {/* Visual Bar Graph */}
        <div className="pt-4 pb-2">
          {monthlyData.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
              <Coins className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-700">
                Tutti i report di spesa sono azzerati per l'A.S. {budget.schoolYear}
              </p>
              <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                Nessuna spesa erogata registrata finora. Il budget complessivo di € {budget.totalAllocated.toLocaleString('it-IT')} è interamente disponibile per nuovi ordini MePA.
              </p>
            </div>
          ) : (
            <div className="h-56 flex items-end justify-between gap-2 sm:gap-4 px-2 border-b border-slate-200">
              {monthlyData.map((m) => {
                const heightPercent = Math.max(12, Math.round((m.totalAmount / maxMonthExpense) * 100));
                const isSelected = selectedMonthKey === m.monthKey;

                return (
                  <div 
                    key={m.monthKey}
                    onClick={() => setSelectedMonthKey(selectedMonthKey === m.monthKey ? 'all' : m.monthKey)}
                    className="flex-1 flex flex-col items-center h-full justify-end group cursor-pointer"
                  >
                    {/* Tooltip / Amount on top */}
                    <div className="text-[10px] font-bold text-slate-600 mb-1 opacity-80 group-hover:opacity-100 group-hover:text-indigo-600 transition-opacity">
                      € {Math.round(m.totalAmount)}
                    </div>

                    {/* Bar */}
                    <div className="w-full max-w-[42px] bg-slate-100 rounded-t-lg overflow-hidden flex flex-col justify-end transition-all">
                      <div 
                        className={`w-full rounded-t-lg transition-all ${
                          isSelected 
                            ? 'bg-indigo-700 shadow-md' 
                            : 'bg-indigo-500/90 group-hover:bg-indigo-600'
                        }`}
                        style={{ height: `${heightPercent}%` }}
                      />
                    </div>

                    {/* Label */}
                    <span className={`text-[11px] mt-2 truncate w-full text-center ${
                      isSelected ? 'font-bold text-indigo-700' : 'text-slate-500 font-medium'
                    }`}>
                      {m.monthLabel.split(' ')[0].substring(0, 3)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Grid: Category Breakdown & Programma Annuale Budget Chapters */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Breakdown */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <PieChart className="w-4 h-4 text-emerald-600" />
              <span>Ripartizione Spese per Categoria</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Percentuale di spesa assorbita da ciascun comparto del magazzino
            </p>
          </div>

          <div className="space-y-3 pt-1">
            {(Object.keys(categoryTotals) as ItemCategory[]).map((cat) => {
              const amount = categoryTotals[cat];
              const percent = totalExpenditure > 0 ? Math.round((amount / totalExpenditure) * 100) : 0;
              const info = CATEGORY_LABELS[cat];

              return (
                <div key={cat} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{info.label}</span>
                    <div className="space-x-2">
                      <span className="font-bold text-slate-900">
                        € {amount.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                      <span className="text-slate-400">({percent}%)</span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div 
                      className="h-2 rounded-full bg-indigo-600" 
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Budget Chapters (Programma Annuale) */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                <Coins className="w-4 h-4 text-amber-600" />
                <span>Capitoli di Spesa del Programma Annuale (P.A.)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Stato di avanzamento rispetto al budget scolastico approvato dal Consiglio d'Istituto
              </p>
            </div>
            {onOpenBudgetModal && (
              <button
                onClick={onOpenBudgetModal}
                className="px-2.5 py-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors flex items-center space-x-1"
              >
                <span>Gestisci Capitoli</span>
              </button>
            )}
          </div>

          <div className="space-y-3 pt-1">
            {budget.chapters.map((ch) => {
              const perc = ch.allocated > 0 ? Math.round((ch.spent / ch.allocated) * 100) : ch.spent > 0 ? 100 : 0;

              return (
                <div key={ch.code} className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1.5">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-white text-slate-700 border border-slate-200">
                        {ch.code}
                      </span>
                      <h4 className="text-xs font-bold text-slate-900 mt-1 leading-tight">{ch.name}</h4>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-extrabold text-slate-900">
                        € {ch.spent.toLocaleString('it-IT')}
                      </span>
                      <span className="text-[10px] text-slate-500 block">
                        su € {ch.allocated.toLocaleString('it-IT')}
                      </span>
                    </div>
                  </div>

                  <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                    <div 
                      className={`h-1.5 rounded-full ${
                        perc > 85 ? 'bg-rose-500' : perc > 60 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, perc)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-500">
                    <span>Impegnato: {perc}%</span>
                    <span>Disponibile: € {(ch.allocated - ch.spent).toLocaleString('it-IT')}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Detailed Monthly Expenses Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-3.5 border-b border-slate-100 bg-slate-50 flex items-center justify-between text-xs">
          <span className="font-bold uppercase tracking-wider text-slate-700">
            Dettaglio Mensile Ordinativi e Liquidazioni Spese
          </span>
          <span className="text-slate-400">
            Totale mesi rendicontati: {monthlyData.length}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <th className="py-3 px-4">Periodo Mensile</th>
                <th className="py-3 px-4 text-center">N. Ordini</th>
                <th className="py-3 px-4 text-right">Spesa Cancelleria</th>
                <th className="py-3 px-4 text-right">Spesa Igiene</th>
                <th className="py-3 px-4 text-right">Spesa IT & Lab</th>
                <th className="py-3 px-4 text-right">Totale Mese Liquidato</th>
                <th className="py-3 px-4 text-center">Scostamento Media</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {monthlyData.map((m) => {
                const diffFromAvg = m.totalAmount - averageMonthlyExpense;
                const isHigher = diffFromAvg > 0;

                return (
                  <tr key={m.monthKey} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-slate-900">{m.monthLabel}</span>
                      <span className="text-[10px] text-slate-400 block font-mono">{m.monthKey}</span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold text-slate-700">
                        {m.ordersCount}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-700">
                      € {(m.byCategory.cancelleria || 0).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-700">
                      € {(m.byCategory.igiene_sanificazione || 0).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-700">
                      € {((m.byCategory.informatica_digitale || 0) + (m.byCategory.laboratorio_scienze || 0)).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <span className="font-extrabold text-indigo-950 text-sm">
                        € {m.totalAmount.toFixed(2)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <span className={`inline-flex items-center text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        isHigher ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800'
                      }`}>
                        {isHigher ? '+' : ''}{Math.round(diffFromAvg)} €
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )}

      {/* Modal: Scheda Contabile DSGA (Print / Official Report Format) */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Actions Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 sticky top-0 z-10 print:hidden">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Anteprima Documento Ufficiale DSGA
              </span>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-bold flex items-center space-x-1"
                >
                  <Printer className="w-4 h-4" />
                  <span>Stampa Scheda Contabile</span>
                </button>
                <button
                  onClick={() => setShowExportModal(false)}
                  className="p-1 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Formal Accounting Sheet */}
            <div className="p-8 space-y-6 text-slate-900">
              <div className="border-b-2 border-slate-900 pb-4 flex justify-between items-start">
                <div>
                  <h1 className="text-base font-bold uppercase tracking-wide">
                    Istituto Statale d'Istruzione Superiore "Leopoldo II di Lorena"
                  </h1>
                  <p className="text-xs text-slate-600">
                    Via de' Barberi SNC — 58100 Grosseto (GR) | Via Meda–Giolitti — 58100 Grosseto (GR)
                  </p>
                  <p className="text-xs text-slate-700 font-medium">
                    P.IVA: 00224160531 • Codice Univoco Ufficio: UFT7MY • Cod. Mecc.: GRIS00600C
                  </p>
                  <p className="text-xs text-slate-600">
                    PEO: gris00600c@istruzione.it • PEC: gris00600c@pec.istruzione.it
                  </p>
                </div>
                <div className="text-right text-xs">
                  <span className="font-bold block">SCHEDA CONTABILE SPESE MENSILI</span>
                  <span className="text-slate-500">Esercizio Finanziario: 2026</span>
                  <span className="text-slate-500 block">Data elaborazione: {new Date().toLocaleDateString('it-IT')}</span>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                  1. Quadro Riassuntivo delle Spese per la Gestione del Magazzino Scolastico
                </h3>
                <table className="w-full text-xs border border-slate-300">
                  <thead className="bg-slate-100 border-b border-slate-300 font-bold">
                    <tr>
                      <th className="p-2 text-left">Periodo Mensile</th>
                      <th className="p-2 text-center">N. Ordini CIG</th>
                      <th className="p-2 text-right">Spesa Erogata (€)</th>
                      <th className="p-2 text-right">% su Totale</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {monthlyData.map(m => (
                      <tr key={m.monthKey}>
                        <td className="p-2 font-medium">{m.monthLabel}</td>
                        <td className="p-2 text-center">{m.ordersCount}</td>
                        <td className="p-2 text-right font-mono font-semibold">€ {m.totalAmount.toFixed(2)}</td>
                        <td className="p-2 text-right font-mono text-slate-500">
                          {totalExpenditure > 0 ? Math.round((m.totalAmount / totalExpenditure) * 100) : 0}%
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-slate-100 font-bold">
                      <td className="p-2">TOTALE ANNUALE LIQUIDATO</td>
                      <td className="p-2 text-center">{totalOrdersCount}</td>
                      <td className="p-2 text-right font-mono text-sm">€ {totalExpenditure.toFixed(2)}</td>
                      <td className="p-2 text-right font-mono">100%</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                  2. Stato dei Capitoli di Bilancio Assegnati (Programma Annuale)
                </h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {budget.chapters.map(ch => (
                    <div key={ch.code} className="p-2 border border-slate-200 rounded">
                      <div className="font-bold">{ch.code} - {ch.name}</div>
                      <div className="text-slate-600 flex justify-between mt-1">
                        <span>Stanziato: € {ch.allocated.toLocaleString('it-IT')}</span>
                        <span>Speso: € {ch.spent.toLocaleString('it-IT')}</span>
                        <span className="font-semibold text-emerald-700">Residuo: € {(ch.allocated - ch.spent).toLocaleString('it-IT')}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Signature section */}
              <div className="pt-8 border-t border-slate-200 grid grid-cols-2 gap-8 text-xs">
                <div>
                  <p className="font-semibold text-slate-700">Il Referente del Magazzino</p>
                  <p className="text-slate-500 text-[11px]">(Firma)</p>
                  <div className="h-12 border-b border-dashed border-slate-400 mt-2" />
                </div>

                <div className="text-right">
                  <p className="font-semibold text-slate-700">Il Direttore dei Servizi Generali e Amministrativi (DSGA)</p>
                  <p className="text-slate-500 text-[11px]">(DSGA)</p>
                  <div className="h-12 border-b border-dashed border-slate-400 mt-2" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
