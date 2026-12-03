import { PurchaseOrder, SchoolLetterheadConfig } from '../types';

/**
 * Genera e avvia il download del Buono d'Ordine Ufficiale della Scuola
 * in formato Microsoft Word / Rich HTML (.doc) compatibile con Word, LibreOffice e stampanti.
 */
export function downloadPurchaseOrderDocument(
  order: PurchaseOrder, 
  schoolYear: string = '2026/27',
  schoolName: string = 'I.S.I.S. "Leopoldo II di Lorena"',
  letterhead?: SchoolLetterheadConfig | null
): void {
  const formattedDate = new Date(order.orderDate).toLocaleDateString('it-IT', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  const ivaAmount = order.totalAmount - order.subtotal;
  const effectiveSchoolName = 'I.S.I.S. "Leopoldo II di Lorena"';
  const effectiveAddress = "Via de' Barberi — 58100 Grosseto • Tel. 0564/484821 | Via Meda–Giolitti — 58100 Grosseto • Tel. 0564/484881";
  const effectiveCF = "00224160531";
  const effectiveCM = "GRIS00600C";
  const effectiveOfficeCode = "UFT7MY";
  const effectiveEmail = "gris00600c@istruzione.it";
  const effectivePEC = "gris00600c@pec.istruzione.it";
  const effectiveWebsite = "https://isisleopoldo2dilorena.edu.it/";

  const htmlContent = `<!DOCTYPE html>
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
  <meta charset="utf-8">
  <title>Buono d'Ordine ${order.orderNumber}</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      margin: 40px;
      color: #0f172a;
      line-height: 1.5;
    }
    .header {
      text-align: center;
      border-bottom: 2px solid #1e3a8a;
      padding-bottom: 12px;
      margin-bottom: 20px;
    }
    .ministry-title {
      font-size: 10pt;
      font-weight: bold;
      color: #334155;
      text-transform: uppercase;
      margin: 0;
      letter-spacing: 0.5px;
    }
    .school-kind {
      font-size: 10pt;
      color: #1e293b;
      margin: 2px 0;
    }
    .school-title {
      font-size: 16pt;
      font-weight: bold;
      color: #1e3a8a;
      font-family: Georgia, serif;
      margin: 2px 0 6px 0;
    }
    .school-subtitle {
      font-size: 9pt;
      color: #475569;
      line-height: 1.4;
    }
    .order-banner {
      background-color: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 12px 16px;
      margin-bottom: 20px;
    }
    .order-title {
      font-size: 14pt;
      font-weight: bold;
      color: #0f172a;
      margin: 0 0 6px 0;
    }
    .meta-grid {
      display: table;
      width: 100%;
      margin-top: 8px;
    }
    .meta-col {
      display: table-cell;
      width: 50%;
      font-size: 9.5pt;
      vertical-align: top;
    }
    .meta-label {
      font-weight: bold;
      color: #334155;
    }
    .cig-badge {
      font-family: monospace;
      font-weight: bold;
      color: #1e40af;
      background: #dbeafe;
      padding: 2px 6px;
      border-radius: 4px;
    }
    table.items-table {
      width: 100%;
      border-collapse: collapse;
      margin: 20px 0;
      font-size: 10pt;
    }
    table.items-table th {
      background-color: #1e3a8a;
      color: #ffffff;
      padding: 8px 10px;
      text-align: left;
      font-size: 9pt;
      text-transform: uppercase;
    }
    table.items-table td {
      border: 1px solid #cbd5e1;
      padding: 8px 10px;
    }
    table.items-table tr:nth-child(even) {
      background-color: #f8fafc;
    }
    .totals-box {
      float: right;
      width: 320px;
      margin-top: 10px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      background: #f8fafc;
      padding: 10px 14px;
      font-size: 10pt;
    }
    .totals-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 4px;
    }
    .totals-total {
      font-size: 12pt;
      font-weight: bold;
      color: #1e3a8a;
      border-top: 1px solid #94a3b8;
      padding-top: 6px;
      margin-top: 6px;
    }
    .legal-notice {
      clear: both;
      margin-top: 30px;
      padding-top: 16px;
      border-top: 1px solid #cbd5e1;
      font-size: 8.5pt;
      color: #475569;
    }
    .signatures {
      margin-top: 40px;
      display: table;
      width: 100%;
    }
    .sig-col {
      display: table-cell;
      width: 50%;
      text-align: center;
      font-size: 9.5pt;
    }
    .sig-line {
      margin-top: 50px;
      border-top: 1px dotted #64748b;
      display: inline-block;
      width: 70%;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="ministry-title">MINISTERO DELL'ISTRUZIONE E DEL MERITO</div>
    <div class="school-kind">Istituto Statale di Istruzione Superiore</div>
    <div class="school-title">"Leopoldo II di Lorena"</div>
    <div class="school-subtitle">
      <strong>Cod. Mecc. ${effectiveCM}</strong> • <strong>P.IVA: ${effectiveCF}</strong> • <strong>Codice Univoco Ufficio: ${effectiveOfficeCode}</strong> — Grosseto (GR)<br>
      ${effectiveAddress}<br>
      PEO: ${effectiveEmail} — PEC: ${effectivePEC} — Sito: ${effectiveWebsite}
    </div>
  </div>

  <div class="order-banner">
    <div class="order-title">Buono d'Ordine</div>
    <div class="meta-grid">
      <div class="meta-col">
        <div><span class="meta-label">Numero Ordine:</span> <strong>${order.orderNumber}</strong></div>
        <div><span class="meta-label">Data Emissione:</span> ${formattedDate}</div>
        <div><span class="meta-label">Codice CIG (L. 136/2010):</span> <span class="cig-badge">${order.cigCode}</span></div>
        <div><span class="meta-label">Capitolo di Bilancio:</span> ${order.financialChapter || 'A01/01 Funzionamento Generale'}</div>
        <div><span class="meta-label">Consegna Prevista:</span> ${order.expectedDeliveryDate || 'Entro 10 gg lavorativi'}</div>
      </div>
      <div class="meta-col">
        <div><span class="meta-label">Fornitore Affidatario:</span> <strong>${order.supplierName}</strong></div>
        ${order.supplierPiva ? `<div><span class="meta-label">P.IVA / C.F. Fornitore:</span> ${order.supplierPiva}</div>` : ''}
        ${order.supplierAddress ? `<div><span class="meta-label">Indirizzo Fornitore:</span> ${order.supplierAddress}</div>` : ''}
        <div><span class="meta-label">Email / PEC Fornitore:</span> ${order.supplierEmail || 'N/D'}${order.supplierPhone ? ` • Tel. ${order.supplierPhone}` : ''}</div>
        <div><span class="meta-label">RUP (Resp. Unico Progetto):</span> <strong>Prof. Claudio Simoni</strong> (Dirigente Scolastico)</div>
        <div><span class="meta-label">Istruttoria Ordine:</span> ${order.createdBy ? order.createdBy.replace(/Luisa Moretti|Marco Rossi|Mario Rossi/gi, 'Ufficio Acquisti') : 'Assistente Amministrativo (Ufficio Acquisti)'}</div>
      </div>
    </div>
  </div>

  <table class="items-table">
    <thead>
      <tr>
        <th style="width: 45px;">N.</th>
        <th>Descrizione Articolo / Bene</th>
        <th style="width: 60px; text-align: center;">U.M.</th>
        <th style="width: 60px; text-align: right;">Q.tà</th>
        <th style="width: 90px; text-align: right;">Prezzo Unit.</th>
        <th style="width: 90px; text-align: right;">Totale Imponibile</th>
      </tr>
    </thead>
    <tbody>
      ${order.items.map((item, idx) => `
        <tr>
          <td style="text-align: center;">${idx + 1}</td>
          <td><strong>${item.name}</strong>${item.targetBuilding ? `<br><small style="color: #64748b;">Destinazione: ${item.targetBuilding}</small>` : ''}</td>
          <td style="text-align: center;">${item.unit || 'pz'}</td>
          <td style="text-align: right; font-weight: bold;">${item.quantity}</td>
          <td style="text-align: right;">€ ${item.unitPrice.toFixed(2)}</td>
          <td style="text-align: right; font-weight: bold;">€ ${item.total.toFixed(2)}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div style="width: 100%; overflow: hidden;">
    <div class="totals-box">
      <div class="totals-row">
        <span>Totale Imponibile Merce:</span>
        <strong>€ ${order.subtotal.toFixed(2)}</strong>
      </div>
      <div class="totals-row">
        <span>IVA di Legge (${order.ivaRate}%):</span>
        <strong>€ ${ivaAmount.toFixed(2)}</strong>
      </div>
      <div class="totals-row totals-total">
        <span>TOTALE ORDINE (IVA compresa):</span>
        <span>€ ${order.totalAmount.toFixed(2)}</span>
      </div>
    </div>
  </div>

  ${order.notes ? `
  <div style="margin-top: 15px; padding: 10px; background: #fffbeb; border: 1px solid #fef3c7; border-radius: 6px; font-size: 9pt; color: #92400e;">
    <strong>Note Speciali per il Fornitore e Consegna:</strong><br>
    ${order.notes}
  </div>` : ''}

  <div class="legal-notice">
    <strong>CLAUSOLA DI TRACCIABILITÀ DEI FLUSSI FINANZIARI (L. 136/2010) E FATTURAZIONE ELETTRONICA:</strong><br>
    L'appaltatore/fornitore si assume tutti gli obblighi di tracciabilità dei flussi finanziari di cui all'art. 3 della Legge 13 agosto 2010, n. 136 e successive modifiche. Le fatture elettroniche dovranno essere intestate a I.S.I.S. "Leopoldo II di Lorena" (P.IVA: ${effectiveCF}) e riportare obbligatoriamente il <strong>Codice Univoco Ufficio: ${effectiveOfficeCode}</strong> e il Codice CIG sopra indicato (meccanismo Split Payment). In mancanza del CIG, la scuola non potrà procedere alla liquidazione del pagamento.
    <br><br>
    <strong>NOTE DI CONSEGNA:</strong> La merce deve essere corredata di Documento di Trasporto (DDT) indicante il numero del presente buono d'ordine e il Codice CIG. Il personale incaricato del magazzino verificherà l'integrità dei colli e la rispondenza quantitativa.
  </div>

  <div class="signatures" style="margin-top: 35px; display: flex; justify-content: flex-end;">
    <div class="sig-col" style="width: 320px; text-align: center;">
      <span style="font-size: 8pt; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b;">Responsabile Unico del Progetto (RUP)</span><br>
      <strong style="font-size: 11pt;">Il Dirigente Scolastico</strong><br>
      <span style="font-size: 11pt; font-weight: bold; color: #1e1b4b;">Prof. Claudio Simoni</span>
      <div class="sig-line" style="border-top: 1px solid #1e293b; margin: 38px auto 8px auto; width: 220px;"></div>
      <small style="color: #64748b; font-size: 8pt;">(Firma digitale o autografa)</small>
    </div>
  </div>

  <div style="margin-top: 24px; padding: 10px 14px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; font-size: 9pt; color: #1e293b;">
    <strong style="color: #1e3a8a;">DATI OBBLIGATORI PER EMISSIONE FATTURA ELETTRONICA (SPLIT PAYMENT):</strong><br>
    Codice CIG: <strong style="font-family: monospace; color: #1d4ed8;">${order.cigCode}</strong> &nbsp;•&nbsp;
    Codice Univoco Ufficio (CUU): <strong style="font-family: monospace; color: #1d4ed8;">${effectiveOfficeCode}</strong> &nbsp;•&nbsp;
    P.IVA / C.F. Istituto: <strong style="font-family: monospace;">${effectiveCF}</strong>
  </div>
</body>
</html>`;

  const blob = new Blob([htmlContent], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const sanitizedNum = order.orderNumber.replace(/[\/\\]/g, '-');
  const sanitizedSupplier = order.supplierName.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 20);
  a.download = `Buono_Ordine_${sanitizedNum}_${sanitizedSupplier}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
