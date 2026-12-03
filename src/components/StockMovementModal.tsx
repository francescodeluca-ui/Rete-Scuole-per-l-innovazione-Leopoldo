import React, { useState, useEffect } from 'react';
import { InventoryItem, MovementType, UserRole, SCHOOL_BUILDINGS } from '../types';
import { USER_PROFILES } from '../data/mockData';
import { getWarehouseBadgeInfo } from '../utils/warehouseClassifier';
import { X, ArrowDownRight, ArrowUpRight, AlertTriangle, CheckCircle2, User, Calendar } from 'lucide-react';

interface StockMovementModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: InventoryItem | null;
  currentRole: UserRole;
  operatorName?: string;
  operatorRoleTitle?: string;
  recentEmployees?: string[];
  onConfirmMovement: (
    item: InventoryItem,
    type: MovementType,
    quantity: number,
    recipient: string,
    reason: string,
    deliveryDate?: string,
    recipientName?: string
  ) => void;
}

const getTodayISO = () => new Date().toISOString().split('T')[0];

export const StockMovementModal: React.FC<StockMovementModalProps> = ({
  isOpen,
  onClose,
  item,
  currentRole,
  operatorName,
  operatorRoleTitle,
  recentEmployees = [],
  onConfirmMovement
}) => {
  const [type, setType] = useState<MovementType>('scarico');
  const [quantity, setQuantity] = useState<number>(1);
  const [employeeName, setEmployeeName] = useState<string>('');
  const [destinationPlesso, setDestinationPlesso] = useState<string>('');
  const [deliveryDate, setDeliveryDate] = useState<string>(getTodayISO);
  const [reason, setReason] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (isOpen && item) {
      setType('scarico');
      setQuantity(1);
      setEmployeeName('');
      setDestinationPlesso('');
      setDeliveryDate(getTodayISO());
      setReason('');
      setError('');
    }
  }, [isOpen, item?.id]);

  if (!isOpen || !item) return null;

  const currentUser = USER_PROFILES[currentRole];
  const effectiveOperatorName = operatorName || currentUser.name;
  const effectiveOperatorRoleTitle = operatorRoleTitle || currentUser.roleTitle;

  const calculatedNewStock = type === 'scarico'
    ? item.quantity - (quantity || 0)
    : item.quantity + (quantity || 0);

  const willBeUnderThreshold = calculatedNewStock <= item.minThreshold;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (quantity <= 0) {
      setError('Inserisci una quantità valida maggiore di 0.');
      return;
    }

    if (type === 'scarico' && quantity > item.quantity) {
      setError(`Quantità non disponibile in magazzino! La giacenza attuale è di sole ${item.quantity} ${item.unit}.`);
      return;
    }

    const trimmedEmployee = employeeName.trim();
    if (!trimmedEmployee) {
      setError(
        type === 'scarico'
          ? 'Inserisci Nome e Cognome del dipendente che prende in consegna il bene.'
          : 'Specifica il fornitore, ufficio o operatore di provenienza.'
      );
      return;
    }

    if (type === 'scarico' && trimmedEmployee.split(/\s+/).length < 2) {
      setError('Inserisci sia il Nome che il Cognome del dipendente (es. Mario Rossi).');
      return;
    }

    if (!deliveryDate) {
      setError('Seleziona la data di consegna / movimentazione.');
      return;
    }

    if (!reason.trim()) {
      setError('Inserisci la motivazione dello scarico o della movimentazione.');
      return;
    }

    const trimmedPlesso = destinationPlesso.trim();
    const recipientDisplay = trimmedPlesso
      ? `${trimmedEmployee} (${trimmedPlesso})`
      : trimmedEmployee;

    onConfirmMovement(
      item,
      type,
      quantity,
      recipientDisplay,
      reason.trim(),
      deliveryDate,
      trimmedEmployee
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div>
            <span className="text-xs font-mono font-bold text-slate-500">{item.code}</span>
            <h3 className="text-base font-bold text-slate-900 leading-snug">{item.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current State Information */}
        <div className="px-6 py-3 bg-indigo-50/50 border-b border-indigo-100/60 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <span className="text-slate-500">Giacenza Attuale: </span>
            <span className="font-bold text-slate-900 text-sm">{item.quantity} {item.unit}</span>
          </div>
          <div>
            <span className="text-slate-500">Soglia Minima: </span>
            <span className="font-semibold text-rose-700">{item.minThreshold} {item.unit}</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="text-slate-500">Ubicazione: </span>
            <span className="font-medium text-slate-700">{item.building}</span>
            {(() => {
              const whBadge = getWarehouseBadgeInfo(item.building || item.location, item.name, item.category, item.warehouse);
              return (
                <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border ${whBadge.badgeClass}`}>
                  <span>{whBadge.icon}</span>
                  <span>{whBadge.name}</span>
                </span>
              );
            })()}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Movement Type Toggle */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Tipo Movimentazione
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                id="btn-mov-scarico"
                onClick={() => setType('scarico')}
                className={`py-2.5 px-4 rounded-lg border text-xs font-bold flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                  type === 'scarico'
                    ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <ArrowDownRight className="w-4 h-4" />
                <span>Scarico / Consegna</span>
              </button>

              <button
                type="button"
                id="btn-mov-carico"
                onClick={() => setType('carico')}
                className={`py-2.5 px-4 rounded-lg border text-xs font-bold flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                  type === 'carico'
                    ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>Carico / Rientro</span>
              </button>
            </div>
          </div>

          {/* Quantity Input & Calculation */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Quantità ({item.unit}) *
              </label>
              <input
                type="number"
                min="1"
                max={type === 'scarico' ? Math.max(1, item.quantity) : 9999}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 0))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>

            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex flex-col justify-center">
              <span className="text-[11px] text-slate-500">Nuova Giacenza Prevista:</span>
              <span className={`text-base font-bold ${
                willBeUnderThreshold ? 'text-rose-600' : 'text-slate-800'
              }`}>
                {calculatedNewStock} {item.unit}
              </span>
            </div>
          </div>

          {/* Sottoscorta Email Warning Alert */}
          {type === 'scarico' && willBeUnderThreshold && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-start space-x-2.5">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-bold">Allerta Sottoscorta Automatica:</strong>
                <p className="mt-0.5 leading-relaxed text-rose-700">
                  La giacenza scenderà a <strong>{calculatedNewStock} {item.unit}</strong> (soglia minima: {item.minThreshold}).
                  Il sistema invierà una notifica di sottoscorta ai responsabili.
                </p>
              </div>
            </div>
          )}

          {/* Employee Full Name + Delivery Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {type === 'scarico'
                  ? 'Nome e Cognome Dipendente (Presa in Consegna) *'
                  : 'Provenienza / Operatore Rientro *'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  list="movement-recent-employees"
                  value={employeeName}
                  onChange={(e) => setEmployeeName(e.target.value)}
                  placeholder={type === 'scarico' ? 'Es. Davide Moroni' : 'Es. Rientro da Laboratorio / Fornitore'}
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  required
                />
                {recentEmployees.length > 0 && (
                  <datalist id="movement-recent-employees">
                    {recentEmployees.map((emp) => (
                      <option key={emp} value={emp} />
                    ))}
                  </datalist>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {type === 'scarico' ? 'Data Consegna *' : 'Data Movimento *'}
              </label>
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="w-full pl-8 pr-2 py-2 border border-slate-300 rounded-lg text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
            </div>
          </div>

          {/* Optional Plesso / Laboratorio note */}
          {type === 'scarico' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Plesso / Laboratorio / Reparto di Destinazione (opzionale)
              </label>
              <input
                type="text"
                list="movement-plesso-options"
                value={destinationPlesso}
                onChange={(e) => setDestinationPlesso(e.target.value)}
                placeholder={`Es. ${item.building} / Aula / Laboratorio...`}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
              <datalist id="movement-plesso-options">
                {SCHOOL_BUILDINGS.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </div>
          )}

          {/* Reason Input */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {type === 'scarico'
                ? 'Motivazione dello Scarico *'
                : 'Causale / Motivazione della Movimentazione *'}
            </label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                type === 'scarico'
                  ? 'Es. Consegna attrezzatura per esercitazioni in serra / Sostituzione materiale aula'
                  : 'Es. Rientro materiale o rettifica carico'
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500 resize-none"
              required
            />
          </div>

          {/* Operator Signature Display */}
          <div className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-200 flex items-center justify-between">
            <span>Magazziniere / Operatore:</span>
            <span className="font-semibold text-slate-800">{effectiveOperatorName} ({effectiveOperatorRoleTitle})</span>
          </div>

          {error && (
            <p className="text-xs font-semibold text-rose-600 bg-rose-50 p-2.5 rounded-md border border-rose-200">
              {error}
            </p>
          )}

          {/* Actions */}
          <div className="pt-2 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Annulla
            </button>
            <button
              type="submit"
              id="btn-confirm-movement"
              className={`px-5 py-2 text-xs font-bold text-white rounded-lg shadow-xs flex items-center space-x-1.5 transition-all cursor-pointer ${
                type === 'scarico'
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Conferma {type === 'scarico' ? 'Scarico e Registra Consegna' : 'Carico'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
