import React, { useState, useEffect, useMemo } from 'react';
import {
  Mail,
  Send,
  X,
  CheckCircle2,
  AlertCircle,
  Users,
  Plus,
  Eye,
  EyeOff,
  FileText,
  ShoppingCart,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { ReintegrationRequest, UserProfile, AuthenticatedUser } from '../types';
import {
  authorizeGmailSending,
  getGmailAuthStatus,
  getAcquistiPendingRequests,
  buildAcquistiWorkSummaryEmail,
  sendGmailMessage,
  clearGmailAuthCache,
} from '../services/gmailService';

interface SendAcquistiGmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  requests: ReintegrationRequest[];
  userProfiles: UserProfile[];
  currentUser: AuthenticatedUser | null;
  onEmailSentSuccess: (info: {
    messageId: string;
    senderEmail: string;
    recipients: string[];
    subject: string;
    previewText: string;
    htmlBody: string;
    toValueCount: number;
    toOrderCount: number;
  }) => void;
}

export const SendAcquistiGmailModal: React.FC<SendAcquistiGmailModalProps> = ({
  isOpen,
  onClose,
  requests,
  userProfiles,
  currentUser,
  onEmailSentSuccess,
}) => {
  const { toValue, toOrder, all: allPending } = useMemo(
    () => getAcquistiPendingRequests(requests),
    [requests]
  );

  const defaultRecipients = useMemo(() => {
    const acquistiUsers = userProfiles.filter((u) => u.role === 'ufficio_acquisti');
    const seen = new Set<string>();
    const list: { email: string; label: string; defaultChecked: boolean }[] = [];
    for (const u of acquistiUsers) {
      const em = u.email.trim().toLowerCase();
      if (em && em !== 'acquisti@isisleopoldo2dilorena.edu.it' && !seen.has(em)) {
        seen.add(em);
        list.push({
          email: em,
          label: u.name,
          defaultChecked: true,
        });
      }
    }
    return list;
  }, [userProfiles]);

  const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
  const [extraEmails, setExtraEmails] = useState<string[]>([]);
  const [newRecipientInput, setNewRecipientInput] = useState('');
  const [customNote, setCustomNote] = useState('');
  const [subjectInput, setSubjectInput] = useState('');
  const [showHtmlPreview, setShowHtmlPreview] = useState(false);

  const [gmailConnected, setGmailConnected] = useState(false);
  const [gmailSenderEmail, setGmailSenderEmail] = useState<string | null>(null);
  const [isAuthorizing, setIsAuthorizing] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentResult, setSentResult] = useState<{
    messageId: string;
    recipients: string[];
    senderEmail: string;
  } | null>(null);

  const emailDraft = useMemo(
    () =>
      buildAcquistiWorkSummaryEmail({
        toValue,
        toOrder,
        senderName: currentUser?.name || 'Direzione / Magazzino',
        senderRoleTitle: currentUser?.roleTitle,
        customNote,
      }),
    [toValue, toOrder, currentUser, customNote]
  );

  useEffect(() => {
    if (!isOpen) return;
    const status = getGmailAuthStatus();
    setGmailConnected(status.connected);
    setGmailSenderEmail(status.senderEmail);
    setErrorMsg(null);
    setSentResult(null);
    setSubjectInput(emailDraft.subject);
    setSelectedEmails(
      defaultRecipients.filter((r) => r.defaultChecked).map((r) => r.email)
    );
  }, [isOpen, defaultRecipients]);

  useEffect(() => {
    if (isOpen && !sentResult) {
      setSubjectInput(emailDraft.subject);
    }
  }, [emailDraft.subject, isOpen, sentResult]);

  if (!isOpen) return null;

  const toggleRecipient = (email: string) => {
    setSelectedEmails((prev) =>
      prev.includes(email) ? prev.filter((e) => e !== email) : [...prev, email]
    );
  };

  const handleAddCustomRecipient = () => {
    const clean = newRecipientInput.trim().toLowerCase();
    if (!clean || !clean.includes('@') || !clean.includes('.')) {
      setErrorMsg('Inserisci un indirizzo email valido.');
      return;
    }
    setErrorMsg(null);
    if (!defaultRecipients.some((r) => r.email === clean) && !extraEmails.includes(clean)) {
      setExtraEmails((prev) => [...prev, clean]);
    }
    if (!selectedEmails.includes(clean)) {
      setSelectedEmails((prev) => [...prev, clean]);
    }
    setNewRecipientInput('');
  };

  const handleAuthorizeGoogle = async () => {
    setErrorMsg(null);
    setIsAuthorizing(true);
    try {
      const res = await authorizeGmailSending(currentUser?.email);
      setGmailConnected(true);
      setGmailSenderEmail(res.senderEmail || currentUser?.email || null);
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user') {
        setErrorMsg('Finestra di accesso Google chiusa prima del completamento.');
      } else {
        setErrorMsg(err?.message || 'Errore durante l\'autorizzazione Gmail.');
      }
    } finally {
      setIsAuthorizing(false);
    }
  };

  const handleConfirmAndSend = async () => {
    if (allPending.length === 0) {
      setErrorMsg('Non ci sono richieste da lavorare per Ufficio Acquisti.');
      return;
    }
    if (selectedEmails.length === 0) {
      setErrorMsg('Seleziona almeno un indirizzo email destinatario.');
      return;
    }

    setErrorMsg(null);
    setIsSending(true);
    try {
      const effectiveSubject = subjectInput.trim() || emailDraft.subject;
      const result = await sendGmailMessage({
        to: selectedEmails,
        subject: effectiveSubject,
        htmlBody: emailDraft.htmlBody,
      });

      const usedSender = result.senderEmail || gmailSenderEmail || currentUser?.email || 'Gmail';
      setSentResult({
        messageId: result.id,
        recipients: selectedEmails,
        senderEmail: usedSender,
      });

      onEmailSentSuccess({
        messageId: result.id,
        senderEmail: usedSender,
        recipients: selectedEmails,
        subject: effectiveSubject,
        previewText: emailDraft.previewText,
        htmlBody: emailDraft.htmlBody,
        toValueCount: toValue.length,
        toOrderCount: toOrder.length,
      });
    } catch (err: any) {
      if (err?.message === 'AUTH_REQUIRED') {
        setGmailConnected(false);
        setErrorMsg('Autorizza prima il tuo account Google con il pulsante qui sotto per inviare tramite Gmail.');
      } else {
        setErrorMsg(err?.message || 'Errore durante l\'invio email tramite Gmail.');
      }
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-indigo-900 to-blue-800 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5 text-blue-100" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold">
                Invia Email a Ufficio Acquisti (Gmail)
              </h3>
              <p className="text-xs text-blue-100/90">
                Verifica e conferma le richieste da lavorare prima dell&apos;invio reale tramite Gmail
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-blue-100 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs">
          {sentResult ? (
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3 text-emerald-950">
              <div className="flex items-start space-x-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-emerald-900">
                    Email inviata realmente tramite Gmail!
                  </h4>
                  <p className="text-xs text-emerald-800 mt-1">
                    Il riepilogo delle {allPending.length} richieste da lavorare è stato spedito da{' '}
                    <strong className="font-mono">{sentResult.senderEmail}</strong> ai destinatari selezionati.
                  </p>
                </div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-emerald-200 space-y-1.5">
                <div className="text-[11px] text-slate-500 font-semibold">Destinatari raggiunti:</div>
                <div className="flex flex-wrap gap-1.5">
                  {sentResult.recipients.map((addr) => (
                    <span
                      key={addr}
                      className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 font-mono text-[11px] font-semibold"
                    >
                      {addr}
                    </span>
                  ))}
                </div>
                <div className="text-[10px] text-slate-400 font-mono pt-1">
                  ID Messaggio Gmail: {sentResult.messageId}
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Pending Requests Summary */}
              {allPending.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center space-x-3 text-slate-700">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <p className="font-bold text-slate-900">Nessuna richiesta da lavorare al momento</p>
                    <p className="text-slate-500 mt-0.5">
                      Tutte le richieste di reintegro risultano già lavorate o chiuse. Non è necessario inviare alcun sollecito.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex items-center space-x-3">
                    <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 font-bold text-sm">
                      {toValue.length}
                    </div>
                    <div>
                      <div className="font-bold text-blue-950 flex items-center space-x-1">
                        <FileText className="w-3.5 h-3.5 text-blue-600" />
                        <span>Da valorizzare (Costo + IVA)</span>
                      </div>
                      <p className="text-[11px] text-blue-800">
                        In attesa istruttoria Ufficio Acquisti
                      </p>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center space-x-3">
                    <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 font-bold text-sm">
                      {toOrder.length}
                    </div>
                    <div>
                      <div className="font-bold text-emerald-950 flex items-center space-x-1">
                        <ShoppingCart className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Approvate DSGA (Da ordinare)</span>
                      </div>
                      <p className="text-[11px] text-emerald-800">
                        Pronte per emissione Buono d&apos;Ordine CIG
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Error Banner */}
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start space-x-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span className="font-medium">{errorMsg}</span>
                </div>
              )}

              {allPending.length > 0 && (
                <>
                  {/* Recipient Checklist */}
                  <div className="space-y-2">
                    <label className="font-bold text-slate-800 flex items-center space-x-1.5">
                      <Users className="w-4 h-4 text-indigo-600" />
                      <span>Destinatari Ufficio Acquisti ({selectedEmails.length} selezionati)</span>
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {defaultRecipients.map((r) => {
                        const checked = selectedEmails.includes(r.email);
                        return (
                          <label
                            key={r.email}
                            className={`p-2.5 rounded-xl border flex items-center space-x-2.5 cursor-pointer transition-colors ${
                              checked
                                ? 'bg-indigo-50/80 border-indigo-300 text-indigo-950'
                                : 'bg-slate-50 border-slate-200 text-slate-600'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleRecipient(r.email)}
                              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <div className="min-w-0">
                              <div className="font-bold truncate">{r.label}</div>
                              <div className="font-mono text-[10px] text-slate-500 truncate">{r.email}</div>
                            </div>
                          </label>
                        );
                      })}
                      {extraEmails.map((em) => {
                        const checked = selectedEmails.includes(em);
                        return (
                          <label
                            key={em}
                            className={`p-2.5 rounded-xl border flex items-center space-x-2.5 cursor-pointer transition-colors ${
                              checked
                                ? 'bg-indigo-50/80 border-indigo-300 text-indigo-950'
                                : 'bg-slate-50 border-slate-200 text-slate-600'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleRecipient(em)}
                              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <div className="min-w-0">
                              <div className="font-bold truncate">Destinatario Aggiunto</div>
                              <div className="font-mono text-[10px] text-slate-500 truncate">{em}</div>
                            </div>
                          </label>
                        );
                      })}
                    </div>

                    {/* Add extra recipient */}
                    <div className="flex items-center space-x-2 pt-1">
                      <input
                        type="email"
                        value={newRecipientInput}
                        onChange={(e) => setNewRecipientInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomRecipient();
                          }
                        }}
                        placeholder="Aggiungi eventuale altro indirizzo email (es. nome@isisleopoldo2dilorena.edu.it)"
                        className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomRecipient}
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg border border-slate-300 flex items-center space-x-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Aggiungi</span>
                      </button>
                    </div>
                  </div>

                  {/* Subject and Additional Note */}
                  <div className="space-y-3">
                    <div>
                      <label className="block font-bold text-slate-800 mb-1">Oggetto Email</label>
                      <input
                        type="text"
                        value={subjectInput}
                        onChange={(e) => setSubjectInput(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500 font-medium"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-800 mb-1">
                        Nota aggiuntiva (facoltativa)
                      </label>
                      <textarea
                        rows={2}
                        value={customNote}
                        onChange={(e) => setCustomNote(e.target.value)}
                        placeholder="Es. Si prega di dare priorità ai prodotti di igiene e sicurezza per i plessi Cittadella e Via Meda."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  {/* Requests Table Preview */}
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                      <span className="font-bold text-slate-800">
                        Elenco richieste incluse nell&apos;email ({allPending.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowHtmlPreview(!showHtmlPreview)}
                        className="text-indigo-700 hover:text-indigo-900 font-semibold flex items-center space-x-1 cursor-pointer"
                      >
                        {showHtmlPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{showHtmlPreview ? 'Mostra tabella sintetica' : 'Anteprima email HTML'}</span>
                      </button>
                    </div>

                    {showHtmlPreview ? (
                      <div
                        className="p-4 max-h-60 overflow-y-auto bg-white"
                        dangerouslySetInnerHTML={{ __html: emailDraft.htmlBody }}
                      />
                    ) : (
                      <div className="max-h-52 overflow-y-auto">
                        <table className="w-full text-left border-collapse text-[11px]">
                          <thead className="bg-slate-100 text-slate-600 sticky top-0">
                            <tr>
                              <th className="px-3 py-2 font-bold">Codice</th>
                              <th className="px-3 py-2 font-bold">Articolo</th>
                              <th className="px-3 py-2 font-bold">Q.tà</th>
                              <th className="px-3 py-2 font-bold">Plesso</th>
                              <th className="px-3 py-2 font-bold">Stato</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {toValue.map((r) => (
                              <tr key={r.id} className="hover:bg-blue-50/40">
                                <td className="px-3 py-2 font-mono font-bold text-blue-800 whitespace-nowrap">
                                  {r.requestCode}
                                </td>
                                <td className="px-3 py-2 font-medium text-slate-900">{r.itemName}</td>
                                <td className="px-3 py-2 font-bold whitespace-nowrap">
                                  {r.requestedQty} {r.unit}
                                </td>
                                <td className="px-3 py-2 text-slate-600">{r.targetBuilding}</td>
                                <td className="px-3 py-2">
                                  <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold">
                                    Da valorizzare
                                  </span>
                                </td>
                              </tr>
                            ))}
                            {toOrder.map((r) => (
                              <tr key={r.id} className="hover:bg-emerald-50/40">
                                <td className="px-3 py-2 font-mono font-bold text-emerald-800 whitespace-nowrap">
                                  {r.requestCode}
                                </td>
                                <td className="px-3 py-2 font-medium text-slate-900">{r.itemName}</td>
                                <td className="px-3 py-2 font-bold whitespace-nowrap">
                                  {r.requestedQty} {r.unit}
                                </td>
                                <td className="px-3 py-2 text-slate-600">{r.targetBuilding}</td>
                                <td className="px-3 py-2">
                                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                                    Da ordinare
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Google Gmail Authorization Card */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    {gmailConnected ? (
                      <>
                        <div className="flex items-center space-x-2.5 text-emerald-900">
                          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                          <div>
                            <div className="font-bold">Account Gmail autorizzato all&apos;invio</div>
                            <div className="text-[11px] text-emerald-700 font-mono">
                              Mittente: {gmailSenderEmail || currentUser?.email || 'Account Google connesso'}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            clearGmailAuthCache();
                            setGmailConnected(false);
                            setGmailSenderEmail(null);
                          }}
                          className="px-3 py-1.5 text-[11px] font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg cursor-pointer self-start sm:self-auto"
                        >
                          Cambia account Google
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="text-slate-700">
                          <div className="font-bold text-slate-900">
                            Autorizzazione account Gmail richiesta
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Accedi con il tuo account Google per inviare l&apos;email direttamente dalla tua casella Gmail.
                          </p>
                        </div>
                        <button
                          type="button"
                          id="btn-authorize-gmail-send"
                          onClick={handleAuthorizeGoogle}
                          disabled={isAuthorizing}
                          className="inline-flex items-center justify-center space-x-2.5 px-4 py-2 bg-white hover:bg-slate-50 text-[#1f1f1f] border border-[#747775] rounded-full font-medium text-xs shadow-xs transition-colors cursor-pointer shrink-0 disabled:opacity-60"
                        >
                          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                            <path
                              fill="#4285F4"
                              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                            />
                            <path
                              fill="#34A853"
                              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                            />
                            <path
                              fill="#FBBC05"
                              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                            />
                            <path
                              fill="#EA4335"
                              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                            />
                          </svg>
                          <span>
                            {isAuthorizing ? 'Autorizzazione in corso...' : 'Accedi con Google (Gmail)'}
                          </span>
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs cursor-pointer"
          >
            {sentResult ? 'Chiudi' : 'Annulla'}
          </button>

          {!sentResult && allPending.length > 0 && (
            <button
              type="button"
              id="btn-confirm-send-acquisti-gmail"
              onClick={handleConfirmAndSend}
              disabled={!gmailConnected || isSending || selectedEmails.length === 0}
              className="px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-bold text-xs flex items-center space-x-2 shadow-sm transition-colors cursor-pointer"
            >
              {isSending ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Invio Gmail in corso...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>
                    Conferma e Invia Email Gmail ({selectedEmails.length}{' '}
                    {selectedEmails.length === 1 ? 'destinatario' : 'destinatari'})
                  </span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
