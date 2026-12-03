import React, { useState, useEffect } from 'react';
import { PurchaseOrder, SchoolBudget, SchoolLetterheadConfig } from '../types';
import { SchoolLetterhead } from './SchoolLetterhead';
import { 
  X, 
  Printer, 
  FileText, 
  Building2, 
  CheckCircle2, 
  Download, 
  Copy, 
  Calendar, 
  Hash, 
  ExternalLink,
  Cloud,
  FileDown,
  AlertTriangle
} from 'lucide-react';
import { downloadPurchaseOrderWordDocx } from '../utils/orderWordExport';
import { calculateOrderIvaBreakdown } from '../utils/ivaBreakdown';

interface PrintOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: PurchaseOrder[];
  preselectedOrderId?: string;
  budget?: SchoolBudget;
  letterheadConfig?: SchoolLetterheadConfig | null;
  onOpenLetterheadModal?: () => void;
}

export const PrintOrderModal: React.FC<PrintOrderModalProps> = ({
  isOpen,
  onClose,
  orders,
  preselectedOrderId,
  budget,
  letterheadConfig,
  onOpenLetterheadModal
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    preselectedOrderId || (orders.length > 0 ? orders[0].id : '')
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (preselectedOrderId && orders.some(o => o.id === preselectedOrderId)) {
        setSelectedId(preselectedOrderId);
      } else if (orders.length > 0 && !orders.some(o => o.id === selectedId)) {
        setSelectedId(orders[0].id);
      }
    }
  }, [isOpen, preselectedOrderId, orders]);

  if (!isOpen) return null;

  const order = orders.find(o => o.id === selectedId) || orders[0];
  const ivaBreakdown = order
    ? calculateOrderIvaBreakdown(order.items, order.ivaRate ?? 22, order.subtotal, order.totalAmount)
    : null;

  const handlePrint = () => {
    window.print();
  };

  const handleCopyText = () => {
    if (!order || !ivaBreakdown) return;
    const ivaLines = ivaBreakdown.allRates
      .map(
        (entry) =>
          `IVA ${entry.rate}%${entry.taxable > 0 ? ` (su € ${entry.taxable.toFixed(2)})` : ''}: € ${entry.ivaAmount.toFixed(2)}`
      )
      .join('\n');
    const text = `BUONO D'ORDINE FORNITORE N. ${order.orderNumber}
Data: ${order.orderDate}
CIG: ${order.cigCode}
Fornitore: ${order.supplierName} (${order.supplierEmail})
Capitolo Spesa: ${order.financialChapter || 'A01/01'}
Importo Imponibile: € ${ivaBreakdown.subtotal.toFixed(2)}
${ivaLines}
Totale IVA: € ${ivaBreakdown.totalIva.toFixed(2)}
Totale con IVA: € ${ivaBreakdown.totalAmount.toFixed(2)}
Articoli:
${order.items.map(i => `- ${i.quantity} ${i.unit} ${i.name} (IVA ${i.ivaRate ?? order.ivaRate ?? 22}% • € ${i.unitPrice.toFixed(2)} cad. = € ${i.total.toFixed(2)})`).join('\n')}`;
    
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-150 print:p-0 print:bg-white print:fixed print:inset-0">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden print:border-none print:shadow-none print:max-h-none print:max-w-none print:rounded-none">
        {/* Header toolbar (hidden when printing) */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 print:hidden">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Stampa Ordine Fornitore</h3>
              <p className="text-[11px] text-slate-500">Compito dell'Assistente Amministrativo (Ufficio Acquisti)</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {orders.length > 1 && (
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
              >
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.orderNumber} - {o.supplierName} (€ {o.totalAmount.toFixed(2)})
                  </option>
                ))}
              </select>
            )}

            {onOpenLetterheadModal && (
              <button
                onClick={onOpenLetterheadModal}
                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold rounded-lg flex items-center space-x-1.5 transition-colors print:hidden"
                title="Gestisci carta intestata da Google Drive per questo modulo"
              >
                <Cloud className="w-3.5 h-3.5 text-indigo-600" />
                <span>Carta Intestata Drive</span>
              </button>
            )}

            <button
              onClick={handleCopyText}
              className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-medium rounded-lg flex items-center space-x-1 transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copied ? 'Copiato!' : 'Copia Dati'}</span>
            </button>

            <button
              onClick={() => order && downloadPurchaseOrderWordDocx(order, '2026/27', letterheadConfig)}
              disabled={!order}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-xs flex items-center space-x-1.5 transition-colors disabled:opacity-50"
              title="Scarica e stampa l'ordine in formato Word (.docx)"
            >
              <FileDown className="w-4 h-4" />
              <span>Stampa in Word (.docx)</span>
            </button>

            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs flex items-center space-x-1.5 transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Stampa Documento</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        {order ? (
          <div className="flex-1 overflow-y-auto p-8 bg-white font-sans text-slate-800 space-y-6 print:p-6 print:overflow-visible">
            {/* School Header / Letterhead with Google Drive support */}
            <SchoolLetterhead 
              config={letterheadConfig}
              documentTypeBadge="ORIGINALE"
              subRightText={
                <div className="space-y-0.5">
                  <p>Esercizio Finanziario: <strong>2026</strong></p>
                  <p>Stampa: <strong>{new Date().toLocaleDateString('it-IT')}</strong></p>
                </div>
              }
            />

            {/* Avviso se CIG mancante */}
            {(!order.cigCode || order.cigCode.trim().length < 5 || order.cigCode.toUpperCase().includes('DA-DEFINIR')) && (
              <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl text-rose-900 text-xs font-bold flex items-center space-x-2 print:hidden">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>Attenzione: Codice CIG mancante su questo ordine. Modifica l&apos;ordine e inserisci il CIG obbligatorio (L. 136/2010) prima dell&apos;invio ufficiale.</span>
              </div>
            )}

            {/* Document Title & Meta */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Documento Ufficiale</span>
                <h2 className="text-lg font-black text-slate-900">
                  Buono d'Ordine
                </h2>
              </div>
              <div className="text-left sm:text-right text-xs text-slate-600 space-y-0.5">
                <p>Numero Ordine: <strong className="font-mono text-slate-900">{order.orderNumber}</strong></p>
                <p>Data Emissione: <strong className="text-slate-900">{order.orderDate}</strong></p>
                <p>
                  Codice CIG:{' '}
                  <strong className={`font-mono font-bold ${
                    order.cigCode && order.cigCode.trim().length >= 5 && !order.cigCode.toUpperCase().includes('DA-DEFINIR')
                      ? 'text-indigo-700'
                      : 'text-rose-700'
                  }`}>
                    {order.cigCode && !order.cigCode.toUpperCase().includes('DA-DEFINIR') ? order.cigCode : 'CIG MANCANTE (OBBLIGATORIO)'}
                  </strong>
                </p>
                <p>Consegna Prevista entro: <strong>{order.expectedDeliveryDate}</strong></p>
              </div>
            </div>

            {/* Supplier Information Card */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Fornitore Affidatario (MePA/Consip)</span>
                <p className="text-sm font-bold text-slate-900">{order.supplierName}</p>
                {order.supplierPiva && (
                  <p className="text-xs text-slate-700 font-mono">P.IVA / C.F.: <strong>{order.supplierPiva}</strong></p>
                )}
                {order.supplierAddress && (
                  <p className="text-xs text-slate-600">Sede: {order.supplierAddress}</p>
                )}
                <p className="text-xs text-slate-600">
                  Email / PEC: {order.supplierEmail || 'N/D'}
                  {order.supplierPhone ? ` • Tel. ${order.supplierPhone}` : ''}
                </p>
                <p className="text-[11px] text-slate-500">Canale d'acquisto: Ordinativo Esecutivo Diretto</p>
              </div>
              <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Imputazione Contabile & RUP</span>
                <p className="text-xs font-semibold text-slate-900">
                  Capitolo: <span className="font-mono text-indigo-700">{order.financialChapter || 'A01/01'}</span>
                </p>
                <p className="text-xs text-slate-700">
                  RUP: <strong className="text-indigo-900">Prof. Claudio Simoni</strong> (Dirigente Scolastico)
                </p>
                <p className="text-xs text-slate-600">
                  Redatto da: <strong>{order.createdBy ? order.createdBy.replace(/Luisa Moretti|Marco Rossi|Mario Rossi/gi, 'Ufficio Acquisti') : "Assistente Amministrativo (Ufficio Acquisti)"}</strong>
                </p>
                <p className="text-[11px] text-slate-500">
                  Stato: <span className="font-semibold text-emerald-700 uppercase">{order.status.replace('_', ' ')}</span>
                </p>
              </div>
            </div>

            {/* Items Table */}
            <div>
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Dettaglio Beni e Servizi Ordinati
              </h3>
              <div className="border border-slate-300 rounded-xl overflow-hidden">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-300">
                    <tr>
                      <th className="py-2.5 px-3 w-10">N.</th>
                      <th className="py-2.5 px-3">Descrizione Articolo</th>
                      <th className="py-2.5 px-3 text-right">Q.tà</th>
                      <th className="py-2.5 px-3 text-right">U.M.</th>
                      <th className="py-2.5 px-3 text-right">Prezzo Unit. (€)</th>
                      <th className="py-2.5 px-3 text-center">IVA %</th>
                      <th className="py-2.5 px-3 text-right">Imponibile (€)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {order.items.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-medium text-slate-500">{idx + 1}</td>
                        <td className="py-2 px-3 font-bold text-slate-900">
                          {item.name}
                          {item.targetBuilding && (
                            <span className="block text-[10px] font-normal text-slate-500">
                              Destinazione: {item.targetBuilding}
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right font-bold">{item.quantity}</td>
                        <td className="py-2 px-3 text-right text-slate-600">{item.unit}</td>
                        <td className="py-2 px-3 text-right font-mono">€ {item.unitPrice.toFixed(2)}</td>
                        <td className="py-2 px-3 text-center font-mono text-slate-600">{item.ivaRate ?? order.ivaRate ?? 22}%</td>
                        <td className="py-2 px-3 text-right font-mono font-bold">€ {item.total.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                  {ivaBreakdown && (
                    <tfoot className="bg-slate-50 font-semibold border-t-2 border-slate-300 text-slate-900">
                      <tr>
                        <td colSpan={5} className="py-2 px-3 text-right text-slate-600">Subtotale Imponibile:</td>
                        <td colSpan={2} className="py-2 px-3 text-right font-mono font-bold">€ {ivaBreakdown.subtotal.toFixed(2)}</td>
                      </tr>
                      {ivaBreakdown.allRates.map((entry) => (
                        <tr key={entry.rate} className={entry.ivaAmount > 0 ? 'text-slate-800' : 'text-slate-400 font-normal'}>
                          <td colSpan={5} className="py-1.5 px-3 text-right">
                            IVA {entry.rate}%{entry.taxable > 0 ? ` (su € ${entry.taxable.toFixed(2)})` : ''}:
                          </td>
                          <td colSpan={2} className="py-1.5 px-3 text-right font-mono">
                            € {entry.ivaAmount.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-blue-50/70 text-blue-900 border-t border-slate-200">
                        <td colSpan={5} className="py-2 px-3 text-right font-bold">Totale IVA:</td>
                        <td colSpan={2} className="py-2 px-3 text-right font-mono font-bold">€ {ivaBreakdown.totalIva.toFixed(2)}</td>
                      </tr>
                      <tr className="text-sm font-black bg-slate-100 text-slate-950">
                        <td colSpan={5} className="py-2.5 px-3 text-right uppercase">TOTALE GENERALE COMPLESSIVO:</td>
                        <td colSpan={2} className="py-2.5 px-3 text-right font-mono text-blue-800">
                          € {ivaBreakdown.totalAmount.toFixed(2)}
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>

            {/* Note & Conditions */}
            <div className="text-[11px] text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
              <p className="font-semibold text-slate-700">Clausole e Modalità di Pagamento:</p>
              <p>• Fatturazione elettronica ai sensi del D.M. 55/2013 intestata a I.S.I.S. "Leopoldo II di Lorena" (P.IVA: <strong>00224160531</strong>) con <strong>Codice Univoco Ufficio: UFT7MY</strong> e indicazione obbligatoria del CIG <strong>{order.cigCode}</strong>.</p>
              <p>• Comunicazioni ufficiali: PEO <strong>gris00600c@istruzione.it</strong> • PEC <strong>gris00600c@pec.istruzione.it</strong>.</p>
              <p>• Pagamento a 30 giorni data ricevimento fattura previa verifica di conformità da parte del Referente di Magazzino (Bolla/DDT conforme).</p>
              <p>• Tracciabilità dei flussi finanziari ai sensi della Legge 136/2010.</p>
            </div>

            {/* Signature Block - Solo Dirigente Scolastico Claudio Simoni come RUP */}
            <div className="pt-8 flex justify-end">
              <div className="w-80 border-t-2 border-slate-700 pt-3 text-center text-xs text-slate-800">
                <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">Responsabile Unico del Progetto (RUP)</p>
                <p className="font-bold text-slate-900 text-sm mt-0.5">Il Dirigente Scolastico</p>
                <p className="text-sm font-black text-indigo-950 mt-1">Prof. Claudio Simoni</p>
                <div className="h-16 flex items-center justify-center font-serif italic text-slate-400">
                  (Firma autografa o digitale)
                </div>
                <p className="text-[10px] text-slate-400 border-t border-slate-200 pt-1">
                  Sottoscrizione per autorizzazione e impegno formale dell'Istituto
                </p>
              </div>
            </div>

            {/* Riquadro Finale Riepilogo CIG & Codice Univoco per Emissione Fattura Elettronica */}
            <div className="mt-4 p-3.5 bg-blue-50 border border-blue-200 rounded-xl text-xs text-slate-800 space-y-1">
              <p className="font-extrabold text-blue-950 uppercase tracking-wide text-[11px]">
                Dati Obbligatori per Emissione Fattura Elettronica (Split Payment)
              </p>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                <span>
                  Codice CIG: <strong className="font-mono text-blue-900">{order.cigCode}</strong>
                </span>
                <span>
                  Codice Univoco Ufficio (CUU): <strong className="font-mono text-blue-900">{letterheadConfig?.uniqueOfficeCode || 'UFT7MY'}</strong>
                </span>
                <span>
                  P.IVA / C.F. Istituto: <strong className="font-mono text-slate-900">{letterheadConfig?.fiscalCode || '00224160531'}</strong>
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-slate-500">
            Nessun ordine disponibile da stampare.
          </div>
        )}
      </div>
    </div>
  );
};
