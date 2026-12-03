import React, { useState } from 'react';
import { 
  X, 
  Link as LinkIcon, 
  Copy, 
  Check, 
  Mail, 
  Share2, 
  ExternalLink, 
  ShieldCheck, 
  Sparkles, 
  UserCheck, 
  Sliders, 
  Boxes, 
  Download,
  Send
} from 'lucide-react';

interface ShareBalboLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowToast?: (msg: string) => void;
}

export const ShareBalboLinkModal: React.FC<ShareBalboLinkModalProps> = ({
  isOpen,
  onClose,
  onShowToast
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);

  if (!isOpen) return null;

  // Construct direct access link (utilizza sempre l'URL pubblico ais-pre per evitare errori 404 a utenti esterni)
  const rawOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const currentOrigin = rawOrigin.includes('ais-dev-') ? rawOrigin.replace('ais-dev-', 'ais-pre-') : rawOrigin;
  const currentPath = typeof window !== 'undefined' ? (window.location.pathname.endsWith('/') ? window.location.pathname : `${window.location.pathname}/`) : '';
  const directLink = `${currentOrigin}${currentPath}?auth=balbo`;
  const cleanBaseLink = `${currentOrigin}${currentPath}`;

  const invitationSubject = "Accesso Diretto Editor con Controllo Completo - Magazzino Leopoldino (I.S.I.S. Leopoldo II di Lorena)";
  
  const invitationBody = `Gentile Davide Balbo,

ti invio il link diretto per accedere e controllare la piattaforma "IL MAGAZZINO FACILE" dell'I.S.I.S. "Leopoldo II di Lorena" di Grosseto con privilegi di EDITOR e CONTROLLO COMPLETO:

🔗 LINK DIRETTO DI ACCESSO & CONTROLLO:
${directLink}

DATI UTENTE ABILITATO:
• Nome: Davide Balbo
• Email: davide.balbo@isisleopoldo2dilorena.edu.it
• Ruolo: 👑 Editor & Amministratore Globale (Controllo Completo)
• Dominio Google Workspace: @isisleopoldo2dilorena.edu.it

FUNZIONALITÀ ATTIVE NEL TUO PANNELLO:
1. Gestione & Modifica Catalogo: Aggiunta, modifica campi (nome, categoria, scorta minima, prezzo, edificio) e cancellazione articoli
2. Controllo Flussi & Approvazioni: Verifica e gestione richieste di reintegrazione, visti contabili DSGA e buoni d'ordine DS
3. Impersonazione Ruoli: Passaggio immediato tra Magazziniere, Assistente Ufficio Acquisti, DSGA e Dirigente Scolastico
4. Bilancio & Capitoli: Configurazione budget annuale e capitoli di spesa
5. Backup & Ripristino: Esportazione e importazione dati in formato JSON

Puoi anche accedere dal link principale (${cleanBaseLink}) selezionando il badge "👑 Davide Balbo (Editor App)" nella schermata di accesso.`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(directLink);
    setCopiedLink(true);
    if (onShowToast) {
      onShowToast('🔗 Link diretto per Davide Balbo copiato negli appunti!');
    }
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(invitationBody);
    setCopiedMessage(true);
    if (onShowToast) {
      onShowToast('📋 Messaggio di invito completo copiato negli appunti!');
    }
    setTimeout(() => setCopiedMessage(false), 2500);
  };

  const handleOpenMail = () => {
    const mailtoUrl = `mailto:davide.balbo@isisleopoldo2dilorena.edu.it?subject=${encodeURIComponent(invitationSubject)}&body=${encodeURIComponent(invitationBody)}`;
    window.open(mailtoUrl, '_blank');
  };

  const handleOpenWhatsApp = () => {
    const waText = `Ciao Davide! Ecco il link per controllare la piattaforma Magazzino Leopoldino con controllo completo da Editor: ${directLink}`;
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(waText)}`;
    window.open(waUrl, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-rose-700 via-rose-800 to-indigo-900 text-white flex items-center justify-between border-b border-rose-800">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/20 shadow-xs">
              <Share2 className="w-5 h-5 text-rose-200" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base sm:text-lg font-extrabold tracking-tight">
                  Invia Link a Davide Balbo
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-rose-500/40 border border-rose-400 text-rose-100 text-[10px] font-black uppercase tracking-wider">
                  👑 Editor App
                </span>
              </div>
              <p className="text-xs text-rose-100/80 font-medium">
                Link di accesso diretto con controllo completo abilitato
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-rose-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5">
          
          {/* Target Profile Card */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-rose-50 via-slate-50 to-indigo-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-xl bg-rose-700 text-white font-extrabold text-lg flex items-center justify-center shadow-md">
                👑
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h4 className="font-extrabold text-slate-900 text-sm">Davide Balbo</h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-300">
                    Controllo Completo
                  </span>
                </div>
                <div className="text-xs text-slate-600 font-mono mt-0.5">
                  davide.balbo@isisleopoldo2dilorena.edu.it
                </div>
                <div className="text-[11px] text-slate-500">
                  I.S.I.S. "Leopoldo II di Lorena" • Editor & Amministratore Globale
                </div>
              </div>
            </div>

            <span className="inline-flex items-center space-x-1 text-xs font-bold text-emerald-700 bg-emerald-100/80 px-2.5 py-1 rounded-lg border border-emerald-300 shrink-0 self-start sm:self-auto">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Accesso Immediato</span>
            </span>
          </div>

          {/* Direct Link Box */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
              <span className="flex items-center space-x-1.5">
                <LinkIcon className="w-3.5 h-3.5 text-rose-600" />
                <span>Link Diretto con Autenticazione Automatica:</span>
              </span>
              <span className="text-[11px] text-slate-500">
                Parametro: <code className="bg-slate-100 px-1 py-0.5 rounded text-rose-700">?auth=balbo</code>
              </span>
            </label>

            <div className="flex items-center space-x-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  readOnly
                  value={directLink}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 select-all"
                />
              </div>
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-4 py-2.5 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all shadow-sm shrink-0 cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-300" />
                    <span>Copiato!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copia Link</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Aprendo questo link, il sistema autentica all'istante Davide Balbo senza richiedere password e apre la piattaforma in modalità <strong>Editor con Controllo Completo</strong>.
            </p>
          </div>

          {/* Quick Share Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleOpenMail}
              className="p-3 rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-blue-900 flex items-center justify-center space-x-2 transition-all font-semibold text-xs cursor-pointer"
            >
              <Mail className="w-4 h-4 text-blue-600" />
              <span>Invia via Email</span>
            </button>

            <button
              type="button"
              onClick={handleOpenWhatsApp}
              className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-900 flex items-center justify-center space-x-2 transition-all font-semibold text-xs cursor-pointer"
            >
              <Send className="w-4 h-4 text-emerald-600" />
              <span>Invia su WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={handleCopyMessage}
              className="p-3 rounded-xl border border-purple-200 bg-purple-50/70 hover:bg-purple-100 text-purple-900 flex items-center justify-center space-x-2 transition-all font-semibold text-xs cursor-pointer"
            >
              {copiedMessage ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Messaggio Copiato!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-purple-600" />
                  <span>Copia Testo Completo</span>
                </>
              )}
            </button>
          </div>

          {/* Message Preview Box */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">
                Anteprima Messaggio d'Invito:
              </span>
              <button
                type="button"
                onClick={handleCopyMessage}
                className="text-[11px] text-rose-700 hover:text-rose-900 font-semibold underline cursor-pointer"
              >
                Copia questo testo
              </button>
            </div>
            <div className="bg-slate-900 text-slate-100 rounded-xl p-3.5 text-xs font-mono max-h-48 overflow-y-auto whitespace-pre-wrap leading-relaxed border border-slate-800">
              {invitationBody}
            </div>
          </div>

          {/* Overview of Enabled Controls for Balbo */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <h5 className="text-xs font-bold text-slate-800 flex items-center space-x-1.5">
              <Sparkles className="w-3.5 h-3.5 text-rose-600" />
              <span>Cosa potrà fare Davide Balbo con questo link:</span>
            </h5>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-600">
              <div className="flex items-start space-x-1.5">
                <Boxes className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                <span>Modificare, aggiungere o cancellare articoli dal catalogo del magazzino</span>
              </div>
              <div className="flex items-start space-x-1.5">
                <Sliders className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                <span>Cambiare anno scolastico, budget e parametri d'istituto</span>
              </div>
              <div className="flex items-start space-x-1.5">
                <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>Impersonare tutti i ruoli scolastici per verificare i visti e gli ordini</span>
              </div>
              <div className="flex items-start space-x-1.5">
                <Download className="w-3.5 h-3.5 text-purple-600 shrink-0 mt-0.5" />
                <span>Esportare o ripristinare backup completi del magazzino in JSON</span>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-100 border-t border-slate-200 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            I.S.I.S. Leopoldo II di Lorena • Grosseto
          </span>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer flex items-center space-x-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copia Link</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-300 transition-colors cursor-pointer"
            >
              Chiudi
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
