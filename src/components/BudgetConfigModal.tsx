import React, { useState, useEffect } from 'react';
import { 
  X, 
  Coins, 
  Plus, 
  Trash2, 
  RotateCcw, 
  CheckCircle2, 
  Calculator, 
  AlertCircle,
  Calendar,
  Layers,
  Save
} from 'lucide-react';
import { SchoolBudget } from '../types';
import { SCHOOL_BUDGET_DATA } from '../data/mockData';
import { ensureRequiredProgrammaAnnualeChapters } from '../utils/budgetUtils';

interface BudgetConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  budget: SchoolBudget;
  onSaveBudget: (updatedBudget: SchoolBudget) => void;
}

export const BudgetConfigModal: React.FC<BudgetConfigModalProps> = ({
  isOpen,
  onClose,
  budget,
  onSaveBudget
}) => {
  const normalizedInitial = ensureRequiredProgrammaAnnualeChapters(
    budget?.chapters && budget.chapters.length > 0 ? budget : SCHOOL_BUDGET_DATA
  );

  const [schoolYear, setSchoolYear] = useState(normalizedInitial.schoolYear || '2026/27');
  const [totalAllocated, setTotalAllocated] = useState<number>(normalizedInitial.totalAllocated || 0);
  const [totalSpent, setTotalSpent] = useState<number>(normalizedInitial.totalSpent || 0);
  const [totalCommitted, setTotalCommitted] = useState<number>(normalizedInitial.totalCommitted || 0);
  const [chapters, setChapters] = useState(normalizedInitial.chapters.map(c => ({ ...c })));

  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newAllocated, setNewAllocated] = useState<number>(1000);
  const [confirmZeroReset, setConfirmZeroReset] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const normalized = ensureRequiredProgrammaAnnualeChapters(
        budget?.chapters && budget.chapters.length > 0 ? budget : SCHOOL_BUDGET_DATA
      );
      setSchoolYear(normalized.schoolYear || '2026/27');
      setTotalAllocated(normalized.totalAllocated || 0);
      setTotalSpent(normalized.totalSpent || 0);
      setTotalCommitted(normalized.totalCommitted || 0);
      setChapters(normalized.chapters.map(c => ({ ...c })));
      setConfirmZeroReset(false);
    }
  }, [isOpen, budget]);

  if (!isOpen) return null;

  // Auto-calculate sum of chapters
  const sumChaptersAllocated = chapters.reduce((acc, c) => acc + (Number(c.allocated) || 0), 0);
  const sumChaptersSpent = chapters.reduce((acc, c) => acc + (Number(c.spent) || 0), 0);

  const handleUpdateChapter = (index: number, field: 'code' | 'name' | 'allocated' | 'spent', value: any) => {
    const updated = [...chapters];
    updated[index] = {
      ...updated[index],
      [field]: field === 'allocated' || field === 'spent' ? Math.max(0, Number(value) || 0) : value
    };
    setChapters(updated);
  };

  const handleDeleteChapter = (index: number) => {
    setChapters(chapters.filter((_, i) => i !== index));
  };

  const handleAddChapter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim() || !newName.trim()) return;

    setChapters([
      ...chapters,
      {
        code: newCode.trim().toUpperCase(),
        name: newName.trim(),
        allocated: Math.max(0, Number(newAllocated) || 0),
        spent: 0
      }
    ]);

    setNewCode('');
    setNewName('');
    setNewAllocated(1000);
  };

  const handleSyncTotalWithChapters = () => {
    setTotalAllocated(sumChaptersAllocated);
  };

  const handleZeroSpentAndCommitted = () => {
    setTotalSpent(0);
    setTotalCommitted(0);
    setChapters(chapters.map(c => ({ ...c, spent: 0 })));
    setConfirmZeroReset(false);
  };

  const handleSave = () => {
    const updated: SchoolBudget = {
      schoolYear: schoolYear.trim() || '2025/2026',
      totalAllocated: Number(totalAllocated) || 0,
      totalSpent: Number(totalSpent) || 0,
      totalCommitted: Number(totalCommitted) || 0,
      chapters: chapters.map(c => ({
        code: c.code.trim().toUpperCase(),
        name: c.name.trim(),
        allocated: Number(c.allocated) || 0,
        spent: Number(c.spent) || 0
      }))
    };

    onSaveBudget(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Crea / Modifica Budget & Capitoli di Bilancio (P.A.)
              </h3>
              <p className="text-[11px] text-slate-500">
                Imposta o aggiorna lo stanziamento annuale e i capitoli di spesa del Programma Annuale
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1 text-xs">
          {/* Section 1: Anno Scolastico & Budget Complessivo */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
            <h4 className="font-bold text-slate-900 flex items-center space-x-2 text-xs">
              <Calendar className="w-4 h-4 text-indigo-600" />
              <span>Dati Generali del Programma Annuale</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Anno Scolastico di Riferimento
                </label>
                <input
                  type="text"
                  value={schoolYear}
                  onChange={(e) => setSchoolYear(e.target.value)}
                  placeholder="Es. 2025/2026 oppure 2026/2027"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold text-slate-700">
                    Budget Stanziato Totale (€)
                  </label>
                  {totalAllocated !== sumChaptersAllocated && (
                    <button
                      type="button"
                      onClick={handleSyncTotalWithChapters}
                      className="text-[10px] text-indigo-600 hover:underline flex items-center space-x-1"
                      title="Imposta il totale pari alla somma dei singoli capitoli"
                    >
                      <Calculator className="w-3 h-3" />
                      <span>Usa somma capitoli (€ {sumChaptersAllocated.toLocaleString('it-IT')})</span>
                    </button>
                  )}
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-slate-400 font-semibold">€</span>
                  <input
                    type="number"
                    step="500"
                    min="0"
                    value={totalAllocated}
                    onChange={(e) => setTotalAllocated(Number(e.target.value))}
                    className="w-full pl-8 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-800 font-mono font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200 text-slate-600">
              <div className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-slate-200">
                <span className="text-[11px]">Spesa Totale Erogata:</span>
                <strong className="font-mono text-slate-900">€ {totalSpent.toFixed(2)}</strong>
              </div>
              <div className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-slate-200">
                <span className="text-[11px]">Budget Residuo Disponibile:</span>
                <strong className={`font-mono ${totalAllocated - totalSpent >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                  € {(totalAllocated - totalSpent).toFixed(2)}
                </strong>
              </div>
            </div>

            {(totalSpent > 0 || totalCommitted > 0) && (
              <div className="pt-1">
                {!confirmZeroReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmZeroReset(true)}
                    className="px-2.5 py-1.5 text-[11px] font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg flex items-center space-x-1.5 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Azzera spese e impegni a € 0,00 (per inizio nuovo anno scolastico)</span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 p-2 bg-amber-50 border border-amber-300 rounded-lg">
                    <span className="text-[11px] font-semibold text-amber-900">
                      Confermi l&apos;azzeramento di spese e impegni a € 0,00?
                    </span>
                    <button
                      type="button"
                      onClick={handleZeroSpentAndCommitted}
                      className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold rounded-md cursor-pointer"
                    >
                      Sì, azzera
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmZeroReset(false)}
                      className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-[11px] font-semibold rounded-md cursor-pointer"
                    >
                      Annulla
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Section 2: Capitoli di Spesa */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-bold text-slate-900 flex items-center space-x-2 text-xs">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  <span>Schede Illustrative / Capitoli Programma Annuale ({chapters.length})</span>
                </h4>
                <p className="text-[11px] text-slate-500">
                  Ogni ordine concluso scarica automaticamente il budget generale e la singola scheda P.A. fino a nuova integrazione DSGA (totale speso capitoli: € {sumChaptersSpent.toFixed(2)})
                </p>
              </div>

              <div className="text-right">
                <span className="text-[10px] text-slate-500 block">Somma Stanziamenti:</span>
                <strong className="font-mono text-indigo-700 text-xs">
                  € {sumChaptersAllocated.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                </strong>
              </div>
            </div>

            {/* Existing Chapters Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
              <div className="max-h-56 overflow-y-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-100/90 text-slate-700 font-bold border-b border-slate-200 sticky top-0 z-10 text-[11px]">
                    <tr>
                      <th className="py-2 px-3 w-20">Codice</th>
                      <th className="py-2 px-3">Descrizione Scheda P.A.</th>
                      <th className="py-2 px-3 text-right w-28">Stanziato (€)</th>
                      <th className="py-2 px-2 text-right w-24">Scaricato (€)</th>
                      <th className="py-2 px-2 text-right w-24">Residuo (€)</th>
                      <th className="py-2 px-2 text-center w-12">Azioni</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {chapters.map((ch, idx) => {
                      const chRemaining = (Number(ch.allocated) || 0) - (Number(ch.spent) || 0);
                      return (
                      <tr key={idx} className="hover:bg-slate-50 text-xs">
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={ch.code}
                            onChange={(e) => handleUpdateChapter(idx, 'code', e.target.value)}
                            className="w-full px-2 py-1 bg-white border border-slate-200 rounded font-mono font-bold text-indigo-900 uppercase text-[11px]"
                          />
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={ch.name}
                            onChange={(e) => handleUpdateChapter(idx, 'name', e.target.value)}
                            className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-slate-800 text-[11px]"
                          />
                        </td>
                        <td className="py-2 px-3 text-right">
                          <input
                            type="number"
                            step="100"
                            min="0"
                            value={ch.allocated}
                            onChange={(e) => handleUpdateChapter(idx, 'allocated', e.target.value)}
                            className="w-full px-2 py-1 bg-white border border-slate-200 rounded font-mono text-right font-semibold text-slate-800 text-[11px]"
                          />
                        </td>
                        <td className="py-2 px-2 text-right font-mono font-semibold text-slate-700 text-[11px] whitespace-nowrap">
                          € {(Number(ch.spent) || 0).toFixed(2)}
                        </td>
                        <td className={`py-2 px-2 text-right font-mono font-bold text-[11px] whitespace-nowrap ${chRemaining >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                          € {chRemaining.toFixed(2)}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteChapter(idx)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 transition-colors"
                            title="Rimuovi capitolo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                      );
                    })}
                    {chapters.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-slate-400">
                          Nessun capitolo inserito. Aggiungi il primo capitolo qui sotto.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Add New Chapter Row */}
            <form onSubmit={handleAddChapter} className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl space-y-2">
              <span className="text-[11px] font-bold text-indigo-950 block">
                + Aggiungi Nuovo Capitolo di Spesa
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    placeholder="Es. A02/01"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-indigo-200 rounded-lg text-slate-800 font-mono text-xs uppercase"
                  />
                </div>
                <div className="sm:col-span-5">
                  <input
                    type="text"
                    placeholder="Denominazione capitolo..."
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-indigo-200 rounded-lg text-slate-800 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <input
                    type="number"
                    placeholder="€"
                    step="100"
                    min="0"
                    value={newAllocated}
                    onChange={(e) => setNewAllocated(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 bg-white border border-indigo-200 rounded-lg text-slate-800 font-mono text-xs text-right"
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    disabled={!newCode.trim() || !newName.trim()}
                    className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold rounded-lg flex items-center justify-center space-x-1 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Inserisci</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-300 text-slate-700 font-medium text-xs rounded-xl hover:bg-slate-100 transition-colors"
          >
            Annulla
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center space-x-1.5 transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>Salva Modifiche Budget</span>
          </button>
        </div>
      </div>
    </div>
  );
};
