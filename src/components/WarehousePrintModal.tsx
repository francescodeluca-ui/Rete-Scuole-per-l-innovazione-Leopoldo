import React, { useState, useMemo, useEffect } from 'react';
import { InventoryItem, StockMovement, SchoolLetterheadConfig } from '../types';
import {
  WAREHOUSES,
  ORDERED_WAREHOUSE_IDS,
  CanonicalWarehouseId,
  classifyWarehouse
} from '../utils/warehouseClassifier';
import {
  computeInventoryIntervalSummary,
  generateInventoryIntervalPdf,
  formatIsoToItalian
} from '../utils/inventoryPdfExport';
import {
  X,
  Printer,
  Building2,
  ArrowLeft,
  FileDown,
  CheckCircle2,
  Boxes
} from 'lucide-react';

interface WarehousePrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode: 'all' | 'single';
  items: InventoryItem[];
  movements: StockMovement[];
  letterheadConfig?: SchoolLetterheadConfig | null;
  schoolYear?: string;
  onPdfSuccess?: (fileName: string) => void;
}

const MONTH_NAMES = [
  'GENNAIO',
  'FEBBRAIO',
  'MARZO',
  'APRILE',
  'MAGGIO',
  'GIUGNO',
  'LUGLIO',
  'AGOSTO',
  'SETTEMBRE',
  'OTTOBRE',
  'NOVEMBRE',
  'DICEMBRE'
];

function getDaysInMonth(year: number, monthIndexZeroBased: number): number {
  return new Date(year, monthIndexZeroBased + 1, 0).getDate();
}

function buildIso(year: number, monthOneBased: number, day: number): string {
  const maxDay = getDaysInMonth(year, monthOneBased - 1);
  const clampedDay = Math.min(Math.max(1, day), maxDay);
  return `${year}-${String(monthOneBased).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

function parseIsoParts(iso: string): { year: number; month: number; day: number } {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    return {
      year: parseInt(m[1], 10),
      month: parseInt(m[2], 10),
      day: parseInt(m[3], 10)
    };
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

export const WarehousePrintModal: React.FC<WarehousePrintModalProps> = ({
  isOpen,
  onClose,
  initialMode,
  items,
  movements,
  letterheadConfig,
  schoolYear = '2026/27',
  onPdfSuccess
}) => {
  const todayIso = useMemo(() => new Date().toISOString().split('T')[0], []);
  const monthStartIso = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  }, []);

  const [step, setStep] = useState<'choose_warehouse' | 'date_range'>(
    initialMode === 'single' ? 'choose_warehouse' : 'date_range'
  );
  const [selectedWarehouse, setSelectedWarehouse] = useState<'all' | CanonicalWarehouseId>(
    initialMode === 'all' ? 'all' : 'cittadella'
  );
  const [fromDate, setFromDate] = useState<string>(monthStartIso);
  const [toDate, setToDate] = useState<string>(todayIso);
  const [lastDownloadedFile, setLastDownloadedFile] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLastDownloadedFile(null);
    if (initialMode === 'all') {
      setSelectedWarehouse('all');
      setStep('date_range');
    } else {
      setStep('choose_warehouse');
    }
  }, [isOpen, initialMode]);

  const warehouseItemCounts = useMemo(() => {
    const counts: Record<CanonicalWarehouseId, { refs: number; qty: number }> = {
      cittadella: { refs: 0, qty: 0 },
      chimica: { refs: 0, qty: 0 },
      estetiste: { refs: 0, qty: 0 },
      serra: { refs: 0, qty: 0 },
      informatica: { refs: 0, qty: 0 },
      cantina: { refs: 0, qty: 0 },
      azienda_agraria: { refs: 0, qty: 0 },
      palestra_cittadella: { refs: 0, qty: 0 },
      palestra_meda: { refs: 0, qty: 0 },
      cucina_meda: { refs: 0, qty: 0 },
      detersivi_meda: { refs: 0, qty: 0 }
    };
    items.forEach((it) => {
      const wh = classifyWarehouse(it.building || it.location, it.name, it.category, it.warehouse);
      if (counts[wh]) {
        counts[wh].refs += 1;
        counts[wh].qty += Number(it.quantity) || 0;
      }
    });
    return counts;
  }, [items]);

  const normalizedRange = useMemo(() => {
    return fromDate <= toDate
      ? { start: fromDate, end: toDate }
      : { start: toDate, end: fromDate };
  }, [fromDate, toDate]);

  const intervalSummary = useMemo(() => {
    if (step !== 'date_range') return null;
    return computeInventoryIntervalSummary(
      items,
      movements,
      normalizedRange.start,
      normalizedRange.end,
      selectedWarehouse
    );
  }, [items, movements, normalizedRange, selectedWarehouse, step]);

  if (!isOpen) return null;

  const fromParts = parseIsoParts(fromDate);
  const toParts = parseIsoParts(toDate);

  const yearsOptions = Array.from({ length: 7 }, (_, idx) => new Date().getFullYear() - 3 + idx);

  const handleDownloadPdf = () => {
    const { fileName } = generateInventoryIntervalPdf({
      items,
      movements,
      fromDate: normalizedRange.start,
      toDate: normalizedRange.end,
      warehouseFilter: selectedWarehouse,
      letterheadConfig,
      schoolYear
    });
    setLastDownloadedFile(fileName);
    if (onPdfSuccess) onPdfSuccess(fileName);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 bg-gradient-to-r from-blue-50/80 via-white to-emerald-50/60 flex items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 border border-blue-200 flex items-center justify-center shrink-0">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 uppercase tracking-tight">
                {step === 'choose_warehouse'
                  ? 'STAMPE MAGAZZINO — SCEGLI MAGAZZINO'
                  : selectedWarehouse === 'all'
                  ? 'STAMPE MAGAZZINO — TUTTI I MAGAZZINI'
                  : `STAMPE MAGAZZINO — ${WAREHOUSES[selectedWarehouse]?.name.toUpperCase()}`}
              </h3>
              <p className="text-xs font-bold uppercase text-slate-600">
                {step === 'choose_warehouse'
                  ? 'SELEZIONA IL MAGAZZINO DI INTERESSE PER PROCEDERE CON LA SCELTA DELL\'INTERVALLO DATE'
                  : 'SELEZIONA LA DATA DA (GIORNO - MESE - ANNO) A (GIORNO - MESE - ANNO) PER STAMPARE IL PDF CON LA GIACENZA'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            aria-label="Chiudi finestra stampe magazzino"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {step === 'choose_warehouse' ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 flex items-center justify-between gap-3">
                <div className="flex items-center space-x-2.5">
                  <Building2 className="w-5 h-5 text-blue-700 shrink-0" />
                  <span className="text-sm font-black uppercase text-blue-950">
                    FASE 1: SCEGLI IL SINGOLO MAGAZZINO DA STAMPARE IN PDF
                  </span>
                </div>
                <span className="text-xs font-extrabold uppercase px-2.5 py-1 rounded-lg bg-white text-blue-800 border border-blue-200">
                  11 MAGAZZINI D&apos;ISTITUTO
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {ORDERED_WAREHOUSE_IDS.map((whId) => {
                  const def = WAREHOUSES[whId];
                  const stats = warehouseItemCounts[whId];
                  return (
                    <button
                      key={whId}
                      type="button"
                      id={`btn-choose-print-warehouse-${whId}`}
                      onClick={() => {
                        setSelectedWarehouse(whId);
                        setStep('date_range');
                      }}
                      className={`p-4 rounded-2xl border-2 text-left transition-all hover:shadow-md hover:border-blue-500 cursor-pointer flex flex-col justify-between space-y-2.5 ${def.bgLight} ${def.cardBorder}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-2xl">{def.icon}</span>
                        <span className="text-xs font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-slate-800 tabular-nums">
                          {stats.refs} ART. • {stats.qty} PZ
                        </span>
                      </div>
                      <div>
                        <h4 className={`text-sm font-black uppercase ${def.textColor}`}>
                          {def.name.toUpperCase()}
                        </h4>
                        <p className="text-xs text-slate-600 font-medium mt-1 line-clamp-2 uppercase">
                          {def.description}
                        </p>
                      </div>
                      <span className="text-xs font-extrabold uppercase text-blue-700">
                        SCEGLI E IMPOSTA DA / A →
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Selected Warehouse Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center space-x-2.5">
                  {selectedWarehouse === 'all' ? (
                    <Boxes className="w-5 h-5 text-emerald-700 shrink-0" />
                  ) : (
                    <span className="text-xl">{WAREHOUSES[selectedWarehouse]?.icon}</span>
                  )}
                  <div>
                    <span className="text-[11px] font-extrabold uppercase text-slate-500 block">
                      AMBITO STAMPA GIACENZA PDF
                    </span>
                    <span className="text-sm sm:text-base font-black uppercase text-slate-900">
                      {selectedWarehouse === 'all'
                        ? 'TUTTI I MAGAZZINI DELL\'ISTITUTO'
                        : WAREHOUSES[selectedWarehouse]?.name.toUpperCase()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {initialMode === 'single' && (
                    <button
                      type="button"
                      id="btn-back-choose-warehouse"
                      onClick={() => setStep('choose_warehouse')}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-blue-50 text-blue-800 border border-blue-200 text-xs font-extrabold uppercase flex items-center space-x-1.5 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>CAMBIA MAGAZZINO</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Date Range Selector: DA (GIORNO - MESE - ANNO) A (GIORNO - MESE - ANNO) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* DA DATA */}
                <div className="p-4 rounded-2xl bg-white border-2 border-blue-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black uppercase text-blue-800">
                      DA (GIORNO - MESE - ANNO)
                    </span>
                    <span className="text-xs font-extrabold uppercase text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-200 tabular-nums">
                      {formatIsoToItalian(fromDate)}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">GIORNO</label>
                      <select
                        id="select-from-day"
                        value={fromParts.day}
                        onChange={(e) => setFromDate(buildIso(fromParts.year, fromParts.month, parseInt(e.target.value, 10)))}
                        className="w-full px-2.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-900"
                      >
                        {Array.from({ length: getDaysInMonth(fromParts.year, fromParts.month - 1) }, (_, i) => i + 1).map(d => (
                          <option key={d} value={d}>{String(d).padStart(2, '0')}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">MESE</label>
                      <select
                        id="select-from-month"
                        value={fromParts.month}
                        onChange={(e) => setFromDate(buildIso(fromParts.year, parseInt(e.target.value, 10), fromParts.day))}
                        className="w-full px-2.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-900"
                      >
                        {MONTH_NAMES.map((mName, idx) => (
                          <option key={mName} value={idx + 1}>{mName}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">ANNO</label>
                      <select
                        id="select-from-year"
                        value={fromParts.year}
                        onChange={(e) => setFromDate(buildIso(parseInt(e.target.value, 10), fromParts.month, fromParts.day))}
                        className="w-full px-2.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-900"
                      >
                        {yearsOptions.map(y => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* A DATA */}
                <div className="p-4 rounded-2xl bg-white border-2 border-emerald-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black uppercase text-emerald-800">
                      A (GIORNO - MESE - ANNO)
                    </span>
                    <span className="text-xs font-extrabold uppercase text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200 tabular-nums">
                      {formatIsoToItalian(toDate)}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">GIORNO</label>
                      <select
                        id="select-to-day"
                        value={toParts.day}
                        onChange={(e) => setToDate(buildIso(toParts.year, toParts.month, parseInt(e.target.value, 10)))}
                        className="w-full px-2.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-900"
                      >
                        {Array.from({ length: getDaysInMonth(toParts.year, toParts.month - 1) }, (_, i) => i + 1).map(d => (
                          <option key={d} value={d}>{String(d).padStart(2, '0')}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">MESE</label>
                      <select
                        id="select-to-month"
                        value={toParts.month}
                        onChange={(e) => setToDate(buildIso(toParts.year, parseInt(e.target.value, 10), toParts.day))}
                        className="w-full px-2.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-900"
                      >
                        {MONTH_NAMES.map((mName, idx) => (
                          <option key={mName} value={idx + 1}>{mName}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">ANNO</label>
                      <select
                        id="select-to-year"
                        value={toParts.year}
                        onChange={(e) => setToDate(buildIso(parseInt(e.target.value, 10), toParts.month, toParts.day))}
                        className="w-full px-2.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-900"
                      >
                        {yearsOptions.map(y => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Summary KPI Preview */}
              {intervalSummary && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                      <span className="text-[11px] font-extrabold uppercase text-slate-500 block">
                        ARTICOLI RILEVATI
                      </span>
                      <span className="text-xl font-black text-slate-900 tabular-nums">
                        {intervalSummary.totalItems}
                      </span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200">
                      <span className="text-[11px] font-extrabold uppercase text-blue-800 block">
                        MOVIMENTI NEL PERIODO
                      </span>
                      <span className="text-xl font-black text-blue-800 tabular-nums">
                        +{intervalSummary.totalInflowsQty} / -{intervalSummary.totalOutflowsQty}
                      </span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                      <span className="text-[11px] font-extrabold uppercase text-emerald-800 block">
                        GIACENZA AL {formatIsoToItalian(normalizedRange.end)}
                      </span>
                      <span className="text-xl font-black text-emerald-800 tabular-nums">
                        {intervalSummary.totalClosingQty} PZ
                      </span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200">
                      <span className="text-[11px] font-extrabold uppercase text-rose-800 block">
                        VALORE GIACENZA
                      </span>
                      <span className="text-xl font-black text-rose-800 font-mono tabular-nums">
                        € {intervalSummary.totalClosingValue.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {lastDownloadedFile && (
                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 flex items-center space-x-2 text-xs font-bold uppercase">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>PDF GENERATO E SCARICATO: {lastDownloadedFile}</span>
                    </div>
                  )}

                  {/* Preview Table */}
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-xs font-extrabold uppercase text-slate-800">
                      <span>
                        ANTEPRIMA GIACENZE DAL {formatIsoToItalian(normalizedRange.start)} AL {formatIsoToItalian(normalizedRange.end)}
                      </span>
                      <span>{intervalSummary.rows.length} VOCI</span>
                    </div>
                    <div className="max-h-64 overflow-y-auto overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 text-slate-700 font-extrabold uppercase border-b border-slate-200 sticky top-0">
                          <tr>
                            <th className="py-2 px-3">NUMERO ORDINE</th>
                            <th className="py-2 px-3">ARTICOLO</th>
                            <th className="py-2 px-3">MAGAZZINO</th>
                            <th className="py-2 px-3 text-right">GIAC. INIZ.</th>
                            <th className="py-2 px-3 text-right">CARICHI</th>
                            <th className="py-2 px-3 text-right">SCARICHI</th>
                            <th className="py-2 px-3 text-right">GIAC. FINALE</th>
                            <th className="py-2 px-3 text-right">VALORE</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {intervalSummary.rows.length === 0 ? (
                            <tr>
                              <td colSpan={8} className="py-8 text-center text-slate-500 font-bold uppercase">
                                NESSUN ARTICOLO PRESENTE NEL MAGAZZINO SELEZIONATO
                              </td>
                            </tr>
                          ) : (
                            intervalSummary.rows.map((row) => (
                              <tr key={row.item.id} className="hover:bg-slate-50">
                                <td className="py-2 px-3 font-mono font-bold text-slate-700">
                                  {row.item.orderNumber || '-'}
                                </td>
                                <td className="py-2 px-3 font-bold uppercase text-slate-900">{row.item.name}</td>
                                <td className="py-2 px-3 uppercase text-slate-600">{row.warehouseName}</td>
                                <td className="py-2 px-3 text-right tabular-nums text-slate-700">
                                  {row.openingQty} {row.item.unit}
                                </td>
                                <td className="py-2 px-3 text-right tabular-nums font-bold text-emerald-700">
                                  +{row.inflowsQty}
                                </td>
                                <td className="py-2 px-3 text-right tabular-nums font-bold text-rose-700">
                                  -{row.outflowsQty}
                                </td>
                                <td className="py-2 px-3 text-right tabular-nums font-black text-blue-900">
                                  {row.closingQty} {row.item.unit}
                                </td>
                                <td className="py-2 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                                  € {row.closingValue.toFixed(2)}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs sm:text-sm font-extrabold uppercase cursor-pointer"
          >
            CHIUDI
          </button>

          {step === 'date_range' && (
            <button
              type="button"
              id="btn-generate-inventory-interval-pdf"
              onClick={handleDownloadPdf}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-extrabold uppercase shadow-sm flex items-center space-x-2 cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              <span>STAMPA PDF GIACENZA ({formatIsoToItalian(normalizedRange.start)} - {formatIsoToItalian(normalizedRange.end)})</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
