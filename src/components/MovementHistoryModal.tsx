import React, { useState, useEffect } from 'react';
import { StockMovement } from '../types';
import { classifyWarehouse, ORDERED_WAREHOUSE_IDS, WAREHOUSES, WarehouseId } from '../utils/warehouseClassifier';
import { History, ArrowDownRight, ArrowUpRight, Search, X, User, Calendar } from 'lucide-react';

interface MovementHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  movements: StockMovement[];
  initialFilterType?: 'all' | 'carico' | 'scarico';
}

const formatDeliveryDate = (m: StockMovement) => {
  const raw = m.deliveryDate || (m.date ? m.date.slice(0, 10) : '');
  if (!raw) return '—';
  const parsed = new Date(raw.length === 10 ? `${raw}T00:00:00` : raw);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString('it-IT');
  }
  return m.date || raw;
};

export const MovementHistoryModal: React.FC<MovementHistoryModalProps> = ({
  isOpen,
  onClose,
  movements,
  initialFilterType = 'all'
}) => {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'carico' | 'scarico'>(initialFilterType);
  const [filterWarehouse, setFilterWarehouse] = useState<'all' | WarehouseId>('all');

  useEffect(() => {
    if (isOpen) {
      setFilterType(initialFilterType);
    }
  }, [isOpen, initialFilterType]);

  if (!isOpen) return null;

  const filtered = movements.filter((m) => {
    const mWarehouse = m.warehouse || classifyWarehouse(m.recipient || m.itemName);
    if (filterWarehouse !== 'all' && mWarehouse !== filterWarehouse) {
      return false;
    }

    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      m.itemName.toLowerCase().includes(q) ||
      m.itemCode.toLowerCase().includes(q) ||
      (m.recipientName || '').toLowerCase().includes(q) ||
      (m.recipient || '').toLowerCase().includes(q) ||
      (m.reason || '').toLowerCase().includes(q) ||
      (m.operator || '').toLowerCase().includes(q);

    const matchesType = filterType === 'all' || m.type === filterType;

    return matchesSearch && matchesType;
  });

  const scarichiCount = movements.filter(m => m.type === 'scarico').length;
  const carichiCount = movements.filter(m => m.type === 'carico').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {filterType === 'scarico'
                  ? 'Storico Scarichi Effettuati (Consegne a Dipendenti)'
                  : 'Registro Movimentazioni di Magazzino'}
              </h3>
              <p className="text-[11px] text-slate-500">
                Tracciamento cronologico completo con dipendente consegnatario, data di consegna e motivazione
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter bar */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row gap-3 text-xs">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cerca per nome e cognome dipendente, articolo, codice o motivazione..."
              className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Warehouse Filter */}
            <select
              value={filterWarehouse}
              onChange={(e) => setFilterWarehouse(e.target.value as 'all' | WarehouseId)}
              className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold bg-white text-slate-700"
            >
              <option value="all">Tutti i Magazzini</option>
              {ORDERED_WAREHOUSE_IDS.map((whId) => {
                const wh = WAREHOUSES[whId];
                return (
                  <option key={wh.id} value={wh.id}>
                    {wh.icon} {wh.name}
                  </option>
                );
              })}
            </select>

            {/* Type Filter */}
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setFilterType('all')}
                className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                  filterType === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-600'
                }`}
              >
                Tutti ({movements.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterType('scarico')}
                className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                  filterType === 'scarico' ? 'bg-amber-600 text-white' : 'text-slate-600'
                }`}
              >
                Scarichi ({scarichiCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterType('carico')}
                className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                  filterType === 'carico' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                }`}
              >
                Carichi ({carichiCount})
              </button>
            </div>
          </div>
        </div>

        {/* List of movements */}
        <div className="overflow-y-auto divide-y divide-slate-100 flex-1">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              Nessun movimento corrispondente ai filtri selezionati.
            </div>
          ) : (
            filtered.map((m) => {
              const isScarico = m.type === 'scarico';
              const resolvedWhId = m.warehouse ? (m.warehouse === 'meda' ? 'cucina_meda' : m.warehouse) : classifyWarehouse(m.recipient, m.itemName);
              const whBadge = WAREHOUSES[resolvedWhId] || WAREHOUSES.cittadella;
              const employeeLabel = m.recipientName || m.recipient;

              return (
                <div key={m.id} className="p-4 hover:bg-slate-50 transition-colors text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                        isScarico ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {isScarico ? <ArrowDownRight className="w-3.5 h-3.5 mr-1" /> : <ArrowUpRight className="w-3.5 h-3.5 mr-1" />}
                        {isScarico ? 'Scarico' : 'Carico'} {m.quantity} {m.unit || ''}
                      </span>
                      <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border ${whBadge.badgeClass}`}>
                        <span>{whBadge.icon}</span>
                        <span>{whBadge.name}</span>
                      </span>
                      <span className="font-mono text-slate-500 font-bold">{m.itemCode}</span>
                      <span className="font-bold text-slate-900">{m.itemName}</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-slate-600 text-[11px] shrink-0 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      <Calendar className="w-3 h-3 text-slate-500" />
                      <span>{formatDeliveryDate(m)}</span>
                    </div>
                  </div>

                  <div className="pl-2 grid grid-cols-1 sm:grid-cols-2 gap-1 text-slate-600">
                    <p className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>
                        <strong>{isScarico ? 'Presa in consegna da:' : 'Provenienza / Destinatario:'}</strong>{' '}
                        <span className="font-semibold text-slate-900">{employeeLabel}</span>
                        {m.recipientName && m.recipient !== m.recipientName && (
                          <span className="text-slate-500"> ({m.recipient.replace(m.recipientName, '').replace(/^\s*\(|\)\s*$/g, '')})</span>
                        )}
                      </span>
                    </p>
                    <p className="text-slate-500 sm:text-right text-[11px]">
                      Magazziniere: <strong className="text-slate-700">{m.operator}</strong>
                      {m.date && <span className="text-slate-400"> • Reg. {m.date}</span>}
                    </p>
                  </div>

                  <p className="pl-2 text-slate-600 bg-slate-50/80 px-2.5 py-1.5 rounded-lg border border-slate-100">
                    <strong>Motivazione:</strong> {m.reason}
                  </p>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
