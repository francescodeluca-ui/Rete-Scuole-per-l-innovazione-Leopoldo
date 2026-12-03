import React, { useState, useEffect } from 'react';
import { InventoryItem, ItemCategory, RequestPriority, UserRole, SCHOOL_BUILDINGS, WarehouseType } from '../types';
import { CATEGORY_LABELS } from '../data/mockData';
import { classifyWarehouse, getWarehouseBadgeInfo } from '../utils/warehouseClassifier';
import { 
  Sparkles, 
  PackagePlus, 
  Search, 
  CheckCircle2, 
  ArrowRight, 
  AlertCircle, 
  X, 
  Building, 
  Boxes,
  HelpCircle,
  FileCheck
} from 'lucide-react';

interface QuickIntegrateModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: InventoryItem[];
  currentRole: UserRole;
  initialQuery?: string;
  onSubmitIntegrationRequest: (data: {
    itemId?: string;
    itemCode: string;
    itemName: string;
    category: ItemCategory;
    requestedQty: number;
    unit: string;
    estimatedUnitCost?: number;
    estimatedTotal?: number;
    priority: RequestPriority;
    requestedBy: string;
    reason: string;
    targetBuilding: string;
    warehouse?: WarehouseType;
  }) => void;
  requesterName?: string;
  onOpenDirectStockSave?: (productName: string) => void;
}

export const QuickIntegrateModal: React.FC<QuickIntegrateModalProps> = ({
  isOpen,
  onClose,
  items,
  currentRole,
  initialQuery = '',
  onSubmitIntegrationRequest,
  requesterName,
  onOpenDirectStockSave
}) => {
  const [typedProduct, setTypedProduct] = useState(initialQuery);
  const [matchedItem, setMatchedItem] = useState<InventoryItem | null>(null);
  const [category, setCategory] = useState<ItemCategory>('cancelleria');
  const [requestedQty, setRequestedQty] = useState<number>(20);
  const [unit, setUnit] = useState<string>('scatole');
  const [priority, setPriority] = useState<RequestPriority>('urgente');
  const [targetBuilding, setTargetBuilding] = useState<string>('plesso Cittadella');
  const [targetCabinet, setTargetCabinet] = useState<string>('Magazzino Centrale - Armadio 1');
  const [reason, setReason] = useState<string>('Reintegro scorte per fabbisogno didattico/amministrativo della scuola.');
  const [formError, setFormError] = useState<string>('');

  // Update when modal opens or initialQuery changes
  useEffect(() => {
    if (isOpen) {
      setTypedProduct(initialQuery || '');
      if (initialQuery) {
        const query = initialQuery.trim().toLowerCase();
        const found = items.find(
          i => i.name.toLowerCase() === query || i.code.toLowerCase() === query
        );
        if (found) {
          setMatchedItem(found);
          setCategory(found.category);
          setUnit(found.unit);
          setTargetBuilding(found.building);
          setTargetCabinet(found.location);
        } else {
          setMatchedItem(null);
        }
      } else {
        setMatchedItem(null);
      }
      setFormError('');
    }
  }, [isOpen, initialQuery, items]);

  if (!isOpen) return null;

  const handleCheckProduct = (name: string) => {
    const query = name.trim().toLowerCase();
    if (!query) {
      setMatchedItem(null);
      return;
    }

    const found = items.find(
      i => i.name.toLowerCase() === query || i.code.toLowerCase() === query
    );

    if (found) {
      setMatchedItem(found);
      setCategory(found.category);
      setUnit(found.unit);
      setTargetBuilding(found.building);
      setTargetCabinet(found.location);
    } else {
      setMatchedItem(null);
    }
  };

  const handleSelectSuggestion = (item: InventoryItem) => {
    setTypedProduct(item.name);
    setMatchedItem(item);
    setCategory(item.category);
    setUnit(item.unit);
    setTargetBuilding(item.building);
    setTargetCabinet(item.location);
  };

  const suggestions = items.filter(
    i => typedProduct.trim().length >= 2 && i.name.toLowerCase().includes(typedProduct.toLowerCase())
  ).slice(0, 4);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const trimmedName = typedProduct.trim();
    if (!trimmedName) {
      setFormError('Digita il nome del prodotto che desideri integrare.');
      return;
    }

    if (requestedQty <= 0) {
      setFormError('La quantità deve essere maggiore di zero.');
      return;
    }

    const itemCode = matchedItem?.code || `ART-INT-${Math.floor(1000 + Math.random() * 9000)}`;

    onSubmitIntegrationRequest({
      itemId: matchedItem?.id,
      itemCode,
      itemName: trimmedName,
      category,
      requestedQty,
      unit: unit.trim() || 'pz',
      priority,
      requestedBy: requesterName || 'Magazziniere Profilato',
      reason: reason.trim(),
      targetBuilding,
      warehouse: classifyWarehouse(targetBuilding, trimmedName, category)
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-indigo-50/80">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <PackagePlus className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm font-bold text-indigo-950">
                  Integra Magazzino (Digita il Prodotto)
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                  Formazione Automatica Giacenza
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Inserisci il prodotto da integrare: verrà inoltrato per approvazione, ordine e carico con bolla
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
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-4 text-xs">
          {/* Workflow step explanation */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 space-y-1.5">
            <div className="flex items-center space-x-1.5 font-bold text-slate-900 text-xs">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>Come si forma la giacenza in magazzino?</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 text-[11px] text-slate-600 font-medium">
              <span className="bg-white px-2 py-0.5 rounded border border-slate-200 text-indigo-700 font-bold">
                1. Digiti il Prodotto
              </span>
              <span className="text-slate-400 hidden sm:inline">➔</span>
              <span className="bg-white px-2 py-0.5 rounded border border-slate-200">
                2. DSGA Approva Spesa
              </span>
              <span className="text-slate-400 hidden sm:inline">➔</span>
              <span className="bg-white px-2 py-0.5 rounded border border-slate-200">
                3. Ufficio Acquisti Ordina MePA
              </span>
              <span className="text-slate-400 hidden sm:inline">➔</span>
              <span className="bg-emerald-50 px-2 py-0.5 rounded border border-emerald-300 text-emerald-800 font-bold">
                4. Controllo Bolla (Spunta) ➔ Giacenza Formata!
              </span>
            </div>
          </div>

          {/* Product typed input */}
          <div className="space-y-1.5">
            <label className="block font-bold text-slate-800 text-xs">
              Digita il Prodotto da Integrare *
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={typedProduct}
                onChange={(e) => {
                  setTypedProduct(e.target.value);
                  handleCheckProduct(e.target.value);
                }}
                placeholder="es. Risme Carta A4 80g, Toner HP Laser, Gel Disinfettante 5L, Spugne abrasive..."
                className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                required
                autoFocus
              />
            </div>

            {/* Suggestions dropdown if matched */}
            {suggestions.length > 0 && !matchedItem && (
              <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Articoli già presenti a catalogo (clicca per selezionare):
                </span>
                <div className="space-y-1">
                  {suggestions.map((sug) => (
                    <button
                      key={sug.id}
                      type="button"
                      onClick={() => handleSelectSuggestion(sug)}
                      className="w-full text-left p-1.5 rounded hover:bg-white border border-transparent hover:border-slate-200 flex items-center justify-between text-xs transition-colors"
                    >
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-[10px] text-slate-400">{sug.code}</span>
                        <span className="font-semibold text-slate-800">{sug.name}</span>
                      </div>
                      <span className="text-[11px] text-slate-500">
                        Giacenza attuale: <strong>{sug.quantity} {sug.unit}</strong>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* If matched existing item */}
            {matchedItem ? (
              <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 flex items-center justify-between text-[11px]">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>
                    Articolo riconosciuto nel catalogo: <strong>{matchedItem.code}</strong> (Giacenza attuale: <strong>{matchedItem.quantity} {matchedItem.unit}</strong>)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMatchedItem(null)}
                  className="text-blue-700 underline hover:text-blue-900 text-[10px]"
                >
                  Tratta come nuovo
                </button>
              </div>
            ) : typedProduct.trim().length > 2 ? (
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 flex items-center space-x-2 text-[11px]">
                <Boxes className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  <strong>Nuovo prodotto non a catalogo:</strong> una volta ordinato e spuntata la bolla, <strong>verrà creata automaticamente la scheda prodotto con la nuova giacenza</strong>!
                </span>
              </div>
            ) : null}
          </div>

          {/* Quantities and unit: Bene Richiesto, Categoria, Quantità, Unità di Misura */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Quantità Richiesta *
              </label>
              <input
                type="number"
                min="1"
                value={requestedQty}
                onChange={(e) => setRequestedQty(parseInt(e.target.value) || 1)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold focus:ring-2 focus:ring-emerald-500 bg-white"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Unità di Misura *
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="es. scatole, pz, risme, flaconi..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500 bg-white"
                required
              />
            </div>
          </div>

          {/* Category & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Categoria Merceologica *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-indigo-500 font-semibold"
              >
                {(Object.keys(CATEGORY_LABELS) as ItemCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Priorità di Reintegro
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as RequestPriority)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-indigo-500 font-semibold"
              >
                <option value="normale">Normale (Ordinaria)</option>
                <option value="urgente">Urgente (Scorte in esaurimento)</option>
                <option value="indifferibile">Indifferibile (Blocco didattico/igiene)</option>
              </select>
            </div>
          </div>

          {/* Building and Cabinet Destination */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block font-semibold text-slate-700">
                  Plesso / Sede di Consegna
                </label>
                {(() => {
                  const whBadge = getWarehouseBadgeInfo(targetBuilding || targetCabinet);
                  return (
                    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border ${whBadge.badgeClass}`}>
                      <span>{whBadge.icon}</span>
                      <span>{whBadge.name}</span>
                    </span>
                  );
                })()}
              </div>
              <select
                value={targetBuilding}
                onChange={(e) => setTargetBuilding(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-indigo-500 font-medium"
              >
                {SCHOOL_BUILDINGS.map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Ubicazione Magazzino Prevista
              </label>
              <input
                type="text"
                value={targetCabinet}
                onChange={(e) => setTargetCabinet(e.target.value)}
                placeholder="es. Armadio 3 Ripiano 2"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Reason */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Motivazione della Richiesta
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="es. Fabbisogno per inizio anno scolastico / laboratori didattici"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Administrative Notice */}
          <div className="p-3 bg-blue-50/80 border border-blue-200 rounded-xl flex items-center space-x-2 text-xs text-blue-900">
            <span className="font-bold">Nota Ufficio:</span>
            <span className="text-[11px] text-blue-800">
              Costo unitario e totale spesa verranno inseriti dall'Assistente Amministrativo (A.A.) in fase d'ordine.
            </span>
          </div>

          {formError && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 font-medium hover:bg-slate-50 transition-colors"
            >
              Annulla
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {onOpenDirectStockSave && (
                <button
                  type="button"
                  onClick={() => {
                    const currentQuery = typedProduct.trim();
                    onClose();
                    onOpenDirectStockSave(currentQuery);
                  }}
                  className="px-3.5 py-2 rounded-lg text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 font-bold text-xs flex items-center space-x-1.5 transition-all cursor-pointer"
                  title="Salva subito questo bene nelle scorte permanenti del magazzino"
                >
                  <FileCheck className="w-4 h-4 text-emerald-700" />
                  <span>Salva nelle Scorte</span>
                </button>
              )}

              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg text-white font-bold text-xs bg-indigo-600 hover:bg-indigo-700 shadow-xs flex items-center space-x-2 transition-all cursor-pointer"
              >
                <PackagePlus className="w-4 h-4" />
                <span>Invia Proposta di Integrazione</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
