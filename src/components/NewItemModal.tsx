import React, { useState, useEffect } from 'react';
import { InventoryItem, ItemCategory, SCHOOL_BUILDINGS, UserRole } from '../types';
import { CATEGORY_LABELS } from '../data/mockData';
import { classifyWarehouse, getWarehouseBadgeInfo } from '../utils/warehouseClassifier';
import { X, Plus, PackagePlus, ShieldCheck } from 'lucide-react';

interface NewItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddItem: (item: Omit<InventoryItem, 'id' | 'lastRestockedDate'>) => void;
  currentRole?: UserRole;
  initialName?: string;
}

export const NewItemModal: React.FC<NewItemModalProps> = ({
  isOpen,
  onClose,
  onAddItem,
  currentRole,
  initialName = ''
}) => {
  const isWarehouseOnly = currentRole === 'referente';
  const [code, setCode] = useState('');
  const [name, setName] = useState(initialName);
  const [category, setCategory] = useState<ItemCategory>('cancelleria');
  const [quantity, setQuantity] = useState<number>(10);
  const [minThreshold, setMinThreshold] = useState<number>(5);
  const [unit, setUnit] = useState('pz');
  const [unitCostEstimate, setUnitCostEstimate] = useState<number>(isWarehouseOnly ? 0 : 5.00);
  const [location, setLocation] = useState('Magazzino Centrale - Scaffale A1');
  const [building, setBuilding] = useState<string>('Magazzino Cittadella');
  const [supplierSuggested, setSupplierSuggested] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setCode('');
      setName(initialName || '');
      setCategory('cancelleria');
      setQuantity(10);
      setMinThreshold(5);
      setUnit('pz');
      setUnitCostEstimate(isWarehouseOnly ? 0 : 5.00);
      setLocation('Magazzino Centrale - Scaffale A1');
      setBuilding('Magazzino Cittadella');
      setSupplierSuggested('');
      setNotes('');
      setError('');
    }
  }, [isOpen, initialName, isWarehouseOnly]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Inserisci il nome del bene o articolo.');
      return;
    }

    const generatedCode = code.trim() || `ART-${Math.floor(1000 + Math.random() * 9000)}`;
    const warehouse = classifyWarehouse(building || location, name.trim(), category);

    onAddItem({
      code: generatedCode,
      name: name.trim(),
      category,
      quantity: Math.max(0, Number(quantity) || 0),
      minThreshold: Math.max(1, Number(minThreshold) || 1),
      unit: unit.trim() || 'pz',
      unitCostEstimate: isWarehouseOnly ? 0 : (Number(unitCostEstimate) || 0),
      location: location.trim() || 'Magazzino Centrale',
      building,
      warehouse,
      supplierSuggested: isWarehouseOnly ? '' : (supplierSuggested.trim() || 'Fornitore MePA/Consip'),
      notes: notes.trim(),
      isWarehouseIntegration: true
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 sticky top-0 z-10">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <PackagePlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Integra Magazzino • Registra Nuovo Bene</h3>
              <p className="text-[11px] text-slate-500">Il bene salvato figurerà sempre nelle scorte e l&apos;integrazione non verrà mai cancellata</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-start space-x-2 text-[11px] text-emerald-900">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong>Integrazione Permanente nelle Scorte:</strong> una volta salvato il bene in magazzino, resterà sempre visibile nell&apos;inventario e protetto da cancellazione.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Codice Articolo / Inventario
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="es. CAN-0104 (lascia vuoto per auto)"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Categoria Merceologica *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500 bg-white"
              >
                {(Object.keys(CATEGORY_LABELS) as ItemCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Descrizione / Nome del Bene *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="es. Risme Carta A3 per Laboratorio Disegno Tecnico"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Giacenza Iniziale *
              </label>
              <input
                type="number"
                min="0"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 0)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1 text-rose-700">
                Soglia Minima *
              </label>
              <input
                type="number"
                min="1"
                value={minThreshold}
                onChange={(e) => setMinThreshold(parseInt(e.target.value, 10) || 1)}
                className="w-full px-3 py-2 border border-rose-300 rounded-lg text-xs font-bold text-rose-700 focus:outline-hidden focus:ring-2 focus:ring-rose-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Unità di Misura *
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="pz, risme, kit..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {!isWarehouseOnly && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Costo Unitario Stimato (€)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={unitCostEstimate}
                  onChange={(e) => setUnitCostEstimate(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            <div className={isWarehouseOnly ? 'sm:col-span-2' : ''}>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-700">
                  Plesso / Edificio Scolastico *
                </label>
                {(() => {
                  const whBadge = getWarehouseBadgeInfo(building || location, name, category);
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
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500 bg-white"
              >
                {SCHOOL_BUILDINGS.map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className={isWarehouseOnly ? 'sm:col-span-2' : ''}>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Ubicazione Fisica Specifica
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="es. Scaffale C3 - Secondo Piano"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {!isWarehouseOnly && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Fornitore Suggerito (MePA / Accreditato)
                </label>
                <input
                  type="text"
                  value={supplierSuggested}
                  onChange={(e) => setSupplierSuggested(e.target.value)}
                  placeholder="es. Borgione, Spaggiari, CampuStore"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Note o Destinazione d&apos;Uso
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="es. Riservato per commissioni d'esame e verifiche scritte"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-rose-600 bg-rose-50 p-2 rounded-md border border-rose-200">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Annulla
            </button>
            <button
              type="submit"
              id="btn-submit-new-item"
              className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs flex items-center space-x-1.5 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Salva in Magazzino</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
