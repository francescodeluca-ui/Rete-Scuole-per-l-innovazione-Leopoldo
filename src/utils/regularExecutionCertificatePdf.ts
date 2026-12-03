import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PurchaseOrder, SchoolLetterheadConfig } from '../types';
import { formatIsoToItalian, normalizeIsoDate } from './inventoryPdfExport';
import { calculateOrderIvaBreakdown } from './ivaBreakdown';

export interface RegularExecutionCertParams {
  order: PurchaseOrder;
  letterheadConfig?: SchoolLetterheadConfig | null;
  schoolYear?: string;
  verifierName?: string;
  rupName?: string;
}

/**
 * Genera e scarica il PDF ufficiale del "Certificato di Regolare Esecuzione e Verifica di Conformità"
 * (Art. 116 D.Lgs. 36/2023 • Art. 17 D.I. 129/2018) dopo la verifica di corrispondenza
 * tra Ordine d'Acquisto, Documento di Trasporto (DDT) e Beni Arrivati, con firma in calce del RUP.
 */
export function generateRegularExecutionCertificatePdf(params: RegularExecutionCertParams): { fileName: string } {
  const {
    order,
    letterheadConfig,
    schoolYear = '2026/27',
    verifierName,
    rupName = 'Prof. Claudio Simoni'
  } = params;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const schoolName = letterheadConfig?.schoolName || 'I.S.I.S. "LEOPOLDO II DI LORENA" - GROSSETO';
  const schoolAddress =
    letterheadConfig?.schoolAddress ||
    "Via de' Barberi SNC — 58100 Grosseto (GR) • Cod. Mecc. GRIS00600C • C.F./P.IVA 00224160531 • CUU: UFT7MY";

  // 1. Intestazione Istituzionale
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 58, 138);
  doc.text("MINISTERO DELL'ISTRUZIONE E DEL MERITO", pageWidth / 2, 13, { align: 'center' });

  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(schoolName.toUpperCase(), pageWidth / 2, 19, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(schoolAddress, pageWidth / 2, 24, { align: 'center' });

  doc.setDrawColor(30, 58, 138);
  doc.setLineWidth(0.5);
  doc.line(14, 27, pageWidth - 14, 27);

  // 2. Titolo Certificato
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(14, 31, pageWidth - 28, 16, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('CERTIFICATO DI REGOLARE ESECUZIONE E VERIFICA DI CONFORMITÀ', pageWidth / 2, 37.5, {
    align: 'center'
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `Art. 116 D.Lgs. 36/2023 • Art. 17 D.I. 129/2018 • Tracciabilità L. 136/2010 • A.S. ${schoolYear}`,
    pageWidth / 2,
    43.5,
    { align: 'center' }
  );

  // Date & formatting helpers
  const orderDateIso = normalizeIsoDate(order.orderDate);
  const orderDateLabel = orderDateIso ? formatIsoToItalian(orderDateIso) : order.orderDate || '-';
  const ddtDateIso = normalizeIsoDate(order.ddtDate || order.actualDeliveryDate || order.checkedDate);
  const ddtDateLabel = ddtDateIso
    ? formatIsoToItalian(ddtDateIso)
    : order.ddtDate || order.actualDeliveryDate || new Date().toLocaleDateString('it-IT');
  const certDateIso = normalizeIsoDate(order.regularExecutionCertDate || order.checkedDate);
  const certDateLabel = certDateIso ? formatIsoToItalian(certDateIso) : new Date().toLocaleDateString('it-IT');

  const cigValue = (order.cigCode || '').trim().toUpperCase() || 'NON INDICATO';
  const ddtValue = (order.ddtNumber || '').trim() || 'NON INDICATO';
  const breakdown = calculateOrderIvaBreakdown(
    order.items || [],
    order.ivaRate ?? 22,
    order.subtotal,
    order.totalAmount
  );

  const conditionLabel =
    order.packagingCondition === 'con_riserva'
      ? 'RICEVUTO CON RISERVA'
      : order.packagingCondition === 'danneggiati'
      ? 'IMBALLI DANNEGGIATI'
      : 'IMBALLI INTEGRI E CONFORMI';

  // 3. Tabella Dati Ordine, CIG & Documento di Trasporto (DDT)
  autoTable(doc, {
    startY: 51,
    theme: 'grid',
    head: [['ESTREMI ORDINE & TRACCIABILITÀ CIG', 'ESTREMI DOCUMENTO DI TRASPORTO (DDT) & CONSEGNA']],
    body: [
      [
        `Numero Ordine: ${order.orderNumber}\nData Emissione: ${orderDateLabel}\nCodice CIG (L. 136/2010): ${cigValue}\nCapitolo P.A.: ${order.financialChapter || 'A.1.1'}\nFornitore: ${order.supplierName}${order.supplierPiva ? `\nP.IVA / C.F.: ${order.supplierPiva}` : ''}`,
        `Numero Bolla / DDT: ${ddtValue}\nData DDT / Arrivo: ${ddtDateLabel}\nVettore / Corriere: ${order.carrier || 'Consegna diretta'}\nColli: ${order.packagesCount || 1}  •  Stato: ${conditionLabel}\nImponibile: € ${breakdown.subtotal.toFixed(2)}  •  Totale c/IVA: € ${breakdown.totalAmount.toFixed(2)}`
      ]
    ],
    styles: {
      font: 'helvetica',
      fontSize: 8.2,
      cellPadding: 3,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
      valign: 'top'
    },
    headStyles: {
      fillColor: [226, 232, 240],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 8
    },
    margin: { left: 14, right: 14 }
  });

  const afterMetaY = ((doc as any).lastAutoTable?.finalY || 92) + 5;

  // 4. Sezione Riscontro Analitico Ordine vs DDT vs Beni Arrivati
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('RISCONTRO ANALITICO DI CORRISPONDENZA (ORDINE / DDT / BENI ARRIVATI)', 14, afterMetaY);

  const itemsList = order.items || [];
  let allQuantitiesMatch = true;
  let checkedCount = 0;

  const itemRows = itemsList.map((it, idx) => {
    const orderedQty = Number(it.orderedQuantity ?? it.quantity) || 0;
    const arrivedQty = Number(it.receivedQty ?? it.quantity) || 0;
    const isChecked = it.checked !== false;
    if (isChecked) checkedCount += 1;

    let outcome = 'CONFORME';
    if (!isChecked) {
      outcome = 'NON CARICATO / ESCLUSO';
      allQuantitiesMatch = false;
    } else if (arrivedQty !== orderedQty) {
      const diff = arrivedQty - orderedQty;
      outcome = diff > 0 ? `ECCEDENZA (+${diff})` : `DIFF. QUANTITÀ (${diff})`;
      allQuantitiesMatch = false;
    }

    const destLabel = it.targetBuilding ? `\nDest.: ${it.targetBuilding}` : '';
    return [
      String(idx + 1),
      `${it.name}${destLabel}`,
      it.unit || 'pz',
      String(orderedQty),
      String(isChecked ? arrivedQty : 0),
      outcome
    ];
  });

  if (itemRows.length === 0) {
    itemRows.push(['-', 'NESSUN ARTICOLO IN ORDINE', '-', '0', '0', '-']);
  }

  autoTable(doc, {
    startY: afterMetaY + 3,
    head: [['N.', 'DESCRIZIONE BENE & DESTINAZIONE', 'U.M.', 'Q.TÀ ORDINATA', 'Q.TÀ ARRIVATA (DDT)', 'ESITO RISCONTRO']],
    body: itemRows,
    foot: [
      [
        '',
        `TOTALE ARTICOLI RISCONTRATI: ${checkedCount} SU ${itemsList.length}`,
        '',
        '',
        '',
        allQuantitiesMatch && itemsList.length > 0 ? 'CORRISPONDENZA INTEGRALE' : 'VERIFICA COMPLETATA CON NOTE'
      ]
    ],
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 2.4,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2
    },
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontStyle: 'bold'
    },
    footStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold'
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      1: { cellWidth: 74 },
      2: { halign: 'center', cellWidth: 16 },
      3: { halign: 'right', cellWidth: 24 },
      4: { halign: 'right', cellWidth: 26, fontStyle: 'bold' },
      5: { halign: 'center', cellWidth: 32, fontStyle: 'bold' }
    },
    margin: { left: 14, right: 14 }
  });

  let cursorY = ((doc as any).lastAutoTable?.finalY || 150) + 7;
  if (cursorY > pageHeight - 75) {
    doc.addPage();
    cursorY = 22;
  }

  // 5. Dichiarazione Formale di Regolare Esecuzione
  const operatorLabel = verifierName || order.checkedBy || 'Referente di Magazzino / Ufficio Acquisti';
  const notesText = (order.checkedNotes || '').trim();

  doc.setDrawColor(148, 163, 184);
  doc.setFillColor(248, 250, 252);
  const declHeight = notesText ? 36 : 28;
  doc.roundedRect(14, cursorY, pageWidth - 28, declHeight, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('ATTESTAZIONE DI REGOLARE ESECUZIONE DELLA FORNITURA', 18, cursorY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(30, 41, 59);
  const declaration = `Visto il Buono d'Ordine n. ${order.orderNumber} del ${orderDateLabel} (CIG: ${cigValue}) affidato a ${order.supplierName}; visto il Documento di Trasporto (DDT) n. ${ddtValue} del ${ddtDateLabel}; accertata la piena corrispondenza quantitativa e qualitativa tra quanto ordinato, quanto riportato nel DDT e i beni effettivamente pervenuti e presi in carico nel magazzino dell'Istituto (verifica eseguita da ${operatorLabel}), SI CERTIFICA la regolare esecuzione della fornitura ai sensi dell'art. 116 del D.Lgs. 36/2023 e dell'art. 17 del D.I. 129/2018 ai fini della liquidazione della spesa.`;
  const wrappedDecl = doc.splitTextToSize(declaration, pageWidth - 36);
  doc.text(wrappedDecl, 18, cursorY + 11.5);

  if (notesText) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.8);
    doc.setTextColor(71, 85, 105);
    const wrappedNotes = doc.splitTextToSize(`Note riscontro DDT: ${notesText}`, pageWidth - 36);
    doc.text(wrappedNotes.slice(0, 2), 18, cursorY + 28.5);
  }

  cursorY += declHeight + 12;
  if (cursorY > pageHeight - 40) {
    doc.addPage();
    cursorY = 28;
  }

  // 6. Data e FIRMA IN CALCE DEL RUP
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(`Grosseto, ${certDateLabel}`, 14, cursorY);

  const signY = cursorY + 10;

  // Blocco in calce: IL RUP — DIRIGENTE SCOLASTICO
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('IL RESPONSABILE UNICO DEL PROGETTO (RUP)', pageWidth - 55, signY, { align: 'center' });
  doc.text('IL DIRIGENTE SCOLASTICO', pageWidth - 55, signY + 4.5, { align: 'center' });
  doc.setFontSize(9.5);
  doc.setTextColor(30, 58, 138);
  doc.text(rupName, pageWidth - 55, signY + 9.5, { align: 'center' });
  doc.setDrawColor(30, 41, 59);
  doc.line(pageWidth - 90, signY + 19, pageWidth - 20, signY + 19);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text('(Firma autografa o digitale ai sensi del D.Lgs. 82/2005)', pageWidth - 55, signY + 23, { align: 'center' });

  const safeOrderNum = (order.orderNumber || 'ORDINE').replace(/[^A-Za-z0-9_-]+/g, '_');
  const safeDdt = (ddtValue || 'DDT').replace(/[^A-Za-z0-9_-]+/g, '_');
  const fileName = `CERTIFICATO_REGOLARE_ESECUZIONE_${safeOrderNum}_DDT_${safeDdt}.pdf`;
  doc.save(fileName);

  return { fileName };
}
