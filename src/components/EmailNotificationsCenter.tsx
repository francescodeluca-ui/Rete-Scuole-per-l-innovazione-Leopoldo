import React, { useState } from 'react';
import { EmailLogEntry, InventoryItem } from '../types';
import { 
  Mail, 
  AlertTriangle, 
  Send, 
  Clock, 
  CheckCircle2, 
  UserCheck, 
  Settings, 
  ExternalLink,
  ChevronRight,
  Inbox,
  X
} from 'lucide-react';

interface EmailNotificationsCenterProps {
  isOpen: boolean;
  onClose: () => void;
  emails: EmailLogEntry[];
  items: InventoryItem[];
  onSendManualAlertEmail: (item: InventoryItem) => void;
  onMarkEmailAsRead: (emailId: string) => void;
  onClearAllEmails?: () => void;
  pendingAcquistiCount?: number;
  onOpenSendAcquistiGmail?: () => void;
}

export const EmailNotificationsCenter: React.FC<EmailNotificationsCenterProps> = ({
  isOpen,
  onClose,
  emails,
  items,
  onSendManualAlertEmail,
  onMarkEmailAsRead,
  onClearAllEmails,
  pendingAcquistiCount = 0,
  onOpenSendAcquistiGmail
}) => {
  if (!isOpen) return null;

  const [selectedEmail, setSelectedEmail] = useState<EmailLogEntry | null>(emails[0] || null);
  const [selectedItemForTest, setSelectedItemForTest] = useState<string>(items[0]?.id || '');
  const [testSentSuccess, setTestSentSuccess] = useState<boolean>(false);

  const handleSendTest = () => {
    const item = items.find(i => i.id === selectedItemForTest);
    if (item) {
      onSendManualAlertEmail(item);
      setTestSentSuccess(true);
      setTimeout(() => setTestSentSuccess(false), 4000);
    }
  };

  const handleSelectEmail = (em: EmailLogEntry) => {
    setSelectedEmail(em);
    if (!em.read) {
      onMarkEmailAsRead(em.id);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full h-[85vh] flex flex-col overflow-hidden">
        {/* Modal Top Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Registro Dispatcher Email Automatiche Sottoscorta
                </h3>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">
                  {emails.length} Email Spedite
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Notifica istantaneamente i 3 responsabili (Referente Magazzino, Uff. Acquisti, DSGA) al calo delle scorte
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

        {/* Real Gmail Dispatch Banner for Ufficio Acquisti */}
        {onOpenSendAcquistiGmail && (
          <div className="px-6 py-3 bg-blue-50 border-b border-blue-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
            <div className="flex items-center space-x-2.5 text-blue-950">
              <Mail className="w-4 h-4 text-blue-700 shrink-0" />
              <span>
                {pendingAcquistiCount > 0 ? (
                  <>
                    Ci sono <strong>{pendingAcquistiCount} richieste da lavorare</strong> per l&apos;Ufficio Acquisti (in attesa di valorizzazione o emissione ordine).
                  </>
                ) : (
                  <>Nessuna richiesta pendente per l&apos;Ufficio Acquisti al momento.</>
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSendAcquistiGmail();
              }}
              className="px-3.5 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-bold flex items-center space-x-1.5 shadow-xs transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {pendingAcquistiCount > 0
                  ? `Invia Email Gmail a Ufficio Acquisti (${pendingAcquistiCount})`
                  : 'Verifica Richieste Acquisti'}
              </span>
            </button>
          </div>
        )}

        {/* Quick Test Bar */}
        <div className="px-6 py-3 bg-slate-100/80 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
          <div className="flex items-center space-x-2">
            <span className="font-semibold text-slate-700">Simula registro avviso su bene:</span>
            <select
              value={selectedItemForTest}
              onChange={(e) => setSelectedItemForTest(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-rose-500"
            >
              {items.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.code} - {it.name} (Giacenza: {it.quantity}/{it.minThreshold} {it.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <button
              id="btn-trigger-test-email"
              onClick={handleSendTest}
              className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold flex items-center space-x-1.5 shadow-xs transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Registra Avviso Sottoscorta</span>
            </button>
            {emails.length > 0 && onClearAllEmails && (
              <button
                onClick={onClearAllEmails}
                className="px-3 py-1.5 border border-rose-200 text-rose-700 hover:bg-rose-50 rounded-lg font-bold transition-colors"
                title="Azzera tutte le notifiche email dal registro"
              >
                Azzera Registro Email
              </button>
            )}
            {testSentSuccess && (
              <span className="text-emerald-700 font-bold flex items-center space-x-1 animate-in fade-in">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Registrata!</span>
              </span>
            )}
          </div>
        </div>

        {/* Main Body: Master-Detail Layout */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Left Column: List of Sent Emails */}
          <div className="w-full md:w-80 border-r border-slate-200 bg-slate-50/50 overflow-y-auto divide-y divide-slate-200">
            {emails.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                <Inbox className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                Nessuna email registrata
              </div>
            ) : (
              emails.map((em) => {
                const isSelected = selectedEmail?.id === em.id;

                return (
                  <div
                    key={em.id}
                    onClick={() => handleSelectEmail(em)}
                    className={`p-3.5 cursor-pointer transition-colors text-xs ${
                      isSelected 
                        ? 'bg-white border-l-4 border-indigo-600 shadow-2xs' 
                        : 'hover:bg-slate-100/80'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200">
                        {em.itemCode}
                      </span>
                      <span className="text-[10px] text-slate-400">{em.timestamp.split(' ')[0]}</span>
                    </div>
                    <h4 className={`text-xs leading-snug line-clamp-1 ${em.read ? 'text-slate-700 font-medium' : 'text-slate-900 font-bold'}`}>
                      {em.subject}
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                      {em.previewText}
                    </p>
                    <div className="flex items-center justify-between mt-2 text-[10px] text-slate-400">
                      <span>3 destinatari (Referente, Acquisti, DSGA)</span>
                      {!em.read && <span className="w-2 h-2 rounded-full bg-rose-500" />}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Right Column: Full Email View Preview */}
          <div className="flex-1 bg-white overflow-y-auto p-6">
            {selectedEmail ? (
              <div className="space-y-4 max-w-2xl mx-auto">
                {/* Email Header Card */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-slate-500">Oggetto: </span>
                      <strong className="text-slate-900 text-sm">{selectedEmail.subject}</strong>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">{selectedEmail.timestamp}</span>
                  </div>

                  <div className="pt-2 border-t border-slate-200 space-y-1 text-slate-600 text-[11px]">
                    <div>
                      <span className="font-semibold text-slate-700">Da: </span>
                      <span className="font-mono">{selectedEmail.from}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-700">A (Responsabili Scolastici): </span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {selectedEmail.to.map((addr) => (
                          <span key={addr} className="px-2 py-0.5 rounded-full bg-white border border-slate-300 font-mono text-[10px] text-slate-700">
                            {addr}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Render HTML Body in preview container */}
                <div 
                  className="bg-white rounded-xl shadow-xs overflow-hidden border border-slate-200"
                  dangerouslySetInnerHTML={{ __html: selectedEmail.htmlContent }}
                />

                {/* Automation info */}
                <div className="p-3 bg-indigo-50/60 rounded-lg border border-indigo-100 text-xs text-indigo-900 flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>
                    {selectedEmail.itemCode.startsWith('GMAIL-')
                      ? 'Email reale inviata tramite Google Gmail API agli indirizzi istituzionali selezionati.'
                      : 'Voce di registro locale degli avvisi sottoscorta. Per inviare una email reale usa il pulsante "Invia Email Gmail a Ufficio Acquisti".'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                Seleziona un'email dalla lista per visualizzarne il contenuto
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
