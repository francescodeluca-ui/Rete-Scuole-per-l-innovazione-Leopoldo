import { GoogleAuthProvider, signInWithPopup, onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import { ReintegrationRequest } from '../types';
import { resolveWorkflowState } from '../utils/workflowSecurity';

export const GMAIL_SEND_SCOPE = 'https://www.googleapis.com/auth/gmail.send';

// In-memory ONLY OAuth token cache (never persisted to localStorage/sessionStorage)
let cachedGmailAccessToken: string | null = null;
let cachedGmailTokenExpiresAt = 0;
let cachedGmailSenderEmail: string | null = null;

onAuthStateChanged(auth, (user) => {
  if (!user) {
    cachedGmailAccessToken = null;
    cachedGmailTokenExpiresAt = 0;
    cachedGmailSenderEmail = null;
  }
});

export function getGmailAuthStatus(): { connected: boolean; senderEmail: string | null } {
  if (!cachedGmailAccessToken || Date.now() >= cachedGmailTokenExpiresAt) {
    cachedGmailAccessToken = null;
    cachedGmailTokenExpiresAt = 0;
    return { connected: false, senderEmail: null };
  }
  return { connected: true, senderEmail: cachedGmailSenderEmail };
}

export function clearGmailAuthCache(): void {
  cachedGmailAccessToken = null;
  cachedGmailTokenExpiresAt = 0;
  cachedGmailSenderEmail = null;
}

export async function authorizeGmailSending(loginHint?: string): Promise<{
  accessToken: string;
  senderEmail: string | null;
}> {
  const provider = new GoogleAuthProvider();
  provider.addScope(GMAIL_SEND_SCOPE);
  const customParams: Record<string, string> = {
    prompt: 'consent select_account',
  };
  if (loginHint && loginHint.includes('@')) {
    customParams.login_hint = loginHint.trim();
  }
  provider.setCustomParameters(customParams);

  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const accessToken = credential?.accessToken || null;

  if (!accessToken) {
    throw new Error(
      'Autorizzazione Google completata ma token Gmail non rilasciato. Riprova concedendo il permesso di invio email.'
    );
  }

  cachedGmailAccessToken = accessToken;
  cachedGmailTokenExpiresAt = Date.now() + 50 * 60 * 1000;
  cachedGmailSenderEmail = result.user?.email || loginHint || null;

  return {
    accessToken,
    senderEmail: cachedGmailSenderEmail,
  };
}

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function utf8ToBase64Url(str: string): string {
  return utf8ToBase64(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function encodeMimeHeaderWord(text: string): string {
  return `=?UTF-8?B?${utf8ToBase64(text)}?=`;
}

function escapeHtml(text: string): string {
  return (text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function getAcquistiPendingRequests(requests: ReintegrationRequest[]): {
  toValue: ReintegrationRequest[];
  toOrder: ReintegrationRequest[];
  all: ReintegrationRequest[];
} {
  const toValue = requests.filter(
    (r) => r.status === 'in_attesa_amministrativo' || resolveWorkflowState(r) === 'INVIATA_DA_MAGAZZINO'
  );
  const toOrder = requests.filter(
    (r) => r.status === 'approvata' || resolveWorkflowState(r) === 'APPROVATA_DSGA'
  );
  const seen = new Set<string>();
  const all: ReintegrationRequest[] = [];
  for (const r of [...toValue, ...toOrder]) {
    if (!seen.has(r.id)) {
      seen.add(r.id);
      all.push(r);
    }
  }
  return { toValue, toOrder, all };
}

export function buildAcquistiWorkSummaryEmail(params: {
  toValue: ReintegrationRequest[];
  toOrder: ReintegrationRequest[];
  senderName: string;
  senderRoleTitle?: string;
  customNote?: string;
  appUrl?: string;
}): { subject: string; htmlBody: string; previewText: string } {
  const { toValue, toOrder, senderName, senderRoleTitle, customNote, appUrl } = params;
  const totalCount = toValue.length + toOrder.length;
  const effectiveAppUrl =
    appUrl ||
    (typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://ais-pre-utevzibhu5bcqt2cq3rhu5-546815176910.europe-west3.run.app');

  const todayStr = new Date().toLocaleDateString('it-IT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const subject = `[Magazzino I.S.I.S. Leopoldo II di Lorena] ${totalCount} ${
    totalCount === 1 ? 'richiesta da lavorare' : 'richieste da lavorare'
  } per Ufficio Acquisti (${todayStr})`;

  const previewText = `${toValue.length} richieste da valorizzare (Costo + IVA) e ${toOrder.length} approvate dal DSGA pronte per Buono d'Ordine CIG.`;

  const renderRows = (list: ReintegrationRequest[], badgeText: string, badgeColor: string) =>
    list
      .map(
        (r, idx) => `
      <tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'}; border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 8px 10px; font-family: monospace; font-weight: bold; color: #1e3a8a; white-space: nowrap;">${escapeHtml(r.requestCode)}</td>
        <td style="padding: 8px 10px; font-weight: 600; color: #0f172a;">
          ${escapeHtml(r.itemName)}
          ${
            r.quoteRequested
              ? `<div style="font-size: 11px; color: #6d28d9; margin-top: 2px;">Preventivo richiesto${r.quoteRequestedSupplier ? ` (${escapeHtml(r.quoteRequestedSupplier)})` : ''}</div>`
              : ''
          }
        </td>
        <td style="padding: 8px 10px; text-align: center; font-weight: bold; white-space: nowrap;">${r.requestedQty} ${escapeHtml(r.unit)}</td>
        <td style="padding: 8px 10px; color: #334155;">${escapeHtml(r.targetBuilding)}</td>
        <td style="padding: 8px 10px; color: #475569;">${escapeHtml(r.requestedBy)}</td>
        <td style="padding: 8px 10px;">
          <span style="display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: bold; background-color: ${badgeColor}; color: #ffffff;">
            ${badgeText}
          </span>
        </td>
      </tr>`
      )
      .join('');

  const sectionToValue =
    toValue.length > 0
      ? `
      <h3 style="margin: 22px 0 10px 0; font-size: 15px; color: #1e3a8a; border-left: 4px solid #2563eb; padding-left: 10px;">
        1. Richieste in attesa di valorizzazione economica (Costo + IVA): ${toValue.length}
      </h3>
      <table style="width: 100%; border-collapse: collapse; font-size: 12.5px; border: 1px solid #cbd5e1;">
        <thead>
          <tr style="background-color: #eff6ff; color: #1e3a8a; text-align: left; border-bottom: 2px solid #bfdbfe;">
            <th style="padding: 8px 10px;">Codice</th>
            <th style="padding: 8px 10px;">Articolo Richiesto</th>
            <th style="padding: 8px 10px; text-align: center;">Q.tà</th>
            <th style="padding: 8px 10px;">Plesso / Destinazione</th>
            <th style="padding: 8px 10px;">Richiedente</th>
            <th style="padding: 8px 10px;">Azione</th>
          </tr>
        </thead>
        <tbody>
          ${renderRows(toValue, 'Da Valorizzare', '#2563eb')}
        </tbody>
      </table>`
      : '';

  const sectionToOrder =
    toOrder.length > 0
      ? `
      <h3 style="margin: 22px 0 10px 0; font-size: 15px; color: #065f46; border-left: 4px solid #059669; padding-left: 10px;">
        2. Richieste già approvate dal DSGA — Pronte per emissione Ordine CIG: ${toOrder.length}
      </h3>
      <table style="width: 100%; border-collapse: collapse; font-size: 12.5px; border: 1px solid #cbd5e1;">
        <thead>
          <tr style="background-color: #ecfdf5; color: #065f46; text-align: left; border-bottom: 2px solid #a7f3d0;">
            <th style="padding: 8px 10px;">Codice</th>
            <th style="padding: 8px 10px;">Articolo Richiesto</th>
            <th style="padding: 8px 10px; text-align: center;">Q.tà</th>
            <th style="padding: 8px 10px;">Plesso / Destinazione</th>
            <th style="padding: 8px 10px;">Richiedente</th>
            <th style="padding: 8px 10px;">Azione</th>
          </tr>
        </thead>
        <tbody>
          ${renderRows(toOrder, 'Emetti Ordine', '#059669')}
        </tbody>
      </table>`
      : '';

  const noteBlock =
    customNote && customNote.trim()
      ? `
      <div style="margin: 16px 0; padding: 12px 14px; background-color: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #d97706; border-radius: 6px; font-size: 13px; color: #78350f;">
        <strong>Nota di trasmissione:</strong><br/>
        ${escapeHtml(customNote).replace(/\n/g, '<br/>')}
      </div>`
      : '';

  const htmlBody = `
  <div style="font-family: Arial, Helvetica, sans-serif; color: #1e293b; max-width: 760px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; background-color: #ffffff;">
    <div style="background: linear-gradient(135deg, #1e1b4b, #1d4ed8); color: #ffffff; padding: 20px 24px;">
      <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; opacity: 0.85;">
        I.S.I.S. "Leopoldo II di Lorena" — Grosseto • Gestione Magazzino & Acquisti
      </div>
      <h2 style="margin: 6px 0 0 0; font-size: 19px;">
        Richieste di Magazzino da lavorare (Ufficio Acquisti)
      </h2>
    </div>

    <div style="padding: 22px 24px; line-height: 1.55; font-size: 13.5px;">
      <p style="margin-top: 0;">Gentile <strong>Ufficio Acquisti</strong>,</p>
      <p>
        si segnala che sul portale <strong>Il Magazzino Facile</strong> sono attualmente presenti
        <strong>${totalCount} ${totalCount === 1 ? 'richiesta pendente' : 'richieste pendenti'}</strong>
        da lavorare (${toValue.length} da valorizzare con Costo + IVA e ${toOrder.length} già approvate dal DSGA per l'emissione del Buono d'Ordine CIG).
      </p>

      ${noteBlock}
      ${sectionToValue}
      ${sectionToOrder}

      <div style="margin-top: 24px; padding: 14px 16px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
        <p style="margin: 0 0 10px 0; font-size: 13px; color: #334155;">
          Accedi direttamente al gestionale con il tuo account istituzionale per valorizzare le richieste o emettere i buoni d'ordine:
        </p>
        <a href="${escapeHtml(effectiveAppUrl)}" style="display: inline-block; padding: 10px 18px; background-color: #1d4ed8; color: #ffffff; text-decoration: none; font-weight: bold; font-size: 13px; border-radius: 6px;">
          Apri Portale Magazzino & Acquisti
        </a>
      </div>

      <p style="margin-top: 20px; font-size: 12.5px; color: #475569;">
        Cordiali saluti,<br/>
        <strong>${escapeHtml(senderName)}</strong>${senderRoleTitle ? ` — ${escapeHtml(senderRoleTitle)}` : ''}
      </p>
    </div>

    <div style="background-color: #f1f5f9; padding: 12px 24px; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0;">
      I.S.I.S. "Leopoldo II di Lorena" • Via de' Barberi SNC, 58100 Grosseto • P.IVA 00224160531 • Codice Univoco Ufficio: UFT7MY
    </div>
  </div>`;

  return { subject, htmlBody, previewText };
}

export async function sendGmailMessage(params: {
  to: string[];
  subject: string;
  htmlBody: string;
}): Promise<{ id: string; threadId?: string; senderEmail: string | null }> {
  const { to, subject, htmlBody } = params;
  const cleanRecipients = to.map((e) => e.trim()).filter(Boolean);

  if (cleanRecipients.length === 0) {
    throw new Error('Seleziona almeno un indirizzo email destinatario.');
  }

  if (!cachedGmailAccessToken || Date.now() >= cachedGmailTokenExpiresAt) {
    throw new Error('AUTH_REQUIRED');
  }

  const htmlBase64 = utf8ToBase64(htmlBody);
  const mimeLines = [
    `To: ${cleanRecipients.join(', ')}`,
    `Subject: ${encodeMimeHeaderWord(subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    htmlBase64,
  ];
  const rawMime = mimeLines.join('\r\n');
  const rawEncoded = utf8ToBase64Url(rawMime);

  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cachedGmailAccessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw: rawEncoded }),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    if (response.status === 401 || response.status === 403) {
      clearGmailAuthCache();
      throw new Error(
        'Sessione Gmail scaduta o permessi di invio mancanti. Autorizza nuovamente il tuo account Google.'
      );
    }
    throw new Error(`Invio Gmail non riuscito (${response.status}): ${errBody || response.statusText}`);
  }

  const data = await response.json();
  return {
    id: data.id || `gmail-${Date.now()}`,
    threadId: data.threadId,
    senderEmail: cachedGmailSenderEmail,
  };
}
