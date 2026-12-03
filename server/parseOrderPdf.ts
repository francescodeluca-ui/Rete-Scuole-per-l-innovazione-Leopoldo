import { GoogleGenAI, Type } from '@google/genai';

export type ParsedItemCategory =
  | 'cancelleria'
  | 'igiene_sanificazione'
  | 'informatica_digitale'
  | 'laboratorio_scienze'
  | 'pronto_soccorso'
  | 'arredi_manutenzione';

export type ParsedRequestPriority = 'normale' | 'urgente' | 'indifferibile';

export interface ParsedPdfOrderRequestItem {
  sequenceIndex: number;
  requestDate: string; // Formato YYYY-MM-DD oppure '' se non presente
  orderRef: string;
  itemCode: string;
  itemName: string;
  quantity: number;
  unit: string;
  category: ParsedItemCategory;
  targetBuilding: string;
  priority: ParsedRequestPriority;
  reason: string;
}

export interface ParseOrderPdfResult {
  documentTitle: string;
  requests: ParsedPdfOrderRequestItem[];
}

const VALID_CATEGORIES: ParsedItemCategory[] = [
  'cancelleria',
  'igiene_sanificazione',
  'informatica_digitale',
  'laboratorio_scienze',
  'pronto_soccorso',
  'arredi_manutenzione'
];

const VALID_PRIORITIES: ParsedRequestPriority[] = ['normale', 'urgente', 'indifferibile'];

const KNOWN_BUILDINGS = [
  'Magazzino Cittadella',
  'plesso Cittadella',
  'plesso via Meda',
  'Magazzino Chimica sede',
  'Magazzino Estetiste',
  'Magazzino Serra',
  'Magazzino Informatica',
  'Magazzino Cantina',
  'Magazzino Azienda agraria',
  'Magazzino Palestra Cittadella',
  'Magazzino Palestra Meda',
  'Magazzino Cucina Meda',
  'Magazzino detersivi Meda',
  'Palestra Cittadella',
  'Palestra Meda',
  'Laboratorio Serra',
  'Laboratorio Chimica',
  'Laboratorio Estetiste',
  'Laboratorio Cucina',
  'Laboratorio Sala',
  'Laboratorio Informatica',
  'Crisba'
];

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

export function normalizeIsoDate(raw?: string | null): string {
  if (!raw) return '';
  const cleaned = String(raw).trim();
  if (!cleaned) return '';

  // YYYY-MM-DD
  const isoMatch = cleaned.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const mm = m.padStart(2, '0');
    const dd = d.padStart(2, '0');
    if (Number(mm) >= 1 && Number(mm) <= 12 && Number(dd) >= 1 && Number(dd) <= 31) {
      return `${y}-${mm}-${dd}`;
    }
  }

  // DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const itMatch = cleaned.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/);
  if (itMatch) {
    const d = itMatch[1].padStart(2, '0');
    const m = itMatch[2].padStart(2, '0');
    let y = itMatch[3];
    if (y.length === 2) y = `20${y}`;
    if (Number(m) >= 1 && Number(m) <= 12 && Number(d) >= 1 && Number(d) <= 31) {
      return `${y}-${m}-${d}`;
    }
  }

  // "12 novembre 2026"
  const textMatch = cleaned.toLowerCase().match(/(\d{1,2})\s+([a-zà]+)\s+(\d{4})/);
  if (textMatch) {
    const d = textMatch[1].padStart(2, '0');
    const m = ITALIAN_MONTHS[textMatch[2]];
    const y = textMatch[3];
    if (m && Number(d) >= 1 && Number(d) <= 31) {
      return `${y}-${m}-${d}`;
    }
  }

  return '';
}

function normalizeCategory(raw?: string, itemName = ''): ParsedItemCategory {
  const val = String(raw || '').trim().toLowerCase();
  if (VALID_CATEGORIES.includes(val as ParsedItemCategory)) {
    return val as ParsedItemCategory;
  }

  const hint = `${val} ${itemName}`.toLowerCase();
  if (/(detersiv|candeggina|sapone|igien|carta igienica|scottex|guanti|sacch|disinfett|pulizi|sanific)/.test(hint)) {
    return 'igiene_sanificazione';
  }
  if (/(toner|cartucc|computer|pc|laptop|monitor|tastier|mouse|cavo|hdmi|usb|stampante|informatic|tablet|digitale)/.test(hint)) {
    return 'informatica_digitale';
  }
  if (/(reagent|provett|beuta|vetreria|chimic|microscop|serra|laboratorio|estetic|cucina|farina|olio|derrate|aliment)/.test(hint)) {
    return 'laboratorio_scienze';
  }
  if (/(cerott|garza|disinfettante cutaneo|pronto soccorso|benda|ghiaccio|farmac|defibrill)/.test(hint)) {
    return 'pronto_soccorso';
  }
  if (/(sedia|banco|scrivania|armadio|lampad|manutenz|vite|pennello|vernice|attrezz|arred|lucchett)/.test(hint)) {
    return 'arredi_manutenzione';
  }
  return 'cancelleria';
}

function normalizeBuilding(raw?: string, hintText = ''): string {
  const val = String(raw || '').trim();
  const exact = KNOWN_BUILDINGS.find(b => b.toLowerCase() === val.toLowerCase());
  if (exact) return exact;

  const combined = `${val} ${hintText}`.toLowerCase();
  if (combined.includes('meda') && (combined.includes('cucina') || combined.includes('albergh') || combined.includes('sala'))) {
    return 'Magazzino Cucina Meda';
  }
  if (combined.includes('meda') && (combined.includes('detersiv') || combined.includes('puliz') || combined.includes('igien'))) {
    return 'Magazzino detersivi Meda';
  }
  if (combined.includes('meda') && combined.includes('palestra')) {
    return 'Magazzino Palestra Meda';
  }
  if (combined.includes('meda')) {
    return 'plesso via Meda';
  }
  if (combined.includes('chimica')) return 'Magazzino Chimica sede';
  if (combined.includes('estet')) return 'Magazzino Estetiste';
  if (combined.includes('serra')) return 'Magazzino Serra';
  if (combined.includes('agraria')) return 'Magazzino Azienda agraria';
  if (combined.includes('cantina')) return 'Magazzino Cantina';
  if (combined.includes('informatic')) return 'Magazzino Informatica';
  if (combined.includes('crisba')) return 'Crisba';
  if (combined.includes('palestra')) return 'Magazzino Palestra Cittadella';
  return 'plesso Cittadella';
}

function normalizePriority(raw?: string): ParsedRequestPriority {
  const val = String(raw || '').trim().toLowerCase();
  if (VALID_PRIORITIES.includes(val as ParsedRequestPriority)) {
    return val as ParsedRequestPriority;
  }
  if (val.includes('indiff') || val.includes('immediat') || val.includes('crit')) return 'indifferibile';
  if (val.includes('urgen') || val.includes('alta')) return 'urgente';
  return 'normale';
}

export class PdfOrderParserError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = 'PdfOrderParserError';
    this.status = status;
  }
}

export async function parseOrderPdfWithGemini(params: {
  fileBase64: string;
  fileName?: string;
  mimeType?: string;
}): Promise<ParseOrderPdfResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new PdfOrderParserError(
      'Chiave API Gemini (GEMINI_API_KEY) non configurata sul server. Verifica Settings > Secrets.',
      500
    );
  }

  const cleanBase64 = params.fileBase64
    .replace(/^data:application\/pdf;base64,/i, '')
    .replace(/^data:[^;]+;base64,/i, '')
    .trim();

  if (!cleanBase64) {
    throw new PdfOrderParserError('Il file PDF inviato è vuoto o non leggibile.', 400);
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
  });

  const prompt = `Sei un assistente amministrativo e di magazzino dell'I.S.I.S. "Leopoldo II di Lorena" (Grosseto).
Analizza il documento PDF allegato ("${params.fileName || 'ordini.pdf'}") contenente uno o più ordini, buoni d'ordine, elenchi o richieste di materiali/prodotti.

COMPITO:
Estrai TUTTI gli articoli/beni presenti nel documento e trasformali in singole righe per la "Scheda Richiesta da Magazzino".

REGOLE DI ESTRAZIONE E ORDINE CRONOLOGICO (FONDAMENTALE):
1. Estrai ogni singolo bene o riga prodotto presente nel PDF senza tralasciare nulla, anche se più prodotti compaiono sulla stessa riga o in un elenco testuale semplice (es. "NOMI.BULLONI 100 VITI 50 DETERSIVI 80" -> 1: BULLONI qty 100, 2: VITI qty 50, 3: DETERSIVI qty 80).
2. Per ciascuna riga estrai esplicitamente:
   - "itemCode": il codice articolo/prodotto/MEPA/fornitore presente sulla riga (es. "ART-012", "COD. 458", "80012345"), oppure "" se non presente;
   - "itemName": il nome/descrizione completa del prodotto (senza prefissi di intestazione elenco come "NOMI." o "ELENCO:" e senza perdere dettagli utili);
   - "quantity": la quantità numerica intera positiva >= 1. Non estrarre prezzi o importi economici (la valorizzazione spetta all'assistente amministrativo).
3. Per ciascuna riga, individua la data associata all'ordine o alla richiesta (formato obbligatorio YYYY-MM-DD). Se un ordine ha una data in intestazione e più articoli sotto di esso, assegna quella data a tutti gli articoli di quell'ordine. Se non è indicata alcuna data nel documento, lascia requestDate = "".
4. Assegna a "sequenceIndex" un numero intero progressivo (0, 1, 2, ...) che rispecchi ESATTAMENTE l'ordine cronologico delle richieste dalla più vecchia alla più recente; se non ci sono date o a parità di data, mantieni RIGOROSAMENTE l'esatto ordine in cui i prodotti compaiono nella lista del PDF (dall'alto verso il basso e da sinistra verso destra).
5. Normalizza "unit" in unità brevi italiane (es. "pz", "risme", "scatole", "flaconi", "confezioni", "kg", "litri", "rotoli", "kit").
6. Scegli "category" esclusivamente tra:
   - cancelleria
   - igiene_sanificazione
   - informatica_digitale
   - laboratorio_scienze
   - pronto_soccorso
   - arredi_manutenzione
7. Scegli "targetBuilding" scegliendo il plesso/magazzino più coerente tra: ${KNOWN_BUILDINGS.join(', ')}. Se non specificato, usa "plesso Cittadella".
8. Scegli "priority" esclusivamente tra: normale, urgente, indifferibile.
9. In "orderRef" inserisci eventuali riferimenti ordine/protocollo/fornitore/reparto (es. "Ord. 14/2026 - Ditta XYZ") se presenti, altrimenti "".
10. In "reason" scrivi una breve motivazione chiara per la richiesta di magazzino (es. reintegro/fabbisogno laboratorio/ufficio).

Restituisci esclusivamente JSON valido conforme allo schema.`;

  try {
    let response: any;
    let lastAttemptError: any = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: [
            {
              inlineData: {
                data: cleanBase64,
                mimeType: params.mimeType === 'application/pdf' ? 'application/pdf' : 'application/pdf'
              }
            },
            prompt
          ],
          config: {
            temperature: 0.1,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                documentTitle: {
                  type: Type.STRING,
                  description: 'Titolo sintetico o oggetto del PDF analizzato'
                },
                requests: {
                  type: Type.ARRAY,
                  description: 'Elenco delle singole richieste estratte in ordine cronologico crescente',
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      sequenceIndex: { type: Type.INTEGER },
                      requestDate: { type: Type.STRING },
                      orderRef: { type: Type.STRING },
                      itemCode: { type: Type.STRING },
                      itemName: { type: Type.STRING },
                      quantity: { type: Type.NUMBER },
                      unit: { type: Type.STRING },
                      category: {
                        type: Type.STRING,
                        enum: VALID_CATEGORIES
                      },
                      targetBuilding: { type: Type.STRING },
                      priority: {
                        type: Type.STRING,
                        enum: VALID_PRIORITIES
                      },
                      reason: { type: Type.STRING }
                    },
                    required: ['sequenceIndex', 'itemCode', 'itemName', 'quantity', 'unit', 'category', 'targetBuilding', 'priority', 'reason']
                  }
                }
              },
              required: ['documentTitle', 'requests']
            }
          }
        });
        lastAttemptError = null;
        break;
      } catch (callErr: any) {
        lastAttemptError = callErr;
        const callStatus = Number(callErr?.status) || Number(callErr?.code) || 0;
        const callMsg = String(callErr?.message || '');
        const isTransient503 = callStatus === 503 || callMsg.includes('"code":503') || callMsg.includes('UNAVAILABLE');
        if (attempt === 0 && isTransient503) {
          await new Promise(resolve => setTimeout(resolve, 1200));
          continue;
        }
        throw callErr;
      }
    }
    if (lastAttemptError) {
      throw lastAttemptError;
    }

    const rawText = (response?.text ?? '').trim();
    if (!rawText) {
      throw new PdfOrderParserError('Il modello non ha restituito dati leggibili dal PDF caricato.', 502);
    }

    let parsedJson: any;
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new PdfOrderParserError('Risposta non valida durante la lettura strutturata del PDF.', 502);
      }
      parsedJson = JSON.parse(jsonMatch[0]);
    }

    const rawItems = Array.isArray(parsedJson?.requests) ? parsedJson.requests : [];
    const normalizedItems: ParsedPdfOrderRequestItem[] = rawItems
      .map((item: any, idx: number) => {
        const itemCode = String(item?.itemCode || '').trim();
        const itemName = String(item?.itemName || '').trim();
        if (!itemName && !itemCode) return null;

        const requestDate = normalizeIsoDate(item?.requestDate);
        const orderRef = String(item?.orderRef || '').trim();
        const qtyRaw = Number(item?.quantity);
        const quantity = Number.isFinite(qtyRaw) && qtyRaw > 0 ? Math.max(1, Math.round(qtyRaw)) : 1;
        const unit = String(item?.unit || 'pz').trim() || 'pz';
        const seq = Number.isFinite(Number(item?.sequenceIndex)) ? Number(item.sequenceIndex) : idx;
        const rawReason = String(item?.reason || '').trim();
        const resolvedName = itemName || itemCode;
        const targetBuilding = normalizeBuilding(item?.targetBuilding, `${resolvedName} ${orderRef} ${rawReason}`);

        return {
          sequenceIndex: seq,
          requestDate,
          orderRef,
          itemCode,
          itemName: resolvedName,
          quantity,
          unit,
          category: normalizeCategory(item?.category, resolvedName),
          targetBuilding,
          priority: normalizePriority(item?.priority),
          reason: rawReason || 'Richiesta da ordine PDF importato'
        };
      })
      .filter((x: ParsedPdfOrderRequestItem | null): x is ParsedPdfOrderRequestItem => x !== null);

    // Ordinamento cronologico rigoroso: date valide dalla più vecchia alla più recente,
    // poi eventuale ordine originale di apparizione nel PDF.
    normalizedItems.sort((a, b) => {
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

    // Rinumera sequenceIndex in modo contiguo dopo l'ordinamento
    const finalItems = normalizedItems.map((item, idx) => ({
      ...item,
      sequenceIndex: idx + 1
    }));

    if (finalItems.length === 0) {
      throw new PdfOrderParserError(
        'Nessuna riga ordine o prodotto riconosciuta nel PDF. Verifica che il file contenga testo o tabelle leggibili.',
        422
      );
    }

    return {
      documentTitle: String(parsedJson?.documentTitle || params.fileName || 'Ordini PDF').trim(),
      requests: finalItems
    };
  } catch (err: any) {
    if (err instanceof PdfOrderParserError) {
      throw err;
    }
    const status = Number(err?.status) || Number(err?.code) || 500;
    const msg = String(err?.message || err || 'Errore sconosciuto');

    if (status === 403 || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID') || (status === 400 && msg.includes('API key'))) {
      throw new PdfOrderParserError(
        'Chiave API non valida o permessi mancanti. Controlla GEMINI_API_KEY in Settings > Secrets.',
        403
      );
    }
    if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
      throw new PdfOrderParserError(
        'Quota richieste temporaneamente esaurita. Riprova tra qualche istante.',
        429
      );
    }
    if (status === 503 || msg.includes('"code":503') || msg.includes('UNAVAILABLE')) {
      throw new PdfOrderParserError(
        'Il servizio di lettura PDF è momentaneamente sovraccarico (503). Attendi qualche secondo e riprova.',
        503
      );
    }
    throw new PdfOrderParserError(`Errore durante la lettura del PDF: ${msg}`, status >= 400 && status < 600 ? status : 500);
  }
}
