import React, { useState, useEffect } from 'react';
import { InventoryItem, ItemCategory, SCHOOL_BUILDINGS, UserRole } from '../types';
import { CATEGORY_LABELS } from '../data/mockData';
import { classifyWarehouse, getWarehouseBadgeInfo } from '../utils/warehouseClassifier';
import { X, Check, Edit3, Trash2, ShieldAlert } from 'lucide-react';

interface EditItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: InventoryItem | null;
  currentRole?: UserRole;
  onSaveItem: (updatedItem: InventoryItem) => void;
  onDeleteItem?: (itemId: string) => void;
}

export const EditItemModal: React.FC<EditItemModalProps> = ({
  isOpen,
  onClose,
  item,
  currentRole = 'editor',
  onSaveItem,
  onDeleteItem
}) => {
  if (!isOpen || !item) return null;

  const [code, setCode] = useState(item.code);
  const [name, setName] = useState(item.name);
  const [category, setCategory] = useState<ItemCategory>(item.category);
  const [quantity, setQuantity] = useState<number>(item.quantity);
  const [minThreshold, setMinThreshold] = useState<number>(item.minThreshold);
  const [unit, setUnit] = useState(item.unit);
  const [unitCostEstimate, setUnitCostEstimate] = useState<number>(item.unitCostEstimate);
  const [location, setLocation] = useState(item.location);
  const [building, setBuilding] = useState(item.building);
  const [supplierSuggested, setSupplierSuggested] = useState(item.supplierSuggested || '');
  const [notes, setNotes] = useState(item.notes || '');
  const [orderNumber, setOrderNumber] = useState(item.orderNumber || '');
  const [cigCode, setCigCode] = useState(item.cigCode || '');
  const [error, setError] = useState('');

  useEffect(() => {
    if (item) {
      setCode(item.code);
      setName(item.name);
      setCategory(item.category);
      setQuantity(item.quantity);
      setMinThreshold(item.minThreshold);
      setUnit(item.unit);
      setUnitCostEstimate(item.unitCostEstimate);
      setLocation(item.location);
      setBuilding(item.building);
      setSupplierSuggested(item.supplierSuggested || '');
      setNotes(item.notes || '');
      setOrderNumber(item.orderNumber || '');
      setCigCode(item.cigCode || '');
      setError('');
    }
  }, [item]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Inserisci il nome del bene o articolo.');
      return;
    }
    if (!code.trim()) {
      setError('Inserisci il codice del bene.');
      return;
    }

    const warehouse = classifyWarehouse(building || location, name.trim(), category);

    onSaveItem({
      ...item,
      code: code.trim(),
      name: name.trim(),
      category,
      quantity: Number(quantity) >= 0 ? Number(quantity) : 0,
      minThreshold: Number(minThreshold) >= 0 ? Number(minThreshold) : 1,
      unit: unit.trim() || 'pz',
      unitCostEstimate: Number(unitCostEstimate) >= 0 ? Number(unitCostEstimate) : 0,
      location: location.trim() || 'Magazzino Centrale',
      building,
      warehouse,
      supplierSuggested: supplierSuggested.trim(),
      notes: notes.trim(),
      orderNumber: orderNumber.trim() || undefined,
      cigCode: cigCode.trim() || undefined
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-rose-300 max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-rose-700 via-rose-800 to-indigo-900 text-white flex items-center justify-between border-b border-rose-800">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/20 shadow-xs">
              <Edit3 className="w-5 h-5 text-rose-200" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm sm:text-base font-extrabold tracking-tight">
                  Modifica Anagrafica Articolo &amp; Magazzino
                </h3>
                {currentRole === 'editor' && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-500/40 border border-rose-400 text-rose-100 text-[10px] font-black uppercase tracking-wider">
                    Controllo Editor
                  </span>
                )}
              </div>
              <p className="text-xs text-rose-100/80 font-medium">
                Modifica anagrafica, giacenze, ubicazione e soglie scorta per "{item.name}"
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-rose-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-center space-x-2">
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Codice Articolo / Inventario *
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono text-xs focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Categoria Merceologica *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, catObj]) => (
                  <option key={k} value={k}>{catObj.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Descrizione / Nome Prodotto *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Giacenza Attuale *
              </label>
              <input
                type="number"
                min="0"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Soglia Minima Allarme *
              </label>
              <input
                type="number"
                min="1"
                value={minThreshold}
                onChange={(e) => setMinThreshold(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-bold text-amber-900 focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Unità di Misura
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="es. pz, risme, scatole"
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                required
              />
            </div>
          </div>

          <div className={`grid grid-cols-1 ${currentRole !== 'referente' ? 'sm:grid-cols-2' : ''} gap-4`}>
            {currentRole !== 'referente' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Costo Unitario Stimato (€ IVA escl.)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={unitCostEstimate}
                  onChange={(e) => setUnitCostEstimate(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                />
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">
                  Plesso / Sede Scolastica *
                </label>
                {(() => {
                  const whBadge = getWarehouseBadgeInfo(building || location);
                  return (
                    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border ${whBadge.badgeClass}`}>
                      <span>{whBadge.icon}</span>
                      <span>{whBadge.name}</span>
                    </span>
                  );
                })()}
              </div>
              <select
                value={building}
                onChange={(e) => setBuilding(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
              >
                {SCHOOL_BUILDINGS.map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Ubicazione (Scaffale / Reparto)
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="es. Magazzino Centrale - Scaffale B2"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Fornitore Suggerito / Convenzione MePA
              </label>
              <input
                type="text"
                value={supplierSuggested}
                onChange={(e) => setSupplierSuggested(e.target.value)}
                placeholder="es. Lyreco Italia, Borgione..."
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
              />
            </div>
          </div>

          {currentRole !== 'referente' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Riferimento Ordine Approvato
                </label>
                <input
                  type="text"
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="es. ORD-01/26"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Codice CIG (Tracciabilità Flussi)
                </label>
                <input
                  type="text"
                  value={cigCode}
                  onChange={(e) => setCigCode(e.target.value)}
                  placeholder="es. ZB43B1A2C3"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono uppercase focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Note o Specifiche Tecniche
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Eventuali note di conformità, destinazione d'uso o lotto"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
            />
          </div>

          {/* Modal Footer */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            {onDeleteItem ? (
              <button
                type="button"
                onClick={() => {
                  if (confirm(`Sei sicuro di voler eliminare definitivamente l'articolo "${item.name}"?`)) {
                    onDeleteItem(item.id);
                    onClose();
                  }
                }}
                className="px-3 py-2 text-rose-700 hover:text-rose-900 hover:bg-rose-50 rounded-xl font-bold text-xs flex items-center space-x-1 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Elimina Articolo</span>
              </button>
            ) : <div />}

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl font-bold text-xs transition-colors cursor-pointer"
              >
                Annulla
              </button>

              <button
                type="submit"
                className="px-5 py-2 bg-gradient-to-r from-rose-600 via-rose-700 to-indigo-700 hover:from-rose-500 hover:to-indigo-600 text-white rounded-xl font-bold text-xs flex items-center space-x-1.5 shadow-md shadow-rose-900/20 transition-all cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Salva Modifiche</span>
              </button>
            </div>
          </div>
        </form>

      </div>
    </div>
  );
};
