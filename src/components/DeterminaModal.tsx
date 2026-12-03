import React, { useState, useEffect } from 'react';
import { PurchaseOrder, ReintegrationRequest, SchoolBudget, SchoolLetterheadConfig } from '../types';
import { SchoolLetterhead } from './SchoolLetterhead';
import { 
  X, 
  Printer, 
  FileText, 
  CheckCircle2, 
  Copy, 
  Scale, 
  Building2,
  Calendar,
  Hash,
  Download,
  AlertTriangle
} from 'lucide-react';

interface DeterminaModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: PurchaseOrder[];
  requests: ReintegrationRequest[];
  budget?: SchoolBudget;
  letterheadConfig?: SchoolLetterheadConfig | null;
  onOpenLetterheadModal?: () => void;
  onSaveDetermina?: (determinaData: any) => void;
}

export const DeterminaModal: React.FC<DeterminaModalProps> = ({
  isOpen,
  onClose,
  orders,
  requests,
  budget,
  onSaveDetermina
}) => {
  if (!isOpen) return null;

  const todayStr = new Date().toISOString().split('T')[0];
  const currentYear = new Date().getFullYear();

  // Pick first order if available
  const defaultOrder = orders.find(o => o.status === 'approvato' || o.status === 'in_attesa_approvazione') || orders[0];

  const normalizeOrderCig = (raw?: string) => {
    const clean = (raw || '').trim().toUpperCase();
    if (!clean || clean.includes('DA-DEFINIR') || clean.includes('DA DEFINIR')) return '';
    return clean;
  };

  const [selectedOrderId, setSelectedOrderId] = useState<string>(defaultOrder?.id || '');
  const [financialYear, setFinancialYear] = useState<string>('2026');
  const [schedaPA, setSchedaPA] = useState<string>(defaultOrder?.financialChapter?.split(' - ')[0] || 'A.1.1');
  const [cigCode, setCigCode] = useState<string>(normalizeOrderCig(defaultOrder?.cigCode));
  const [cigWarning, setCigWarning] = useState<string>('');
  const [supplierName, setSupplierName] = useState<string>(defaultOrder?.supplierName || 'ACQUEDOTTO DEL FIORA SPA');
  const [supplierAddress, setSupplierAddress] = useState<string>('VIA MAMELI, 10 58100 GROSSETO');
  const [supplierPiva, setSupplierPiva] = useState<string>('00304790538');
  const [amountNet, setAmountNet] = useState<number>(defaultOrder?.subtotal || (defaultOrder ? defaultOrder.totalAmount / 1.22 : 3500.00));
  const [ivaAmount, setIvaAmount] = useState<number>(
    defaultOrder ? (defaultOrder.totalAmount - (defaultOrder.subtotal || defaultOrder.totalAmount / 1.22)) : 350.00
  );
  const [subjectText, setSubjectText] = useState<string>(
    defaultOrder 
      ? `la fornitura di ${defaultOrder.items.map(i => i.name).slice(0, 3).join(', ')} per le esigenze didattiche e gestionali dell'Istituto`
      : "fornitura materiale didattico e attrezzature per l'azienda agraria dell'Istituto"
  );
  const [itemDetail, setItemDetail] = useState<string>(
    defaultOrder
      ? defaultOrder.items.map(i => `${i.quantity} ${i.unit} ${i.name}`).join('; ')
      : "l'approvvigionamento di acqua potabile"
  );
  const [protocolCode, setProtocolCode] = useState<string>('0022270');
  const [protocolDate, setProtocolDate] = useState<string>('16/09/2026');
  const [compilerInitials, setCompilerInitials] = useState<string>('v.i.');
  const [dsName, setDsName] = useState<string>('SIMONI CLAUDIO');
  const [copied, setCopied] = useState<boolean>(false);

  const totalAmount = Number((amountNet + ivaAmount).toFixed(2));
  const hasValidCig = normalizeOrderCig(cigCode).length >= 5;

  // When order selection changes
  const handleOrderSelect = (orderId: string) => {
    setSelectedOrderId(orderId);
    setCigWarning('');
    const ord = orders.find(o => o.id === orderId);
    if (ord) {
      setCigCode(normalizeOrderCig(ord.cigCode));
      setSupplierName(ord.supplierName.toUpperCase());
      const sub = ord.subtotal || Number((ord.totalAmount / 1.22).toFixed(2));
      const iva = Number((ord.totalAmount - sub).toFixed(2));
      setAmountNet(sub);
      setIvaAmount(iva);
      setSchedaPA(ord.financialChapter?.split(' - ')[0] || 'A01/01');
      setSubjectText(`la fornitura di ${ord.items.map(i => i.name).slice(0, 3).join(', ')} per le esigenze dell'Istituto`);
      setItemDetail(ord.items.map(i => `${i.quantity} ${i.unit} ${i.name}`).join('; '));
    }
  };

  const handlePrint = () => {
    if (!hasValidCig) {
      setCigWarning('Inserisci il Codice CIG obbligatorio nella barra parametri prima di stampare la Determina.');
      return;
    }
    setCigWarning('');
    window.print();
  };

  const handleCopyText = () => {
    if (!hasValidCig) {
      setCigWarning('Inserisci il Codice CIG obbligatorio prima di copiare il testo della Determina.');
      return;
    }
    setCigWarning('');
    const text = `DETERMINA A CONTRARRE - I.S.I.S. "LEOPOLDO II DI LORENA"
Esercizio Finanziario: ${financialYear} | Scheda P.A.: ${schedaPA} | CIG: ${cigCode.trim().toUpperCase()} | Importo Complessivo: € ${totalAmount.toFixed(2)}
Operatore Economico: ${supplierName} - ${supplierAddress} - P.IVA: ${supplierPiva}
OGGETTO: ${subjectText}
DETTAGLIO: ${itemDetail}
IL DIRIGENTE SCOLASTICO: Prof. Claudio SIMONI (RUP)`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/75 backdrop-blur-xs animate-in fade-in duration-150 print:p-0 print:bg-white print:fixed print:inset-0">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-300 max-w-4xl w-full max-h-[96vh] flex flex-col overflow-hidden print:border-none print:shadow-none print:max-h-none print:max-w-none print:rounded-none">
        
        {/* Header Toolbar (nascosta in stampa) */}
        <div className="p-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-100 print:hidden">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-900 text-white flex items-center justify-center shadow-xs">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">
                Modello Ufficiale Determina a Contrarre
              </h3>
              <p className="text-[11px] text-slate-600 font-medium">
                Conforme al documento ufficiale ISIS Leopoldo II di Lorena • D.Lgs. 36/2023
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {orders.length > 0 && (
              <select
                value={selectedOrderId}
                onChange={(e) => handleOrderSelect(e.target.value)}
                className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 shadow-2xs"
              >
                <option value="">-- Dati da Ordine Fornitore --</option>
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.orderNumber} - {o.supplierName} (€ {o.totalAmount.toFixed(2)})
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={handleCopyText}
              className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-colors shadow-2xs"
            >
              {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copiato' : 'Copia Testo'}</span>
            </button>

            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-blue-900 hover:bg-blue-950 text-white rounded-lg text-xs font-black flex items-center space-x-1.5 shadow-sm transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Stampa / Salva PDF</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Campi di modifica rapida parametri determina (nascosti in stampa) */}
        <div className="px-5 py-3 bg-blue-50/60 border-b border-blue-100 flex flex-wrap items-center gap-3 text-xs text-slate-700 print:hidden">
          <div className="flex items-center space-x-1.5">
            <span className="font-bold text-blue-950">Esercizio:</span>
            <input 
              type="text" 
              value={financialYear} 
              onChange={(e) => setFinancialYear(e.target.value)} 
              className="w-16 px-1.5 py-0.5 bg-white border border-slate-300 rounded text-center font-bold"
            />
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="font-bold text-blue-950">Scheda P.A.:</span>
            <input 
              type="text" 
              list="determina-pa-chapters"
              value={schedaPA} 
              onChange={(e) => setSchedaPA(e.target.value)} 
              className="w-24 px-1.5 py-0.5 bg-white border border-slate-300 rounded text-center font-mono font-bold"
            />
            <datalist id="determina-pa-chapters">
              {(budget?.chapters || []).map((ch) => (
                <option key={ch.code} value={ch.code}>{ch.name}</option>
              ))}
              <option value="A.1.1">Funzionamento generale e decoro della scuola</option>
              <option value="A.2.1">Funzionamento amministrativo</option>
              <option value="A.3.1">Didattica e azioni per il miglioramento dell&apos;offerta formativa</option>
              <option value="A.3.4">Progetto Pal (eventi e colazioni alberghiero)</option>
              <option value="G.1.1">Azienda agraria</option>
            </datalist>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="font-bold text-blue-950">CIG *:</span>
            <input 
              type="text" 
              value={cigCode} 
              onChange={(e) => {
                setCigCode(e.target.value.toUpperCase());
                if (cigWarning) setCigWarning('');
              }} 
              placeholder="Obbligatorio"
              className={`w-32 px-1.5 py-0.5 border rounded text-center font-mono font-bold uppercase ${
                hasValidCig ? 'bg-white border-slate-300 text-slate-900' : 'bg-rose-50 border-rose-400 text-rose-900'
              }`}
            />
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="font-bold text-blue-950">Imponibile €:</span>
            <input 
              type="number" 
              step="0.01"
              value={amountNet} 
              onChange={(e) => setAmountNet(parseFloat(e.target.value) || 0)} 
              className="w-24 px-1.5 py-0.5 bg-white border border-slate-300 rounded text-right font-bold"
            />
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="font-bold text-blue-950">IVA €:</span>
            <input 
              type="number" 
              step="0.01"
              value={ivaAmount} 
              onChange={(e) => setIvaAmount(parseFloat(e.target.value) || 0)} 
              className="w-20 px-1.5 py-0.5 bg-white border border-slate-300 rounded text-right font-bold"
            />
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="font-bold text-blue-950">Compilatore:</span>
            <input 
              type="text" 
              value={compilerInitials} 
              onChange={(e) => setCompilerInitials(e.target.value)} 
              className="w-14 px-1.5 py-0.5 bg-white border border-slate-300 rounded text-center font-bold"
            />
          </div>
        </div>

        {(cigWarning || !hasValidCig) && (
          <div className="px-5 py-2 bg-rose-50 border-b border-rose-200 text-rose-800 text-xs font-semibold flex items-center space-x-2 print:hidden">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              {cigWarning || 'Codice CIG mancante: ricorda di inserire il CIG obbligatorio nel campo "CIG *" sopra prima di stampare o protocollare la Determina.'}
            </span>
          </div>
        )}

        {/* Document Content (Exact Model Replica from PDF) */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-10 bg-white font-serif text-[12.5px] leading-relaxed text-slate-900 select-text relative print:p-8 print:text-[12px] print:overflow-visible">
          
          {/* Vertical Protocol String on the Right Margin (Caratteristico degli atti ufficiali registrati a protocollo) */}
          <div className="absolute right-2 top-28 bottom-28 w-6 flex items-center justify-center pointer-events-none select-none print:block">
            <div className="transform -rotate-90 origin-center whitespace-nowrap text-[10px] font-mono tracking-wider font-extrabold text-red-900/90 print:text-red-900">
              GRIS00600C - ANU2E8K - REGISTRO PROTOCOLLO - {protocolCode} - {protocolDate} - VI.3 - I
            </div>
          </div>

          <div className="pr-8">
            {/* Header Istituzionale Esclusivo */}
            <SchoolLetterhead />

            {/* Beneficiario / Dati Fornitore */}
            <div className="mt-6 mb-4 text-center font-sans text-[11px] sm:text-[12px] font-bold text-slate-800 uppercase tracking-wide">
              {supplierName} {supplierAddress} P. IVA {supplierPiva}
            </div>

            {/* Tabella Blu Riepilogativa (Esercizio Finanziario | Scheda P.A. | CIG | Importo Complessivo) */}
            <div className="mb-6 font-sans">
              <table className="w-full border-collapse text-center">
                <thead>
                  <tr className="bg-[#1e3a5f] text-white text-[11px] font-bold uppercase tracking-wider">
                    <th className="py-2 px-3 border border-[#1e3a5f]">Esercizio Finanziario</th>
                    <th className="py-2 px-3 border border-[#1e3a5f]">Scheda P.A.</th>
                    <th className="py-2 px-3 border border-[#1e3a5f]">CIG</th>
                    <th className="py-2 px-3 border border-[#1e3a5f]">Importo Complessivo</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="bg-white text-slate-900 font-semibold text-[12px]">
                    <td className="py-2 px-3 border border-slate-300">{financialYear}</td>
                    <td className="py-2 px-3 border border-slate-300 font-mono font-bold text-blue-900">{schedaPA}</td>
                    <td className="py-2 px-3 border border-slate-300 font-mono font-black text-slate-900">{cigCode}</td>
                    <td className="py-2 px-3 border border-slate-300 font-bold text-slate-950">
                      € {totalAmount.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Titolo Atto */}
            <div className="text-center font-bold text-[15px] sm:text-[16px] text-blue-950 tracking-wide mb-4 font-serif uppercase">
              IL DIRIGENTE SCOLASTICO
            </div>

            {/* Visti e Considerato */}
            <div className="space-y-2 text-justify text-slate-900 leading-[1.65]">
              <p>
                <strong>Visto</strong> l'art. 17, comma 1, del D.Lgs. 31 marzo 2023, n. 36 (Codice dei contratti pubblici), il quale dispone che prima dell'avvio delle procedure di affidamento dei contratti pubblici le stazioni appaltanti decretano o determinano di contrarre, individuando gli elementi essenziali del contratto e i criteri di selezione degli operatori economici e delle offerte;
              </p>
              <p>
                <strong>Visto</strong> l'art. 50, comma 1, lett. b) del D.Lgs. 36/2023, che stabilisce la possibilità di procedere ad affidamento diretto dei servizi e forniture di importo inferiore a 140.000 euro, anche senza consultazione di più operatori economici, assicurando che siano scelti soggetti in possesso di documentate esperienze pregresse idonee all'esecuzione delle prestazioni contrattuali;
              </p>
              <p>
                <strong>Visto</strong> l'art. 49, comma 1, del D.Lgs. 36/2023 che disciplina il principio di rotazione degli affidamenti;
              </p>
              <p>
                <strong>Considerato altresì</strong> l'art. 49, comma 6, del succitato D.Lgs. 36/2023, che disciplina espressamente la deroga al principio di rotazione per gli affidamenti di importo inferiore a € 5.000,00;
              </p>
              <p>
                <strong>Viste</strong> le linee attuative del Nuovo Codice dei Contratti Pubblici ed i relativi indirizzi emessi dall'ANAC;
              </p>
              <p>
                <strong>Visto</strong> il Decreto Interministeriale 28 agosto 2018, n. 129, recante «Istruzioni generali sulla gestione amministrativo-contabile delle istituzioni scolastiche»;
              </p>
              <p>
                <strong>Visto</strong> il Regolamento Negoziale di Istituto approvato con Delibera n. 7 del Consiglio di Istituto del 12/07/2024;
              </p>
              <p>
                <strong>Visto in particolare</strong> l'art. 5, lett. D, del citato Regolamento che prevede l'innalzamento fino ad € 140.000 di tutte le attività negoziali per procedure ad affidamento diretto di servizi e forniture espletate dal Dirigente Scolastico nei limiti del Programma Annuale;
              </p>
              <p>
                <strong>Visto</strong> l'atto di approvazione del Programma Annuale per l'Esercizio Finanziario {financialYear};
              </p>
              <p>
                <strong>Accertata</strong> la necessità e l'urgenza di acquisire con tempestività {subjectText};
              </p>
              <p>
                <strong>Verificato</strong> che non risultano attive convenzioni-quadro Consip di cui all'art. 26, comma 1, della legge 23 dicembre 1999, n. 488, aventi ad oggetto beni e forniture con caratteristiche analoghe e comparabili a quelle oggetto della presente procedura;
              </p>
              <p>
                <strong>Rilevato</strong> che il valore economico complessivo della fornitura rientra ampiamente nei limiti previsti per gli affidamenti diretti sotto la soglia di € 5.000,00;
              </p>
              <p>
                <strong>Rilevato</strong> che l'operatore economico <strong>{supplierName}</strong>, risulta in possesso di idonei requisiti di professionalità, esperienza pregresso-specialistica ed affidabilità economico-tecnica;
              </p>
            </div>

            {/* Dispositivo Determina */}
            <div className="mt-6 mb-3 text-center font-bold text-[15px] sm:text-[16px] text-blue-950 font-serif tracking-widest uppercase">
              DETERMINA
            </div>

            <div className="space-y-3 text-justify text-slate-900 leading-[1.65]">
              <p>
                <strong>Art. 1 - Affidamento Fornitura:</strong> Di autorizzare e disporre l'affidamento diretto della fornitura di {subjectText} all'operatore economico <strong>{supplierName}</strong>, con sede in {supplierAddress}, P.IVA/C.F. {supplierPiva}, per l'importo imponibile di € {amountNet.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} oltre ad IVA pari ad € {ivaAmount.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}, per un totale complessivo pari ad € {totalAmount.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (IVA inclusa).
              </p>
              <p>
                <strong>Art. 2 - Dettaglio della Fornitura:</strong> La fornitura comprende {itemDetail}.
              </p>
              <p>
                <strong>Art. 3 - Copertura Finanziaria e Imputazione:</strong> Di far gravare la relativa spesa complessiva pari ad € {totalAmount.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} sul Programma Annuale dell'Esercizio Finanziario {financialYear}, Imputazione Scheda/Attività P.A. <strong>{schedaPA}</strong>, che presenta la necessaria disponibilità finanziaria.
              </p>
              <p>
                <strong>Art. 4 - Nomina RUP:</strong> Di individuare, ai sensi dell'art. 15 del D.Lgs. 36/2023, il Dirigente Scolastico <strong>Prof. Claudio Simoni</strong> quale Responsabile Unico del Progetto (RUP) per la procedura in oggetto.
              </p>
              <p>
                <strong>Art. 5 - Trasparenza e Pubblicità:</strong> Di disporre la pubblicazione del presente provvedimento all'Albo online dell'Istituzione Scolastica nonché nella sezione «Amministrazione Trasparente» del sito istituzionale ai sensi delle disposizioni vigenti in materia di trasparenza dei contratti pubblici.
              </p>
            </div>

            {/* Firma Dirigente Scolastico */}
            <div className="mt-10 text-right pr-6">
              <div className="font-bold text-[13px] text-slate-900 font-serif">
                IL DIRIGENTE SCOLASTICO
              </div>
              <div className="font-bold text-[14px] text-blue-950 font-serif mt-1">
                Prof. Claudio SIMONI
              </div>
              <div className="text-[11px] text-slate-500 italic mt-0.5">
                (firmato digitalmente)
              </div>
            </div>

            {/* Piè di pagina con compilatore e firma digitale */}
            <div className="mt-14 pt-4 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-600 font-sans">
              <div>
                Il compilatore: <span className="font-mono font-bold text-slate-800">{compilerInitials}</span>
              </div>
              <div className="text-center font-bold text-red-900 tracking-wide text-[11.5px]">
                Firmato digitalmente da {dsName}
              </div>
              <div className="text-right text-[10px] text-slate-400">
                Pagina 1 di 1
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};
