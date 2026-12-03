import React, { useState, useEffect } from 'react';
import { InventoryItem, UserRole, SCHOOL_BUILDINGS } from '../types';
import {
  X,
  ArrowDownRight,
  PackageMinus,
  User,
  Calendar,
  AlertCircle
} from 'lucide-react';

interface StockDischargeModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: InventoryItem[];
  preselectedItem?: InventoryItem | null;
  currentRole?: UserRole;
  currentOperatorName?: string;
  operatorName?: string;
  recentEmployees?: string[];
  onConfirmDischarge: (
    item: InventoryItem,
    quantity: number,
    recipient: string,
    reason: string,
    deliveryDate?: string,
    recipientName?: string
  ) => void;
}

const getTodayISO = () => new Date().toISOString().split('T')[0];

export const StockDischargeModal: React.FC<StockDischargeModalProps> = ({
  isOpen,
  onClose,
  items,
  preselectedItem,
  currentRole,
  currentOperatorName,
  operatorName,
  recentEmployees = [],
  onConfirmDischarge
}) => {
  const effectiveOperator = operatorName || currentOperatorName || 'Operatore di Magazzino';
  const roleBadgeLabel =
    currentRole === 'ufficio_acquisti'
      ? 'Ufficio Acquisti'
      : currentRole === 'editor'
      ? 'Editor / Magazzino'
      : currentRole === 'dsga'
      ? 'DSGA'
      : currentRole === 'ds'
      ? 'Dirigente Scolastico'
      : 'Compito del Magazziniere';

  const availableItems = items.filter(i => i.quantity > 0);

  const getDefaultItemId = () =>
    preselectedItem?.id ||
    availableItems[0]?.id ||
    (items.length > 0 ? items[0].id : '');

  const [selectedItemId, setSelectedItemId] = useState<string>(getDefaultItemId);
  const [quantity, setQuantity] = useState<number>(1);
  const [employeeName, setEmployeeName] = useState<string>('');
  const [destinationPlesso, setDestinationPlesso] = useState<string>('');
  const [deliveryDate, setDeliveryDate] = useState<string>(getTodayISO);
  const [reason, setReason] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setSelectedItemId(getDefaultItemId());
      setQuantity(1);
      setEmployeeName('');
      setDestinationPlesso('');
      setDeliveryDate(getTodayISO());
      setReason('');
      setError('');
    }
  }, [isOpen, preselectedItem?.id]);

  if (!isOpen) return null;

  const selectedItem = items.find(i => i.id === selectedItemId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!selectedItem) {
      setError('Seleziona un prodotto con giacenza disponibile da scaricare.');
      return;
    }

    if (!quantity || quantity <= 0) {
      setError('Inserisci una quantità valida maggiore di 0.');
      return;
    }

    if (quantity > selectedItem.quantity) {
      setError(`Quantità non disponibile! La giacenza attuale di "${selectedItem.name}" è di sole ${selectedItem.quantity} ${selectedItem.unit}.`);
      return;
    }

    const trimmedEmployee = employeeName.trim();
    if (!trimmedEmployee) {
      setError('Inserisci Nome e Cognome del dipendente che prende in consegna i beni.');
      return;
    }

    if (trimmedEmployee.split(/\s+/).length < 2) {
      setError('Inserisci sia il Nome che il Cognome del dipendente (es. Mario Rossi).');
      return;
    }

    if (!deliveryDate) {
      setError('Seleziona la data di consegna.');
      return;
    }

    if (!reason.trim()) {
      setError('Inserisci la motivazione dello scarico.');
      return;
    }

    const trimmedPlesso = destinationPlesso.trim();
    const recipientDisplay = trimmedPlesso
      ? `${trimmedEmployee} (${trimmedPlesso})`
      : trimmedEmployee;

    onConfirmDischarge(
      selectedItem,
      quantity,
      recipientDisplay,
      reason.trim(),
      deliveryDate,
      trimmedEmployee
    );
    onClose();
  };

  const remainingStock = selectedItem ? selectedItem.quantity - (quantity || 0) : 0;
  const isNowUnderThreshold = selectedItem ? remainingStock <= selectedItem.minThreshold : false;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-xs">
              <PackageMinus className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-slate-900">Scheda Scarico e Consegna Beni</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                  {roleBadgeLabel}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Registra nome e cognome del dipendente consegnatario, data e motivazione
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center space-x-2 text-xs text-rose-800 font-medium">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Product Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Seleziona Prodotto da Scaricare *
            </label>
            {items.length === 0 ? (
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600">
                Nessun articolo presente in magazzino al momento.
              </div>
            ) : (
              <select
                value={selectedItemId}
                onChange={(e) => {
                  setSelectedItemId(e.target.value);
                  setQuantity(1);
                }}
                className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-amber-500"
              >
                {items.map((item) => (
                  <option key={item.id} value={item.id} disabled={item.quantity <= 0}>
                    [{item.code}] {item.name} — Giacenza: {item.quantity} {item.unit} ({item.building})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Selected Item Stock Preview Card */}
          {selectedItem && (
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">{selectedItem.name}</span>
                <span className="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-white border border-slate-200 text-slate-700">
                  {selectedItem.code}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 pt-1 border-t border-slate-200/60">
                <div>
                  Giacenza Attuale: <strong className="text-slate-900">{selectedItem.quantity} {selectedItem.unit}</strong>
                </div>
                <div>
                  Soglia Minima: <strong className="text-slate-900">{selectedItem.minThreshold} {selectedItem.unit}</strong>
                </div>
                <div>
                  Ubicazione: <span>{selectedItem.location}</span>
                </div>
                <div>
                  Plesso: <span>{selectedItem.building}</span>
                </div>
              </div>
            </div>
          )}

          {/* Quantity to Discharge */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Quantità da Scaricare *
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="1"
                  max={selectedItem?.quantity || 9999}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 0))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                  required
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-medium">
                  {selectedItem?.unit || 'pz'}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Giacenza Residua Prevista
              </label>
              <div className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-between ${
                isNowUnderThreshold
                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
              }`}>
                <span>{remainingStock} {selectedItem?.unit || 'pz'}</span>
                <span className="text-[10px] font-semibold">
                  {isNowUnderThreshold ? 'Sotto Scorta' : 'Regolare'}
                </span>
              </div>
            </div>
          </div>

          {/* Employee Full Name + Delivery Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nome e Cognome Dipendente (Presa in Consegna) *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  list="discharge-recent-employees"
                  value={employeeName}
                  onChange={(e) => setEmployeeName(e.target.value)}
                  placeholder="Es. Davide Moroni"
                  className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                  required
                />
                {recentEmployees.length > 0 && (
                  <datalist id="discharge-recent-employees">
                    {recentEmployees.map((emp) => (
                      <option key={emp} value={emp} />
                    ))}
                  </datalist>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Data Consegna *
              </label>
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="w-full pl-8 pr-2 py-2 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                  required
                />
              </div>
            </div>
          </div>

          {/* Optional Plesso / Laboratorio */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Plesso / Laboratorio / Reparto di Destinazione (opzionale)
            </label>
            <input
              type="text"
              list="discharge-plesso-options"
              value={destinationPlesso}
              onChange={(e) => setDestinationPlesso(e.target.value)}
              placeholder="Es. Magazzino Serra / Sede Cittadella / Laboratorio Chimica"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-amber-500"
            />
            <datalist id="discharge-plesso-options">
              {SCHOOL_BUILDINGS.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </div>

          {/* Reason / Motivazione */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Motivazione dello Scarico *
            </label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Es. Consegna DPI o attrezzatura per esercitazioni didattiche, manutenzione serra..."
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-amber-500 resize-none"
              required
            />
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
            <span>Magazziniere operatore: <strong>{effectiveOperator}</strong></span>
            <span>Data consegna: <strong>{deliveryDate ? new Date(`${deliveryDate}T00:00:00`).toLocaleDateString('it-IT') : 'Oggi'}</strong></span>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-end space-x-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Annulla
            </button>
            <button
              type="submit"
              disabled={items.length === 0 || !selectedItem}
              className={`px-4 py-2.5 text-white text-xs font-bold rounded-xl shadow-xs flex items-center space-x-1.5 transition-colors ${
                items.length === 0 || !selectedItem
                  ? 'bg-slate-300 cursor-not-allowed'
                  : 'bg-amber-600 hover:bg-amber-700 cursor-pointer'
              }`}
            >
              <ArrowDownRight className="w-4 h-4" />
              <span>Conferma Scarico e Registra Consegna</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
