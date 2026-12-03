import { ItemCategory, RequestPriority } from '../types';
import { extractOrdersFromPdfInBrowser } from './clientPdfExtractor';

export interface ParsedPdfOrderRow {
  sequenceIndex: number;
  requestDate: string;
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

export interface ParsedPdfOrderResponse {
  documentTitle: string;
  requests: ParsedPdfOrderRow[];
  extractionSource?: 'local' | 'server';
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Impossibile decodificare il contenuto del PDF.'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('Errore durante la lettura locale del file PDF.'));
    reader.readAsDataURL(file);
  });
}

export async function parseOrderPdfFile(file: File): Promise<ParsedPdfOrderResponse> {
  const isPdf =
    file.type === 'application/pdf' ||
    file.name.toLowerCase().endsWith('.pdf');

  if (!isPdf) {
    throw new Error('Seleziona un file in formato PDF (.pdf).');
  }

  const maxBytes = 15 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('Il file PDF supera il limite di 15 MB.');
  }

  // 1. Estrazione diretta lato browser con pdfjs-dist (istantanea, immune da errori 200 HTML / 503 proxy)
  let localResult: Awaited<ReturnType<typeof extractOrdersFromPdfInBrowser>> | null = null;
  try {
    localResult = await extractOrdersFromPdfInBrowser(file);
    if (localResult.requests.length > 0) {
      return {
        documentTitle: localResult.documentTitle || file.name,
        requests: localResult.requests,
        extractionSource: 'local'
      };
    }
  } catch (localErr) {
    console.warn('Estrazione PDF locale non riuscita, passo al fallback server:', localErr);
  }

  // 2. Fallback server-side (utile per PDF scansionati/immagine o layout complessi)
  const fileBase64 = await readFileAsBase64(file);
  const response = await fetch('/api/parse-order-pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileBase64,
      fileName: file.name,
      mimeType: 'application/pdf'
    })
  });

  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const rawText = await response.text();

  let payload: any = null;
  if (rawText) {
    try {
      payload = JSON.parse(rawText);
    } catch {
      payload = null;
    }
  }

  if (!response.ok || !payload?.success) {
    if (payload?.error) {
      throw new Error(String(payload.error));
    }
    const looksLikeHtml =
      contentType.includes('text/html') ||
      rawText.trim().startsWith('<!') ||
      rawText.trim().toLowerCase().startsWith('<html');

    if (response.status === 200 && looksLikeHtml) {
      if (localResult && !localResult.hasSelectableText) {
        throw new Error(
          'Il PDF sembra una scansione/immagine senza testo selezionabile e l\'endpoint server OCR non è raggiungibile da questo link. Usa un PDF digitale con testo selezionabile oppure ripubblica/ricarica la pagina.'
        );
      }
      throw new Error(
        'Nessuna riga ordine riconosciuta nel PDF in locale e il server ha restituito HTML (HTTP 200). Verifica che il PDF contenga una tabella o elenco con nome prodotto, eventuale codice e quantità.'
      );
    }

    throw new Error(
      `Errore server (${response.status}) durante l'elaborazione del PDF${rawText && !looksLikeHtml ? `: ${rawText.slice(0, 140)}` : '.'}`
    );
  }

  const serverRequests: ParsedPdfOrderRow[] = (Array.isArray(payload.requests) ? payload.requests : []).map((r: any, idx: number) => ({
    sequenceIndex: Number(r.sequenceIndex) || idx + 1,
    requestDate: String(r.requestDate || ''),
    orderRef: String(r.orderRef || ''),
    itemCode: String(r.itemCode || ''),
    itemName: String(r.itemName || ''),
    quantity: Math.max(1, Number(r.quantity) || 1),
    unit: String(r.unit || 'pz'),
    category: r.category || 'cancelleria',
    targetBuilding: String(r.targetBuilding || 'plesso Cittadella'),
    priority: r.priority || 'normale',
    reason: String(r.reason || '')
  }));

  return {
    documentTitle: String(payload.documentTitle || file.name),
    requests: serverRequests,
    extractionSource: 'server'
  };
}
