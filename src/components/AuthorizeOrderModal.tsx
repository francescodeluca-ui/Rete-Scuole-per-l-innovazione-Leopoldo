import React, { useState } from 'react';
import { PurchaseOrder, ReintegrationRequest, SchoolBudget } from '../types';
import { 
  X, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  ShieldCheck, 
  Euro, 
  Building2, 
  FileText, 
  AlertTriangle,
  Scale
} from 'lucide-react';
import { ensureRequiredProgrammaAnnualeChapters } from '../utils/budgetUtils';

interface AuthorizeOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: PurchaseOrder[];
  requests: ReintegrationRequest[];
  budget: SchoolBudget;
  onApproveOrder: (orderId: string, notes: string, cigCode?: string) => void;
  onApproveRequest: (requestId: string, chapter: string, notes: string) => void;
  onOpenDetermina: () => void;
}

export const AuthorizeOrderModal: React.FC<AuthorizeOrderModalProps> = ({
  isOpen,
  onClose,
  orders,
  requests,
  budget,
  onApproveOrder,
  onApproveRequest,
  onOpenDetermina
}) => {
  if (!isOpen) return null;

  const paChapters = ensureRequiredProgrammaAnnualeChapters(budget).chapters;
  const [activeSubTab, setActiveSubTab] = useState<'ordini' | 'richieste'>('ordini');
  const [approvalNotes, setApprovalNotes] = useState<string>('Visto di regolarità contabile e attestazione copertura finanziaria');
  const [cigDrafts, setCigDrafts] = useState<Record<string, string>>({});
  const [cigErrorOrderId, setCigErrorOrderId] = useState<string | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<string>(
    paChapters.length > 0 ? `${paChapters[0].code} - ${paChapters[0].name}` : 'A.1.1 - Funzionamento generale e decoro della scuola'
  );

  const isCigValid = (raw?: string) => {
    const c = (raw || '').trim().toUpperCase();
    return c.length >= 5 && !c.includes('DA-DEFINIR') && !c.includes('DA DEFINIR');
  };

  const availableBudget = budget.availableBudget ?? (budget.totalAllocated - (budget.totalSpent + (budget.totalCommitted || 0)));
  const pendingOrders = orders.filter(o => o.status === 'in_attesa_approvazione');
  const readyRequests = requests.filter(r => r.status === 'in_attesa_dsga');
  const unpricedRequests = requests.filter(r => r.status === 'in_attesa_amministrativo');
  const allPendingRequests = [...readyRequests, ...unpricedRequests];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-indigo-900/10 via-indigo-900/5 to-transparent">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-800 text-white flex items-center justify-center shadow-xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-slate-900">Autorizza Ordine & Visto di Spesa</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200">
                  DSGA & Assistente Amministrativo
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Autorizzazione contabile, impegno di spesa e successiva Determina a Contrarre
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

        {/* Sub-tabs & Budget Summary */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex bg-white border border-slate-200 rounded-lg p-0.5">
            <button
              onClick={() => setActiveSubTab('ordini')}
              className={`px-3 py-1.5 rounded-md font-bold transition-colors ${
                activeSubTab === 'ordini' ? 'bg-indigo-800 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Ordini da Autorizzare ({pendingOrders.length})
            </button>
            <button
              onClick={() => setActiveSubTab('richieste')}
              className={`px-3 py-1.5 rounded-md font-bold transition-colors ${
                activeSubTab === 'richieste' ? 'bg-indigo-800 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Richieste Magazziniere ({allPendingRequests.length})
            </button>
          </div>

          <div className="flex items-center space-x-3 text-xs">
            <span className="text-slate-500 font-medium">Budget Residuo Istituto:</span>
            <strong className="font-mono text-emerald-700 bg-emerald-50 px-2 py-1 rounded border border-emerald-200 font-bold">
              € {availableBudget.toFixed(2)}
            </strong>
          </div>
        </div>

        {/* Content List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {activeSubTab === 'ordini' ? (
            pendingOrders.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500 mb-2" />
                <p className="text-sm font-bold text-slate-700">Tutti gli ordini risultano autorizzati!</p>
                <p className="text-xs text-slate-400 mt-1">Non ci sono ordini fornitori in attesa di visto DSGA.</p>
              </div>
            ) : (
              pendingOrders.map(order => {
                const currentCigValue =
                  cigDrafts[order.id] !== undefined
                    ? cigDrafts[order.id]
                    : isCigValid(order.cigCode)
                    ? order.cigCode
                    : '';
                const hasValidCig = isCigValid(currentCigValue);
                return (
                <div
                  key={order.id}
                  className="p-4 bg-white rounded-xl border border-slate-200 hover:border-indigo-300 transition-all shadow-xs space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                        Buono Ordine: {order.orderNumber}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 mt-1">
                        Fornitore: {order.supplierName}
                      </h4>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block font-bold uppercase">Importo Totale con IVA</span>
                      <strong className="text-base font-black text-slate-900 font-mono">
                        € {order.totalAmount.toFixed(2)}
                      </strong>
                    </div>
                  </div>

                  <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="font-bold text-slate-800">Codice CIG (L. 136/2010) *:</label>
                      <input
                        type="text"
                        value={currentCigValue}
                        onChange={(e) => {
                          setCigDrafts(prev => ({ ...prev, [order.id]: e.target.value.toUpperCase() }));
                          if (cigErrorOrderId === order.id) setCigErrorOrderId(null);
                        }}
                        placeholder="Inserisci CIG (es. ZB43F9A12B)"
                        className={`px-2 py-1 border rounded text-xs font-mono font-bold uppercase bg-white ${
                          hasValidCig ? 'border-slate-300 text-slate-900' : 'border-rose-400 text-rose-900 bg-rose-50'
                        }`}
                      />
                      <span className="text-slate-500">• <strong>Data:</strong> {order.orderDate}</span>
                    </div>
                    {(!hasValidCig || cigErrorOrderId === order.id) && (
                      <p className="text-[11px] font-semibold text-rose-700 flex items-center space-x-1">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>Ricorda: è obbligatorio inserire il Codice CIG valido prima dell&apos;autorizzazione DSGA.</span>
                      </p>
                    )}
                    <p><strong>Articoli:</strong> {order.items.map(i => `${i.quantity} ${i.unit} ${i.name}`).join(', ')}</p>
                    <p><strong>Capitolo:</strong> {order.financialChapter || 'A01/01 - Funzionamento Didattico'}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => {
                        onOpenDetermina();
                        onClose();
                      }}
                      className="text-xs text-indigo-700 hover:text-indigo-900 font-bold flex items-center space-x-1"
                    >
                      <Scale className="w-3.5 h-3.5" />
                      <span>Predisponi Determina a Contrarre</span>
                    </button>

                    <button
                      onClick={() => {
                        if (!hasValidCig) {
                          setCigErrorOrderId(order.id);
                          return;
                        }
                        onApproveOrder(order.id, approvalNotes, currentCigValue.trim().toUpperCase());
                        onClose();
                      }}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center space-x-1.5 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Autorizza Ordine (Visto DSGA)</span>
                    </button>
                  </div>
                </div>
                );
              })
            )
          ) : (
            allPendingRequests.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500 mb-2" />
                <p className="text-sm font-bold text-slate-700">Nessuna richiesta del magazziniere in attesa</p>
                <p className="text-xs text-slate-400 mt-1">Tutte le richieste di reintegro sono state esaminate.</p>
              </div>
            ) : (
              allPendingRequests.map(req => {
                const isUnpriced = req.status === 'in_attesa_amministrativo';

                return (
                  <div
                    key={req.id}
                    className="p-4 bg-white rounded-xl border border-slate-200 hover:border-indigo-300 transition-all shadow-xs space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                          {req.requestCode}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900">
                          {req.itemName} ({req.requestedQty} {req.unit})
                        </h4>
                        {isUnpriced && (
                          <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            Da Valorizzare (Costo+IVA)
                          </span>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-bold uppercase">Importo Spesa</span>
                        <strong className="text-xs font-bold text-slate-900">
                          {req.estimatedTotal && req.estimatedTotal > 0
                            ? `€ ${req.estimatedTotal.toFixed(2)}`
                            : <span className="text-amber-700 font-normal italic">A cura Uff. Amm.</span>}
                        </strong>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 italic bg-slate-50 p-2.5 rounded-lg">
                      "{req.reason}" — Plesso: <strong>{req.targetBuilding}</strong>
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <select
                        value={selectedChapter}
                        onChange={(e) => setSelectedChapter(e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700"
                      >
                        {paChapters.map((ch) => (
                          <option key={ch.code} value={`${ch.code} - ${ch.name}`}>
                            {ch.code} - {ch.name} (Disp.: € {(ch.allocated - ch.spent).toFixed(2)})
                          </option>
                        ))}
                      </select>

                      <button
                        onClick={() => {
                          onApproveRequest(req.id, selectedChapter, approvalNotes);
                          onClose();
                        }}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center space-x-1.5 transition-colors cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Autorizza Spesa al Magazziniere</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )
          )}
        </div>
      </div>
    </div>
  );
};
