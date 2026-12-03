import React, { useState, useEffect } from 'react';
import { 
  ReintegrationRequest, 
  Supplier, 
  SchoolBudget 
} from '../types';
import { 
  X, 
  Calculator, 
  Send, 
  Building2, 
  FileText, 
  Clock, 
  AlertCircle,
  HelpCircle,
  TrendingUp,
  Percent,
  Euro,
  Minus,
  Plus
} from 'lucide-react';

interface AdminPricingModalProps {
  isOpen: boolean;
  onClose: () => void;
  request: ReintegrationRequest | null;
  suppliers: Supplier[];
  budget?: SchoolBudget;
  onConfirmPricing: (
    requestId: string,
    pricing: {
      quantity: number;
      unitCost: number;
      ivaRate: number;
      supplierSuggested?: string;
      notes?: string;
    }
  ) => void;
}

export const AdminPricingModal: React.FC<AdminPricingModalProps> = ({
  isOpen,
  onClose,
  request,
  suppliers = [],
  budget,
  onConfirmPricing
}) => {
  const [quantity, setQuantity] = useState<number>(request?.requestedQty || 1);
  const [unitCost, setUnitCost] = useState<number>(request?.estimatedUnitCost || 0);
  const [ivaRate, setIvaRate] = useState<number>(request?.ivaRate ?? 22);
  const [selectedSupplier, setSelectedSupplier] = useState<string>(
    request?.adminSupplierSuggested || suppliers[0]?.name || ''
  );
  const [adminNotes, setAdminNotes] = useState<string>(
    request?.adminNotes || 'Verificato su catalogo MePA / Accordo Quadro Consip'
  );
  const [formError, setFormError] = useState<string>('');

  // Reset or initialize when request changes
  useEffect(() => {
    if (request) {
      setQuantity(request.requestedQty || 1);
      setUnitCost(request.estimatedUnitCost || 0);
      setIvaRate(request.ivaRate ?? 22);
      setSelectedSupplier(request.adminSupplierSuggested || suppliers[0]?.name || '');
      setAdminNotes(request.adminNotes || 'Verificato su catalogo MePA / Accordo Quadro Consip');
      setFormError('');
    }
  }, [request, suppliers]);

  if (!isOpen || !request) return null;

  const effectiveQty = quantity > 0 ? quantity : 0;
  const subtotal = Number((effectiveQty * (unitCost || 0)).toFixed(2));
  const ivaAmount = Number((subtotal * ((ivaRate || 0) / 100)).toFixed(2));
  const totalAmount = Number((subtotal + ivaAmount).toFixed(2));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quantity || quantity <= 0) {
      setFormError('Inserisci una quantità valida maggiore di zero.');
      return;
    }
    if (unitCost <= 0) {
      setFormError('Inserisci un costo unitario imponibile maggiore di zero.');
      return;
    }
    if (ivaRate < 0) {
      setFormError('L\'aliquota IVA non può essere negativa.');
      return;
    }

    onConfirmPricing(request.id, {
      quantity,
      unitCost,
      ivaRate,
      supplierSuggested: selectedSupplier.trim() || undefined,
      notes: adminNotes.trim() || undefined
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-linear-to-r from-blue-700 to-indigo-800 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center border border-white/20">
              <Calculator className="w-5 h-5 text-blue-100" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-blue-500/40 text-blue-100">
                  Ufficio Amministrativo • Fase Contabile
                </span>
              </div>
              <h3 className="text-base font-bold text-white mt-0.5">
                Quantificazione Costo, Quantità & IVA per DSGA
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
          {formError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {/* Request Recap Card */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <div className="flex items-center space-x-2">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-900 border border-blue-200">
                  {request.requestCode}
                </span>
                <span className="text-xs text-slate-500">
                  Richiesto da: <strong className="text-slate-700">{request.requestedBy}</strong> ({request.requestedDate})
                </span>
              </div>
              <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                request.priority === 'indifferibile' ? 'bg-rose-600 text-white' :
                request.priority === 'urgente' ? 'bg-amber-500 text-white' :
                'bg-slate-200 text-slate-700'
              }`}>
                Priorità {request.priority}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">Bene / Referenza:</span>
                <strong className="text-slate-900 text-sm block mt-0.5">{request.itemName}</strong>
                <span className="font-mono text-[11px] text-slate-500">{request.itemCode}</span>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-blue-200 shadow-2xs">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-blue-900 font-bold block text-[11px] uppercase tracking-tight">
                    Fabbisogno Prodotti (Modificabile)
                  </span>
                  {effectiveQty !== request.requestedQty && (
                    <button
                      type="button"
                      onClick={() => setQuantity(request.requestedQty)}
                      className="text-[10px] font-bold text-blue-700 hover:text-blue-900 underline cursor-pointer"
                    >
                      Ripristina ({request.requestedQty})
                    </button>
                  )}
                </div>
                <div className="flex items-center space-x-1.5">
                  <button
                    type="button"
                    id="btn-fabbisogno-decrease"
                    onClick={() => setQuantity(prev => Math.max(1, (prev || 1) - 1))}
                    disabled={(quantity || 1) <= 1}
                    title="Diminuisci fabbisogno"
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-colors ${
                      (quantity || 1) <= 1
                        ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed'
                        : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200 cursor-pointer'
                    }`}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="number"
                    id="input-fabbisogno-quantity"
                    step="1"
                    min="1"
                    value={quantity || ''}
                    onChange={(e) => setQuantity(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-20 px-2 py-1 border border-blue-300 rounded-lg text-sm font-extrabold font-mono text-center text-slate-900 focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                  <button
                    type="button"
                    id="btn-fabbisogno-increase"
                    onClick={() => setQuantity(prev => (prev || 0) + 1)}
                    title="Aumenta fabbisogno"
                    className="w-7 h-7 rounded-lg border bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-bold text-slate-700 uppercase pl-0.5">{request.unit}</span>
                </div>
                <div className="flex items-center flex-wrap gap-1.5 mt-1.5 text-[10px]">
                  <span className="text-slate-500">Plesso: {request.targetBuilding}</span>
                  {effectiveQty > request.requestedQty && (
                    <span className="font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                      +{effectiveQty - request.requestedQty} (Orig: {request.requestedQty})
                    </span>
                  )}
                  {effectiveQty < request.requestedQty && (
                    <span className="font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                      -{request.requestedQty - effectiveQty} (Orig: {request.requestedQty})
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="text-xs bg-white p-2.5 rounded-lg border border-slate-200 text-slate-600">
              <strong className="text-slate-700">Motivazione Didattica / Uso:</strong> {request.reason}
            </div>
          </div>

          {/* Pricing Inputs Section */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center space-x-1.5">
              <Euro className="w-4 h-4 text-blue-600" />
              <span>Dati Economici di Preventivo / MePA</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Quantità modificabile */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Quantità ({request.unit}) *
                </label>
                <input
                  type="number"
                  id="input-pricing-quantity"
                  step="1"
                  min="1"
                  value={quantity || ''}
                  onChange={(e) => setQuantity(Math.max(0, parseInt(e.target.value, 10) || 0))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold focus:ring-2 focus:ring-blue-500 bg-white"
                  placeholder="1"
                  required
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Richiesta: {request.requestedQty} {request.unit} (modificabile)
                </p>
              </div>

              {/* Prezzo unitario imponibile */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Costo Unit. Imponibile (€) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 font-bold text-xs">€</span>
                  <input
                    type="number"
                    id="input-pricing-unit-cost"
                    step="0.01"
                    min="0.01"
                    value={unitCost || ''}
                    onChange={(e) => setUnitCost(parseFloat(e.target.value) || 0)}
                    className="w-full pl-7 pr-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold focus:ring-2 focus:ring-blue-500 bg-white"
                    placeholder="0.00"
                    required
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">Prezzo netto per {request.unit}</p>
              </div>

              {/* Aliquota IVA */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Aliquota IVA (%) *
                </label>
                <div className="flex items-center space-x-2">
                  <div className="relative flex-1">
                    <span className="absolute right-3 top-2.5 text-slate-400 font-bold text-xs">%</span>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      max="100"
                      value={ivaRate}
                      onChange={(e) => setIvaRate(parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold focus:ring-2 focus:ring-blue-500 bg-white"
                      placeholder="22"
                      required
                    />
                  </div>
                  {/* Quick Select Buttons */}
                  <div className="flex flex-wrap gap-1">
                    {[22, 10, 5, 4, 0].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setIvaRate(rate)}
                        className={`px-2 py-1.5 text-[11px] font-bold rounded border transition-colors cursor-pointer ${
                          ivaRate === rate
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-200'
                        }`}
                      >
                        {rate}%
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">22% ordinaria • 10% / 5% / 4% agevolate • 0% Split Payment</p>
              </div>
            </div>

            {/* Fornitore Preventivato */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Fornitore Preventivato / Convenzione MePA
              </label>
              <div className="space-y-1.5">
                <select
                  value={selectedSupplier}
                  onChange={(e) => setSelectedSupplier(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">-- Seleziona Fornitore Accreditato o Convenzionato --</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name} ({s.category}) {s.mepaCode ? `• ${s.mepaCode}` : ''}
                    </option>
                  ))}
                  <option value="Altro Fornitore / Affidamento Diretto MePA">
                    Altro Fornitore / Trattativa Diretta MePA
                  </option>
                </select>
                <input
                  type="text"
                  value={selectedSupplier}
                  onChange={(e) => setSelectedSupplier(e.target.value)}
                  placeholder="Oppure inserisci fornitore libero (es. Lyreco, Spaggiari, CampuStore...)"
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-slate-50/50"
                />
              </div>
            </div>

            {/* Note Amministrative */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Note Amministrative per il DSGA
              </label>
              <textarea
                rows={2}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="es. RDO MePA aperta n. 34912, congruenza prezzi verificata su Consip, fornitura urgente per inizio trimestre"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>
          </div>

          {/* Live Financial Calculation Box */}
          <div className="p-4 bg-linear-to-br from-indigo-50 to-blue-50 border border-indigo-200 rounded-xl space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-900 flex items-center space-x-1">
              <TrendingUp className="w-3.5 h-3.5 text-indigo-700" />
              <span>Riepilogo Quadro Economico per la Determina DSGA</span>
            </span>

            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="bg-white p-2.5 rounded-lg border border-indigo-100 shadow-2xs">
                <span className="text-[10px] text-slate-500 block uppercase font-medium">Imponibile Netto</span>
                <span className="text-sm font-bold font-mono text-slate-900">
                  € {subtotal.toFixed(2)}
                </span>
                <span className="text-[10px] text-slate-400 block">{effectiveQty} × € {(unitCost || 0).toFixed(2)}</span>
              </div>

              <div className="bg-white p-2.5 rounded-lg border border-indigo-100 shadow-2xs">
                <span className="text-[10px] text-slate-500 block uppercase font-medium">IVA ({ivaRate}%)</span>
                <span className="text-sm font-bold font-mono text-indigo-700">
                  € {ivaAmount.toFixed(2)}
                </span>
                <span className="text-[10px] text-slate-400 block">Imposta di legge</span>
              </div>

              <div className="bg-indigo-600 text-white p-2.5 rounded-lg shadow-xs">
                <span className="text-[10px] text-indigo-100 block uppercase font-semibold">Totale di Spesa</span>
                <span className="text-base font-extrabold font-mono text-white">
                  € {totalAmount.toFixed(2)}
                </span>
                <span className="text-[10px] text-indigo-200 block">Da imputare a bilancio</span>
              </div>
            </div>

            <div className="pt-1 text-[11px] text-slate-600 flex items-center justify-between">
              <span>La richiesta passerà in stato: <strong>In attesa approvazione DSGA</strong></span>
              <span className="text-indigo-800 font-semibold">Fase 2 del Workflow</span>
            </div>
          </div>
        </form>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200/60 rounded-lg transition-colors"
          >
            Annulla
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            className="px-5 py-2.5 bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold rounded-lg shadow-sm flex items-center space-x-2 transition-all hover:shadow"
          >
            <Send className="w-4 h-4 text-indigo-200" />
            <span>Invia a DSGA per Approvazione (€ {totalAmount.toFixed(2)})</span>
          </button>
        </div>
      </div>
    </div>
  );
};
