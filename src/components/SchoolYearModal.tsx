import React, { useState } from 'react';
import { 
  X, 
  Calendar, 
  Check, 
  Sparkles, 
  Clock, 
  HelpCircle,
  RotateCcw
} from 'lucide-react';
import { getAutoSchoolYear, getAvailableSchoolYears } from '../utils/schoolYear';

interface SchoolYearModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSchoolYear: string;
  onSaveSchoolYear: (year: string) => void;
}

export const SchoolYearModal: React.FC<SchoolYearModalProps> = ({
  isOpen,
  onClose,
  currentSchoolYear,
  onSaveSchoolYear
}) => {
  if (!isOpen) return null;

  const [selectedYear, setSelectedYear] = useState(currentSchoolYear || '2026/27');
  const autoYear = getAutoSchoolYear();
  const availableYears = getAvailableSchoolYears();

  const handleApply = (yearToApply: string) => {
    onSaveSchoolYear(yearToApply);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Anno Scolastico di Riferimento</h3>
              <p className="text-[11px] text-slate-500">I.S.I.S. Leopoldo II di Lorena</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          <div className="bg-indigo-50/80 border border-indigo-200 rounded-xl p-3.5">
            <div className="flex items-start space-x-2.5">
              <Sparkles className="w-4 h-4 text-indigo-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-bold text-indigo-950">
                  Anno Scolastico Corrente: <span className="underline">{selectedYear}</span>
                </p>
                <p className="text-[11px] text-indigo-800/90 mt-1 leading-relaxed">
                  Secondo il calendario scolastico, ad ogni inizio anno (1° Settembre) il sistema rileva e aggiorna automaticamente la data dell'Anno Scolastico in corso.
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Seleziona o Cambia Anno Scolastico:
            </label>
            <div className="grid grid-cols-2 gap-2">
              {availableYears.map((yearOption) => {
                const isSelected = selectedYear === yearOption;
                const isAuto = autoYear === yearOption;
                return (
                  <button
                    key={yearOption}
                    type="button"
                    onClick={() => setSelectedYear(yearOption)}
                    className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs font-bold'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs font-bold">A.S. {yearOption}</span>
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </div>
                    {isAuto && (
                      <span className={`text-[10px] mt-1 ${isSelected ? 'text-indigo-100' : 'text-indigo-600 font-semibold'}`}>
                        Inizio anno attuale
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Year Input */}
          <div className="pt-2">
            <label className="block text-[11px] font-medium text-slate-500 mb-1">
              Oppure digita un anno personalizzato (es. 2026/27):
            </label>
            <input
              type="text"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500"
              placeholder="es. 2026/27"
            />
          </div>

          <div className="flex items-center space-x-2 text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
            <Clock className="w-4 h-4 text-slate-400 shrink-0" />
            <span>La modifica dell'Anno Scolastico aggiorna il badge in alto a sinistra, le stampe degli ordini e i registri di bilancio.</span>
          </div>

          {/* Footer */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setSelectedYear(autoYear)}
              className="px-3 py-1.5 text-xs text-indigo-700 hover:bg-indigo-50 rounded-lg font-medium flex items-center space-x-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Calcola Automatico</span>
            </button>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Annulla
              </button>
              <button
                type="button"
                onClick={() => handleApply(selectedYear)}
                className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs flex items-center space-x-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Salva Anno Scolastico</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
