import React, { useState } from 'react';
import { 
  X, 
  FileText, 
  Download, 
  Building2, 
  Calendar, 
  Mail, 
  CheckCircle2, 
  Copy, 
  Printer, 
  AlertCircle, 
  Trash2, 
  FileDown, 
  UserCheck, 
  Clock, 
  HelpCircle,
  ExternalLink
} from 'lucide-react';
import { ReintegrationRequest, QuoteRequestData, Supplier } from '../types';
import { DEFAULT_SUPPLIERS } from '../data/mockData';
import { downloadQuoteRequestWordDocument } from '../utils/wordExport';

interface QuoteRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedRequests: ReintegrationRequest[];
  suppliers?: Supplier[];
  onSaveSupplier?: (supplier: Omit<Supplier, 'id'> & { id?: string }) => Supplier | void;
  onRemoveItemFromQuote?: (requestId: string) => void;
  administrativeAssistantName?: string;
  dsgaName?: string;
  onSuccessNotice?: (message: string) => void;
  onQuoteDownloaded?: (requestIds: string[], quoteData: QuoteRequestData) => void;
}

export const QuoteRequestModal: React.FC<QuoteRequestModalProps> = ({
  isOpen,
  onClose,
  selectedRequests,
  suppliers,
  onSaveSupplier,
  onRemoveItemFromQuote,
  administrativeAssistantName = 'Valerio Ierace',
  dsgaName = 'Francesco De Luca',
  onSuccessNotice,
  onQuoteDownloaded
}) => {
  if (!isOpen) return null;

  const availableSuppliers = suppliers && suppliers.length > 0 ? suppliers : DEFAULT_SUPPLIERS;

  const todayStr = new Date().toISOString().split('T')[0];
  const defaultDeadline = new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const [protocolNumber, setProtocolNumber] = useState<string>(() => {
    return `PROT-PREV/2026-${Math.floor(100 + Math.random() * 900)}`;
  });
  const [date, setDate] = useState<string>(todayStr);
  const [deadlineDate, setDeadlineDate] = useState<string>(defaultDeadline);
  const [subject, setSubject] = useState<string>(
    'Richiesta di preventivo per l\'acquisizione di beni e materiali didattici per i plessi dell\'Istituto'
  );
  
  // Fornitore selezionato
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(availableSuppliers[0]?.id || 'custom');
  const [supplierName, setSupplierName] = useState<string>(availableSuppliers[0]?.name || 'Gruppo Spaggiari Parma S.p.A.');
  const [supplierAddress, setSupplierAddress] = useState<string>(availableSuppliers[0]?.address || 'Via Bernini 22A, Parma (PR)');
  const [supplierPiva, setSupplierPiva] = useState<string>(availableSuppliers[0]?.piva || '00150470342');
  const [supplierEmail, setSupplierEmail] = useState<string>(availableSuppliers[0]?.email || 'ordini@spaggiari.eu');

  const [schoolNotes, setSchoolNotes] = useState<string>(
    'Consegna richiesta al piano terra/laboratori indicati dei plessi scolastici dell\'Istituto.'
  );
  const [assistantName, setAssistantName] = useState<string>(administrativeAssistantName);

  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);

  // Selezione fornitore da elenco rapido
  const handleSupplierChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const sId = e.target.value;
    setSelectedSupplierId(sId);
    if (sId === 'custom') {
      setSupplierName('');
      setSupplierAddress('');
      setSupplierPiva('');
      setSupplierEmail('');
      return;
    }
    const found = availableSuppliers.find((s: Supplier) => s.id === sId);
    if (found) {
      setSupplierName(found.name);
      setSupplierAddress(found.address || '');
      setSupplierPiva(found.piva);
      setSupplierEmail(found.email);
    }
  };

  const getQuoteData = (): QuoteRequestData => {
    return {
      protocolNumber: protocolNumber.trim() || 'PROT-PREV/2026-001',
      date,
      deadlineDate,
      subject: subject.trim(),
      supplierName: supplierName.trim() || 'Spett.le Ditta Fornitrice',
      supplierAddress: supplierAddress.trim(),
      supplierPiva: supplierPiva.trim(),
      supplierEmail: supplierEmail.trim(),
      items: selectedRequests.map(r => ({
        requestId: r.id,
        itemCode: r.itemCode,
        itemName: r.itemName,
        category: r.category,
        requestedQty: r.requestedQty,
        unit: r.unit,
        targetBuilding: r.targetBuilding,
        notes: r.adminNotes,
        reason: r.reason
      })),
      schoolNotes: schoolNotes.trim(),
      administrativeAssistantName: assistantName.trim() || 'Assistente Ufficio Acquisti',
      dsgaName: dsgaName || 'Francesco De Luca'
    };
  };

  // Download Word .docx
  const handleDownloadWord = async () => {
    if (selectedRequests.length === 0) return;
    try {
      setIsExporting(true);
      const data = getQuoteData();
      if (onSaveSupplier && data.supplierName.trim() && data.supplierName !== 'Spett.le Ditta Fornitrice') {
        onSaveSupplier({
          name: data.supplierName.trim(),
          piva: data.supplierPiva?.trim() || '',
          email: data.supplierEmail?.trim() || '',
          address: data.supplierAddress?.trim() || '',
          category: 'Fornitore Accreditato'
        });
      }
      await downloadQuoteRequestWordDocument(data);
      const requestIds = selectedRequests.map(r => r.id);
      if (onQuoteDownloaded) {
        onQuoteDownloaded(requestIds, data);
      }
      if (onSuccessNotice) {
        onSuccessNotice(`File Word .docx generato e scaricato per "${data.supplierName}" (${data.protocolNumber})! Le ${requestIds.length} richieste flaggate sono state contrassegnate come preventivate.`);
      }
      // Chiudi il modal dopo il download così l'assistente vede le richieste bloccate e l'azione di annullamento
      setTimeout(() => {
        onClose();
      }, 700);
    } catch (err) {
      console.error('Errore generazione file Word:', err);
      alert('Si è verificato un errore durante la creazione del documento Word.');
    } finally {
      setIsExporting(false);
    }
  };

  // Copia testo formale per email o PEC
  const handleCopyEmailText = () => {
    const data = getQuoteData();
    const itemsList = data.items
      .map((it, idx) => `${idx + 1}. [${it.itemCode}] ${it.itemName} - Quantità: ${it.requestedQty} ${it.unit} (Destinazione: ${it.targetBuilding})`)
      .join('\n');

    const emailText = `MINISTERO DELL'ISTRUZIONE E DEL MERITO
I.S.I.S. "LEOPOLDO II DI LORENA" - GROSSETO
Via de' Barberi SNC — 58100 Grosseto (GR) | P.IVA: 00224160531 | Cod. Mecc.: GRIS00600C | Codice Univoco Ufficio: UFT7MY
PEO: gris00600c@istruzione.it | PEC: gris00600c@pec.istruzione.it

Rif. Prot. n.: ${data.protocolNumber}
Data: ${data.date}

Spett.le ${data.supplierName}
${data.supplierAddress ? `Indirizzo: ${data.supplierAddress}\n` : ''}${data.supplierPiva ? `P.IVA/C.F.: ${data.supplierPiva}\n` : ''}

OGGETTO: ${data.subject}

Con la presente, codesta Istituzione Scolastica richiede a codesta spettabile Ditta la formulazione della migliore offerta economica per la fornitura dei seguenti beni e materiali:

${itemsList}

CONDIZIONI DI PARTECIPAZIONE:
- Termine perentorio ricezione offerta: entro le ore 12:00 del ${data.deadlineDate} a mezzo PEC/Email.
- Consegna: franco destino presso i plessi scolastici indicati nel prospetto.
- Tracciabilità dei flussi finanziari (L. 136/2010): bonifico su c/c dedicato.
- Fatturazione elettronica: Codice Univoco Ufficio UFT7MY (P.IVA 00224160531), meccanismo Split Payment.
- Validità offerta: non inferiore a 60 giorni solari.
${data.schoolNotes ? `Note: ${data.schoolNotes}\n` : ''}
Distinti saluti.
\nIl Responsabile Unico del Progetto (R.U.P.)\nProf. Claudio Simoni\n(Dirigente Scolastico / R.U.P.)`;

    navigator.clipboard.writeText(emailText).then(() => {
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 3000);
      if (onSuccessNotice) {
        onSuccessNotice('Testo formale per Email/PEC copiato negli appunti!');
      }
    });
  };

  // Stampa diretta a video
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[94vh] flex flex-col overflow-hidden my-auto">
        
        {/* Header Modal */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between shrink-0 border-b border-blue-950">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/50 flex items-center justify-center border border-blue-400/30 shadow-xs">
              <FileDown className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm sm:text-base font-extrabold tracking-tight">
                  Genera Richiesta Preventivo Fornitore
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-blue-500/30 text-blue-200 text-[10px] font-mono border border-blue-400/40">
                  Ufficio Acquisti (.docx)
                </span>
              </div>
              <p className="text-xs text-blue-200/80">
                I.S.I.S. Leopoldo II di Lorena • {selectedRequests.length} {selectedRequests.length === 1 ? 'richiesta flaggata' : 'richieste flaggate'} dal Magazzino
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-blue-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
            title="Chiudi"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs text-slate-700 flex-1">
          
          {/* School Notice Banner */}
          <div className="p-3 bg-blue-50/90 border border-blue-200 rounded-xl flex items-start space-x-3 text-xs">
            <Building2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            <div className="text-blue-950 space-y-0.5">
              <p className="font-bold">
                Procedura Indagine di Mercato & Preventivi (Assistente Amministrativo)
              </p>
              <p className="text-[11px] text-blue-800 leading-snug">
                Il documento Word (.docx) verrà compilato con l'intestazione formale dell'Istituto (P.IVA 00224160531, Codice Univoco Ufficio UFT7MY, PEO gris00600c@istruzione.it), la tabella degli articoli selezionati con relative destinazioni di plesso e le clausole di tracciabilità L. 136/2010.
              </p>
            </div>
          </div>

          {/* Form Settings Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
            {/* Protocollo */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Numero di Protocollo / Riferimento *
              </label>
              <input
                type="text"
                value={protocolNumber}
                onChange={(e) => setProtocolNumber(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500 font-mono"
                required
              />
            </div>

            {/* Data Emissione */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Data Emissione Richiesta *
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            {/* Termine Presentazione Offerta */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Termine Ricezione Offerta (ore 12:00) *
              </label>
              <input
                type="date"
                value={deadlineDate}
                onChange={(e) => setDeadlineDate(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500 font-semibold text-rose-700"
                required
              />
            </div>

            {/* Oggetto Documento */}
            <div className="md:col-span-3">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Oggetto della Richiesta Preventivo *
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500 font-medium"
                required
              />
            </div>
          </div>

          {/* Dati Fornitore Destinatario */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
              <span className="font-bold text-slate-800 text-xs flex items-center space-x-1.5">
                <Building2 className="w-4 h-4 text-blue-600" />
                <span>Destinatario / Ditta Fornitrice</span>
              </span>
              <div className="flex items-center space-x-2">
                <span className="text-[11px] text-slate-500">Seleziona fornitore accreditato:</span>
                <select
                  value={selectedSupplierId}
                  onChange={handleSupplierChange}
                  className="px-2.5 py-1 border border-slate-300 rounded-lg text-xs bg-white font-semibold text-blue-900 focus:ring-2 focus:ring-blue-500"
                >
                  {availableSuppliers.map((s: Supplier) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.category})</option>
                  ))}
                  <option value="custom">✏️ Altro / Nuovo fornitore...</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                  Ragione Sociale / Denominazione *
                </label>
                <input
                  type="text"
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  placeholder="es. Gruppo Spaggiari Parma S.p.A."
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500 font-bold"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                  Partita IVA / Codice Fiscale
                </label>
                <input
                  type="text"
                  value={supplierPiva}
                  onChange={(e) => setSupplierPiva(e.target.value)}
                  placeholder="es. 00150470342"
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                  PEC / Email di contatto
                </label>
                <input
                  type="email"
                  value={supplierEmail}
                  onChange={(e) => setSupplierEmail(e.target.value)}
                  placeholder="ordini@fornitore.it"
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                  Indirizzo Sede Legale / Operativa
                </label>
                <input
                  type="text"
                  value={supplierAddress}
                  onChange={(e) => setSupplierAddress(e.target.value)}
                  placeholder="es. Via Bernini 22A, 43126 Parma (PR)"
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Tabella degli Articoli Flaggati per il Preventivo */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 text-xs flex items-center space-x-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Articoli Richiesti dal Magazzino ({selectedRequests.length})</span>
              </span>
              <span className="text-[11px] text-slate-500">
                Questi articoli confluiranno nella tabella del documento Word
              </span>
            </div>

            {selectedRequests.length === 0 ? (
              <div className="p-8 text-center bg-rose-50 border border-rose-200 rounded-xl text-rose-700">
                <AlertCircle className="w-6 h-6 mx-auto mb-1 text-rose-600" />
                <p className="font-bold">Nessuna richiesta selezionata!</p>
                <p className="text-xs mt-0.5">Seleziona con la spunta (flag) almeno una richiesta prima di generare il preventivo.</p>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-2 text-center w-8">N.</th>
                      <th className="py-2 px-2 w-24">Codice</th>
                      <th className="py-2 px-3">Descrizione Bene Richiesto</th>
                      <th className="py-2 px-3 w-44">Plesso Destinazione</th>
                      <th className="py-2 px-2 text-center w-24">Quantità</th>
                      <th className="py-2 px-2 text-center w-12">Rimuovi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedRequests.map((req, idx) => (
                      <tr key={req.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2 px-2 text-center font-bold text-slate-400 font-mono">{idx + 1}</td>
                        <td className="py-2 px-2 font-mono text-[11px] font-bold text-blue-900">{req.itemCode}</td>
                        <td className="py-2 px-3">
                          <span className="font-bold text-slate-900">{req.itemName}</span>
                          {req.reason && (
                            <p className="text-[10px] text-slate-500 italic mt-0.5">
                              Causale: {req.reason}
                            </p>
                          )}
                        </td>
                        <td className="py-2 px-3 font-medium text-slate-700">{req.targetBuilding}</td>
                        <td className="py-2 px-2 text-center">
                          <span className="font-extrabold text-slate-900">{req.requestedQty}</span>{' '}
                          <span className="text-[11px] text-slate-500 font-medium">{req.unit}</span>
                        </td>
                        <td className="py-2 px-2 text-center">
                          {onRemoveItemFromQuote && (
                            <button
                              type="button"
                              onClick={() => onRemoveItemFromQuote(req.id)}
                              className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                              title="Escludi questa riga dalla richiesta preventivo"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Note & Firmatario */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Note / Condizioni Aggiuntive per il Fornitore
              </label>
              <textarea
                rows={2}
                value={schoolNotes}
                onChange={(e) => setSchoolNotes(e.target.value)}
                placeholder="es. Consegna presso il laboratorio chimica, piano 1..."
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Firma Ufficiale del Documento (R.U.P.)
              </label>
              <div className="p-3 bg-blue-50/90 border border-blue-200 rounded-xl space-y-1">
                <div className="flex items-center space-x-2 text-xs font-bold text-blue-950">
                  <UserCheck className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>Il Responsabile Unico del Progetto (R.U.P.)</span>
                </div>
                <p className="text-sm font-extrabold text-blue-900 pl-6">
                  Prof. Claudio Simoni
                </p>
                <p className="text-[11px] text-blue-700/80 italic pl-6">
                  Dirigente Scolastico / R.U.P. • I.S.I.S. "Leopoldo II di Lorena"
                </p>
              </div>
            </div>
          </div>

        </div>

        {/* Modal Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleCopyEmailText}
              disabled={selectedRequests.length === 0}
              className="px-3 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
              title="Copia testo formale completo per inviarlo via email o PEC"
            >
              <Copy className="w-3.5 h-3.5 text-slate-600" />
              <span>{copiedNotice ? '✓ Testo Copiato!' : 'Copia Testo per Email/PEC'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              disabled={selectedRequests.length === 0}
              className="hidden sm:flex items-center space-x-1.5 px-3 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
              title="Stampa anteprima"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600" />
              <span>Stampa</span>
            </button>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              Annulla
            </button>

            {/* Pulsante Principale: Scarica Richiesta Preventivo in Word (.docx) */}
            <button
              id="btn-download-word-quote"
              type="button"
              onClick={handleDownloadWord}
              disabled={isExporting || selectedRequests.length === 0}
              className="px-4 py-2 bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-800 hover:from-blue-600 hover:to-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center space-x-2 shadow-md shadow-blue-900/20 transition-all cursor-pointer"
            >
              {isExporting ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Generazione Word in corso...</span>
                </>
              ) : (
                <>
                  <FileDown className="w-4 h-4 text-blue-200" />
                  <span>Scarica Richiesta Preventivo in Word (.docx)</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
