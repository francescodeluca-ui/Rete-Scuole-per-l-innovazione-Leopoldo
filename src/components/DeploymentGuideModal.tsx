import React, { useState } from 'react';
import { 
  Globe, 
  Server, 
  Cloud, 
  ExternalLink, 
  Copy, 
  Check, 
  ShieldCheck, 
  Terminal, 
  Share2, 
  Key, 
  Laptop, 
  CheckCircle2, 
  Building2, 
  HelpCircle,
  X
} from 'lucide-react';

interface DeploymentGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  sharedUrl?: string;
  devUrl?: string;
}

export const DeploymentGuideModal: React.FC<DeploymentGuideModalProps> = ({
  isOpen,
  onClose,
  sharedUrl = 'https://ais-pre-utevzibhu5bcqt2cq3rhu5-546815176910.europe-west3.run.app',
  devUrl = 'https://ais-dev-utevzibhu5bcqt2cq3rhu5-546815176910.europe-west3.run.app'
}) => {
  if (!isOpen) return null;

  const [copiedLink, setCopiedLink] = useState(false);
  const [activeDeployTab, setActiveDeployTab] = useState<'cloud' | 'server' | 'domain'>('cloud');

  const handleCopyLink = () => {
    navigator.clipboard.writeText(sharedUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Guida: Messa in Rete e Pubblicazione dell'Applicazione
              </h3>
              <p className="text-[11px] text-slate-500">
                Come distribuire Magazzino Leopoldino su Internet o nella rete intranet d'Istituto
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Active Shared URL Banner */}
        <div className="p-4 bg-emerald-50/80 border-b border-emerald-200 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                <span className="text-xs font-bold text-emerald-950 uppercase tracking-wider">
                  Link Anteprima Condivisa (ais-pre) — Attenzione a Errore 403 / 404
                </span>
              </div>
              <p className="text-xs font-mono text-emerald-900 break-all select-all font-semibold">
                {sharedUrl}
              </p>
              <p className="text-[11px] text-emerald-900 leading-relaxed">
                <strong>Perché i colleghi (es. Acquisti o Magazziniere) vedono Errore 403 o 404 (&ldquo;persona non autorizzata&rdquo;) anche entrando con l&apos;account <code>@isisleopoldo2dilorena.edu.it</code>?</strong> Perché gli indirizzi <code>ais-dev-...</code> sono privati del creatore e gli indirizzi <code>ais-pre-...</code> passano comunque da Google AI Studio: se l&apos;email del collega non è aggiunta nel tasto <strong>Share</strong> di AI Studio (oppure se si apre <code>ais-dev-...</code>), Google blocca l&apos;accesso con <strong>403 / 404</strong> prima ancora che il programma si apra.<br />
                <strong>Soluzione definitiva:</strong> aggiungi l&apos;email in <strong>Share</strong> di AI Studio oppure clicca <strong>Deploy to Cloud Run</strong> in alto a destra (con accesso pubblico attivo) e invia il <strong>link Cloud Run</strong> definitivo (senza <code>ais-dev-</code> né <code>ais-pre-</code>).
              </p>
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={handleCopyLink}
                className="px-3 py-1.5 bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-colors shadow-2xs cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Copiato!' : 'Copia Link Principale'}</span>
              </button>
              <a
                href={sharedUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-colors shadow-2xs cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Apri Link</span>
              </a>
            </div>
          </div>

          {/* Quick Direct Links for Roles */}
          <div className="pt-2 border-t border-emerald-200/60 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-bold text-emerald-950 text-[11px]">Link diretti per profilo (zero 403 OAuth):</span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`${sharedUrl}?role=referente&auth=magazziniere`);
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2500);
              }}
              className="px-2 py-1 rounded-md bg-emerald-600 text-white hover:bg-emerald-700 text-[11px] font-bold shadow-2xs cursor-pointer"
            >
              📦 Magazziniere
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`${sharedUrl}?role=referente&auth=vagheggini`);
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2500);
              }}
              className="px-2 py-1 rounded-md bg-teal-600 text-white hover:bg-teal-700 text-[11px] font-bold shadow-2xs cursor-pointer"
            >
              📦 Magazziniere
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`${sharedUrl}?role=referente&auth=lombardi`);
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2500);
              }}
              className="px-2 py-1 rounded-md bg-emerald-700 text-white hover:bg-emerald-800 text-[11px] font-bold shadow-2xs cursor-pointer"
            >
              📦 Magazziniere
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`${sharedUrl}?role=referente&auth=riccio`);
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2500);
              }}
              className="px-2 py-1 rounded-md bg-teal-700 text-white hover:bg-teal-800 text-[11px] font-bold shadow-2xs cursor-pointer"
            >
              📦 Magazziniere
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`${sharedUrl}?role=referente&auth=moroni`);
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2500);
              }}
              className="px-2 py-1 rounded-md bg-emerald-700 text-white hover:bg-emerald-800 text-[11px] font-bold shadow-2xs cursor-pointer"
            >
              📦 Magazziniere
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`${sharedUrl}?role=ufficio_acquisti&auth=ierace`);
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2500);
              }}
              className="px-2 py-1 rounded-md bg-blue-600 text-white hover:bg-blue-700 text-[11px] font-bold shadow-2xs cursor-pointer"
            >
              📑 Uff. Acquisti
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`${sharedUrl}?role=dsga&auth=deluca`);
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2500);
              }}
              className="px-2 py-1 rounded-md bg-indigo-600 text-white hover:bg-indigo-700 text-[11px] font-bold shadow-2xs cursor-pointer"
            >
              ⚖️ DSGA
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`${sharedUrl}?role=ds&auth=simoni`);
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2500);
              }}
              className="px-2 py-1 rounded-md bg-purple-600 text-white hover:bg-purple-700 text-[11px] font-bold shadow-2xs cursor-pointer"
            >
              🏛️ Dirigente
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`${sharedUrl}?auth=balbo`);
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2500);
              }}
              className="px-2 py-1 rounded-md bg-rose-700 text-white hover:bg-rose-800 text-[11px] font-bold shadow-2xs cursor-pointer"
            >
              👑 Editor 
            </button>
          </div>
        </div>

        {/* Deploy Methods Selector */}
        <div className="px-6 pt-4 flex space-x-2 border-b border-slate-200 bg-white">
          <button
            onClick={() => setActiveDeployTab('cloud')}
            className={`pb-3 px-3 text-xs font-bold border-b-2 flex items-center space-x-2 transition-colors ${
              activeDeployTab === 'cloud'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Cloud className="w-4 h-4" />
            <span>1. Cloud Run (Consigliato)</span>
          </button>

          <button
            onClick={() => setActiveDeployTab('domain')}
            className={`pb-3 px-3 text-xs font-bold border-b-2 flex items-center space-x-2 transition-colors ${
              activeDeployTab === 'domain'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>2. Dominio Scuola (.edu.it)</span>
          </button>

          <button
            onClick={() => setActiveDeployTab('server')}
            className={`pb-3 px-3 text-xs font-bold border-b-2 flex items-center space-x-2 transition-colors ${
              activeDeployTab === 'server'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Server className="w-4 h-4" />
            <span>3. Server Fisico / Intranet LAN</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          {activeDeployTab === 'cloud' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200">
                <h4 className="font-bold text-blue-950 text-sm mb-1 flex items-center space-x-2">
                  <Cloud className="w-4 h-4 text-blue-600" />
                  <span>Pubblicazione Cloud Continua (Google Cloud Run)</span>
                </h4>
                <p className="text-slate-600 leading-relaxed text-xs">
                  Questo metodo è il più rapido e affidabile per la scuola, perché non richiede server fisici accesi nei laboratori ed è gestito direttamente dall'infrastruttura Google:
                </p>
              </div>

              <div className="space-y-3">
                <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 flex items-start space-x-3">
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs shrink-0 mt-0.5">
                    1
                  </span>
                  <div>
                    <h5 className="font-bold text-slate-900">Usa il pulsante "Share" (Condividi)</h5>
                    <p className="text-slate-600 mt-0.5">
                      In alto a destra nell'ambiente AI Studio Build trovi il pulsante <strong>Share</strong>. Cliccalo per attivare la versione condivisa e inviare il link al Referente di Magazzino, all'Ufficio Acquisti e alla DSGA.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 flex items-start space-x-3">
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs shrink-0 mt-0.5">
                    2
                  </span>
                  <div>
                    <h5 className="font-bold text-slate-900">Distribuzione permanente (Deploy to Cloud Run)</h5>
                    <p className="text-slate-600 mt-0.5">
                      Nel menu delle opzioni (tre puntini o icona Impostazioni in alto a destra) seleziona <strong>Deploy to Cloud Run</strong>. L'applicazione verrà compilata in un container sicuro attivo 24 ore su 24 con HTTPS e certificato SSL automatico.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 flex items-start space-x-3">
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs shrink-0 mt-0.5">
                    3
                  </span>
                  <div>
                    <h5 className="font-bold text-slate-900">Accesso del personale tramite Google Workspace</h5>
                    <p className="text-slate-600 mt-0.5">
                      I colleghi apriranno l'URL dal browser del proprio PC o tablet e potranno effettuare l'accesso con la loro email istituzionale <code>@isisleopoldo2dilorena.edu.it</code>.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeDeployTab === 'domain' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200">
                <h4 className="font-bold text-indigo-950 text-sm mb-1 flex items-center space-x-2">
                  <Globe className="w-4 h-4 text-indigo-600" />
                  <span>Collegare un Dominio Istituzionale (es. magazzino.isisleopoldo2dilorena.edu.it)</span>
                </h4>
                <p className="text-slate-600 leading-relaxed text-xs">
                  Per far trovare l'applicazione a tutto il personale della scuola con un indirizzo facile da ricordare:
                </p>
              </div>

              <div className="space-y-3">
                <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
                  <h5 className="font-bold text-slate-900 mb-1">Passaggio 1: Creazione record DNS di terzo livello</h5>
                  <p className="text-slate-600 mb-2">
                    L'amministratore del sito web o del dominio della scuola (nel pannello DNS del registrar, es. Aruba, Register.it o Cloudflare) crea un record <strong>CNAME</strong>:
                  </p>
                  <div className="p-2.5 bg-slate-900 text-slate-100 rounded-lg font-mono text-[11px] overflow-x-auto">
                    magazzino.isisleopoldo2dilorena.edu.it.  CNAME  ghs.googlehosted.com.
                  </div>
                </div>

                <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
                  <h5 className="font-bold text-slate-900 mb-1">Passaggio 2: Associazione su Google Cloud Run</h5>
                  <p className="text-slate-600">
                    Nella console di Cloud Run, nella scheda <strong>Domini personalizzati (Custom Domains)</strong>, inserisci <code>magazzino.isisleopoldo2dilorena.edu.it</code>. Il certificato HTTPS viene emesso e rinnovato a costo zero in automatico da Google.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeDeployTab === 'server' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200">
                <h4 className="font-bold text-amber-950 text-sm mb-1 flex items-center space-x-2">
                  <Server className="w-4 h-4 text-amber-600" />
                  <span>Installazione su Server Scolastico Interno (Linux / Windows / Docker)</span>
                </h4>
                <p className="text-slate-600 leading-relaxed text-xs">
                  Se l'animatore digitale o l'ufficio tecnico preferisce ospitare l'applicazione all'interno della rete intranet dell'Istituto:
                </p>
              </div>

              <div className="space-y-3">
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <h5 className="font-bold text-slate-900 mb-1">1. Scarica il codice</h5>
                  <p className="text-slate-600">
                    Nel menu in alto a destra di AI Studio, clicca su <strong>Export to GitHub</strong> oppure <strong>Download ZIP</strong> per trasferire i file sul server della scuola.
                  </p>
                </div>

                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <h5 className="font-bold text-slate-900 mb-1">2. Avvio con Node.js</h5>
                  <div className="p-2.5 bg-slate-900 text-emerald-400 rounded-lg font-mono text-[11px] space-y-1">
                    <p># Installa dipendenze</p>
                    <p className="text-white">npm install</p>
                    <p className="mt-1"># Compila la versione di produzione</p>
                    <p className="text-white">npm run build</p>
                    <p className="mt-1"># Avvia il server sulla porta 3000</p>
                    <p className="text-white">npm run preview -- --host 0.0.0.0 --port 3000</p>
                  </div>
                </div>

                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <h5 className="font-bold text-slate-900 mb-1">3. Accesso da tutti i PC della scuola</h5>
                  <p className="text-slate-600">
                    Tutti i computer collegati alla rete LAN o Wi-Fi della scuola (docenti, segreteria, magazzino) potranno aprire l'indirizzo IP locale del server, ad esempio: <code>http://192.168.1.100:3000</code>.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* User Checklist */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <p className="font-bold text-slate-900">Sicurezza & Autenticazione Istituzionale</p>
                <p className="text-slate-500 text-[11px]">
                  Solo gli utenti autenticati con account Google Workspace scolastico possono registrare movimenti o approvare spese.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold transition-colors"
          >
            Ho Capito, Chiudi Guida
          </button>
        </div>
      </div>
    </div>
  );
};
