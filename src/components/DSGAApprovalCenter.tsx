import React, { useState, useEffect } from 'react';
import { ReintegrationRequest, SchoolBudget, UserRole, Supplier, DashboardSectionTarget } from '../types';
import { CATEGORY_LABELS } from '../data/mockData';
import { 
  CheckCircle2, 
  XCircle, 
  ShieldCheck, 
  Clock, 
  AlertCircle, 
  Coins, 
  FileCheck, 
  UserCheck, 
  ChevronRight,
  Filter,
  Check,
  Calculator,
  ArrowRight,
  Building,
  Calendar,
  Layers,
  Trash2
} from 'lucide-react';
import { AdminPricingModal } from './AdminPricingModal';

interface DSGAApprovalCenterProps {
  requests: ReintegrationRequest[];
  budget: SchoolBudget;
  currentRole: UserRole;
  onApproveRequest: (requestId: string, chapter: string, notes: string) => void;
  onRejectRequest: (requestId: string, notes: string) => void;
  onNavigateToReports?: () => void;
  onOpenBudgetModal?: () => void;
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
  suppliers?: Supplier[];
  navigationFocus?: { target: DashboardSectionTarget; nonce: number } | null;
}

export const DSGAApprovalCenter: React.FC<DSGAApprovalCenterProps> = ({
  requests,
  budget,
  currentRole,
  onApproveRequest,
  onRejectRequest,
  onOpenBudgetModal,
  onPriceRequest,
  onMarkRequestAsOrdered,
  onDeleteRequest,
  suppliers = [],
  navigationFocus
}) => {
  const defaultChapter = budget.chapters && budget.chapters.length > 0 
    ? `${budget.chapters[0].code} - ${budget.chapters[0].name}`
    : 'A.1.1 - Funzionamento generale e decoro della scuola';

  const [selectedChapters, setSelectedChapters] = useState<Record<string, string>>({});
  const [requestNotes, setRequestNotes] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<'pending' | 'da_valorizzare' | 'history'>('pending');
  const [pricingModalRequest, setPricingModalRequest] = useState<ReintegrationRequest | null>(null);
  const [confirmDismissReqId, setConfirmDismissReqId] = useState<string | null>(null);

  useEffect(() => {
    if (navigationFocus?.target === 'ordini_in_approvazione_dsga') {
      setActiveTab('pending');
      setTimeout(() => {
        document.getElementById('dsga-approvazioni-pending-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
    }
  }, [navigationFocus]);

  const pendingRequests = requests.filter(r => r.status === 'in_attesa_dsga');
  const pendingAdminRequests = requests.filter(r => r.status === 'in_attesa_amministrativo');
  const decidedRequests = requests.filter(r => r.status !== 'in_attesa_dsga' && r.status !== 'in_attesa_amministrativo');

  const pendingTotalAmount = pendingRequests.reduce((sum, r) => sum + (r.estimatedTotal || 0), 0);
  const isDsga = currentRole === 'dsga' || currentRole === 'ds' || currentRole === 'editor';

  const getChapterForRequest = (reqId: string) => {
    return selectedChapters[reqId] || defaultChapter;
  };

  const getNotesForRequest = (reqId: string) => {
    return requestNotes[reqId] !== undefined 
      ? requestNotes[reqId] 
      : 'Autorizzato su capitolo P.A. Procedere all\'emissione dell\'ordine formale.';
  };

  return (
    <div className="space-y-6">
      {/* DSGA Executive Header */}
      <div className="bg-gradient-to-r from-blue-50/80 via-white to-emerald-50/60 text-slate-900 p-6 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-lg bg-blue-100 border border-blue-200 text-blue-800 text-xs font-bold">
                Area Direzione Servizi Generali &amp; Amministrativi
              </span>
              <span className="text-xs font-semibold text-slate-500">DSGA &amp; DS</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 mt-2 tracking-tight">Centro Approvazione Spese &amp; Acquisti</h2>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Supervisione contabile delle richieste formulate dal referente di magazzino.
              Autorizzazione con imputazione del capitolo di bilancio per l&apos;avvio della procedura d&apos;ordine formale.
            </p>
          </div>
        </div>

        {/* Budget Health Indicators: Bianco, Blu, Verde, Rosso (toni tenui) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-6 pt-6 border-t border-slate-200">
          <div className="bg-rose-50/70 rounded-xl p-4 border border-rose-200">
            <span className="text-xs text-rose-800 uppercase font-extrabold">Pronte per Firma DSGA</span>
            <div className="flex items-baseline space-x-2 mt-1.5">
              <span className="text-2xl font-black text-rose-700 font-mono tabular-nums">
                € {pendingTotalAmount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
              </span>
              <span className="text-xs font-bold text-rose-700 tabular-nums">({pendingRequests.length} proposte)</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('da_valorizzare')}
            className={`bg-blue-50/70 hover:bg-blue-100/70 rounded-xl p-4 border text-left transition-colors cursor-pointer ${
              pendingAdminRequests.length > 0 ? 'border-blue-300 shadow-2xs' : 'border-blue-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-blue-800 uppercase font-extrabold flex items-center space-x-1.5">
                <Calculator className="w-3.5 h-3.5 text-blue-700" />
                <span>Da Valorizzare</span>
              </span>
              {pendingAdminRequests.length > 0 && (
                <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 border border-blue-200 text-xs font-extrabold">
                  Azione
                </span>
              )}
            </div>
            <div className="flex items-baseline space-x-2 mt-1.5">
              <span className="text-2xl font-black text-blue-700 font-mono tabular-nums">
                {pendingAdminRequests.length}
              </span>
              <span className="text-xs font-semibold text-slate-600">richieste magazzino</span>
            </div>
          </button>

          <div className="bg-emerald-50/70 rounded-xl p-4 border border-emerald-200 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs text-emerald-800 uppercase font-extrabold">Budget Stanziato (P.A.)</span>
              {onOpenBudgetModal && (
                <button
                  onClick={onOpenBudgetModal}
                  className="text-xs text-blue-700 hover:text-blue-900 font-bold hover:underline cursor-pointer"
                >
                  Modifica
                </button>
              )}
            </div>
            <div className="flex items-baseline space-x-2 mt-1.5">
              <span className="text-xl font-black text-slate-900 font-mono tabular-nums">
                € {budget.totalAllocated.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
              </span>
              <span className="text-xs text-emerald-700 font-bold truncate tabular-nums">
                Res: € {(budget.totalAllocated - budget.totalSpent).toLocaleString('it-IT', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <span className="text-xs text-slate-600 uppercase font-extrabold">Capienza Finanziaria</span>
            {(() => {
              const spentPct =
                budget.totalAllocated > 0
                  ? Math.min(100, Math.max(0, Math.round((budget.totalSpent / budget.totalAllocated) * 100)))
                  : 0;
              const availPct = budget.totalAllocated > 0 ? Math.max(0, 100 - spentPct) : 0;
              return (
                <>
                  <div className="w-full bg-slate-100 rounded-full h-2.5 mt-2.5 border border-slate-200">
                    <div 
                      className="bg-emerald-500 h-2.5 rounded-full" 
                      style={{ width: `${spentPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs font-bold text-slate-600 mt-1.5 tabular-nums">
                    <span className="text-rose-700">Speso: {spentPct}%</span>
                    <span className="text-emerald-700">Disponibile: {availPct}%</span>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      </div>

      {!isDsga && (
        <div className="p-4 bg-white border-2 border-rose-300 rounded-xl text-sm text-rose-900 flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <strong>Modalità consultazione attiva:</strong> Attualmente sei connesso con un profilo con permessi di sola visualizzazione per le autorizzazioni di spesa.
            Per autorizzare o rifiutare le richieste con valore contabile, seleziona il profilo <strong>DSGA</strong> o <strong>DS</strong> dal selettore in alto.
          </div>
        </div>
      )}

      {/* Tabs: In Attesa vs Da Valorizzare vs Storico Decisioni */}
      <div className="flex space-x-2 border-b border-slate-200 text-sm overflow-x-auto bg-white px-4 pt-2 rounded-t-xl">
        <button
          id="btn-tab-dsga-pending"
          onClick={() => setActiveTab('pending')}
          className={`pb-3 px-4 font-extrabold border-b-2 flex items-center space-x-2 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'pending'
              ? 'border-emerald-600 text-emerald-800'
              : 'border-transparent text-slate-600 hover:text-slate-950'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Richieste da Autorizzare ({pendingRequests.length})</span>
        </button>

        <button
          id="btn-tab-dsga-da-valorizzare"
          onClick={() => setActiveTab('da_valorizzare')}
          className={`pb-3 px-4 font-extrabold border-b-2 flex items-center space-x-2 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'da_valorizzare'
              ? 'border-blue-600 text-blue-800'
              : 'border-transparent text-slate-600 hover:text-slate-950'
          }`}
        >
          <Calculator className="w-4 h-4" />
          <span>Richieste Magazziniere da Valorizzare ({pendingAdminRequests.length})</span>
        </button>

        <button
          id="btn-tab-dsga-history"
          onClick={() => setActiveTab('history')}
          className={`pb-3 px-4 font-extrabold border-b-2 flex items-center space-x-2 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'history'
              ? 'border-blue-600 text-blue-800'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileCheck className="w-4 h-4" />
          <span>Storico Decisioni DSGA ({decidedRequests.length})</span>
        </button>
      </div>

      {/* Tab 1: Richieste pronte da autorizzare */}
      {activeTab === 'pending' && (
        <div id="dsga-approvazioni-pending-section" className="scroll-mt-32 space-y-4">
          {pendingAdminRequests.length > 0 && (
            <div className="p-4 bg-white border-2 border-blue-500 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm text-slate-900">
              <div className="flex items-center space-x-2">
                <Calculator className="w-5 h-5 text-blue-700 shrink-0" />
                <span>
                  <strong className="text-blue-800">{pendingAdminRequests.length}</strong> {pendingAdminRequests.length === 1 ? 'richiesta inviata dal magazziniere è' : 'richieste inviate dal magazziniere sono'} in attesa di valorizzazione Costo + IVA.
                </span>
              </div>
              <button
                onClick={() => setActiveTab('da_valorizzare')}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-extrabold flex items-center space-x-1.5 cursor-pointer shrink-0"
              >
                <span>Vedi e Valorizza Subito</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {pendingRequests.length === 0 ? (
            <div className="bg-white p-12 rounded-xl border border-slate-200 text-center text-slate-500">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
              <h3 className="text-sm font-bold text-slate-800">Nessuna spesa attualmente in attesa di firma DSGA</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                {pendingAdminRequests.length > 0
                  ? 'Ci sono richieste del magazziniere da quantificare con Costo + IVA nella scheda "Richieste Magazziniere da Valorizzare".'
                  : 'Tutte le richieste arrivate e quantificate sono state deliberate.'}
              </p>
              {pendingAdminRequests.length > 0 && (
                <button
                  onClick={() => setActiveTab('da_valorizzare')}
                  className="mt-3.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold inline-flex items-center space-x-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  <Calculator className="w-3.5 h-3.5" />
                  <span>Apri Richieste da Valorizzare ({pendingAdminRequests.length})</span>
                </button>
              )}
            </div>
          ) : (
            pendingRequests.map((req) => {
              const catInfo = CATEGORY_LABELS[req.category];

              return (
                <div 
                  key={req.id}
                  className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 hover:border-indigo-300 transition-all"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
                    <div className="space-y-2.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-blue-700 text-white">
                          {req.requestCode}
                        </span>
                        <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold">
                          {req.itemCode}
                        </span>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold border ${catInfo.bg} ${catInfo.color} ${catInfo.border}`}>
                          {catInfo.label}
                        </span>
                        <span className={`text-xs uppercase font-extrabold px-2.5 py-0.5 rounded-lg ${
                          req.priority === 'indifferibile' ? 'bg-rose-600 text-white' :
                          req.priority === 'urgente' ? 'bg-rose-100 text-rose-800 border border-rose-300' :
                          'bg-slate-200 text-slate-800'
                        }`}>
                          Priorità {req.priority}
                        </span>
                      </div>

                      <h3 className="text-base font-black text-slate-950 leading-snug">
                        {req.itemName}
                      </h3>

                      <p className="text-xs sm:text-sm text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200">
                        <strong className="text-slate-900">Fabbisogno del Referente Magazzino: </strong>
                        {req.reason}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs sm:text-sm text-slate-600">
                        <span>Richiesto da: <strong className="text-slate-800">{req.requestedBy}</strong></span>
                        <span>Data: <strong className="text-slate-800">{req.requestedDate}</strong></span>
                        <span>Plesso: <strong className="text-slate-800">{req.targetBuilding}</strong></span>
                        <span>Quantità: <strong className="text-blue-800">{req.requestedQty} {req.unit}</strong></span>
                      </div>

                      {/* Administrative Pricing Detail Box */}
                      <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl text-xs sm:text-sm space-y-1">
                        <div className="flex items-center justify-between text-blue-900 font-extrabold">
                          <span>Quantificazione Ufficio Amministrativo:</span>
                          <span className="font-mono tabular-nums">
                            € {(req.estimatedUnitCost || 0).toFixed(2)}/cad + IVA {req.ivaRate ?? 22}%
                          </span>
                        </div>
                        {req.adminSupplierSuggested && (
                          <p className="text-xs text-blue-900">
                            Fornitore suggerito: <strong>{req.adminSupplierSuggested}</strong>
                          </p>
                        )}
                        {req.adminNotes && (
                          <p className="text-xs text-blue-800 italic">
                            Note preventivo: "{req.adminNotes}"
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Action Block: Financial Chapter Assignment & Authorization */}
                    <div className="lg:w-88 bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3 shrink-0">
                      <div>
                        <span className="text-xs text-slate-600 uppercase font-extrabold block mb-1">
                          Impegno Economico Complessivo
                        </span>
                        <div className="text-2xl font-black text-emerald-800 font-mono tabular-nums">
                          € {(req.estimatedTotal || 0).toFixed(2)}
                        </div>
                        <span className="text-xs text-slate-600 font-medium tabular-nums">
                          (Imponibile: € {(req.estimatedSubtotal || 0).toFixed(2)} + IVA: € {(req.ivaAmount || 0).toFixed(2)})
                        </span>
                      </div>

                      {/* Capitolo Spesa Selection */}
                      <div>
                        <label className="text-xs text-slate-800 font-extrabold block mb-1">
                          Imputazione Capitolo Programma Annuale:
                        </label>
                        <select
                          value={getChapterForRequest(req.id)}
                          onChange={(e) => setSelectedChapters(prev => ({ ...prev, [req.id]: e.target.value }))}
                          className="w-full text-xs sm:text-sm p-2.5 bg-white border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-600"
                        >
                          {budget.chapters && budget.chapters.length > 0 ? (
                            budget.chapters.map(ch => (
                              <option key={ch.code} value={`${ch.code} - ${ch.name}`}>
                                {ch.code} - {ch.name} (Residuo: € {(ch.allocated - ch.spent).toFixed(2)})
                              </option>
                            ))
                          ) : (
                            <option value="A.1.1 - Funzionamento generale e decoro della scuola">
                              A.1.1 - Funzionamento generale e decoro della scuola
                            </option>
                          )}
                        </select>
                      </div>

                      {/* Notes textarea */}
                      <div>
                        <label className="text-xs text-slate-800 font-extrabold block mb-1">
                          Visto contabile &amp; Note DSGA:
                        </label>
                        <textarea
                          rows={2}
                          value={getNotesForRequest(req.id)}
                          onChange={(e) => setRequestNotes(prev => ({ ...prev, [req.id]: e.target.value }))}
                          className="w-full text-xs sm:text-sm p-2.5 bg-white border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-600"
                        />
                      </div>

                      {/* Buttons: Verde Approva / Rosso Rifiuta */}
                      {isDsga ? (
                        <div className="flex space-x-2 pt-1">
                          <button
                            id={`btn-approve-dsga-${req.id}`}
                            onClick={() => onApproveRequest(req.id, getChapterForRequest(req.id), getNotesForRequest(req.id))}
                            className="flex-1 py-2.5 px-3 min-h-[42px] bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center space-x-1.5 shadow-xs transition-colors cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                            <span>Approva Spesa</span>
                          </button>
                          <button
                            id={`btn-reject-dsga-${req.id}`}
                            onClick={() => onRejectRequest(req.id, getNotesForRequest(req.id))}
                            className="py-2.5 px-3.5 min-h-[42px] bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center space-x-1.5 shadow-xs transition-colors cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Rifiuta</span>
                          </button>
                        </div>
                      ) : (
                        <div className="text-center p-2.5 bg-slate-200/60 rounded-xl text-xs text-slate-700 font-semibold">
                          Passa al profilo DS o DSGA per firmare l&apos;atto
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 2: Richieste Magazziniere da Valorizzare */}
      {activeTab === 'da_valorizzare' && (
        <div className="space-y-4">
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl flex items-start space-x-3 text-xs text-blue-900">
            <Calculator className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-sm text-blue-950">
                Fase 2 del Flusso: Valorizzazione Ordine (Costo + IVA)
              </h4>
              <p className="mt-0.5 text-blue-800 leading-relaxed">
                Queste richieste sono state trasmesse dal <strong>Referente di Magazzino</strong>. 
                L'Ufficio Amministrativo (o il DSGA in supervisione) inserisce il costo unitario stimato, l'aliquota IVA e il fornitore suggerito per inviarle formalmente alla firma e imputazione sul capitolo di bilancio.
              </p>
            </div>
          </div>

          {pendingAdminRequests.length === 0 ? (
            <div className="bg-white p-12 rounded-xl border border-slate-200 text-center text-slate-500">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
              <h3 className="text-sm font-bold text-slate-800">Nessuna richiesta del magazziniere in attesa di valorizzazione</h3>
              <p className="text-xs text-slate-400 mt-1">
                Tutte le richieste pervenute dal magazzino sono state valorizzate con Costo + IVA.
              </p>
            </div>
          ) : (
            pendingAdminRequests.map((req) => {
              const catInfo = CATEGORY_LABELS[req.category];

              return (
                <div 
                  key={req.id}
                  className="bg-white rounded-xl border border-blue-200 shadow-xs p-5 hover:border-blue-400 transition-all space-y-3"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-900 border border-blue-300">
                          {req.requestCode}
                        </span>
                        <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {req.itemCode}
                        </span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${catInfo.bg} ${catInfo.color} ${catInfo.border}`}>
                          {catInfo.label}
                        </span>
                        <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                          req.priority === 'indifferibile' ? 'bg-rose-600 text-white' :
                          req.priority === 'urgente' ? 'bg-amber-500 text-white' :
                          'bg-slate-200 text-slate-700'
                        }`}>
                          Priorità {req.priority}
                        </span>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                          <Clock className="w-3 h-3 mr-1 text-amber-600" />
                          In attesa valorizzazione
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-slate-900 leading-snug">
                        {req.itemName}
                      </h3>

                      <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                        <strong className="text-slate-800">Fabbisogno del Magazziniere: </strong>
                        {req.reason}
                      </p>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-slate-600 pt-1">
                        <div>
                          <span className="text-[10px] text-slate-400 block uppercase font-bold">Richiesto da</span>
                          <strong className="text-slate-800">{req.requestedBy}</strong>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block uppercase font-bold">Data Ricezione</span>
                          <span>{req.requestedDate}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block uppercase font-bold">Plesso</span>
                          <span>{req.targetBuilding}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block uppercase font-bold">Quantità</span>
                          <span className="font-bold text-slate-900">{req.requestedQty} {req.unit}</span>
                        </div>
                      </div>
                    </div>

                    {/* Action: Valorizza con Costo + IVA */}
                    <div className="lg:w-72 bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col justify-between space-y-3 shrink-0">
                      <div>
                        <span className="text-[11px] text-slate-500 uppercase font-bold block mb-1">
                          Stato Valore Economico
                        </span>
                        <div className="text-sm font-semibold text-amber-800 flex items-center space-x-1">
                          <AlertCircle className="w-4 h-4 text-amber-600" />
                          <span>Da quantificare Costo + IVA</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">
                          Inserisci il prezzo unitario netto per permettere al DSGA di apporre il visto e imputare il capitolo P.A.
                        </p>
                      </div>

                      {onPriceRequest && (
                        <button
                          type="button"
                          id={`btn-dsga-price-${req.id}`}
                          onClick={() => setPricingModalRequest(req)}
                          className="w-full py-2.5 px-3.5 min-h-[42px] bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-extrabold flex items-center justify-center space-x-1.5 shadow-xs transition-colors cursor-pointer"
                        >
                          <Calculator className="w-4 h-4" />
                          <span>Valorizza (Costo + IVA)</span>
                        </button>
                      )}

                      {(onMarkRequestAsOrdered || onDeleteRequest) && (
                        <div className="space-y-1.5">
                          <button
                            type="button"
                            id={`btn-dsga-dismiss-${req.id}`}
                            onClick={() => setConfirmDismissReqId(prev => (prev === req.id ? null : req.id))}
                            className="w-full py-2 px-3 min-h-[40px] bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Cancella dalla Valorizzazione</span>
                          </button>

                          {confirmDismissReqId === req.id && (
                            <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg text-[11px] flex flex-wrap items-center justify-center gap-1.5">
                              {onMarkRequestAsOrdered && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setConfirmDismissReqId(null);
                                    onMarkRequestAsOrdered(req.id);
                                  }}
                                  className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded cursor-pointer"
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
                                  className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded cursor-pointer"
                                >
                                  Elimina
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setConfirmDismissReqId(null)}
                                className="px-2 py-1 bg-white border border-slate-300 text-slate-700 font-semibold rounded cursor-pointer"
                              >
                                Annulla
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 3: History of DSGA Decisions */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs divide-y divide-slate-100 overflow-hidden">
          {decidedRequests.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">Nessuna decisione registrata nello storico.</div>
          ) : (
            decidedRequests.map((req) => (
              <div key={req.id} className="p-4 flex items-center justify-between text-xs hover:bg-slate-50">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-mono font-bold text-slate-700">{req.requestCode}</span>
                    <span className="font-semibold text-slate-900">{req.itemName}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      req.status === 'approvata' || req.status === 'ordinata' || req.status === 'ricevuta_caricata'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}>
                      {req.status === 'approvata' ? 'Approvata' :
                       req.status === 'ordinata' ? 'Ordinata' :
                       req.status === 'ricevuta_caricata' ? 'Ricevuta & Caricata' : 'Rifiutata'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Decisione del: {req.dsgaDecisionDate || 'Registrata'} • {req.dsgaCapitoloSpesa || 'Capitolo ordinario'}
                  </p>
                  {req.dsgaNotes && (
                    <p className="text-[11px] text-slate-600 italic">"{req.dsgaNotes}"</p>
                  )}
                </div>

                <div className="text-right">
                  <span className="font-bold text-slate-900 text-sm">
                    {req.estimatedTotal && req.estimatedTotal > 0
                      ? `€ ${req.estimatedTotal.toFixed(2)}`
                      : 'A cura Uff. Amm.'}
                  </span>
                  <p className="text-[10px] text-slate-400">{req.requestedQty} {req.unit}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Pricing Modal triggered from DSGA view */}
      {pricingModalRequest && onPriceRequest && (
        <AdminPricingModal
          isOpen={!!pricingModalRequest}
          onClose={() => setPricingModalRequest(null)}
          request={pricingModalRequest}
          suppliers={suppliers}
          budget={budget}
          onConfirmPricing={(reqId, pricing) => {
            onPriceRequest(reqId, pricing);
            setPricingModalRequest(null);
            // Switch to pending so DSGA sees it ready for approval
            setActiveTab('pending');
          }}
        />
      )}
    </div>
  );
};
