import React, { useState, useMemo } from 'react';
import { InventoryItem, StockMovement, ItemCategory, SchoolLetterheadConfig } from '../types';
import { CATEGORY_LABELS } from '../data/mockData';
import { classifyWarehouse, getWarehouseBadgeInfo, WAREHOUSES } from '../utils/warehouseClassifier';
import { SchoolLetterhead } from './SchoolLetterhead';
import { 
  X, 
  Printer, 
  Calendar, 
  Layers, 
  Filter, 
  Download, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertTriangle,
  Cloud
} from 'lucide-react';

interface PrintInventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: InventoryItem[];
  movements: StockMovement[];
  letterheadConfig?: SchoolLetterheadConfig | null;
  onOpenLetterheadModal?: () => void;
}

export const PrintInventoryModal: React.FC<PrintInventoryModalProps> = ({
  isOpen,
  onClose,
  items,
  movements,
  letterheadConfig,
  onOpenLetterheadModal
}) => {
  if (!isOpen) return null;

  const [periodType, setPeriodType] = useState<'trimestrale' | 'annuale'>('trimestrale');
  const [selectedTrimester, setSelectedTrimester] = useState<'Q1' | 'Q2' | 'Q3' | 'Q4'>('Q3');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const trimesterLabels: Record<'Q1' | 'Q2' | 'Q3' | 'Q4', string> = {
    Q1: '1° Trimestre (Gennaio - Marzo 2026)',
    Q2: '2° Trimestre (Aprile - Giugno 2026)',
    Q3: '3° Trimestre (Luglio - Settembre 2026)',
    Q4: '4° Trimestre (Ottobre - Dicembre 2026)'
  };

  const periodTitle = periodType === 'trimestrale'
    ? trimesterLabels[selectedTrimester]
    : 'Inventario Annuale Consuntivo — Anno Scolastico 2025/2026';

  // Filter and sort items by ascending order sequence (ORD-01/26, ORD-02/26...)
  const filteredItems = useMemo(() => {
    const list = selectedCategory === 'all' ? [...items] : items.filter(i => i.category === selectedCategory);
    return list.sort((a, b) => {
      const matchA = (a.orderNumber || a.code).match(/ORD[- /]?0*(\d+)[/|-]?(\d*)/i);
      const matchB = (b.orderNumber || b.code).match(/ORD[- /]?0*(\d+)[/|-]?(\d*)/i);
      if (matchA && matchB) {
        const yrA = matchA[2] ? parseInt(matchA[2], 10) : 26;
        const yrB = matchB[2] ? parseInt(matchB[2], 10) : 26;
        if (yrA !== yrB) return yrA - yrB;
        return parseInt(matchA[1], 10) - parseInt(matchB[1], 10);
      }
      if (matchA) return -1;
      if (matchB) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [items, selectedCategory]);

  // Financial calculations
  const totalValue = useMemo(() => {
    return filteredItems.reduce((acc, item) => acc + (item.quantity * item.unitCostEstimate), 0);
  }, [filteredItems]);

  const totalQuantity = useMemo(() => {
    return filteredItems.reduce((acc, item) => acc + item.quantity, 0);
  }, [filteredItems]);

  const underThresholdCount = useMemo(() => {
    return filteredItems.filter(i => i.quantity <= i.minThreshold).length;
  }, [filteredItems]);

  // Financial breakdown by warehouse (11 Magazzini d'Istituto)
  const warehouseBreakdown = useMemo(() => {
    const stats: Record<string, { items: number; qty: number; value: number; under: number }> = {
      cittadella: { items: 0, qty: 0, value: 0, under: 0 },
      chimica: { items: 0, qty: 0, value: 0, under: 0 },
      estetiste: { items: 0, qty: 0, value: 0, under: 0 },
      serra: { items: 0, qty: 0, value: 0, under: 0 },
      informatica: { items: 0, qty: 0, value: 0, under: 0 },
      cantina: { items: 0, qty: 0, value: 0, under: 0 },
      azienda_agraria: { items: 0, qty: 0, value: 0, under: 0 },
      palestra_cittadella: { items: 0, qty: 0, value: 0, under: 0 },
      palestra_meda: { items: 0, qty: 0, value: 0, under: 0 },
      cucina_meda: { items: 0, qty: 0, value: 0, under: 0 },
      detersivi_meda: { items: 0, qty: 0, value: 0, under: 0 }
    };

    filteredItems.forEach(item => {
      const wh = item.warehouse || classifyWarehouse(item.building || item.location, item.name, item.category);
      const val = item.quantity * item.unitCostEstimate;
      const isUnder = item.quantity <= item.minThreshold;
      const targetWh = (wh === 'meda' ? 'cucina_meda' : wh) as keyof typeof stats;
      if (stats[targetWh]) {
        stats[targetWh].items += 1;
        stats[targetWh].qty += item.quantity;
        stats[targetWh].value += val;
        if (isUnder) stats[targetWh].under += 1;
      } else {
        stats.cittadella.items += 1;
        stats.cittadella.qty += item.quantity;
        stats.cittadella.value += val;
        if (isUnder) stats.cittadella.under += 1;
      }
    });

    return stats as {
      cittadella: { items: number; qty: number; value: number; under: number };
      chimica: { items: number; qty: number; value: number; under: number };
      estetiste: { items: number; qty: number; value: number; under: number };
      serra: { items: number; qty: number; value: number; under: number };
      informatica: { items: number; qty: number; value: number; under: number };
      cantina: { items: number; qty: number; value: number; under: number };
      azienda_agraria: { items: number; qty: number; value: number; under: number };
      palestra_cittadella: { items: number; qty: number; value: number; under: number };
      palestra_meda: { items: number; qty: number; value: number; under: number };
      cucina_meda: { items: number; qty: number; value: number; under: number };
      detersivi_meda: { items: number; qty: number; value: number; under: number };
    };
  }, [filteredItems]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-150 print:p-0 print:bg-white print:fixed print:inset-0">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden print:border-none print:shadow-none print:max-h-none print:max-w-none print:rounded-none">
        
        {/* Header Toolbar (hidden on print) */}
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50 print:hidden">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Stampa Magazzino (Trimestrale & Annuale)</h3>
              <p className="text-[11px] text-slate-500">Compito dell'Assistente Amministrativo (Inventario Scolastico)</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Period Selector Toggle */}
            <div className="flex bg-white border border-slate-200 rounded-lg p-0.5 text-xs font-semibold">
              <button
                onClick={() => setPeriodType('trimestrale')}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  periodType === 'trimestrale' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Trimestrale
              </button>
              <button
                onClick={() => setPeriodType('annuale')}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  periodType === 'annuale' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Annuale (A.S.)
              </button>
            </div>

            {/* Trimester Picker if Trimestrale */}
            {periodType === 'trimestrale' && (
              <select
                value={selectedTrimester}
                onChange={(e) => setSelectedTrimester(e.target.value as any)}
                className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
              >
                <option value="Q1">1° Trim. (Gen-Mar)</option>
                <option value="Q2">2° Trim. (Apr-Giu)</option>
                <option value="Q3">3° Trim. (Lug-Set)</option>
                <option value="Q4">4° Trim. (Ott-Dic)</option>
              </select>
            )}

            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700"
            >
              <option value="all">Tutte le Categorie</option>
              {Object.entries(CATEGORY_LABELS).map(([k, catObj]) => (
                <option key={k} value={k}>{catObj.label}</option>
              ))}
            </select>

            {onOpenLetterheadModal && (
              <button
                onClick={onOpenLetterheadModal}
                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold rounded-lg flex items-center space-x-1.5 transition-colors print:hidden"
                title="Gestisci carta intestata da Google Drive per questo modulo"
              >
                <Cloud className="w-3.5 h-3.5 text-indigo-600" />
                <span>Carta Intestata Drive</span>
              </button>
            )}

            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-xs flex items-center space-x-1.5 transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Stampa Prospetto</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Area */}
        <div className="flex-1 overflow-y-auto p-8 bg-white font-sans text-slate-800 space-y-6 print:p-6 print:overflow-visible">
          {/* Official Letterhead with Google Drive support */}
          <SchoolLetterhead 
            config={letterheadConfig}
            documentTypeBadge={periodType === 'trimestrale' ? 'Verbale Trimestrale' : 'Inventario Annuale'}
            subRightText={
              <div className="space-y-0.5">
                <p>Data Stampa: <strong>{new Date().toLocaleDateString('it-IT')}</strong></p>
                <p>Servizi Amministrativi</p>
              </div>
            }
          />

          {/* Title Banner */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Prospetto Ufficiale di Rilevazione Giacenze • Stampa Complessiva
              </span>
              <h2 className="text-base font-black text-slate-900">
                PROSPETTO DI MAGAZZINO: {periodTitle.toUpperCase()}
              </h2>
            </div>
            <div className="flex items-center space-x-3 text-xs text-slate-700">
              <div className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-center">
                <span className="text-[10px] text-slate-400 block font-bold">Referenze Totali</span>
                <strong className="text-slate-900">{filteredItems.length}</strong>
              </div>
              <div className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-center">
                <span className="text-[10px] text-slate-400 block font-bold">Pezzi Totali</span>
                <strong className="text-slate-900">{totalQuantity}</strong>
              </div>
              <div className="px-3 py-1.5 bg-indigo-50 border border-indigo-200 rounded-lg text-center">
                <span className="text-[10px] text-indigo-500 block font-bold">Valore Giacenza</span>
                <strong className="text-indigo-900 font-mono font-bold">€ {totalValue.toFixed(2)}</strong>
              </div>
            </div>
          </div>

          {/* Ripartizione Magazzini d'Istituto (9 Magazzini) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {/* 1. Cittadella */}
            <div className="p-2.5 bg-indigo-50/60 rounded-xl border border-indigo-200 flex items-center justify-between">
              <div className="flex items-center space-x-2 min-w-0">
                <span className="text-lg shrink-0">🏛️</span>
                <div className="truncate">
                  <h4 className="font-bold text-indigo-950 truncate">Magazzino Cittadella</h4>
                  <p className="text-[10px] text-indigo-700 truncate">Detersivi • Cancelleria</p>
                </div>
              </div>
              <div className="text-right shrink-0 ml-1.5">
                <span className="font-mono font-black text-indigo-950 block">€ {warehouseBreakdown.cittadella.value.toFixed(2)}</span>
                <span className="text-[10px] text-indigo-700 font-semibold">{warehouseBreakdown.cittadella.items} ref • {warehouseBreakdown.cittadella.qty} pz</span>
              </div>
            </div>

            {/* 2. Chimica sede */}
            <div className="p-2.5 bg-purple-50/60 rounded-xl border border-purple-200 flex items-center justify-between">
              <div className="flex items-center space-x-2 min-w-0">
                <span className="text-lg shrink-0">🧪</span>
                <div className="truncate">
                  <h4 className="font-bold text-purple-950 truncate">Magazzino Chimica sede</h4>
                  <p className="text-[10px] text-purple-800 truncate">Reagenti • Vetreria chimica</p>
                </div>
              </div>
              <div className="text-right shrink-0 ml-1.5">
                <span className="font-mono font-black text-purple-950 block">€ {warehouseBreakdown.chimica.value.toFixed(2)}</span>
                <span className="text-[10px] text-purple-800 font-semibold">{warehouseBreakdown.chimica.items} ref • {warehouseBreakdown.chimica.qty} pz</span>
              </div>
            </div>

            {/* 3. Estetiste */}
            <div className="p-2.5 bg-pink-50/60 rounded-xl border border-pink-200 flex items-center justify-between">
              <div className="flex items-center space-x-2 min-w-0">
                <span className="text-lg shrink-0">💅</span>
                <div className="truncate">
                  <h4 className="font-bold text-pink-950 truncate">Magazzino Estetiste</h4>
                  <p className="text-[10px] text-pink-800 truncate">Estetica • Cosmesi • Benessere</p>
                </div>
              </div>
              <div className="text-right shrink-0 ml-1.5">
                <span className="font-mono font-black text-pink-950 block">€ {warehouseBreakdown.estetiste.value.toFixed(2)}</span>
                <span className="text-[10px] text-pink-800 font-semibold">{warehouseBreakdown.estetiste.items} ref • {warehouseBreakdown.estetiste.qty} pz</span>
              </div>
            </div>

            {/* 4. Serra */}
            <div className="p-2.5 bg-emerald-50/60 rounded-xl border border-emerald-200 flex items-center justify-between">
              <div className="flex items-center space-x-2 min-w-0">
                <span className="text-lg shrink-0">🌱</span>
                <div className="truncate">
                  <h4 className="font-bold text-emerald-950 truncate">Magazzino Serra</h4>
                  <p className="text-[10px] text-emerald-800 truncate">Florovivaismo • Substrati</p>
                </div>
              </div>
              <div className="text-right shrink-0 ml-1.5">
                <span className="font-mono font-black text-emerald-950 block">€ {warehouseBreakdown.serra.value.toFixed(2)}</span>
                <span className="text-[10px] text-emerald-800 font-semibold">{warehouseBreakdown.serra.items} ref • {warehouseBreakdown.serra.qty} pz</span>
              </div>
            </div>

            {/* 5. Informatica */}
            <div className="p-2.5 bg-cyan-50/60 rounded-xl border border-cyan-200 flex items-center justify-between">
              <div className="flex items-center space-x-2 min-w-0">
                <span className="text-lg shrink-0">💻</span>
                <div className="truncate">
                  <h4 className="font-bold text-cyan-950 truncate">Magazzino Informatica</h4>
                  <p className="text-[10px] text-cyan-800 truncate">Server • Reti • Toner</p>
                </div>
              </div>
              <div className="text-right shrink-0 ml-1.5">
                <span className="font-mono font-black text-cyan-950 block">€ {warehouseBreakdown.informatica.value.toFixed(2)}</span>
                <span className="text-[10px] text-cyan-800 font-semibold">{warehouseBreakdown.informatica.items} ref • {warehouseBreakdown.informatica.qty} pz</span>
              </div>
            </div>

            {/* 6. Magazzino Cantina */}
            <div className="p-2.5 bg-rose-50/60 rounded-xl border border-rose-200 flex items-center justify-between">
              <div className="flex items-center space-x-2 min-w-0">
                <span className="text-lg shrink-0">🍷</span>
                <div className="truncate">
                  <h4 className="font-bold text-rose-950 truncate">Magazzino Cantina</h4>
                  <p className="text-[10px] text-rose-800 truncate">Enologia • Bottiglie • Mosti</p>
                </div>
              </div>
              <div className="text-right shrink-0 ml-1.5">
                <span className="font-mono font-black text-rose-950 block">€ {warehouseBreakdown.cantina.value.toFixed(2)}</span>
                <span className="text-[10px] text-rose-800 font-semibold">{warehouseBreakdown.cantina.items} ref • {warehouseBreakdown.cantina.qty} pz</span>
              </div>
            </div>

            {/* 7. Azienda agraria */}
            <div className="p-2.5 bg-amber-50/60 rounded-xl border border-amber-300 flex items-center justify-between">
              <div className="flex items-center space-x-2 min-w-0">
                <span className="text-lg shrink-0">🚜</span>
                <div className="truncate">
                  <h4 className="font-bold text-amber-950 truncate">Magazzino Azienda agraria</h4>
                  <p className="text-[10px] text-amber-800 truncate">Mezzi • Concimi • Irrigazione</p>
                </div>
              </div>
              <div className="text-right shrink-0 ml-1.5">
                <span className="font-mono font-black text-amber-950 block">€ {warehouseBreakdown.azienda_agraria.value.toFixed(2)}</span>
                <span className="text-[10px] text-amber-800 font-semibold">{warehouseBreakdown.azienda_agraria.items} ref • {warehouseBreakdown.azienda_agraria.qty} pz</span>
              </div>
            </div>

            {/* 8. Palestra Cittadella */}
            <div className="p-2.5 bg-orange-50/60 rounded-xl border border-orange-200 flex items-center justify-between">
              <div className="flex items-center space-x-2 min-w-0">
                <span className="text-lg shrink-0">🏀</span>
                <div className="truncate">
                  <h4 className="font-bold text-orange-950 truncate">Magazzino Palestra Cittadella</h4>
                  <p className="text-[10px] text-orange-800 truncate">Attrezzi • Palloni • Fitness</p>
                </div>
              </div>
              <div className="text-right shrink-0 ml-1.5">
                <span className="font-mono font-black text-orange-950 block">€ {warehouseBreakdown.palestra_cittadella.value.toFixed(2)}</span>
                <span className="text-[10px] text-orange-800 font-semibold">{warehouseBreakdown.palestra_cittadella.items} ref • {warehouseBreakdown.palestra_cittadella.qty} pz</span>
              </div>
            </div>

            {/* 9. Palestra Meda */}
            <div className="p-2.5 bg-lime-50/60 rounded-xl border border-lime-200 flex items-center justify-between">
              <div className="flex items-center space-x-2 min-w-0">
                <span className="text-lg shrink-0">⚽</span>
                <div className="truncate">
                  <h4 className="font-bold text-lime-950 truncate">Magazzino Palestra Meda</h4>
                  <p className="text-[10px] text-lime-800 truncate">Volley • Calcetto • Ginnica</p>
                </div>
              </div>
              <div className="text-right shrink-0 ml-1.5">
                <span className="font-mono font-black text-lime-950 block">€ {warehouseBreakdown.palestra_meda.value.toFixed(2)}</span>
                <span className="text-[10px] text-lime-800 font-semibold">{warehouseBreakdown.palestra_meda.items} ref • {warehouseBreakdown.palestra_meda.qty} pz</span>
              </div>
            </div>

            {/* 8. Cucina Meda */}
            <div className="p-2.5 bg-amber-50/60 rounded-xl border border-amber-200 flex items-center justify-between">
              <div className="flex items-center space-x-2 min-w-0">
                <span className="text-lg shrink-0">🍳</span>
                <div className="truncate">
                  <h4 className="font-bold text-amber-950 truncate">Magazzino Cucina Meda</h4>
                  <p className="text-[10px] text-amber-800 truncate">Cucina • Sala • Alimenti</p>
                </div>
              </div>
              <div className="text-right shrink-0 ml-1.5">
                <span className="font-mono font-black text-amber-950 block">€ {warehouseBreakdown.cucina_meda.value.toFixed(2)}</span>
                <span className="text-[10px] text-amber-800 font-semibold">{warehouseBreakdown.cucina_meda.items} ref • {warehouseBreakdown.cucina_meda.qty} pz</span>
              </div>
            </div>

            {/* 9. Detersivi Meda */}
            <div className="p-2.5 bg-teal-50/60 rounded-xl border border-teal-200 flex items-center justify-between">
              <div className="flex items-center space-x-2 min-w-0">
                <span className="text-lg shrink-0">🧼</span>
                <div className="truncate">
                  <h4 className="font-bold text-teal-950 truncate">Magazzino detersivi Meda</h4>
                  <p className="text-[10px] text-teal-800 truncate">Detersivi • Igiene • Pulizie</p>
                </div>
              </div>
              <div className="text-right shrink-0 ml-1.5">
                <span className="font-mono font-black text-teal-950 block">€ {warehouseBreakdown.detersivi_meda.value.toFixed(2)}</span>
                <span className="text-[10px] text-teal-800 font-semibold">{warehouseBreakdown.detersivi_meda.items} ref • {warehouseBreakdown.detersivi_meda.qty} pz</span>
              </div>
            </div>
          </div>

          {/* Inventory Items Table */}
          <div className="border border-slate-300 rounded-xl overflow-hidden">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-300">
                <tr>
                  <th className="py-2.5 px-3">Ordine / Codice</th>
                  <th className="py-2.5 px-3">Nome Articolo</th>
                  <th className="py-2.5 px-3">Categoria</th>
                  <th className="py-2.5 px-3">Magazzino / Ubicazione</th>
                  <th className="py-2.5 px-3 text-right">Soglia Min.</th>
                  <th className="py-2.5 px-3 text-right">Giacenza</th>
                  <th className="py-2.5 px-3 text-right">Prezzo Unit.</th>
                  <th className="py-2.5 px-3 text-right">Valore Totale</th>
                  <th className="py-2.5 px-3 text-center">Stato</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredItems.map((item) => {
                  const isUnder = item.quantity <= item.minThreshold;
                  const itemTotal = item.quantity * item.unitCostEstimate;
                  const whBadge = getWarehouseBadgeInfo(item.building || item.location);

                  return (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-mono font-semibold text-slate-700">{item.orderNumber || item.code}</td>
                      <td className="py-2 px-3 font-bold text-slate-900">{item.name}</td>
                      <td className="py-2 px-3 text-slate-600">{CATEGORY_LABELS[item.category]?.label || item.category}</td>
                      <td className="py-2 px-3 text-slate-500 text-[11px]">
                        <div className="space-y-0.5">
                          <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold border ${whBadge.badgeClass}`}>
                            <span>{whBadge.icon}</span>
                            <span>{whBadge.name}</span>
                          </span>
                          <div className="font-medium text-slate-800">{item.location}</div>
                          <div className="text-[10px] text-slate-400">{item.building}</div>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right text-slate-500">{item.minThreshold} {item.unit}</td>
                      <td className="py-2 px-3 text-right font-black text-slate-900">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-slate-600">€ {item.unitCostEstimate.toFixed(2)}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">€ {itemTotal.toFixed(2)}</td>
                      <td className="py-2 px-3 text-center">
                        {isUnder ? (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                            Sottoscorta
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            Regolare
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-50 font-bold border-t-2 border-slate-300 text-slate-900">
                <tr className="border-b border-slate-200 bg-indigo-50/40 text-indigo-950">
                  <td colSpan={5} className="py-2 px-3 text-right uppercase text-[11px]">
                    🏛️ Subtotale Magazzino Cittadella ({warehouseBreakdown.cittadella.items} articoli):
                  </td>
                  <td className="py-2 px-3 text-right font-bold text-indigo-950">{warehouseBreakdown.cittadella.qty} pz</td>
                  <td></td>
                  <td className="py-2 px-3 text-right font-mono text-indigo-950 font-bold">
                    € {warehouseBreakdown.cittadella.value.toFixed(2)}
                  </td>
                  <td className="text-center text-[10px] text-indigo-700">
                    {warehouseBreakdown.cittadella.under > 0 ? `${warehouseBreakdown.cittadella.under} sottoscorta` : 'Regolare'}
                  </td>
                </tr>
                <tr className="border-b border-slate-200 bg-purple-50/40 text-purple-950">
                  <td colSpan={5} className="py-2 px-3 text-right uppercase text-[11px]">
                    🧪 Subtotale Magazzino Chimica sede ({warehouseBreakdown.chimica.items} articoli):
                  </td>
                  <td className="py-2 px-3 text-right font-bold text-purple-950">{warehouseBreakdown.chimica.qty} pz</td>
                  <td></td>
                  <td className="py-2 px-3 text-right font-mono text-purple-950 font-bold">
                    € {warehouseBreakdown.chimica.value.toFixed(2)}
                  </td>
                  <td className="text-center text-[10px] text-purple-800">
                    {warehouseBreakdown.chimica.under > 0 ? `${warehouseBreakdown.chimica.under} sottoscorta` : 'Regolare'}
                  </td>
                </tr>
                <tr className="border-b border-slate-200 bg-pink-50/40 text-pink-950">
                  <td colSpan={5} className="py-2 px-3 text-right uppercase text-[11px]">
                    💅 Subtotale Magazzino Estetiste ({warehouseBreakdown.estetiste.items} articoli):
                  </td>
                  <td className="py-2 px-3 text-right font-bold text-pink-950">{warehouseBreakdown.estetiste.qty} pz</td>
                  <td></td>
                  <td className="py-2 px-3 text-right font-mono text-pink-950 font-bold">
                    € {warehouseBreakdown.estetiste.value.toFixed(2)}
                  </td>
                  <td className="text-center text-[10px] text-pink-800">
                    {warehouseBreakdown.estetiste.under > 0 ? `${warehouseBreakdown.estetiste.under} sottoscorta` : 'Regolare'}
                  </td>
                </tr>
                <tr className="border-b border-slate-200 bg-emerald-50/40 text-emerald-950">
                  <td colSpan={5} className="py-2 px-3 text-right uppercase text-[11px]">
                    🌱 Subtotale Magazzino Serra ({warehouseBreakdown.serra.items} articoli):
                  </td>
                  <td className="py-2 px-3 text-right font-bold text-emerald-950">{warehouseBreakdown.serra.qty} pz</td>
                  <td></td>
                  <td className="py-2 px-3 text-right font-mono text-emerald-950 font-bold">
                    € {warehouseBreakdown.serra.value.toFixed(2)}
                  </td>
                  <td className="text-center text-[10px] text-emerald-800">
                    {warehouseBreakdown.serra.under > 0 ? `${warehouseBreakdown.serra.under} sottoscorta` : 'Regolare'}
                  </td>
                </tr>
                <tr className="border-b border-slate-200 bg-cyan-50/40 text-cyan-950">
                  <td colSpan={5} className="py-2 px-3 text-right uppercase text-[11px]">
                    💻 Subtotale Magazzino Informatica ({warehouseBreakdown.informatica.items} articoli):
                  </td>
                  <td className="py-2 px-3 text-right font-bold text-cyan-950">{warehouseBreakdown.informatica.qty} pz</td>
                  <td></td>
                  <td className="py-2 px-3 text-right font-mono text-cyan-950 font-bold">
                    € {warehouseBreakdown.informatica.value.toFixed(2)}
                  </td>
                  <td className="text-center text-[10px] text-cyan-800">
                    {warehouseBreakdown.informatica.under > 0 ? `${warehouseBreakdown.informatica.under} sottoscorta` : 'Regolare'}
                  </td>
                </tr>
                <tr className="border-b border-slate-200 bg-rose-50/40 text-rose-950">
                  <td colSpan={5} className="py-2 px-3 text-right uppercase text-[11px]">
                    🍷 Subtotale Magazzino Cantina ({warehouseBreakdown.cantina.items} articoli):
                  </td>
                  <td className="py-2 px-3 text-right font-bold text-rose-950">{warehouseBreakdown.cantina.qty} pz</td>
                  <td></td>
                  <td className="py-2 px-3 text-right font-mono text-rose-950 font-bold">
                    € {warehouseBreakdown.cantina.value.toFixed(2)}
                  </td>
                  <td className="text-center text-[10px] text-rose-800">
                    {warehouseBreakdown.cantina.under > 0 ? `${warehouseBreakdown.cantina.under} sottoscorta` : 'Regolare'}
                  </td>
                </tr>
                <tr className="border-b border-slate-200 bg-amber-50/40 text-amber-950">
                  <td colSpan={5} className="py-2 px-3 text-right uppercase text-[11px]">
                    🚜 Subtotale Magazzino Azienda agraria ({warehouseBreakdown.azienda_agraria.items} articoli):
                  </td>
                  <td className="py-2 px-3 text-right font-bold text-amber-950">{warehouseBreakdown.azienda_agraria.qty} pz</td>
                  <td></td>
                  <td className="py-2 px-3 text-right font-mono text-amber-950 font-bold">
                    € {warehouseBreakdown.azienda_agraria.value.toFixed(2)}
                  </td>
                  <td className="text-center text-[10px] text-amber-800">
                    {warehouseBreakdown.azienda_agraria.under > 0 ? `${warehouseBreakdown.azienda_agraria.under} sottoscorta` : 'Regolare'}
                  </td>
                </tr>
                <tr className="border-b border-slate-200 bg-orange-50/40 text-orange-950">
                  <td colSpan={5} className="py-2 px-3 text-right uppercase text-[11px]">
                    🏀 Subtotale Magazzino Palestra Cittadella ({warehouseBreakdown.palestra_cittadella.items} articoli):
                  </td>
                  <td className="py-2 px-3 text-right font-bold text-orange-950">{warehouseBreakdown.palestra_cittadella.qty} pz</td>
                  <td></td>
                  <td className="py-2 px-3 text-right font-mono text-orange-950 font-bold">
                    € {warehouseBreakdown.palestra_cittadella.value.toFixed(2)}
                  </td>
                  <td className="text-center text-[10px] text-orange-800">
                    {warehouseBreakdown.palestra_cittadella.under > 0 ? `${warehouseBreakdown.palestra_cittadella.under} sottoscorta` : 'Regolare'}
                  </td>
                </tr>
                <tr className="border-b border-slate-200 bg-lime-50/40 text-lime-950">
                  <td colSpan={5} className="py-2 px-3 text-right uppercase text-[11px]">
                    ⚽ Subtotale Magazzino Palestra Meda ({warehouseBreakdown.palestra_meda.items} articoli):
                  </td>
                  <td className="py-2 px-3 text-right font-bold text-lime-950">{warehouseBreakdown.palestra_meda.qty} pz</td>
                  <td></td>
                  <td className="py-2 px-3 text-right font-mono text-lime-950 font-bold">
                    € {warehouseBreakdown.palestra_meda.value.toFixed(2)}
                  </td>
                  <td className="text-center text-[10px] text-lime-800">
                    {warehouseBreakdown.palestra_meda.under > 0 ? `${warehouseBreakdown.palestra_meda.under} sottoscorta` : 'Regolare'}
                  </td>
                </tr>
                <tr className="border-b border-slate-200 bg-amber-50/40 text-amber-950">
                  <td colSpan={5} className="py-2 px-3 text-right uppercase text-[11px]">
                    🍳 Subtotale Magazzino Cucina Meda ({warehouseBreakdown.cucina_meda.items} articoli):
                  </td>
                  <td className="py-2 px-3 text-right font-bold text-amber-950">{warehouseBreakdown.cucina_meda.qty} pz</td>
                  <td></td>
                  <td className="py-2 px-3 text-right font-mono text-amber-950 font-bold">
                    € {warehouseBreakdown.cucina_meda.value.toFixed(2)}
                  </td>
                  <td className="text-center text-[10px] text-amber-800">
                    {warehouseBreakdown.cucina_meda.under > 0 ? `${warehouseBreakdown.cucina_meda.under} sottoscorta` : 'Regolare'}
                  </td>
                </tr>
                <tr className="border-b border-slate-200 bg-teal-50/40 text-teal-950">
                  <td colSpan={5} className="py-2 px-3 text-right uppercase text-[11px]">
                    🧼 Subtotale Magazzino detersivi Meda ({warehouseBreakdown.detersivi_meda.items} articoli):
                  </td>
                  <td className="py-2 px-3 text-right font-bold text-teal-950">{warehouseBreakdown.detersivi_meda.qty} pz</td>
                  <td></td>
                  <td className="py-2 px-3 text-right font-mono text-teal-950 font-bold">
                    € {warehouseBreakdown.detersivi_meda.value.toFixed(2)}
                  </td>
                  <td className="text-center text-[10px] text-teal-800">
                    {warehouseBreakdown.detersivi_meda.under > 0 ? `${warehouseBreakdown.detersivi_meda.under} sottoscorta` : 'Regolare'}
                  </td>
                </tr>
                <tr className="bg-slate-100 font-black">
                  <td colSpan={5} className="py-2.5 px-3 text-right uppercase">
                    TOTALI GENERALI INVENTARIO (COMPLESSIVO ISTITUTO):
                  </td>
                  <td className="py-2.5 px-3 text-right font-black text-slate-900">{totalQuantity} pz</td>
                  <td></td>
                  <td className="py-2.5 px-3 text-right font-mono text-indigo-800 font-extrabold text-sm">
                    € {totalValue.toFixed(2)}
                  </td>
                  <td className="text-center text-[10px] text-slate-600">
                    {underThresholdCount > 0 ? `${underThresholdCount} da reintegrare` : 'Tutto a norma'}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Validation & Attestation */}
          <div className="text-[11px] text-slate-600 bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1">
            <p className="font-bold text-slate-800">Attestazione di Riconciliazione Inventariale:</p>
            <p>
              I sottoscritti attestano che le giacenze fisiche sopra riportate corrispondono alle registrazioni di carico e scarico 
              effettuate nel periodo di riferimento e alle risultanze dei buoni d'ordine fornitore e delle bolle di consegna (DDT).
            </p>
          </div>

          {/* 3 Signatures Block */}
          <div className="pt-6 grid grid-cols-3 gap-6 text-center text-xs text-slate-700">
            <div className="border-t border-slate-400 pt-2">
              <p className="font-bold">Il Referente di Magazzino</p>
              <p className="text-[10px] text-slate-500">(Verifica materiale & giacenze fisiche)</p>
              <div className="h-10 flex items-center justify-center font-serif italic text-slate-400">
                (Firma)
              </div>
            </div>
            <div className="border-t border-slate-400 pt-2">
              <p className="font-bold">L'Assistente Amministrativo</p>
              <p className="text-[10px] text-slate-500">(Ufficio Acquisti & Inventario)</p>
              <div className="h-10 flex items-center justify-center font-serif italic text-slate-400">
                (Firma)
              </div>
            </div>
            <div className="border-t border-slate-400 pt-2">
              <p className="font-bold">Il Direttore S.G.A.</p>
              <p className="text-[10px] text-slate-500">(Visto di conformità contabile)</p>
              <div className="h-10 flex items-center justify-center font-serif italic text-slate-400">
                Il D.S.G.A.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
