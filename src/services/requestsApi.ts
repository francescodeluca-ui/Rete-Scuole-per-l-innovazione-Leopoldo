import { ReintegrationRequest } from '../types';
import {
  saveLandingRequest,
  saveBatchLandingRequests,
  updateLandingRequest as firestoreUpdateRequest,
  deleteLandingRequest as firestoreDeleteRequest,
  subscribeToLandingRequests,
  fetchLandingRequests,
  LANDING_DB_INFO
} from './firebase';

const SYNC_CHANNEL_NAME = 'magazzino_facile_realtime_bus';
let broadcastChannel: BroadcastChannel | null = null;

try {
  if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
    broadcastChannel = new BroadcastChannel(SYNC_CHANNEL_NAME);
  }
} catch (e) {
  console.warn('BroadcastChannel non disponibile:', e);
}

export function broadcastRequestUpdate(
  type: 'NEW_REQUEST' | 'UPDATE_REQUEST' | 'BATCH_REQUEST' | 'STORAGE_UPDATE' | 'DELETE_REQUEST',
  data: any
) {
  try {
    if (broadcastChannel) {
      broadcastChannel.postMessage({ type, data, timestamp: Date.now() });
    }
  } catch (e) {
    console.warn('Errore broadcast:', e);
  }
}

export function subscribeToRealtimeUpdates(callback: (event: { type: string; data: any }) => void): () => void {
  // 1. Iscrizione a Firestore Landing Database (Database di atterraggio multi-utente / multi-profilo)
  const unsubscribeFirestore = subscribeToLandingRequests((remoteRequests) => {
    callback({ type: 'FIRESTORE_SNAPSHOT', data: remoteRequests });
  });

  // 2. Iscrizione a BroadcastChannel locale per instant tab updates
  const handleMessage = (event: MessageEvent) => {
    if (event.data) {
      callback(event.data);
    }
  };

  if (broadcastChannel) {
    broadcastChannel.addEventListener('message', handleMessage);
  }

  // 3. Fallback con storage event
  const handleStorage = (e: StorageEvent) => {
    if (e.key === 'magazzino_requests' && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue);
        callback({ type: 'STORAGE_UPDATE', data: parsed });
      } catch {}
    }
  };
  window.addEventListener('storage', handleStorage);

  return () => {
    unsubscribeFirestore();
    if (broadcastChannel) {
      broadcastChannel.removeEventListener('message', handleMessage);
    }
    window.removeEventListener('storage', handleStorage);
  };
}

/**
 * Recupera tutte le richieste dal Database di Atterraggio Firestore (con fallback su server locale)
 */
export async function fetchSharedRequests(): Promise<ReintegrationRequest[] | null> {
  // 1. Prova prima direttamente dal database di atterraggio Firestore
  try {
    const firestoreReqs = await fetchLandingRequests();
    if (firestoreReqs && firestoreReqs.length > 0) {
      return firestoreReqs;
    }
  } catch (err) {
    console.warn('Lettura diretta Firestore non riuscita, provo API di atterraggio:', err);
  }

  // 2. Fallback su API Express
  try {
    const res = await fetch('/api/requests', {
      headers: { 'Accept': 'application/json' },
      cache: 'no-store'
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (json && Array.isArray(json.requests) && json.requests.length > 0) {
      return json.requests as ReintegrationRequest[];
    }
  } catch (err) {
    // Ritorna null per indicare che non è stato possibile contattare l'API remota
  }
  return null;
}

/**
 * Salva una nuova richiesta del magazziniere:
 * Scrive contemporaneamente sul Database di Atterraggio Firestore e sul server Express
 */
export async function postSharedRequest(request: ReintegrationRequest): Promise<ReintegrationRequest[]> {
  // 1. Invia broadcast locale immediato
  broadcastRequestUpdate('NEW_REQUEST', request);

  // 2. Salva sul Database di Atterraggio Firestore (permette a tutti i terzi profilati di riceverla istantaneamente)
  saveLandingRequest(request).catch(err => {
    console.warn('Errore salvataggio richiesta su Firestore di atterraggio:', err);
  });

  // 3. Salva anche sul server Express locale per ridondanza
  try {
    const res = await fetch('/api/requests', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(request)
    });
    if (res.ok) {
      const json = await res.json();
      if (json && Array.isArray(json.allRequests)) {
        return json.allRequests;
      }
    }
  } catch (err) {
    console.warn('Errore salvataggio server locale richiesta, uso storage Firestore:', err);
  }
  return [];
}

/**
 * Salva un batch di richieste del magazziniere sia su Firestore che sul server Express
 */
export async function postBatchSharedRequests(batch: ReintegrationRequest[]): Promise<ReintegrationRequest[]> {
  broadcastRequestUpdate('BATCH_REQUEST', batch);

  // Salva sul Database di Atterraggio Firestore
  saveBatchLandingRequests(batch).catch(err => {
    console.warn('Errore salvataggio batch su Firestore di atterraggio:', err);
  });

  try {
    const res = await fetch('/api/requests/batch', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ batch })
    });
    if (res.ok) {
      const json = await res.json();
      if (json && Array.isArray(json.allRequests)) {
        return json.allRequests;
      }
    }
  } catch (err) {
    console.warn('Errore salvataggio batch su server:', err);
  }
  return [];
}

/**
 * Aggiorna una richiesta (es. preventivo assistente amministrativo, visto DSGA, CIG ordine)
 */
export async function updateSharedRequest(id: string, updates: Partial<ReintegrationRequest>): Promise<ReintegrationRequest | null> {
  broadcastRequestUpdate('UPDATE_REQUEST', { id, updates });

  // Aggiorna sul Database di Atterraggio Firestore
  firestoreUpdateRequest(id, updates).catch(err => {
    console.warn('Errore aggiornamento su Firestore di atterraggio:', err);
  });

  try {
    const res = await fetch(`/api/requests/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(updates)
    });
    if (res.ok) {
      const json = await res.json();
      return json.request || null;
    }
  } catch (err) {
    console.warn('Errore aggiornamento su server:', err);
  }
  return null;
}

/**
 * Sincronizza l'intero archivio
 */
export async function syncAllRequestsToServer(requests: ReintegrationRequest[]): Promise<ReintegrationRequest[]> {
  try {
    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ requests })
    });
    if (res.ok) {
      const json = await res.json();
      if (json && Array.isArray(json.requests)) {
        return json.requests;
      }
    }
  } catch (err) {
    // Ignora errori offline
  }
  return requests;
}

/**
 * Elimina una singola richiesta da Firestore e dal server Express locale
 */
export async function deleteSharedRequest(id: string): Promise<boolean> {
  broadcastRequestUpdate('DELETE_REQUEST', { id });

  let firestoreOk = false;
  try {
    firestoreOk = await firestoreDeleteRequest(id);
  } catch (err) {
    console.warn('Errore eliminazione richiesta su Firestore di atterraggio:', err);
  }

  try {
    const res = await fetch(`/api/requests/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'Accept': 'application/json' }
    });
    return res.ok || firestoreOk;
  } catch (err) {
    console.warn('Errore eliminazione richiesta su server:', err);
    return firestoreOk;
  }
}

/**
 * Azzera tutte le richieste dal server e da Firestore per garantire l'avvio con sole richieste reali
 */
export async function clearSharedRequests(): Promise<boolean> {
  broadcastRequestUpdate('STORAGE_UPDATE', []);
  try {
    const res = await fetch('/api/requests/clear', {
      method: 'POST',
      headers: { 'Accept': 'application/json' }
    });
    return res.ok;
  } catch (err) {
    console.warn('Errore clear richieste server:', err);
    return false;
  }
}
