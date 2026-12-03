import React, { useState } from 'react';
import { ReintegrationRequest, InventoryItem, UserRole, SchoolBudget, Supplier } from '../types';
import { 
  resolveWorkflowState, 
  WORKFLOW_STATES_META 
} from '../utils/workflowSecurity';
import { 
  X, 
  ClipboardList, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  ShoppingCart, 
  AlertCircle, 
  Building, 
  Calendar, 
  Search,
  ExternalLink,
  Send,
  Scale,
  Calculator,
  Trash2
} from 'lucide-react';
import { AdminPricingModal } from './AdminPricingModal';

interface CheckRequestsModalProps {
  isOpen: boolean;
  onClose: () => void;
  requests: ReintegrationRequest[];
  items?: InventoryItem[];
  budget?: SchoolBudget;
  suppliers?: Supplier[];
  onForwardToOrder: (request: ReintegrationRequest) => void;
  onApprove?: (reqId: string, chapter: string, notes?: string) => void;
  onReject?: (reqId: string, reason: string) => void;
  onOpenDetermina?: () => void;
  onPriceRequest?: (
    requestId: string,
    pricing: {
      quantity?: number;
      unitCost: number;
      ivaRate: number;
      supplierSuggested?: string;
      notes?: string;
    }
  ) => void;
  onMarkRequestAsOrdered?: (requestId: string) => void;
  onDeleteRequest?: (requestId: string) => void;
}

export const CheckRequestsModal: React.FC<CheckRequestsModalProps> = ({
  isOpen,
  onClose,
  requests,
  items = [],
  budget,
  suppliers = [],
  onForwardToOrder,
  onApprove,
  onReject,
  onOpenDetermina,
  onPriceRequest,
  onMarkRequestAsOrdered,
  onDeleteRequest
}) => {
  if (!isOpen) return null;

  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [pricingRequest, setPricingRequest] = useState<ReintegrationRequest | null>(null);
  const [confirmDismissReqId, setConfirmDismissReqId] = useState<string | null>(null);

  const filtered = requests.filter(r => {
    const canonicalState = resolveWorkflowState(r);
    if (filter !== 'all') {
      if (filter === 'in_attesa_amministrativo' && canonicalState !== 'INVIATA_DA_MAGAZZINO' && r.status !== 'in_attesa_amministrativo') return false;
      if (filter === 'in_attesa_dsga' && canonicalState !== 'VERIFICATA_ASS_AMM' && r.status !== 'in_attesa_dsga') return false;
      if (filter === 'approvata' && canonicalState !== 'APPROVATA_DSGA' && r.status !== 'approvata') return false;
      if (filter === 'ordinata' && canonicalState !== 'IN_ORDINE' && r.status !== 'ordinata') return false;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        r.requestCode.toLowerCase().includes(q) ||
        r.itemName.toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q) ||
        r.targetBuilding.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const getStatusBadge = (req: ReintegrationRequest) => {
    const canonicalState = resolveWorkflowState(req);
    const meta = WORKFLOW_STATES_META[canonicalState];
    return (
      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border flex items-center space-x-1 font-mono ${meta.badgeBg} ${meta.badgeColor} ${meta.badgeBorder}`}>
        <span className="text-[8px]">●</span>
        <span>{canonicalState}</span>
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-500/10 via-blue-500/5 to-transparent">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-slate-900">Richieste del Magazziniere</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                  Compito Assistente Amministrativo
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Verifica le richieste di reintegro merce inserite dal magazziniere e procedi con l'ordine fornitore
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filters */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cerca richiesta per codice, prodotto o plesso..."
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center space-x-1 overflow-x-auto">
            {[
              { id: 'all', label: 'Tutte' },
              { id: 'in_attesa_amministrativo', label: 'Da Valorizzare' },
              { id: 'in_attesa_dsga', label: 'In attesa DSGA' },
              { id: 'approvata', label: 'Approvate' },
              { id: 'ordinata', label: 'Già Ordinate' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors ${
                  filter === tab.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Requests List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {filtered.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <ClipboardList className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-semibold text-slate-600">Nessuna richiesta trovata con i filtri attuali</p>
              <p className="text-xs text-slate-400 mt-1">Il magazziniere può inserire nuove richieste con "Richiedi Prodotti"</p>
            </div>
          ) : (
            filtered.map((req) => (
              <div
                key={req.id}
                className="p-4 bg-white rounded-xl border border-slate-200 hover:border-blue-300 transition-all shadow-xs space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      {req.requestCode}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900">{req.itemName}</h4>
                    <span className="text-xs text-slate-500">
                      ({req.requestedQty} {req.unit})
                    </span>
                  </div>
                  {getStatusBadge(req)}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Richiesto da</span>
                    <strong className="text-slate-800">{req.requestedBy}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Data Richiesta</span>
                    <span>{req.requestedDate}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Destinazione</span>
                    <span>{req.targetBuilding}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Stima Economica</span>
                    <span className="font-mono font-bold text-slate-900">
                      {req.estimatedTotal && req.estimatedTotal > 0 ? `€ ${req.estimatedTotal.toFixed(2)}` : 'A cura Uff. Amm.'}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-50 p-2.5 rounded-lg text-xs text-slate-600 flex items-start justify-between gap-3">
                  <p className="italic">"{req.reason}"</p>
                  
                  <div className="shrink-0 flex items-center space-x-2">
                    {(req.status === 'in_attesa_amministrativo' || resolveWorkflowState(req) === 'INVIATA_DA_MAGAZZINO') && onPriceRequest && (
                      <button
                        type="button"
                        onClick={() => setPricingRequest(req)}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs flex items-center space-x-1.5 transition-colors cursor-pointer"
                      >
                        <Calculator className="w-3.5 h-3.5" />
                        <span>Valorizza (Costo + IVA)</span>
                      </button>
                    )}

                    {(req.status === 'in_attesa_amministrativo' || resolveWorkflowState(req) === 'INVIATA_DA_MAGAZZINO') && (onMarkRequestAsOrdered || onDeleteRequest) && (
                      confirmDismissReqId === req.id ? (
                        <div className="flex items-center space-x-1">
                          {onMarkRequestAsOrdered && (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDismissReqId(null);
                                onMarkRequestAsOrdered(req.id);
                              }}
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded cursor-pointer"
                            >
                              Già ordinata
                            </button>
                          )}
                          {onDeleteRequest && (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDismissReqId(null);
                                onDeleteRequest(req.id);
                              }}
                              className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold rounded cursor-pointer"
                            >
                              Elimina
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setConfirmDismissReqId(null)}
                            className="px-2 py-1 bg-white border border-slate-300 text-slate-700 text-[11px] font-semibold rounded cursor-pointer"
                          >
                            Annulla
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDismissReqId(req.id)}
                          className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold rounded-lg flex items-center space-x-1 transition-colors cursor-pointer"
                          title="Cancella richiesta dalla schermata valorizzazione"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Cancella</span>
                        </button>
                      )
                    )}

                    {(req.status === 'approvata' || resolveWorkflowState(req) === 'APPROVATA_DSGA') && (
                      <button
                        onClick={() => {
                          onForwardToOrder(req);
                          onClose();
                        }}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-xs flex items-center space-x-1.5 transition-colors cursor-pointer"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>Emetti Ordine MePA</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {pricingRequest && onPriceRequest && (
        <AdminPricingModal
          isOpen={!!pricingRequest}
          onClose={() => setPricingRequest(null)}
          request={pricingRequest}
          suppliers={suppliers}
          budget={budget}
          onConfirmPricing={(reqId, pricing) => {
            onPriceRequest(reqId, pricing);
            setPricingRequest(null);
          }}
        />
      )}
    </div>
  );
};
