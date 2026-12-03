import React, { useState } from 'react';
import { 
  AlertTriangle, 
  Trash2, 
  RotateCcw, 
  Boxes, 
  X, 
  FileSpreadsheet, 
  Check, 
  RefreshCw,
  Sparkles,
  ClipboardList
} from 'lucide-react';

interface StockResetModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemsCount: number;
  onZeroAllStock: () => void;
  onClearAllItems: () => void;
  onResetOrdersAndRequests: () => void;
  onWipeAllData?: () => void;
  onOpenBudgetConfig?: () => void;
}

export const StockResetModal: React.FC<StockResetModalProps> = ({
  isOpen,
  onClose,
  itemsCount,
  onZeroAllStock,
  onClearAllItems,
  onResetOrdersAndRequests,
  onWipeAllData,
  onOpenBudgetConfig
}) => {
  if (!isOpen) return null;

  const [confirmMode, setConfirmMode] = useState<'zero' | 'clear' | 'wipe' | 'reset_orders_requests' | null>(null);

  const handleAction = () => {
    if (confirmMode === 'zero') {
      onZeroAllStock();
    } else if (confirmMode === 'clear') {
      onClearAllItems();
    } else if (confirmMode === 'wipe' && onWipeAllData) {
      onWipeAllData();
    } else if (confirmMode === 'reset_orders_requests') {
      onResetOrdersAndRequests();
    }
    setConfirmMode(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-900 flex items-center justify-center font-bold">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">
                Gestione Scorte, Ordini & Azzeramento Dati
              </h3>
              <p className="text-[11px] text-slate-600 font-medium">
                Operazioni per preparare l'avvio reale dell'Anno Scolastico 2026/27
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setConfirmMode(null);
              onClose();
            }}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          {!confirmMode ? (
            <div className="space-y-3">
              {/* Option 1: Reset orders and requests to start from 01/26 */}
              <button
                type="button"
                onClick={() => setConfirmMode('reset_orders_requests')}
                className="w-full p-3.5 rounded-xl border border-blue-300 hover:border-blue-500 bg-blue-50/70 hover:bg-blue-100/70 text-left flex items-start space-x-3 transition-colors group"
              >
                <div className="w-8 h-8 rounded-lg bg-blue-200 text-blue-900 flex items-center justify-center shrink-0 mt-0.5">
                  <ClipboardList className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-blue-950 group-hover:text-blue-900 flex items-center space-x-1.5">
                    <span>1. AZZERA ORDINI & RICHIESTE (Ripartenza da 01/26)</span>
                    <span className="px-1.5 py-0.2 bg-blue-200 text-blue-950 text-[10px] font-extrabold rounded">Richiesto</span>
                  </h4>
                  <p className="text-[11px] text-slate-700 mt-0.5">
                    Azzera la lista ordini e le richieste d'integrazione. Tutti i nuovi ordini partiranno da <strong>ORD-01/26</strong> e le nuove richieste da <strong>REQ-01/26</strong>.
                  </p>
                </div>
              </button>

              {/* Option 2: Zero stock quantities */}
              <button
                type="button"
                onClick={() => setConfirmMode('zero')}
                className="w-full p-3.5 rounded-xl border border-amber-200 hover:border-amber-400 bg-amber-50/50 hover:bg-amber-50 text-left flex items-start space-x-3 transition-colors group"
              >
                <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-amber-900">
                    2. Azzera Quantità Giacenze (Porta a 0)
                  </h4>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Mantiene i nomi e i codici degli articoli a catalogo, ma imposta tutte le giacenze attuali a 0. Ideale per caricare le merci con i nuovi DDT.
                  </p>
                </div>
              </button>

              {/* Option 3: Clear Catalog */}
              <button
                type="button"
                onClick={() => setConfirmMode('clear')}
                className="w-full p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50 hover:bg-slate-100 text-left flex items-start space-x-3 transition-colors group"
              >
                <div className="w-8 h-8 rounded-lg bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-slate-800">
                    3. Svuota Catalogo Articoli
                  </h4>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Elimina gli articoli da ordine/demo per ripartire da zero. I beni salvati tramite <strong>Integra Magazzino</strong> restano comunque sempre protetti nelle scorte.
                  </p>
                </div>
              </button>

              {/* Option 4: Wipe everything */}
              <button
                type="button"
                onClick={() => setConfirmMode('wipe')}
                className="w-full p-3.5 rounded-xl border border-red-300 hover:border-red-500 bg-red-50/60 hover:bg-red-50 text-left flex items-start space-x-3 transition-colors group"
              >
                <div className="w-8 h-8 rounded-lg bg-red-200 text-red-900 flex items-center justify-center shrink-0 mt-0.5">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-red-950 group-hover:text-red-800 flex items-center space-x-1.5">
                    <span>4. AZZERA TUTTO (Inizia da Zero Assoluto)</span>
                  </h4>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Cancella movimenti, richieste, ordini, notifiche e articoli non protetti. Le integrazioni salvate dal magazziniere e gli importi del budget P.A. restano comunque sempre preservati fino a nuova integrazione del DSGA.
                  </p>
                </div>
              </button>

              {onOpenBudgetConfig && (
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                  <span className="text-slate-500 text-[11px]">Vuoi anche modificare lo stanziamento o i capitoli di bilancio?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenBudgetConfig();
                    }}
                    className="text-blue-700 hover:text-blue-900 font-bold hover:underline"
                  >
                    Configura Budget P.A. →
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* Confirm Screen */
            <div className="p-4 rounded-xl border border-blue-300 bg-blue-50/80 space-y-3">
              <div className="flex items-center space-x-2 text-blue-950 font-bold text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  {confirmMode === 'reset_orders_requests' && 'Confermi di voler azzerare ordini e richieste?'}
                  {confirmMode === 'zero' && 'Confermi di voler azzerare le quantità a 0?'}
                  {confirmMode === 'clear' && 'Confermi di voler eliminare gli articoli non protetti?'}
                  {confirmMode === 'wipe' && 'Confermi di voler AZZERARE I DATI conservando integrazioni e budget P.A.?'}
                </span>
              </div>
              <p className="text-[11px] text-slate-700 leading-relaxed font-medium">
                {confirmMode === 'reset_orders_requests' && 'Tutti gli ordini e le richieste salvati verranno rimossi. I nuovi ordini partiranno da ORD-01/26 e le richieste da REQ-01/26 in avanti.'}
                {confirmMode === 'zero' && 'Tutti gli articoli rimarranno a catalogo ma la giacenza attuale passerà a 0 unità.'}
                {confirmMode === 'clear' && 'Verranno rimossi gli articoli non protetti, mantenendo sempre nelle scorte i beni salvati con Integra Magazzino.'}
                {confirmMode === 'wipe' && 'Movimenti di carico/scarico, richieste, ordini e articoli non protetti verranno eliminati. Le integrazioni di magazzino e gli importi di budget P.A. restano sempre preservati fino a nuova modifica del DSGA.'}
              </p>
              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmMode(null)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                >
                  Annulla
                </button>
                <button
                  type="button"
                  onClick={handleAction}
                  className="px-4 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-950 text-white text-xs font-black shadow-sm"
                >
                  Conferma ed Esegui
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
