import React, { useState } from 'react';
import { 
  Database, 
  CheckCircle2, 
  ExternalLink, 
  Copy, 
  Check, 
  Users, 
  ShieldCheck, 
  Activity, 
  ArrowRight, 
  Boxes, 
  FileText, 
  X,
  Server,
  Share2,
  RefreshCw,
  Lock
} from 'lucide-react';
import { LANDING_DB_INFO } from '../services/firebase';
import { ReintegrationRequest, UserProfile } from '../types';

interface LandingDatabaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestsCount: number;
  userProfiles: UserProfile[];
  onSelectRole: (role: any) => void;
  onForceSync?: () => void;
}

export const LandingDatabaseModal: React.FC<LandingDatabaseModalProps> = ({
  isOpen,
  onClose,
  requestsCount,
  userProfiles,
  onSelectRole,
  onForceSync
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  if (!isOpen) return null;

  const handleCopyLink = (roleParam: string, key: string) => {
    let origin = window.location.origin;
    if (origin.includes('ais-dev-')) {
      origin = origin.replace('ais-dev-', 'ais-pre-');
    }
    const path = window.location.pathname.endsWith('/') ? window.location.pathname : `${window.location.pathname}/`;
    // Costruisce il link pubblico privo di errore 404
    const url = `${origin}${path}?role=${roleParam}`;
    navigator.clipboard.writeText(url);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    if (onForceSync) onForceSync();
    setTimeout(() => setIsRefreshing(false), 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
              <Database className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-lg font-bold">Database di Atterraggio Richieste</h3>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center space-x-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>Firestore Online</span>
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Archivio condiviso in cloud per la visualizzazione e interazione tra terzi profilati e personale scolastico
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm text-slate-700">

          {/* Cloud Info Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <span className="text-xs text-slate-500 block">Database Firestore Cloud</span>
              <span className="font-mono text-xs font-bold text-slate-800 break-all">
                {LANDING_DB_INFO.databaseId}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Collezione di Atterraggio</span>
              <span className="font-semibold text-slate-800 text-xs flex items-center space-x-1">
                <FileText className="w-3.5 h-3.5 text-indigo-600" />
                <span>/{LANDING_DB_INFO.collectionName} ({requestsCount} reali)</span>
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Sincronizzazione Reale</span>
              <span className="font-semibold text-emerald-700 text-xs flex items-center space-x-1">
                <Activity className="w-3.5 h-3.5 text-emerald-600" />
                <span>Zero Latency (onSnapshot)</span>
              </span>
            </div>
          </div>

          {/* Sezione Come i Terzi Profilati Interagiscono */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-bold text-slate-900 flex items-center space-x-2">
                <Users className="w-4 h-4 text-indigo-600" />
                <span>Profili Accreditati & Canali di Accesso Terzi</span>
              </h4>
              <button
                type="button"
                onClick={handleRefresh}
                className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center space-x-1 font-medium cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>Aggiorna Dati</span>
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              Ciascun profilo autorizzato o terzo profilato accede al database di atterraggio e interagisce secondo il proprio ruolo nel workflow a 8 stati:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Magazziniere: */}
              <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/40 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-900 text-xs flex items-center space-x-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span>Magazzinieri Autorizzati</span>
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                      Magazzino & Scorte
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Accesso operativo: <strong>magazziniere@...</strong>, <strong>magazziniere@...</strong>, <strong>magazziniere@...</strong>, <strong>magazziniere@...</strong>, <strong>magazziniere@...</strong>, <strong>magazziniere@...</strong>, <strong>magazziniere@...</strong> e colleghi di plesso. Creazione richieste, carico merci e spunta bolle DDT.
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-emerald-200/60 flex items-center justify-between gap-1 flex-wrap">
                  <button
                    onClick={() => { onSelectRole('referente'); onClose(); }}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 flex items-center space-x-1 cursor-pointer"
                  >
                    <span>Entra come Magazziniere</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                  <div className="flex items-center gap-1 flex-wrap">
                    <button
                      onClick={() => handleCopyLink('referente&auth=magazziniere', 'magazziniere')}
                      className="p-1 px-1.5 rounded bg-teal-600 hover:bg-teal-700 text-white text-xs flex items-center space-x-1 shadow-2xs cursor-pointer"
                      title="Copia link diretto per  magazziniere (accesso immediato senza Errore 403/404)"
                    >
                      {copiedKey === 'magazziniere' ? <Check className="w-3 h-3 text-white" /> : <Copy className="w-3 h-3 text-teal-200" />}
                      <span className="text-[10px] font-bold">magazziniere</span>
                    </button>
                    <button
                      onClick={() => handleCopyLink('referente&auth=graziosi', 'graziosi')}
                      className="p-1 px-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-xs flex items-center space-x-1 shadow-2xs cursor-pointer"
                      title="Copia link diretto per Daniele Graziosi (accesso immediato senza Errore 403/404)"
                    >
                      {copiedKey === 'graziosi' ? <Check className="w-3 h-3 text-white" /> : <Copy className="w-3 h-3 text-emerald-200" />}
                      <span className="text-[10px] font-bold">Graziosi</span>
                    </button>
                    <button
                      onClick={() => handleCopyLink('referente&auth=magazziniere', 'magazziniere')}
                      className="p-1 px-1.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-xs flex items-center space-x-1 shadow-2xs cursor-pointer"
                      title="Copia link diretto per Barbara Lombardi (accesso immediato senza Errore 403/404)"
                    >
                      {copiedKey === 'magazziniere' ? <Check className="w-3 h-3 text-white" /> : <Copy className="w-3 h-3 text-emerald-200" />}
                      <span className="text-[10px] font-bold">Lombardi</span>
                    </button>
                    <button
                      onClick={() => handleCopyLink('referente&auth=magazziniere', 'magazziniere')}
                      className="p-1 px-1.5 rounded bg-teal-700 hover:bg-teal-800 text-white text-xs flex items-center space-x-1 shadow-2xs cursor-pointer"
                      title="Copia link diretto per magazziniere (accesso immediato senza Errore 403/404)"
                    >
                      {copiedKey === 'magazziniere' ? <Check className="w-3 h-3 text-white" /> : <Copy className="w-3 h-3 text-teal-200" />}
                      <span className="text-[10px] font-bold">Riccio</span>
                    </button>
                    <button
                      onClick={() => handleCopyLink('referente&auth=magazziniere', 'magazziniere')}
                      className="p-1 px-1.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-xs flex items-center space-x-1 shadow-2xs cursor-pointer"
                      title="Copia link diretto per magazziniere (accesso immediato senza Errore 403/404)"
                    >
                      {copiedKey === 'magazziniere' ? <Check className="w-3 h-3 text-white" /> : <Copy className="w-3 h-3 text-emerald-200" />}
                      <span className="text-[10px] font-bold">magazziniere</span>
                    </button>
                    <button
                      onClick={() => handleCopyLink('referente', 'ref')}
                      className="p-1 rounded bg-white hover:bg-emerald-100 text-emerald-700 text-xs flex items-center space-x-1 border border-emerald-200 cursor-pointer"
                      title="Copia link generico per magazzino"
                    >
                      {copiedKey === 'ref' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span className="text-[10px]">Copia Link</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Ufficio Acquisti */}
              <div className="p-3 rounded-xl border border-blue-200 bg-blue-50/40 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-blue-900 text-xs flex items-center space-x-1.5">
                      <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                      <span>Assistente Amministrativo (Acquisti)</span>
                    </span>
                    <span className="text-[10px] font-semibold text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded">
                      Costo + IVA & CIG
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Vede in tempo reale le richieste inviate dal magazziniere, le valorizza e invia ordini fornitore.
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-blue-200/60 flex items-center justify-between">
                  <button
                    onClick={() => { onSelectRole('ufficio_acquisti'); onClose(); }}
                    className="text-xs font-semibold text-blue-700 hover:text-blue-900 flex items-center space-x-1"
                  >
                    <span>Accedi come Acquisti</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => handleCopyLink('ufficio_acquisti', 'acq')}
                    className="p-1 rounded bg-white hover:bg-blue-100 text-blue-700 text-xs flex items-center space-x-1 border border-blue-200"
                    title="Copia link per ufficio acquisti"
                  >
                    {copiedKey === 'acq' ? <Check className="w-3 h-3 text-blue-600" /> : <Copy className="w-3 h-3" />}
                    <span className="text-[10px]">Copia Link</span>
                  </button>
                </div>
              </div>

              {/* DSGA */}
              <div className="p-3 rounded-xl border border-indigo-200 bg-indigo-50/40 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-indigo-900 text-xs flex items-center space-x-1.5">
                      <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                      <span>DSGA (Direttore SGA)</span>
                    </span>
                    <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-100 px-1.5 py-0.5 rounded">
                      Visto & Bilancio
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Verifica la regolarità contabile, autorizza la spesa e imputa il capitolo del Programma Annuale.
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-indigo-200/60 flex items-center justify-between">
                  <button
                    onClick={() => { onSelectRole('dsga'); onClose(); }}
                    className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 flex items-center space-x-1"
                  >
                    <span>Accedi come DSGA</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => handleCopyLink('dsga', 'dsga')}
                    className="p-1 rounded bg-white hover:bg-indigo-100 text-indigo-700 text-xs flex items-center space-x-1 border border-indigo-200"
                    title="Copia link per DSGA"
                  >
                    {copiedKey === 'dsga' ? <Check className="w-3 h-3 text-indigo-600" /> : <Copy className="w-3 h-3" />}
                    <span className="text-[10px]">Copia Link</span>
                  </button>
                </div>
              </div>

              {/* Dirigente Scolastico / Terzi Accreditati */}
              <div className="p-3 rounded-xl border border-purple-200 bg-purple-50/40 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-purple-900 text-xs flex items-center space-x-1.5">
                      <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                      <span>Dirigente & Terzi Accreditati</span>
                    </span>
                    <span className="text-[10px] font-semibold text-purple-700 bg-purple-100 px-1.5 py-0.5 rounded">
                      Supervisione & Fornitori
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Determine a contrarre, firma RUP e monitoraggio stato avanzamento forniture esterne.
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-purple-200/60 flex items-center justify-between">
                  <button
                    onClick={() => { onSelectRole('ds'); onClose(); }}
                    className="text-xs font-semibold text-purple-700 hover:text-purple-900 flex items-center space-x-1"
                  >
                    <span>Accedi come Dirigente</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => handleCopyLink('ds', 'ds')}
                    className="p-1 rounded bg-white hover:bg-purple-100 text-purple-700 text-xs flex items-center space-x-1 border border-purple-200"
                    title="Copia link per Dirigente"
                  >
                    {copiedKey === 'ds' ? <Check className="w-3 h-3 text-purple-600" /> : <Copy className="w-3 h-3" />}
                    <span className="text-[10px]">Copia Link</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Workflow Sequence Overview */}
          <div className="p-4 rounded-xl bg-slate-100/70 border border-slate-200">
            <h5 className="font-bold text-xs text-slate-800 mb-2 flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Flusso di Interazione Connesso al Database di Atterraggio:</span>
            </h5>
            <ol className="text-xs space-y-1.5 list-decimal list-inside text-slate-600">
              <li><strong className="text-slate-800">Magazziniere:</strong> inserisce bene, categoria, quantità reale e plesso (Stato: <em>INVIATA_DA_MAGAZZINO</em>)</li>
              <li><strong className="text-slate-800">Database Firestore:</strong> riceve e notifica istantaneamente tutti i terzi profilati senza ricaricare la pagina</li>
              <li><strong className="text-slate-800">Ufficio Acquisti:</strong> quantifica Costo unitario + Aliquota IVA (Stato: <em>VERIFICATA_ASS_AMM</em>)</li>
              <li><strong className="text-slate-800">DSGA:</strong> appone il visto contabile e imputa il capitolo di bilancio (Stato: <em>APPROVATA_DSGA</em>)</li>
              <li><strong className="text-slate-800">Ufficio Acquisti:</strong> genera buono d'ordine CIG per fornitore accreditato (Stato: <em>IN_ORDINE</em>)</li>
              <li><strong className="text-slate-800">Magazziniere:</strong> verifica bolla DDT all'arrivo merce e aggiorna giacenze (Stato: <em>CHIUSA</em>)</li>
            </ol>
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Richieste e notifiche demo azzerate • Modalità sole richieste reali attiva
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            Chiudi Pannello
          </button>
        </div>

      </div>
    </div>
  );
};
