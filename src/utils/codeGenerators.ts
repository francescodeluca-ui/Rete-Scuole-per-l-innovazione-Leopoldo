import { PurchaseOrder, ReintegrationRequest } from '../types';

/**
 * Calcola il codice sequenziale cronologico per i Buoni d'Ordine
 * Formato: ORD-01/26, ORD-02/26, ecc.
 */
export function getNextOrderNumber(orders: PurchaseOrder[]): string {
  const currentYear = new Date().getFullYear();
  const yearSuffix = currentYear.toString().slice(-2); // "26"
  let maxNum = 0;

  for (const ord of orders) {
    if (!ord.orderNumber) continue;
    const trimmed = ord.orderNumber.trim();
    const matchWithYear = trimmed.match(/ORD[- /]?0*(\d+)[/|-](\d+)/i) ||
                          trimmed.match(/^0*(\d+)[/|-](\d+)/);
    if (matchWithYear) {
      const num = parseInt(matchWithYear[1], 10);
      const yr = matchWithYear[2];
      if (!isNaN(num) && (yr === yearSuffix || yr === `${currentYear}`)) {
        if (num > maxNum) maxNum = num;
      }
    } else {
      const matchSimple = trimmed.match(/ORD[- /]?0*(\d+)/i);
      if (matchSimple) {
        const num = parseInt(matchSimple[1], 10);
        if (!isNaN(num) && num > maxNum) maxNum = num;
      }
    }
  }

  const nextSeq = maxNum + 1;
  const padded = nextSeq.toString().padStart(2, '0');
  return `ORD-${padded}/${yearSuffix}`;
}

/**
 * Estrae anno (2 cifre) e numero progressivo da qualsiasi formato REQ
 * (es. "REQ-10/26", "REQ-2026-010", "REQ-10", "10/26").
 */
export function parseRequestCodeParts(requestCode?: string): { year: number; seq: number } | null {
  if (!requestCode) return null;
  const trimmed = requestCode.trim();
  if (!trimmed) return null;

  const currentYear = new Date().getFullYear();
  const currentYearTwoDigits = currentYear % 100;

  // Formato con anno a 4 cifre davanti: REQ-2026-010 o REQ-2026/10
  const yearPrefixMatch = trimmed.match(/REQ[- /]?(20\d{2})[- /]+0*(\d+)/i);
  if (yearPrefixMatch) {
    const yearFull = parseInt(yearPrefixMatch[1], 10);
    const seq = parseInt(yearPrefixMatch[2], 10);
    if (!isNaN(yearFull) && !isNaN(seq)) {
      return { year: yearFull % 100, seq };
    }
  }

  // Formato standard: REQ-10/26, REQ-10/2026, 10/26
  const matchWithYear =
    trimmed.match(/REQ[- /]?0*(\d+)[/|-](\d+)/i) ||
    trimmed.match(/^0*(\d+)[/|-](\d+)$/);
  if (matchWithYear) {
    const seq = parseInt(matchWithYear[1], 10);
    const yrRaw = matchWithYear[2];
    const yrNum = parseInt(yrRaw, 10);
    if (!isNaN(seq) && !isNaN(yrNum)) {
      return { year: yrNum >= 2000 ? yrNum % 100 : yrNum, seq };
    }
  }

  // Formato semplice senza anno: REQ-10, REQ 10
  const matchSimple = trimmed.match(/REQ[- /]?0*(\d+)/i);
  if (matchSimple) {
    const seq = parseInt(matchSimple[1], 10);
    if (!isNaN(seq)) {
      return { year: currentYearTwoDigits, seq };
    }
  }

  return null;
}

/**
 * Restituisce il numero progressivo massimo attuale per l'anno corrente.
 */
export function getHighestRequestNumber(requests: ReintegrationRequest[]): number {
  const currentYear = new Date().getFullYear();
  const currentYearTwoDigits = currentYear % 100;
  let maxNum = 0;

  for (const req of requests) {
    const parts = parseRequestCodeParts(req.requestCode);
    if (!parts) continue;
    if (parts.year === currentYearTwoDigits && parts.seq > maxNum) {
      maxNum = parts.seq;
    }
  }

  return maxNum;
}

/**
 * Formatta un progressivo come REQ-XX/YY (es. REQ-11/26).
 */
export function formatRequestCode(seqNum: number, yearSuffix?: string): string {
  const yr = yearSuffix || new Date().getFullYear().toString().slice(-2);
  const padded = Math.max(1, seqNum).toString().padStart(2, '0');
  return `REQ-${padded}/${yr}`;
}

/**
 * Calcola il codice sequenziale cronologico successivo per le Richieste d'Integrazione
 * Formato: REQ-01/26, REQ-02/26, ..., REQ-10/26, REQ-11/26, ecc.
 */
export function getNextRequestCode(requests: ReintegrationRequest[]): string {
  const maxNum = getHighestRequestNumber(requests);
  return formatRequestCode(maxNum + 1);
}

/**
 * Confronta due richieste in ordine cronologico/progressivo crescente (REQ-01 -> REQ-10 -> REQ-11 -> REQ-X).
 */
export function compareRequestsChronologicalAsc(a: ReintegrationRequest, b: ReintegrationRequest): number {
  const partsA = parseRequestCodeParts(a.requestCode);
  const partsB = parseRequestCodeParts(b.requestCode);

  if (partsA && partsB) {
    if (partsA.year !== partsB.year) return partsA.year - partsB.year;
    if (partsA.seq !== partsB.seq) return partsA.seq - partsB.seq;
  }

  const dateCmp = (a.requestedDate || '').localeCompare(b.requestedDate || '');
  if (dateCmp !== 0) return dateCmp;

  return (a.requestCode || '').localeCompare(b.requestCode || '');
}

/**
 * Confronta due richieste in ordine cronologico/progressivo decrescente (REQ-X -> REQ-11 -> REQ-10 -> REQ-01).
 */
export function compareRequestsChronologicalDesc(a: ReintegrationRequest, b: ReintegrationRequest): number {
  return compareRequestsChronologicalAsc(b, a);
}

/**
 * Genera un codice Smart CIG conforme a 10 caratteri alfanumerici
 */
export function generateSmartCIG(): string {
  const chars = '0123456789ABCDEF';
  let cig = 'B';
  for (let i = 0; i < 9; i++) {
    cig += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return cig;
}
