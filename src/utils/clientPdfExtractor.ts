import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ItemCategory, RequestPriority } from '../types';
import { classifyWarehouse } from './warehouseClassifier';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ExtractedPdfOrderRow {
  sequenceIndex: number;
  requestDate: string; // YYYY-MM-DD oppure ''
  orderRef: string;
  itemCode: string;
  itemName: string;
  quantity: number;
  unit: string;
  category: ItemCategory;
  targetBuilding: string;
  priority: RequestPriority;
  reason: string;
}

export interface ClientPdfExtractionResult {
  documentTitle: string;
  requests: ExtractedPdfOrderRow[];
  hasSelectableText: boolean;
  rawTextLength: number;
}

interface PdfCell {
  x: number;
  endX: number;
  text: string;
}

interface PdfRow {
  page: number;
  y: number;
  cells: PdfCell[];
  fullText: string;
}

interface TableColumnLayout {
  codeX?: number;
  nameX?: number;
  qtyX?: number;
  unitX?: number;
  dateX?: number;
  buildingX?: number;
  priceX?: number;
}

const ITALIAN_MONTHS: Record<string, string> = {
  gennaio: '01',
  febbraio: '02',
  marzo: '03',
  aprile: '04',
  maggio: '05',
  giugno: '06',
  luglio: '07',
  agosto: '08',
  settembre: '09',
  ottobre: '10',
  novembre: '11',
  dicembre: '12',
  gen: '01',
  feb: '02',
  mar: '03',
  apr: '04',
  mag: '05',
  giu: '06',
  lug: '07',
  ago: '08',
  set: '09',
  ott: '10',
  nov: '11',
  dic: '12'
};

const UNIT_WORDS_REGEX =
  /^(pz|pezzi|pezzo|risme|risma|scatole|scatola|conf\.?|confezioni|confezione|flaconi|flacone|rotoli|rotolo|kg|gr|g|litri|l|lt|ml|kit|paia|paio|buste|busta|pacchi|pacco|cartoni|cartone|fogli|barattoli|barattolo|taniche|tanica|tubi|tubo|set|nr|n\.?)$/i;

export function normalizeDateIso(raw?: string | null): string {
  if (!raw) return '';
  const text = String(raw).trim();
  if (!text) return '';

  // YYYY-MM-DD
  const iso = text.match(/\b(20\d{2})[/-](\d{1,2})[/-](\d{1,2})\b/);
  if (iso) {
    const [, y, m, d] = iso;
    const mm = Number(m);
    const dd = Number(d);
    if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }
  }

  // DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const it = text.match(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})\b/);
  if (it) {
    const dd = Number(it[1]);
    const mm = Number(it[2]);
    let y = it[3];
    if (y.length === 2) y = `20${y}`;
    if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31 && Number(y) >= 2000 && Number(y) <= 2099) {
      return `${y}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
    }
  }

  // 12 novembre 2026
  const txt = text.toLowerCase().match(/\b(\d{1,2})\s+([a-zà]+)\s+(20\d{2})\b/);
  if (txt) {
    const dd = Number(txt[1]);
    const mm = ITALIAN_MONTHS[txt[2]];
    const y = txt[3];
    if (mm && dd >= 1 && dd <= 31) {
      return `${y}-${mm}-${String(dd).padStart(2, '0')}`;
    }
  }

  return '';
}

function inferCategory(text: string): ItemCategory {
  const hint = text.toLowerCase();
  if (/(detersiv|candeggina|sapone|igien|carta igienica|scottex|guanti|sacch|disinfett|pulizi|sanific|asciugamani)/.test(hint)) {
    return 'igiene_sanificazione';
  }
  if (/(toner|cartucc|computer|pc|laptop|monitor|tastier|mouse|cavo|hdmi|usb|stampante|informatic|tablet|digitale|ssd|ram)/.test(hint)) {
    return 'informatica_digitale';
  }
  if (/(reagent|provett|beuta|vetreria|chimic|microscop|serra|laboratorio|estetic|cucina|farina|olio|derrate|aliment|concime|piante)/.test(hint)) {
    return 'laboratorio_scienze';
  }
  if (/(cerott|garza|disinfettante cutaneo|pronto soccorso|benda|ghiaccio|farmac|defibrill|medicazion)/.test(hint)) {
    return 'pronto_soccorso';
  }
  if (/(sedia|banco|scrivania|armadio|lampad|manutenz|vite|pennello|vernice|attrezz|arred|lucchett|tavolo)/.test(hint)) {
    return 'arredi_manutenzione';
  }
  return 'cancelleria';
}

function inferBuilding(text: string, fallback = 'plesso Cittadella'): string {
  const hint = text.toLowerCase();
  if (hint.includes('meda') && (hint.includes('cucina') || hint.includes('albergh') || hint.includes('sala'))) {
    return 'Magazzino Cucina Meda';
  }
  if (hint.includes('meda') && (hint.includes('detersiv') || hint.includes('puliz') || hint.includes('igien'))) {
    return 'Magazzino detersivi Meda';
  }
  if (hint.includes('meda') && hint.includes('palestra')) {
    return 'Magazzino Palestra Meda';
  }
  if (hint.includes('meda')) return 'plesso via Meda';
  if (hint.includes('chimica')) return 'Magazzino Chimica sede';
  if (hint.includes('estet')) return 'Magazzino Estetiste';
  if (hint.includes('serra')) return 'Magazzino Serra';
  if (hint.includes('agraria')) return 'Magazzino Azienda agraria';
  if (hint.includes('cantina')) return 'Magazzino Cantina';
  if (hint.includes('informatic')) return 'Magazzino Informatica';
  if (hint.includes('crisba')) return 'Crisba';
  if (hint.includes('palestra')) return 'Magazzino Palestra Cittadella';
  if (hint.includes('cittadella')) return 'plesso Cittadella';
  return fallback;
}

function inferPriority(text: string): RequestPriority {
  const hint = text.toLowerCase();
  if (/(indifferibile|immediat|urgentissim)/.test(hint)) return 'indifferibile';
  if (/(urgente|urgenza)/.test(hint)) return 'urgente';
  return 'normale';
}

function looksLikeProductCode(token: string): boolean {
  const t = token.trim().replace(/^[[(]|[\])]$/g, '');
  if (!t || t.length < 2 || t.length > 26) return false;
  if (/^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}$/.test(t)) return false; // Data
  if (/^€|\d+[,.]\d{2}$/.test(t)) return false; // Prezzo
  if (UNIT_WORDS_REGEX.test(t)) return false;
  // Codice con almeno una cifra (es. ART-01, C0045, 80012345, A4-80G, MEPA-22) o prefisso maiuscolo con trattini
  if (/^[A-Za-z0-9][A-Za-z0-9._/-]*\d[A-Za-z0-9._/-]*$/.test(t)) return true;
  if (/^[A-Z]{2,6}[-_/][A-Z0-9]{1,12}$/.test(t)) return true;
  return false;
}

function isIgnorableNoiseLine(line: string): boolean {
  const l = line.trim().toLowerCase();
  if (!l || l.length < 2) return true;
  if (/^(pagina|pag\.?)\s+\d+/i.test(l)) return true;
  if (/^(totale\s+(ordine|imponibile|iva|generale|complessivo|documento|fattura)|subtotale|imponibile\b|aliquota\s+iva|iva\s+\d+%|spett\.?le|destinatario|mittente|p\.?\s*iva|codice\s*fiscale|c\.?f\.?\s*:|iban|pec\s*:|e-?mail\s*:|tel\.?\s*:|fax\s*:|via\s+|piazza\s+|viale\s+|cap\s+\d{5}|grosseto\b|istituto\s+statale|firma\s+del)/i.test(l)) {
    return true;
  }
  return false;
}

function parseQuantityNumber(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned) return null;
  // Evita valori con 2 decimali preceduti da € o chiaramente prezzi
  const normalized = cleaned.includes(',') && !cleaned.includes('.')
    ? cleaned.replace(',', '.')
    : cleaned.replace(/\.(?=\d{3}\b)/g, '').replace(',', '.');
  const num = Number(normalized);
  if (!Number.isFinite(num) || num <= 0 || num > 100000) return null;
  return Math.max(1, Math.round(num));
}

function normalizeUnit(raw?: string): string {
  const u = String(raw || '').trim().replace(/\.$/, '').toLowerCase();
  if (!u) return 'pz';
  if (u === 'pezzi' || u === 'pezzo' || u === 'nr' || u === 'n') return 'pz';
  if (u === 'conf') return 'confezioni';
  if (u === 'lt' || u === 'l') return 'litri';
  return u;
}

function detectTableHeader(cells: PdfCell[]): TableColumnLayout | null {
  if (cells.length < 2) return null;
  const layout: TableColumnLayout = {};
  let hits = 0;

  for (const cell of cells) {
    const t = cell.text.toLowerCase();
    const center = (cell.x + cell.endX) / 2;
    if (/(cod|art\.?\b|sku|rif\.?)/.test(t) && !/codice\s*fiscale|cig/.test(t)) {
      layout.codeX = center;
      hits++;
    } else if (/(descrizion|articol|prodott|beni|bene|material|oggett|voc[ei]|nom[ei]|elenc)/.test(t)) {
      layout.nameX = center;
      hits++;
    } else if (/(q\.?t[àa]|quantit|qta|ordinat)/.test(t)) {
      layout.qtyX = center;
      hits++;
    } else if (/(u\.?m\.?|unit[àa]|misura)/.test(t)) {
      layout.unitX = center;
      hits++;
    } else if (/^data\b|data\s*(ord|rich)/.test(t)) {
      layout.dateX = center;
      hits++;
    } else if (/(plesso|sede|magazzin|destinazion)/.test(t)) {
      layout.buildingX = center;
    } else if (/(prezzo|importo|costo|totale|iva|imponibile)/.test(t)) {
      layout.priceX = center;
    }
  }

  if (hits >= 2 && (layout.nameX !== undefined || layout.codeX !== undefined)) {
    return layout;
  }
  return null;
}

function assignCellToColumn(cell: PdfCell, layout: TableColumnLayout): keyof TableColumnLayout | 'other' {
  const center = (cell.x + cell.endX) / 2;
  const entries = (Object.entries(layout) as [keyof TableColumnLayout, number | undefined][])
    .filter(([, x]) => typeof x === 'number') as [keyof TableColumnLayout, number][];

  if (entries.length === 0) return 'other';

  let bestKey: keyof TableColumnLayout = entries[0][0];
  let bestDist = Math.abs(center - entries[0][1]);
  for (let i = 1; i < entries.length; i++) {
    const d = Math.abs(center - entries[i][1]);
    if (d < bestDist) {
      bestDist = d;
      bestKey = entries[i][0];
    }
  }
  return bestKey;
}

function extractInlineCodeAndName(rawText: string): { itemCode: string; itemName: string } {
  let text = rawText.replace(/\s+/g, ' ').trim();
  let itemCode = '';

  // 1. Etichetta esplicita: "Cod. ABC-12 - Carta A4" oppure "Carta A4 (Cod. ABC-12)"
  const labeledMatch = text.match(
    /(?:\(|\[)?\b(?:cod(?:ice)?|art(?:icolo)?|sku|mepa)\.?\s*[:#-]?\s*([A-Z0-9][A-Z0-9._/-]{1,23})(?:\)|\])?/i
  );
  if (labeledMatch && looksLikeProductCode(labeledMatch[1])) {
    itemCode = labeledMatch[1].trim();
    text = text.replace(labeledMatch[0], ' ').replace(/^[\s\-–:|]+|[\s\-–:|]+$/g, '').replace(/\s+/g, ' ').trim();
  }

  // 2. Codice tra parentesi quadre o tonde all'inizio o alla fine: "[ART-01] Carta" o "Carta (ART-01)"
  if (!itemCode) {
    const bracketMatch = text.match(/^(?:\[([A-Z0-9._/-]{2,24})\]|\(([A-Z0-9._/-]{2,24})\))\s+(.+)$/i);
    if (bracketMatch) {
      const candidate = (bracketMatch[1] || bracketMatch[2] || '').trim();
      if (looksLikeProductCode(candidate)) {
        itemCode = candidate;
        text = bracketMatch[3].trim();
      }
    }
  }
  if (!itemCode) {
    const trailingBracket = text.match(/^(.+?)\s+(?:\[([A-Z0-9._/-]{2,24})\]|\(([A-Z0-9._/-]{2,24})\))$/i);
    if (trailingBracket) {
      const candidate = (trailingBracket[2] || trailingBracket[3] || '').trim();
      if (looksLikeProductCode(candidate)) {
        itemCode = candidate;
        text = trailingBracket[1].trim();
      }
    }
  }

  // 3. Primo token della riga separato da spazio, "-", "|" o ":" se assomiglia a un codice
  if (!itemCode) {
    const leadingTokenMatch = text.match(/^([A-Za-z0-9._/-]{3,24})(?:\s*[-–|:]\s*|\s+)(.+)$/);
    if (leadingTokenMatch && looksLikeProductCode(leadingTokenMatch[1])) {
      itemCode = leadingTokenMatch[1].trim();
      text = leadingTokenMatch[2].trim();
    }
  }

  return {
    itemCode,
    itemName: text || itemCode
  };
}

function stripListIntroPrefix(raw: string): string {
  return raw
    .replace(
      /^(?:nomi(?:\s+prodotti|\s+articoli)?|elenco(?:\s+prodotti|\s+articoli)?|lista(?:\s+prodotti|\s+articoli)?|prodotti|articoli|materiali)\s*[.:;\-–]\s*/i,
      ''
    )
    .trim();
}

function buildExtractedRow(params: {
  seq: number;
  requestDate: string;
  orderRef: string;
  itemCode: string;
  itemName: string;
  quantity: number;
  unit: string;
  currentBuilding: string;
  rawLineHint: string;
}): ExtractedPdfOrderRow {
  const building = inferBuilding(`${params.itemName} ${params.orderRef}`, params.currentBuilding);
  return {
    sequenceIndex: params.seq,
    requestDate: params.requestDate,
    orderRef: params.orderRef,
    itemCode: params.itemCode,
    itemName: params.itemName,
    quantity: params.quantity,
    unit: params.unit,
    category: inferCategory(params.itemName),
    targetBuilding: building,
    priority: inferPriority(`${params.itemName} ${params.rawLineHint}`),
    reason: params.orderRef ? `Da PDF (${params.orderRef})` : 'Richiesta estratta da PDF ordini'
  };
}

function parseSingleSegment(
  segmentText: string,
  rowCells: PdfCell[] | null,
  currentDate: string,
  currentOrderRef: string,
  currentBuilding: string,
  seq: number
): ExtractedPdfOrderRow | null {
  let line = segmentText.replace(/\s+/g, ' ').trim();
  if (isIgnorableNoiseLine(line)) return null;

  // Rimuovi eventuale numero riga iniziale "1)" o "1." o "-" o "•" e prefissi elenco tipo "NOMI."
  line = line.replace(/^(?:\d{1,3}[.)]\s+|[-•*]\s+)/, '').trim();
  line = stripListIntroPrefix(line);
  if (!line) return null;

  // Estrai data eventuale a inizio riga
  let rowDate = '';
  const leadingDate = line.match(/^(\d{1,2}[./-]\d{1,2}[./-]\d{2,4}|20\d{2}[/-]\d{1,2}[/-]\d{1,2})\s+(.+)$/);
  if (leadingDate) {
    rowDate = normalizeDateIso(leadingDate[1]);
    if (rowDate) line = leadingDate[2].trim();
  }

  // Rimuovi prezzi finali tipo "€ 12,50" o "12,50 €" o "12,50 22%" per evitare di scambiare il prezzo per quantità
  line = line
    .replace(/\s*(?:€|eur)\s*\d+(?:[.,]\d{1,2})?(?:\s+\d{1,2}%)?$/gi, '')
    .replace(/\s+\d+[.,]\d{2}\s*(?:€|eur)?$/gi, '')
    .trim();

  let quantity: number | null = null;
  let unit = 'pz';

  // Pattern 1: "10 x Carta A4" / "10x Carta A4"
  const multLead = line.match(/^(\d{1,5})\s*[xX×]\s+(.+)$/);
  if (multLead) {
    quantity = parseQuantityNumber(multLead[1]);
    line = multLead[2].trim();
  }

  // Pattern 2: "Q.tà: 10 risme" / "Quantità 5"
  if (quantity === null) {
    const qtyLabel = line.match(
      /(?:q\.?t[àa]|quantit[àa]|ordinat[oi]|richiest[oi])\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*([a-zA-Z.]{1,14})?/i
    );
    if (qtyLabel) {
      quantity = parseQuantityNumber(qtyLabel[1]);
      if (qtyLabel[2] && UNIT_WORDS_REGEX.test(qtyLabel[2])) {
        unit = normalizeUnit(qtyLabel[2]);
      }
      line = line.replace(qtyLabel[0], ' ').replace(/\s+/g, ' ').trim();
    }
  }

  // Pattern 3: "... 10 risme" / "... 12 pz" / "... x 5" a fine riga
  if (quantity === null) {
    const trailingQtyUnit = line.match(
      /^(.*?)\s+(?:x\s*)?(\d+(?:[.,]\d+)?)\s*(pz|pezzi|pezzo|risme|risma|scatole|scatola|conf\.?|confezioni|confezione|flaconi|flacone|rotoli|rotolo|kg|gr|litri|l|lt|kit|paia|paio|buste|busta|pacchi|pacco|cartoni|cartone|fogli|barattoli|barattolo|taniche|tanica|tubi|tubo|set|nr|n\.?)\b\.?$/i
    );
    if (trailingQtyUnit && trailingQtyUnit[1].trim().length >= 2) {
      quantity = parseQuantityNumber(trailingQtyUnit[2]);
      unit = normalizeUnit(trailingQtyUnit[3]);
      line = trailingQtyUnit[1].trim();
    }
  }

  // Pattern 4: Celle separate X/Y: l'ultima o penultima cella è un numero puro (es. `["ART-01", "Carta A4", "15", "risme"]`)
  if (quantity === null && rowCells && rowCells.length >= 2) {
    const lastCell = rowCells[rowCells.length - 1].text.trim();
    const prevCell = rowCells[rowCells.length - 2].text.trim();
    if (UNIT_WORDS_REGEX.test(lastCell)) {
      const q = parseQuantityNumber(prevCell);
      if (q !== null) {
        quantity = q;
        unit = normalizeUnit(lastCell);
        const escapedQty = prevCell.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const escapedUnit = lastCell.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        line = line.replace(new RegExp(`\\s*${escapedQty}\\s*${escapedUnit}$`), '').trim();
      }
    } else {
      const q = parseQuantityNumber(lastCell);
      if (q !== null && !/€|,|\./.test(lastCell) && q <= 5000) {
        quantity = q;
        const escapedQty = lastCell.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        line = line.replace(new RegExp(`\\s*${escapedQty}$`), '').trim();
      }
    }
  }

  // Pattern 5: Numero intero finale dopo separatore o spazio (es. "Carta A4 - 10", "BULLONI 100")
  if (quantity === null) {
    const trailingNum = line.match(/^(.{2,}?)\s*(?:[-–|:]\s*|\s+)(\d{1,5})$/);
    if (trailingNum && !/^(?:19|20)\d{2}$/.test(trailingNum[2])) {
      const q = parseQuantityNumber(trailingNum[2]);
      if (q !== null && q <= 50000) {
        quantity = q;
        line = trailingNum[1].trim();
      }
    }
  }

  if (quantity === null) return null;

  // Estrai eventuale codice separato dalla prima cella se multi-cella
  let itemCode = '';
  let itemName = line;
  if (rowCells && rowCells.length >= 2 && looksLikeProductCode(rowCells[0].text)) {
    const firstText = rowCells[0].text.trim();
    if (line.startsWith(firstText)) {
      itemCode = firstText;
      itemName = line.slice(firstText.length).replace(/^[\s\-–:|]+/, '').trim();
    }
  }
  if (!itemCode) {
    const extracted = extractInlineCodeAndName(line);
    itemCode = extracted.itemCode;
    itemName = extracted.itemName;
  }

  if (!itemName || itemName.length < 2 || /^\d+$/.test(itemName) || UNIT_WORDS_REGEX.test(itemName)) {
    return null;
  }

  return buildExtractedRow({
    seq,
    requestDate: rowDate || currentDate,
    orderRef: currentOrderRef,
    itemCode,
    itemName,
    quantity,
    unit,
    currentBuilding,
    rawLineHint: segmentText
  });
}

function parseMultiItemLine(
  row: PdfRow,
  currentDate: string,
  currentOrderRef: string,
  currentBuilding: string,
  startSeq: number
): ExtractedPdfOrderRow[] {
  let line = row.fullText.replace(/\s+/g, ' ').trim();
  if (isIgnorableNoiseLine(line)) return [];

  line = stripListIntroPrefix(line);
  if (!line) return [];

  let rowDate = '';
  const leadingDate = line.match(/^(\d{1,2}[./-]\d{1,2}[./-]\d{2,4}|20\d{2}[/-]\d{1,2}[/-]\d{1,2})\s+(.+)$/);
  if (leadingDate) {
    rowDate = normalizeDateIso(leadingDate[1]);
    if (rowDate) line = leadingDate[2].trim();
  }

  const effectiveDate = rowDate || currentDate;

  // 1) Liste separate esplicitamente da `;`, `•`, `,` o numerazione multipla sulla stessa riga (`1. ... 2. ...`)
  const explicitChunks = line
    .split(/\s*[;•]\s*|\s*,\s*(?=[A-Za-zÀ-ÿ0-9])|\s+(?=\d{1,3}[.)]\s+[A-Za-zÀ-ÿ])/)
    .map(c => c.trim())
    .filter(Boolean);

  if (explicitChunks.length >= 2) {
    const parsedChunks = explicitChunks.map((chunk, idx) =>
      parseSingleSegment(chunk, null, effectiveDate, currentOrderRef, currentBuilding, startSeq + idx)
    );
    if (parsedChunks.every((item): item is ExtractedPdfOrderRow => item !== null)) {
      return parsedChunks;
    }
  }

  // 2) Liste continue sulla stessa riga senza virgole, es:
  // "BULLONI 100 VITI 50 DETERSIVI 80" oppure "BULLONI 100 pz VITI 50 pz DETERSIVI 80 pz"
  const pairRegex =
    /\s*([A-Za-zÀ-ÿ0-9][^\d\n]*?[A-Za-zÀ-ÿ]{2,}[^\n]*?)\s+(?:x\s*)?(\d{1,5})(?:\s+(pz|pezzi|pezzo|risme|risma|scatole|scatola|conf\.?|confezioni|confezione|flaconi|flacone|rotoli|rotolo|kg|gr|g|litri|l|lt|ml|kit|paia|paio|buste|busta|pacchi|pacco|cartoni|cartone|fogli|barattoli|barattolo|taniche|tanica|tubi|tubo|set|nr|n\.?))?(?=\s+[^\s\d]|$)/gi;

  const matches: { rawName: string; qty: number; unit: string }[] = [];
  let consumedUntil = 0;
  let match: RegExpExecArray | null;

  while ((match = pairRegex.exec(line)) !== null) {
    if (match.index !== consumedUntil) {
      // Assicura continuità completa senza saltare testo intermedio
      return [];
    }
    const rawName = match[1].replace(/^[\s\-–:|]+|[\s\-–:|]+$/g, '').trim();
    const qtyStr = match[2];
    const qty = parseQuantityNumber(qtyStr);
    const unit = match[3] ? normalizeUnit(match[3]) : 'pz';

    if (!rawName || rawName.length < 2 || UNIT_WORDS_REGEX.test(rawName)) {
      return [];
    }
    if (qty === null || (!match[3] && /^(?:19|20)\d{2}$/.test(qtyStr))) {
      return [];
    }

    matches.push({ rawName, qty, unit });
    consumedUntil = match.index + match[0].length;
  }

  if (matches.length >= 2 && consumedUntil === line.length) {
    return matches.map((entry, idx) => {
      const cleanedName = entry.rawName.replace(/^(?:\d{1,3}[.)]\s+|[-•*]\s+)/, '').trim();
      const extracted = extractInlineCodeAndName(stripListIntroPrefix(cleanedName));
      return buildExtractedRow({
        seq: startSeq + idx,
        requestDate: effectiveDate,
        orderRef: currentOrderRef,
        itemCode: extracted.itemCode,
        itemName: extracted.itemName,
        quantity: entry.qty,
        unit: entry.unit,
        currentBuilding,
        rawLineHint: `${cleanedName} ${entry.qty}`
      });
    });
  }

  return [];
}

function parseFreeformLine(
  row: PdfRow,
  currentDate: string,
  currentOrderRef: string,
  currentBuilding: string,
  seq: number
): ExtractedPdfOrderRow | null {
  return parseSingleSegment(
    row.fullText,
    row.cells,
    currentDate,
    currentOrderRef,
    currentBuilding,
    seq
  );
}

export async function extractOrdersFromPdfInBrowser(file: File): Promise<ClientPdfExtractionResult> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
    verbosity: 0
  });
  const pdfDoc = await loadingTask.promise;

  const allRows: PdfRow[] = [];
  let totalRawTextLength = 0;

  for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const textContent = await page.getTextContent();

    const rawItems: { str: string; x: number; y: number; width: number }[] = [];
    for (const item of textContent.items as any[]) {
      if (!item || typeof item.str !== 'string') continue;
      const str = item.str.replace(/\u00A0/g, ' ');
      if (!str.trim()) continue;
      totalRawTextLength += str.trim().length;
      const transform = Array.isArray(item.transform) ? item.transform : [1, 0, 0, 1, 0, 0];
      rawItems.push({
        str,
        x: Number(transform[4]) || 0,
        y: Number(transform[5]) || 0,
        width: Number(item.width) || str.length * 4
      });
    }

    // Raggruppa per coordinata Y (tolleranza 4pt)
    rawItems.sort((a, b) => b.y - a.y || a.x - b.x);
    const groupedLines: { y: number; items: typeof rawItems }[] = [];
    for (const it of rawItems) {
      const existing = groupedLines.find(g => Math.abs(g.y - it.y) <= 4);
      if (existing) {
        existing.items.push(it);
      } else {
        groupedLines.push({ y: it.y, items: [it] });
      }
    }

    for (const line of groupedLines) {
      line.items.sort((a, b) => a.x - b.x);
      const cells: PdfCell[] = [];
      for (const piece of line.items) {
        const last = cells[cells.length - 1];
        if (last && piece.x - last.endX < 9) {
          const needsSpace = piece.x - last.endX > 1.5 && !last.text.endsWith(' ') && !piece.str.startsWith(' ');
          last.text = `${last.text}${needsSpace ? ' ' : ''}${piece.str}`.trim();
          last.endX = Math.max(last.endX, piece.x + piece.width);
        } else {
          cells.push({
            x: piece.x,
            endX: piece.x + piece.width,
            text: piece.str.trim()
          });
        }
      }

      const fullText = cells.map(c => c.text).join(' ').replace(/\s+/g, ' ').trim();
      if (fullText) {
        allRows.push({
          page: pageNum,
          y: line.y,
          cells,
          fullText
        });
      }
    }
  }

  const extractedItems: ExtractedPdfOrderRow[] = [];
  let activeTableLayout: TableColumnLayout | null = null;
  let currentDate = '';
  let currentOrderRef = '';
  let currentBuilding = 'plesso Cittadella';
  let documentTitle = file.name.replace(/\.pdf$/i, '');

  for (let idx = 0; idx < allRows.length; idx++) {
    const row = allRows[idx];
    const text = row.fullText;

    // Aggiorna titolo se nelle prime 4 righe
    if (idx < 4 && text.length > 5 && text.length < 100 && !normalizeDateIso(text)) {
      if (/(ordine|richiesta|elenco|buono|fabbisogno|preventivo|fornitura)/i.test(text)) {
        documentTitle = text;
      }
    }

    // Rileva testate ordine / data / riferimento / plesso
    const foundDate = normalizeDateIso(text);
    const isOrderHeaderLine = /(data\b|ordine\b|buono\b|richiesta\b|prot\.?\b|documento\b|del\s+\d)/i.test(text);
    if (foundDate && (isOrderHeaderLine || row.cells.length <= 3)) {
      currentDate = foundDate;
    }

    const orderRefMatch = text.match(/\b((?:ordine|buono\s*d['’]?ordine|ord\.?|prot\.?|rif\.?)\s*(?:n\.?|nr\.?|num\.?)?\s*[:#]?\s*[A-Z0-9/-]{2,25})/i);
    if (orderRefMatch && !/(codice|art)/i.test(orderRefMatch[1])) {
      currentOrderRef = orderRefMatch[1].trim();
    }

    const detectedBuilding = inferBuilding(text, '');
    if (detectedBuilding && isOrderHeaderLine) {
      currentBuilding = detectedBuilding;
    }

    // Controlla se è una riga di intestazione tabella
    const headerLayout = detectTableHeader(row.cells);
    if (headerLayout) {
      activeTableLayout = headerLayout;
      continue;
    }

    if (isIgnorableNoiseLine(text)) {
      if (/^(totale\s+(ordine|imponibile|generale|fattura)|imponibile\b)/i.test(text.trim())) {
        activeTableLayout = null;
      }
      continue;
    }

    if (activeTableLayout) {
      let codeVal = '';
      let nameParts: string[] = [];
      let qtyVal: number | null = null;
      let unitVal = 'pz';
      let dateVal = '';
      let buildingVal = '';

      for (const cell of row.cells) {
        const col = assignCellToColumn(cell, activeTableLayout);
        if (col === 'codeX') {
          codeVal = codeVal ? `${codeVal} ${cell.text}` : cell.text;
        } else if (col === 'nameX') {
          nameParts.push(cell.text);
        } else if (col === 'qtyX') {
          const m = cell.text.match(/(\d+(?:[.,]\d+)?)\s*([a-zA-Z.]{1,12})?/);
          if (m) {
            qtyVal = parseQuantityNumber(m[1]);
            if (m[2] && UNIT_WORDS_REGEX.test(m[2])) unitVal = normalizeUnit(m[2]);
          }
        } else if (col === 'unitX') {
          if (cell.text) unitVal = normalizeUnit(cell.text);
        } else if (col === 'dateX') {
          dateVal = normalizeDateIso(cell.text);
        } else if (col === 'buildingX') {
          buildingVal = inferBuilding(cell.text, '');
        }
      }

      const rawName = nameParts.join(' ').replace(/\s+/g, ' ').trim();

      // Se la riga non ha quantità né codice ma ha testo descrizione, probabilmente è la continuazione della riga precedente
      if (qtyVal === null && !codeVal && rawName && extractedItems.length > 0 && rawName.length > 2) {
        const lastItem = extractedItems[extractedItems.length - 1];
        if (!/^(totale|note|cig|cup)/i.test(rawName)) {
          lastItem.itemName = `${lastItem.itemName} ${rawName}`.trim();
        }
        continue;
      }

      if (qtyVal !== null && (rawName || codeVal)) {
        let finalCode = codeVal.trim();
        let finalName = rawName;
        if (!finalCode && finalName) {
          const split = extractInlineCodeAndName(finalName);
          finalCode = split.itemCode;
          finalName = split.itemName;
        }
        if (!finalName) finalName = finalCode;

        const targetBld = buildingVal || inferBuilding(`${finalName} ${currentOrderRef}`, currentBuilding);
        extractedItems.push({
          sequenceIndex: extractedItems.length + 1,
          requestDate: dateVal || foundDate || currentDate,
          orderRef: currentOrderRef,
          itemCode: finalCode,
          itemName: finalName,
          quantity: qtyVal,
          unit: unitVal,
          category: inferCategory(finalName),
          targetBuilding: targetBld,
          priority: inferPriority(`${finalName} ${text}`),
          reason: currentOrderRef ? `Da PDF (${currentOrderRef})` : 'Richiesta estratta da PDF ordini'
        });
        continue;
      }
    }

    // Verifica prima se la riga contiene più prodotti elencati in sequenza (es. "NOMI.BULLONI 100 VITI 50 DETERSIVI 80")
    const multiItems = parseMultiItemLine(
      row,
      currentDate,
      currentOrderRef,
      currentBuilding,
      extractedItems.length + 1
    );
    if (multiItems.length >= 2) {
      extractedItems.push(...multiItems);
      continue;
    }

    // Fallback: estrazione riga libera / multi-colonna senza intestazione formale
    const freeform = parseFreeformLine(
      row,
      currentDate,
      currentOrderRef,
      currentBuilding,
      extractedItems.length + 1
    );
    if (freeform) {
      extractedItems.push(freeform);
    }
  }

  // Ordinamento cronologico rigoroso: date valide ascendenti, poi ordine di apparizione nel PDF
  extractedItems.sort((a, b) => {
    if (a.requestDate && b.requestDate) {
      const cmp = a.requestDate.localeCompare(b.requestDate);
      if (cmp !== 0) return cmp;
    } else if (a.requestDate && !b.requestDate) {
      return -1;
    } else if (!a.requestDate && b.requestDate) {
      return 1;
    }
    return a.sequenceIndex - b.sequenceIndex;
  });

  const normalized = extractedItems.map((item, idx) => ({
    ...item,
    sequenceIndex: idx + 1,
    warehouse: classifyWarehouse(item.targetBuilding)
  }));

  return {
    documentTitle,
    requests: normalized.map(({ warehouse: _w, ...rest }) => rest),
    hasSelectableText: totalRawTextLength >= 25,
    rawTextLength: totalRawTextLength
  };
}
