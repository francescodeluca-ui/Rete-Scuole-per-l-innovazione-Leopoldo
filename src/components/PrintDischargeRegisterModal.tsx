import React, { useState, useMemo, useEffect, useRef } from 'react';
import { StockMovement, InventoryItem, SchoolLetterheadConfig } from '../types';
import { classifyWarehouse, WAREHOUSES } from '../utils/warehouseClassifier';
import { SchoolLetterhead } from './SchoolLetterhead';
import {
  X,
  Printer,
  Cloud,
  CheckSquare,
  FileText,
  Calendar,
  User,
  PackageMinus
} from 'lucide-react';

interface PrintDischargeRegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  allDischarges: StockMovement[];
  flaggedDischarges: StockMovement[];
  items: InventoryItem[];
  letterheadConfig?: SchoolLetterheadConfig | null;
  onOpenLetterheadModal?: () => void;
  schoolYear?: string;
  activeFiltersSummary?: string;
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

export const PrintDischargeRegisterModal: React.FC<PrintDischargeRegisterModalProps> = ({
  isOpen,
  onClose,
  allDischarges,
  flaggedDischarges,
  items,
  letterheadConfig,
  onOpenLetterheadModal,
  schoolYear = '2026/27',
  activeFiltersSummary
}) => {
  const [printScope, setPrintScope] = useState<'flagged' | 'all'>(
    flaggedDischarges.length > 0 ? 'flagged' : 'all'
  );
  const [includeSignatureColumn, setIncludeSignatureColumn] = useState<boolean>(true);
  const [customNote, setCustomNote] = useState<string>('');
  const printableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setPrintScope(flaggedDischarges.length > 0 ? 'flagged' : 'all');
    }
  }, [isOpen, flaggedDischarges.length]);

  const printableDischarges = useMemo(() => {
    if (printScope === 'flagged' && flaggedDischarges.length > 0) {
      return flaggedDischarges;
    }
    return allDischarges;
  }, [printScope, flaggedDischarges, allDischarges]);

  const totalQty = useMemo(
    () => printableDischarges.reduce((sum, m) => sum + (m.quantity || 0), 0),
    [printableDischarges]
  );

  const uniqueEmployeesCount = useMemo(() => {
    return new Set(
      printableDischarges
        .map(m => (m.recipientName || m.recipient || '').trim().toLowerCase())
        .filter(Boolean)
    ).size;
  }, [printableDischarges]);

  const uniqueWarehousesCount = useMemo(() => {
    return new Set(
      printableDischarges.map(m =>
        m.warehouse
          ? m.warehouse === 'meda'
            ? 'cucina_meda'
            : m.warehouse
          : classifyWarehouse(m.recipient || m.itemName, m.itemName)
      )
    ).size;
  }, [printableDischarges]);

  if (!isOpen) return null;

  const handlePrint = () => {
    const contentEl = printableRef.current;
    if (!contentEl) {
      window.print();
      return;
    }

    try {
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.setAttribute('aria-hidden', 'true');
      document.body.appendChild(iframe);

      const doc = iframe.contentWindow?.document;
      if (!doc || !iframe.contentWindow) {
        document.body.removeChild(iframe);
        window.print();
        return;
      }

      const styleTags = Array.from(
        document.querySelectorAll('style, link[rel="stylesheet"]')
      )
        .map(node => node.outerHTML)
        .join('\n');

      doc.open();
      doc.write(`<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="utf-8" />
  <title>Registro Consegne Materiali - I.S.I.S. Leopoldo II di Lorena</title>
  ${styleTags}
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm;
    }
    body {
      background: #ffffff !important;
      color: #0f172a !important;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    thead {
      display: table-header-group;
    }
    tfoot {
      display: table-footer-group;
    }
    tr {
      break-inside: avoid;
      page-break-inside: avoid;
    }
  </style>
</head>
<body class="bg-white text-slate-900 font-sans">
  <div class="p-2">${contentEl.innerHTML}</div>
</body>
</html>`);
      doc.close();

      let printed = false;
      const runPrint = () => {
        if (printed) return;
        printed = true;
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } finally {
          setTimeout(() => {
            if (iframe.parentNode) {
              iframe.parentNode.removeChild(iframe);
            }
          }, 1500);
        }
      };

      iframe.onload = () => setTimeout(runPrint, 200);
      setTimeout(runPrint, 450);
    } catch {
      window.print();
    }
  };

  const todayStr = new Date().toLocaleDateString('it-IT');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-150 print:p-0 print:bg-white print:fixed print:inset-0">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-5xl w-full max-h-[93vh] flex flex-col overflow-hidden print:border-none print:shadow-none print:max-h-none print:max-w-none print:rounded-none">
        {/* Toolbar (hidden in print) */}
        <div className="p-4 border-b border-slate-200 bg-slate-50 space-y-3 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-xs">
                <Printer className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Stampa Registro Consegne Materiali
                </h3>
                <p className="text-[11px] text-slate-500">
                  Prospetto ufficiale delle consegne materiali effettuate ai dipendenti con data e motivazione
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onOpenLetterheadModal && (
                <button
                  type="button"
                  onClick={onOpenLetterheadModal}
                  className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold rounded-lg flex items-center space-x-1.5 transition-colors cursor-pointer"
                >
                  <Cloud className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Carta Intestata Drive</span>
                </button>
              )}

              <button
                type="button"
                id="btn-confirm-print-discharge-register"
                onClick={handlePrint}
                disabled={printableDischarges.length === 0}
                className={`px-4 py-1.5 text-xs font-bold rounded-lg shadow-xs flex items-center space-x-1.5 transition-colors ${
                  printableDischarges.length === 0
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-amber-600 hover:bg-amber-700 text-white cursor-pointer'
                }`}
              >
                <Printer className="w-4 h-4" />
                <span>Stampa Registro Consegne Materiali ({printableDischarges.length})</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer"
                title="Chiudi anteprima"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Options row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/80 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              {flaggedDischarges.length > 0 && (
                <div className="inline-flex bg-white border border-slate-200 rounded-lg p-0.5 font-semibold">
                  <button
                    type="button"
                    onClick={() => setPrintScope('flagged')}
                    className={`px-3 py-1 rounded-md flex items-center gap-1.5 transition-colors cursor-pointer ${
                      printScope === 'flagged'
                        ? 'bg-amber-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    <span>Solo Flaggati ({flaggedDischarges.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrintScope('all')}
                    className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                      printScope === 'all'
                        ? 'bg-slate-800 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>Tutti i Visibili ({allDischarges.length})</span>
                  </button>
                </div>
              )}

              <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg font-semibold text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeSignatureColumn}
                  onChange={(e) => setIncludeSignatureColumn(e.target.checked)}
                  className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                />
                <span>Includi colonna Firma per Ricevuta</span>
              </label>
            </div>

            <div className="flex-1 min-w-[220px] max-w-sm">
              <input
                type="text"
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder="Nota opzionale registro (es. Consegne trimestre / Plesso...)"
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>
        </div>

        {/* Printable Document Area */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-white font-sans text-slate-800 print:p-4 print:overflow-visible">
          <div ref={printableRef} className="space-y-5">
            <SchoolLetterhead
              config={letterheadConfig}
              documentTypeBadge="Registro Consegne Materiali"
              subRightText={
                <div className="space-y-0.5">
                  <p>
                    Data Stampa: <strong>{todayStr}</strong>
                  </p>
                  <p>
                    Anno Scolastico: <strong>{schoolYear}</strong>
                  </p>
                  <p className="text-[10px] text-slate-500">Logistica e Consegnatari</p>
                </div>
              }
            />

            {/* Title Banner */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  {printScope === 'flagged' && flaggedDischarges.length > 0
                    ? `Estratto Selezionato con Flag (${flaggedDischarges.length} ${flaggedDischarges.length === 1 ? 'consegna' : 'consegne'})`
                    : 'Registro Cronologico Uscite e Consegne Beni'}
                </span>
                <h2 className="text-base font-black text-slate-900 tracking-tight">
                  REGISTRO CONSEGNE MATERIALI
                </h2>
                {activeFiltersSummary && (
                  <p className="text-[11px] text-slate-600">
                    <strong>Filtri applicati:</strong> {activeFiltersSummary}
                  </p>
                )}
                {customNote.trim() && (
                  <p className="text-[11px] text-slate-700">
                    <strong>Note:</strong> {customNote.trim()}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2.5 text-xs shrink-0">
                <div className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-center">
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">
                    Scarichi
                  </span>
                  <strong className="text-slate-900 text-sm">{printableDischarges.length}</strong>
                </div>
                <div className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-center">
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">
                    Unità Totali
                  </span>
                  <strong className="text-slate-900 text-sm">{totalQty}</strong>
                </div>
                <div className="px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-lg text-center">
                  <span className="text-[10px] text-amber-700 block font-bold uppercase">
                    Consegnatari
                  </span>
                  <strong className="text-amber-950 text-sm">{uniqueEmployeesCount}</strong>
                </div>
              </div>
            </div>

            {/* Table */}
            {printableDischarges.length === 0 ? (
              <div className="p-10 text-center border border-dashed border-slate-300 rounded-xl text-slate-500 text-xs space-y-1.5">
                <PackageMinus className="w-8 h-8 mx-auto text-slate-300" />
                <p className="font-bold text-slate-700">
                  Nessuno scarico disponibile per la stampa.
                </p>
                <p>Registra almeno uno scarico o modifica i filtri nello Storico Scarichi.</p>
              </div>
            ) : (
              <div className="border border-slate-300 rounded-xl overflow-hidden">
                <table className="w-full text-[11px] text-left border-collapse">
                  <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                    <tr>
                      <th className="py-2.5 px-2 text-center w-8 border-r border-slate-200">N.</th>
                      <th className="py-2.5 px-2.5 whitespace-nowrap border-r border-slate-200">
                        Data Consegna
                      </th>
                      <th className="py-2.5 px-2.5 border-r border-slate-200">
                        Dipendente Consegnatario
                      </th>
                      <th className="py-2.5 px-2.5 border-r border-slate-200">
                        Bene Scaricato &amp; Magazzino
                      </th>
                      <th className="py-2.5 px-2 text-center whitespace-nowrap border-r border-slate-200">
                        Quantità
                      </th>
                      <th className="py-2.5 px-2.5 border-r border-slate-200">
                        Motivazione dello Scarico
                      </th>
                      <th className="py-2.5 px-2.5 border-r border-slate-200">
                        Magazziniere
                      </th>
                      {includeSignatureColumn && (
                        <th className="py-2.5 px-2.5 text-center w-28">
                          Firma Ricevuta
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {printableDischarges.map((m, idx) => {
                      const whId = m.warehouse
                        ? m.warehouse === 'meda'
                          ? 'cucina_meda'
                          : m.warehouse
                        : classifyWarehouse(m.recipient || m.itemName, m.itemName);
                      const whBadge = WAREHOUSES[whId] || WAREHOUSES.cittadella;
                      const itemRef = items.find(i => i.id === m.itemId);
                      const unitLabel = m.unit || itemRef?.unit || 'pz';
                      const employeeDisplay = m.recipientName || m.recipient || '—';
                      const extraLocation =
                        m.recipientName && m.recipient && m.recipient !== m.recipientName
                          ? m.recipient
                              .replace(m.recipientName, '')
                              .replace(/^\s*\(|\)\s*$/g, '')
                          : '';

                      return (
                        <tr key={m.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                          <td className="py-2 px-2 text-center font-mono font-bold text-slate-500 border-r border-slate-200 align-top">
                            {idx + 1}
                          </td>
                          <td className="py-2 px-2.5 whitespace-nowrap border-r border-slate-200 align-top">
                            <div className="font-bold text-slate-900 flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>{formatDeliveryDate(m)}</span>
                            </div>
                            {m.date && m.date.length > 10 && (
                              <span className="text-[9.5px] text-slate-400 font-mono block pl-4">
                                ore {m.date.slice(11, 16)}
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-2.5 border-r border-slate-200 align-top">
                            <div className="font-bold text-slate-900 flex items-center gap-1">
                              <User className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>{employeeDisplay}</span>
                            </div>
                            {extraLocation && (
                              <span className="text-[10px] text-slate-500 block pl-4">
                                {extraLocation}
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-2.5 border-r border-slate-200 align-top">
                            <div className="font-bold text-slate-900">{m.itemName}</div>
                            <div className="text-[10px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                              <span className="font-mono font-semibold text-slate-600">
                                {m.itemCode}
                              </span>
                              <span>•</span>
                              <span className="font-medium text-slate-700">{whBadge.name}</span>
                            </div>
                          </td>
                          <td className="py-2 px-2 text-center font-black text-slate-900 whitespace-nowrap border-r border-slate-200 align-top">
                            {m.quantity} {unitLabel}
                          </td>
                          <td className="py-2 px-2.5 text-slate-700 border-r border-slate-200 align-top leading-snug">
                            {m.reason || '—'}
                          </td>
                          <td className="py-2 px-2.5 text-slate-700 font-medium border-r border-slate-200 align-top">
                            {m.operator || '—'}
                          </td>
                          {includeSignatureColumn && (
                            <td className="py-2 px-2.5 align-bottom">
                              <div className="h-6 border-b border-dotted border-slate-400" />
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-slate-100 font-bold border-t-2 border-slate-300 text-slate-900">
                    <tr>
                      <td colSpan={4} className="py-2 px-3 text-right uppercase text-[10.5px]">
                        Riepilogo Registro ({uniqueWarehousesCount}{' '}
                        {uniqueWarehousesCount === 1 ? 'magazzino' : 'magazzini'} •{' '}
                        {printableDischarges.length}{' '}
                        {printableDischarges.length === 1 ? 'consegna' : 'consegne'}):
                      </td>
                      <td className="py-2 px-2 text-center font-black text-slate-950 whitespace-nowrap">
                        {totalQty} unità
                      </td>
                      <td
                        colSpan={includeSignatureColumn ? 3 : 2}
                        className="py-2 px-3 text-[10px] text-slate-500 font-normal"
                      >
                        Generato il {todayStr}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            {/* Attestation & Signatures */}
            <div className="text-[10.5px] text-slate-600 bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1">
              <p className="font-bold text-slate-800 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-600" />
                <span>Attestazione di Consegna e Scarico Beni di Magazzino</span>
              </p>
              <p>
                Il presente registro attesta l'avvenuto scarico dalle giacenze di magazzino e la contestuale presa in consegna dei beni sopra elencati da parte del personale indicato per le finalità d'ufficio e didattiche riportate.
              </p>
            </div>

            <div className="pt-5 grid grid-cols-2 gap-10 text-center text-xs text-slate-700">
              <div className="border-t border-slate-400 pt-2">
                <p className="font-bold">Il Magazziniere / Referente di Magazzino</p>
                <p className="text-[10px] text-slate-500">(Registrazione scarichi e consegne)</p>
                <div className="h-10 flex items-center justify-center font-serif italic text-slate-400">
                  (Firma)
                </div>
              </div>
              <div className="border-t border-slate-400 pt-2">
                <p className="font-bold">Visto: Il D.S.G.A. / Direzione Amministrativa</p>
                <p className="text-[10px] text-slate-500">(Presa visione registro consegne)</p>
                <div className="h-10 flex items-center justify-center font-serif italic text-slate-400">
                  (Firma)
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
