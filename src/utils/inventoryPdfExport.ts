import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { InventoryItem, StockMovement, SchoolLetterheadConfig } from '../types';
import { classifyWarehouse, CanonicalWarehouseId, WAREHOUSES } from './warehouseClassifier';

export interface InventoryIntervalRow {
  item: InventoryItem;
  warehouseId: CanonicalWarehouseId;
  warehouseName: string;
  openingQty: number;
  inflowsQty: number;
  outflowsQty: number;
  closingQty: number;
  unitCost: number;
  closingValue: number;
}

export interface InventoryIntervalSummary {
  rows: InventoryIntervalRow[];
  totalItems: number;
  totalOpeningQty: number;
  totalInflowsQty: number;
  totalOutflowsQty: number;
  totalClosingQty: number;
  totalClosingValue: number;
  movementsInRangeCount: number;
}

/**
 * Normalizza date in formato ISO 'YYYY-MM-DD' da stringhe YYYY-MM-DD, ISO timestamp o DD/MM/YYYY.
 */
export function normalizeIsoDate(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  const itMatch = trimmed.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
  if (itMatch) {
    const dd = itMatch[1].padStart(2, '0');
    const mm = itMatch[2].padStart(2, '0');
    return `${itMatch[3]}-${mm}-${dd}`;
  }

  return null;
}

export function formatIsoToItalian(isoDate: string): string {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return isoDate;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

/**
 * Ricostruisce le giacenze dell'intervallo [fromDate, toDate] a partire dallo stock attuale e dai movimenti registrati.
 */
export function computeInventoryIntervalSummary(
  items: InventoryItem[],
  movements: StockMovement[],
  fromDate: string,
  toDate: string,
  warehouseFilter: 'all' | CanonicalWarehouseId
): InventoryIntervalSummary {
  const startIso = fromDate <= toDate ? fromDate : toDate;
  const endIso = fromDate <= toDate ? toDate : fromDate;

  const targetItems = items
    .map((item) => {
      const whId = classifyWarehouse(item.building || item.location, item.name, item.category, item.warehouse);
      return { item, whId };
    })
    .filter(({ whId }) => warehouseFilter === 'all' || whId === warehouseFilter)
    .sort((a, b) => {
      const codeA = a.item.orderNumber || a.item.code || '';
      const codeB = b.item.orderNumber || b.item.code || '';
      const matchA = codeA.match(/ORD[- /]?0*(\d+)[/|-]?(\d*)/i);
      const matchB = codeB.match(/ORD[- /]?0*(\d+)[/|-]?(\d*)/i);
      if (matchA && matchB) {
        const yrA = matchA[2] ? parseInt(matchA[2], 10) : 26;
        const yrB = matchB[2] ? parseInt(matchB[2], 10) : 26;
        if (yrA !== yrB) return yrA - yrB;
        return parseInt(matchA[1], 10) - parseInt(matchB[1], 10);
      }
      return a.item.name.localeCompare(b.item.name);
    });

  let movementsInRangeCount = 0;

  const rows: InventoryIntervalRow[] = targetItems.map(({ item, whId }) => {
    const itemMovements = movements.filter((m) => {
      if (m.itemId && item.id && m.itemId === item.id) return true;
      if (m.itemCode && item.code && m.itemCode.trim().toLowerCase() === item.code.trim().toLowerCase()) return true;
      return false;
    });

    let stockAtEnd = item.quantity;
    let inflowsQty = 0;
    let outflowsQty = 0;

    itemMovements.forEach((m) => {
      const movIso = normalizeIsoDate(m.deliveryDate || m.date) || normalizeIsoDate(m.date);
      if (!movIso) return;
      const qty = Number(m.quantity) || 0;

      if (movIso > endIso) {
        // Annulla i movimenti successivi alla data finale per ricostruire la giacenza alla data di fine intervallo
        if (m.type === 'carico') {
          stockAtEnd -= qty;
        } else if (m.type === 'scarico') {
          stockAtEnd += qty;
        }
      } else if (movIso >= startIso && movIso <= endIso) {
        movementsInRangeCount += 1;
        if (m.type === 'carico') {
          inflowsQty += qty;
        } else if (m.type === 'scarico') {
          outflowsQty += qty;
        }
      }
    });

    const closingQty = Math.max(0, Math.round(stockAtEnd * 100) / 100);
    const openingQty = Math.max(0, Math.round((closingQty - inflowsQty + outflowsQty) * 100) / 100);
    const unitCost = Number(item.unitCostEstimate) || 0;
    const closingValue = Number((closingQty * unitCost).toFixed(2));

    return {
      item,
      warehouseId: whId,
      warehouseName: WAREHOUSES[whId]?.name || 'Magazzino Cittadella',
      openingQty,
      inflowsQty,
      outflowsQty,
      closingQty,
      unitCost,
      closingValue
    };
  });

  const totals = rows.reduce(
    (acc, r) => {
      acc.totalOpeningQty += r.openingQty;
      acc.totalInflowsQty += r.inflowsQty;
      acc.totalOutflowsQty += r.outflowsQty;
      acc.totalClosingQty += r.closingQty;
      acc.totalClosingValue += r.closingValue;
      return acc;
    },
    {
      totalOpeningQty: 0,
      totalInflowsQty: 0,
      totalOutflowsQty: 0,
      totalClosingQty: 0,
      totalClosingValue: 0
    }
  );

  return {
    rows,
    totalItems: rows.length,
    totalOpeningQty: Math.round(totals.totalOpeningQty * 100) / 100,
    totalInflowsQty: Math.round(totals.totalInflowsQty * 100) / 100,
    totalOutflowsQty: Math.round(totals.totalOutflowsQty * 100) / 100,
    totalClosingQty: Math.round(totals.totalClosingQty * 100) / 100,
    totalClosingValue: Number(totals.totalClosingValue.toFixed(2)),
    movementsInRangeCount
  };
}

export function generateInventoryIntervalPdf(params: {
  items: InventoryItem[];
  movements: StockMovement[];
  fromDate: string;
  toDate: string;
  warehouseFilter: 'all' | CanonicalWarehouseId;
  letterheadConfig?: SchoolLetterheadConfig | null;
  schoolYear?: string;
}): { fileName: string; summary: InventoryIntervalSummary } {
  const {
    items,
    movements,
    fromDate,
    toDate,
    warehouseFilter,
    letterheadConfig,
    schoolYear = '2026/27'
  } = params;

  const startIso = fromDate <= toDate ? fromDate : toDate;
  const endIso = fromDate <= toDate ? toDate : fromDate;
  const startLabel = formatIsoToItalian(startIso);
  const endLabel = formatIsoToItalian(endIso);

  const summary = computeInventoryIntervalSummary(items, movements, startIso, endIso, warehouseFilter);
  const warehouseLabel =
    warehouseFilter === 'all'
      ? 'TUTTI I MAGAZZINI DELL\'ISTITUTO'
      : (WAREHOUSES[warehouseFilter]?.name || warehouseFilter).toUpperCase();

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Institutional Header
  const schoolName = letterheadConfig?.schoolName || 'I.S.I.S. "LEOPOLDO II DI LORENA" - GROSSETO';
  const schoolAddress =
    letterheadConfig?.schoolAddress ||
    "Via de' Barberi / Via Meda-Giolitti - 58100 Grosseto (GR) • Cod. Mecc. GRIS00600C";

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 58, 138);
  doc.text("MINISTERO DELL'ISTRUZIONE E DEL MERITO", pageWidth / 2, 12, { align: 'center' });

  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(schoolName.toUpperCase(), pageWidth / 2, 18, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(schoolAddress, pageWidth / 2, 23, { align: 'center' });

  doc.setDrawColor(148, 163, 184);
  doc.line(14, 26, pageWidth - 14, 26);

  // Title & Interval Info
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(`STAMPA GIACENZE MAGAZZINO — ${warehouseLabel}`, 14, 33);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 64, 175);
  doc.text(`INTERVALLO RILEVAZIONE: DAL ${startLabel} AL ${endLabel}  •  A.S. ${schoolYear}`, 14, 39);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `DATA STAMPA: ${new Date().toLocaleDateString('it-IT')}   |   REFERENZE: ${summary.totalItems}   |   GIACENZA AL ${endLabel}: ${summary.totalClosingQty} PZ   |   VALORE TOTALE: € ${summary.totalClosingValue.toFixed(2)}`,
    14,
    44
  );

  // Table Rows
  const tableBody = summary.rows.map((row) => [
    row.item.orderNumber || '-',
    row.item.name.toUpperCase(),
    warehouseFilter === 'all' ? row.warehouseName.toUpperCase() : (row.item.location || row.item.building || '-').toUpperCase(),
    `${row.openingQty} ${row.item.unit}`,
    row.inflowsQty > 0 ? `+${row.inflowsQty} ${row.item.unit}` : `0 ${row.item.unit}`,
    row.outflowsQty > 0 ? `-${row.outflowsQty} ${row.item.unit}` : `0 ${row.item.unit}`,
    `${row.closingQty} ${row.item.unit}`,
    `€ ${row.unitCost.toFixed(2)}`,
    `€ ${row.closingValue.toFixed(2)}`
  ]);

  if (tableBody.length === 0) {
    tableBody.push([
      '-',
      'NESSUN ARTICOLO PRESENTE IN QUESTO MAGAZZINO',
      warehouseLabel,
      '0',
      '0',
      '0',
      '0',
      '€ 0.00',
      '€ 0.00'
    ]);
  }

  autoTable(doc, {
    startY: 48,
    head: [[
      'NUMERO ORDINE',
      'ARTICOLO',
      warehouseFilter === 'all' ? 'MAGAZZINO' : 'UBICAZIONE',
      `GIAC. AL ${startLabel}`,
      'CARICHI (+)',
      'SCARICHI (-)',
      `GIAC. AL ${endLabel}`,
      'COSTO UNIT.',
      'VALORE TOTALE'
    ]],
    body: tableBody,
    foot: [[
      'TOTALI',
      `${summary.totalItems} ARTICOLI`,
      warehouseLabel,
      `${summary.totalOpeningQty}`,
      `+${summary.totalInflowsQty}`,
      `-${summary.totalOutflowsQty}`,
      `${summary.totalClosingQty}`,
      '-',
      `€ ${summary.totalClosingValue.toFixed(2)}`
    ]],
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2
    },
    headStyles: {
      fillColor: [226, 232, 240],
      textColor: [15, 23, 42],
      fontStyle: 'bold'
    },
    footStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold'
    },
    columnStyles: {
      0: { cellWidth: 26 },
      1: { cellWidth: 68 },
      2: { cellWidth: 48 },
      3: { halign: 'right', cellWidth: 24 },
      4: { halign: 'right', cellWidth: 22 },
      5: { halign: 'right', cellWidth: 22 },
      6: { halign: 'right', cellWidth: 26, fontStyle: 'bold' },
      7: { halign: 'right', cellWidth: 21 },
      8: { halign: 'right', cellWidth: 25, fontStyle: 'bold' }
    },
    margin: { left: 14, right: 14 }
  });

  const finalY = ((doc as any).lastAutoTable?.finalY || 140) + 12;
  const pageHeight = doc.internal.pageSize.getHeight();
  const signY = finalY > pageHeight - 25 ? (doc.addPage(), 25) : finalY;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text('IL REFERENTE DI MAGAZZINO', 48, signY, { align: 'center' });
  doc.text("L'ASSISTENTE AMMINISTRATIVO", pageWidth / 2, signY, { align: 'center' });
  doc.text('IL DIRETTORE S.G.A.', pageWidth - 48, signY, { align: 'center' });

  doc.setDrawColor(148, 163, 184);
  doc.line(22, signY + 11, 74, signY + 11);
  doc.line(pageWidth / 2 - 26, signY + 11, pageWidth / 2 + 26, signY + 11);
  doc.line(pageWidth - 74, signY + 11, pageWidth - 22, signY + 11);

  const safeWhSlug =
    warehouseFilter === 'all'
      ? 'TUTTI_I_MAGAZZINI'
      : (WAREHOUSES[warehouseFilter]?.shortName || warehouseFilter).toUpperCase().replace(/[^A-Z0-9]+/g, '_');
  const fileName = `GIACENZA_${safeWhSlug}_DAL_${startLabel.replace(/\//g, '-')}_AL_${endLabel.replace(/\//g, '-')}.pdf`;
  doc.save(fileName);

  return { fileName, summary };
}
