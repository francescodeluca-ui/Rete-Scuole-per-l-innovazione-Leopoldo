import React, { useState } from 'react';
import { 
  ShieldCheck, 
  X, 
  Copy, 
  Check, 
  Workflow, 
  Code, 
  Database, 
  FileSpreadsheet, 
  Lock, 
  UserCheck, 
  Flame,
  CheckCircle2,
  AlertCircle,
  Clock,
  ExternalLink
} from 'lucide-react';
import { 
  WORKFLOW_STATES_META, 
  SECURITY_RULES_CODE 
} from '../utils/workflowSecurity';
import { WorkflowState, UserRole } from '../types';

interface WorkflowSecurityModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRole: UserRole;
  userEmail?: string;
}

export const WorkflowSecurityModal: React.FC<WorkflowSecurityModalProps> = ({
  isOpen,
  onClose,
  currentRole,
  userEmail = 'operatore@isisleopoldo2dilorena.edu.it'
}) => {
  if (!isOpen) return null;

  const [activeTab, setActiveTab] = useState<'matrix' | 'appsheet' | 'sql' | 'firestore' | 'appscript'>('matrix');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (key: string, content: string) => {
    navigator.clipboard.writeText(content);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const workflowList = Object.keys(WORKFLOW_STATES_META) as WorkflowState[];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-200 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/50 border border-indigo-400/40 flex items-center justify-center text-white shadow-xs">
              <Workflow className="w-5 h-5 text-indigo-200" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold tracking-tight">
                  Flusso Stati & Regole di Sicurezza Row-Level
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold">
                  8 Stati Ufficiali
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Matrice permessi, visibilità dati e regole di sicurezza per Google Workspace, AppSheet, Firestore & SQL
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-5 pt-2 gap-1 overflow-x-auto text-xs font-semibold">
          <button
            onClick={() => setActiveTab('matrix')}
            className={`py-2 px-3 rounded-t-lg transition-all flex items-center space-x-1.5 border-b-2 cursor-pointer ${
              activeTab === 'matrix'
                ? 'border-indigo-600 text-indigo-700 bg-white font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Workflow className="w-3.5 h-3.5" />
            <span>Matrice Stati & Visibilità</span>
          </button>

          <button
            onClick={() => setActiveTab('appsheet')}
            className={`py-2 px-3 rounded-t-lg transition-all flex items-center space-x-1.5 border-b-2 cursor-pointer ${
              activeTab === 'appsheet'
                ? 'border-indigo-600 text-indigo-700 bg-white font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>AppSheet Security Filter</span>
          </button>

          <button
            onClick={() => setActiveTab('sql')}
            className={`py-2 px-3 rounded-t-lg transition-all flex items-center space-x-1.5 border-b-2 cursor-pointer ${
              activeTab === 'sql'
                ? 'border-indigo-600 text-indigo-700 bg-white font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Database className="w-3.5 h-3.5 text-blue-600" />
            <span>PostgreSQL / Cloud SQL (RLS)</span>
          </button>

          <button
            onClick={() => setActiveTab('firestore')}
            className={`py-2 px-3 rounded-t-lg transition-all flex items-center space-x-1.5 border-b-2 cursor-pointer ${
              activeTab === 'firestore'
                ? 'border-indigo-600 text-indigo-700 bg-white font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <span>Firestore Security Rules</span>
          </button>

          <button
            onClick={() => setActiveTab('appscript')}
            className={`py-2 px-3 rounded-t-lg transition-all flex items-center space-x-1.5 border-b-2 cursor-pointer ${
              activeTab === 'appscript'
                ? 'border-indigo-600 text-indigo-700 bg-white font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Code className="w-3.5 h-3.5 text-indigo-600" />
            <span>Google Apps Script Trigger</span>
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">

          {/* TAB 1: Matrice Permessi & Visibilità */}
          {activeTab === 'matrix' && (
            <div className="space-y-6">
              
              {/* Context Summary Banner */}
              <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950 space-y-2">
                <div className="flex items-center space-x-2">
                  <UserCheck className="w-4 h-4 text-blue-700 shrink-0" />
                  <span className="font-bold text-sm">
                    Autenticazione Google Workspace & Row-Level Access
                  </span>
                </div>
                <p className="leading-relaxed text-blue-900">
                  Ogni utente effettua l'accesso con la propria email Google Workspace (<code className="font-mono bg-blue-100 px-1 py-0.5 rounded text-blue-800">USEREMAIL()</code>). 
                  L'email è associata alla tabella <strong>Utenti</strong> per identificare in modo univoco il ruolo operativo (<span className="font-semibold">Magazziniere</span>, <span className="font-semibold">Assistente Amministrativo</span>, <span className="font-semibold">DSGA</span>). 
                  Ciascun ruolo visualizza e agisce <strong>esclusivamente</strong> sulle richieste nello stato di propria competenza.
                </p>
              </div>

              {/* Table of Roles vs Visible States & Actions */}
              <div className="rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
                <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                  <span>Matrice Permessi e Visibilità sui Dati</span>
                  <span className="text-[11px] font-normal text-slate-500 lowercase">Row-Level Access Control</span>
                </div>

                <div className="divide-y divide-slate-100 text-xs">
                  {/* MAGAZZINIERE */}
                  <div className="p-4 bg-white hover:bg-slate-50/50 transition-colors flex flex-col md:flex-row gap-4">
                    <div className="md:w-52 shrink-0 space-y-1">
                      <div className="flex items-center space-x-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                        <span className="font-bold text-slate-900 text-sm">MAGAZZINIERE</span>
                      </div>
                      <span className="inline-block text-[11px] text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-semibold">
                        Personale Magazzino
                      </span>
                    </div>

                    <div className="flex-1 space-y-2">
                      <div>
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block mb-1">
                          Stati Visibili nella Dashboard:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-300 font-mono font-bold text-slate-800 text-[11px]">BOZZA</span>
                          <span className="px-2 py-0.5 rounded bg-teal-100 border border-teal-300 font-mono font-bold text-teal-900 text-[11px]">CONSEGNATA_IN_MAGAZZINO</span>
                          <span className="px-2 py-0.5 rounded bg-slate-200 border border-slate-300 font-mono font-bold text-slate-800 text-[11px]">CHIUSA</span>
                          <span className="text-slate-500 text-[11px] self-center ml-1">(+ Storico proprie richieste inviate)</span>
                        </div>
                      </div>

                      <div className="pt-1 text-slate-600 space-y-1">
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block">
                          Azioni Consentite:
                        </span>
                        <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                          <li>Crea e Invia la richiesta d'ordine (transizione a <code className="font-mono bg-blue-50 text-blue-800 px-1 rounded font-bold">INVIATA_DA_MAGAZZINO</code>).</li>
                          <li>Riceve la merce e verifica la bolla/DDT con spunta dei colli conformi.</li>
                          <li>Carica i beni nella giacenza scolastica e chiude la procedura (transizione a <code className="font-mono bg-slate-100 text-slate-800 px-1 rounded font-bold">CHIUSA</code>).</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* ASSISTENTE_AMM */}
                  <div className="p-4 bg-white hover:bg-slate-50/50 transition-colors flex flex-col md:flex-row gap-4">
                    <div className="md:w-52 shrink-0 space-y-1">
                      <div className="flex items-center space-x-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                        <span className="font-bold text-slate-900 text-sm">ASSISTENTE_AMM</span>
                      </div>
                      <span className="inline-block text-[11px] text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 font-semibold">
                        Personale Ufficio Acquisti
                      </span>
                    </div>

                    <div className="flex-1 space-y-2">
                      <div>
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block mb-1">
                          Stati Visibili nella Dashboard:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          <span className="px-2 py-0.5 rounded bg-blue-100 border border-blue-300 font-mono font-bold text-blue-900 text-[11px]">INVIATA_DA_MAGAZZINO</span>
                          <span className="px-2 py-0.5 rounded bg-emerald-100 border border-emerald-300 font-mono font-bold text-emerald-900 text-[11px]">APPROVATA_DSGA</span>
                          <span className="px-2 py-0.5 rounded bg-indigo-100 border border-indigo-300 font-mono font-bold text-indigo-900 text-[11px]">IN_ORDINE</span>
                          <span className="text-slate-500 text-[11px] self-center ml-1">(+ Storico generale acquisti)</span>
                        </div>
                      </div>

                      <div className="pt-1 text-slate-600 space-y-1">
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block">
                          Azioni Consentite:
                        </span>
                        <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                          <li>Riceve automaticamente la richiesta da magazzino, quantifica Costo + IVA e la inoltra al DSGA (transizione a <code className="font-mono bg-amber-50 text-amber-800 px-1 rounded font-bold">VERIFICATA_ASS_AMM</code>).</li>
                          <li>Esegue il buono d'ordine d'acquisto con CIG al fornitore MePA (transizione a <code className="font-mono bg-indigo-50 text-indigo-800 px-1 rounded font-bold">IN_ORDINE</code>).</li>
                          <li>Registra la spedizione fornitore e notifica l'arrivo della merce al magazzino (transizione a <code className="font-mono bg-teal-50 text-teal-800 px-1 rounded font-bold">CONSEGNATA_IN_MAGAZZINO</code>).</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* DSGA */}
                  <div className="p-4 bg-white hover:bg-slate-50/50 transition-colors flex flex-col md:flex-row gap-4">
                    <div className="md:w-52 shrink-0 space-y-1">
                      <div className="flex items-center space-x-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-indigo-700" />
                        <span className="font-bold text-slate-900 text-sm">DSGA</span>
                      </div>
                      <span className="inline-block text-[11px] text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 font-semibold">
                        Direttore Servizi Gen. e Amm. (DSGA)
                      </span>
                    </div>

                    <div className="flex-1 space-y-2">
                      <div>
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block mb-1">
                          Stati Visibili nella Dashboard:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          <span className="px-2 py-0.5 rounded bg-amber-100 border border-amber-300 font-mono font-bold text-amber-900 text-[11px]">VERIFICATA_ASS_AMM</span>
                          <span className="px-2 py-0.5 rounded bg-emerald-100 border border-emerald-300 font-mono font-bold text-emerald-900 text-[11px]">APPROVATA_DSGA</span>
                          <span className="px-2 py-0.5 rounded bg-rose-100 border border-rose-300 font-mono font-bold text-rose-900 text-[11px]">RESPINTA</span>
                          <span className="text-slate-500 text-[11px] self-center ml-1">(+ Storico delibere e Programma Annuale)</span>
                        </div>
                      </div>

                      <div className="pt-1 text-slate-600 space-y-1">
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block">
                          Azioni Consentite:
                        </span>
                        <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                          <li>Appone il visto di regolarità contabile, imputa il capitolo di spesa del P.A. e autorizza (transizione a <code className="font-mono bg-emerald-50 text-emerald-800 px-1 rounded font-bold">APPROVATA_DSGA</code>).</li>
                          <li>Respinge la spesa specificando la motivazione negli atti di gestione (transizione a <code className="font-mono bg-rose-50 text-rose-800 px-1 rounded font-bold">RESPINTA</code>).</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 8 States Detail Cards */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Elenco Dettagliato degli 8 Stati del Flusso
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {workflowList.map((state) => {
                    const meta = WORKFLOW_STATES_META[state];
                    return (
                      <div key={state} className="p-3 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className={`px-2 py-0.5 rounded font-mono font-bold text-xs border ${meta.badgeBg} ${meta.badgeColor} ${meta.badgeBorder}`}>
                            {state}
                          </span>
                          <span className="text-[10px] font-bold uppercase text-slate-500">
                            Attore: {meta.activeRole}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">
                          {meta.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: AppSheet Security Filter */}
          {activeTab === 'appsheet' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    AppSheet Security Filter Expression
                  </h4>
                  <p className="text-xs text-slate-500">
                    Da inserire in: Data &gt; Tables &gt; Richieste &gt; Table Properties &gt; Security Filter
                  </p>
                </div>
                <button
                  onClick={() => handleCopy('appsheet', SECURITY_RULES_CODE.appSheetSecurityFilter)}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  {copiedKey === 'appsheet' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'appsheet' ? 'Copiato!' : 'Copia Espressione'}</span>
                </button>
              </div>

              <pre className="p-4 bg-slate-900 text-slate-100 rounded-xl text-xs font-mono overflow-x-auto leading-relaxed border border-slate-800">
                {SECURITY_RULES_CODE.appSheetSecurityFilter}
              </pre>
            </div>
          )}

          {/* TAB 3: PostgreSQL / Cloud SQL RLS */}
          {activeTab === 'sql' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    PostgreSQL / Cloud SQL Row-Level Security (RLS)
                  </h4>
                  <p className="text-xs text-slate-500">
                    Policy DDL per database relazionali protetti da ruoli utente istituzionali
                  </p>
                </div>
                <button
                  onClick={() => handleCopy('sql', SECURITY_RULES_CODE.sqlRowLevelSecurity)}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  {copiedKey === 'sql' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'sql' ? 'Copiato!' : 'Copia SQL DDL'}</span>
                </button>
              </div>

              <pre className="p-4 bg-slate-900 text-slate-100 rounded-xl text-xs font-mono overflow-x-auto leading-relaxed border border-slate-800">
                {SECURITY_RULES_CODE.sqlRowLevelSecurity}
              </pre>
            </div>
          )}

          {/* TAB 4: Firestore Security Rules */}
          {activeTab === 'firestore' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Firestore Security Rules (firestore.rules)
                  </h4>
                  <p className="text-xs text-slate-500">
                    Regole di sicurezza server-side basate su Google Workspace Authentication token
                  </p>
                </div>
                <button
                  onClick={() => handleCopy('firestore', SECURITY_RULES_CODE.firestoreRules)}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  {copiedKey === 'firestore' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'firestore' ? 'Copiato!' : 'Copia Regole Firestore'}</span>
                </button>
              </div>

              <pre className="p-4 bg-slate-900 text-slate-100 rounded-xl text-xs font-mono overflow-x-auto leading-relaxed border border-slate-800">
                {SECURITY_RULES_CODE.firestoreRules}
              </pre>
            </div>
          )}

          {/* TAB 5: Google Apps Script Trigger */}
          {activeTab === 'appscript' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Google Apps Script Trigger Automatico
                  </h4>
                  <p className="text-xs text-slate-500">
                    Trigger onEdit / onChange su Google Sheets per invio notifiche email automatiche
                  </p>
                </div>
                <button
                  onClick={() => handleCopy('appscript', SECURITY_RULES_CODE.googleAppsScriptTrigger)}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  {copiedKey === 'appscript' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'appscript' ? 'Copiato!' : 'Copia Script Google'}</span>
                </button>
              </div>

              <pre className="p-4 bg-slate-900 text-slate-100 rounded-xl text-xs font-mono overflow-x-auto leading-relaxed border border-slate-800">
                {SECURITY_RULES_CODE.googleAppsScriptTrigger}
              </pre>
            </div>
          )}

        </div>

        {/* Modal Footer with License */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2 text-slate-500">
            <span className="font-semibold text-slate-700">Copyright MIT © 2026 Francesco De Luca</span>
            <span>•</span>
            <span>I.S.I.S. "Leopoldo II di Lorena"</span>
          </div>

          <button
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-lg transition-colors cursor-pointer"
          >
            Chiudi Schermata
          </button>
        </div>

      </div>
    </div>
  );
};
