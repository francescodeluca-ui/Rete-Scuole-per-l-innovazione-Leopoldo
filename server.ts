import express from 'express';
import { createServer as createViteServer } from 'vite';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parseOrderPdfWithGemini, PdfOrderParserError } from './server/parseOrderPdf.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, '.data');
const DATA_FILE = path.join(DATA_DIR, 'shared_store.json');

// Assicura l'esistenza della cartella dati
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

interface SharedStore {
  requests: any[];
  lastUpdated: string;
}

// Inizializza o carica archivio condiviso sul server
function readStore(): SharedStore {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const content = fs.readFileSync(DATA_FILE, 'utf-8');
      return JSON.parse(content);
    }
  } catch (err) {
    console.error('Errore lettura shared_store.json:', err);
  }

  // Inizializza con archivio vuoto pronto per sole richieste reali
  const defaultStore: SharedStore = {
    requests: [],
    lastUpdated: new Date().toISOString()
  };

  writeStore(defaultStore);
  return defaultStore;
}

function writeStore(store: SharedStore) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf-8');
  } catch (err) {
    console.error('Errore scrittura shared_store.json:', err);
  }
}

async function startServer() {
  const app = express();
  // In AI Studio (ais-dev / ais-pre) il server deve ascoltare sulla porta 3000; su Cloud Run standalone usa process.env.PORT (8080)
  const isAiStudioSandbox = (process.env.K_SERVICE || '').startsWith('ais-');
  const PORT = !isAiStudioSandbox && process.env.PORT ? Number(process.env.PORT) : 3000;

  app.use(express.json({ limit: '25mb' }));

  // API 1: Recupero richieste condivise
  app.get('/api/requests', (_req, res) => {
    const store = readStore();
    res.json({
      success: true,
      requests: store.requests,
      lastUpdated: store.lastUpdated,
      count: store.requests.length
    });
  });

  // API 2: Creazione nuova richiesta da parte del magazziniere
  app.post('/api/requests', (req, res) => {
    const newRequest = req.body;
    if (!newRequest || !newRequest.itemName) {
      return res.status(400).json({ error: 'Dati richiesta non validi' });
    }

    const store = readStore();
    // Inserisci in cima
    const existingIndex = store.requests.findIndex(r => r.id === newRequest.id);
    if (existingIndex >= 0) {
      store.requests[existingIndex] = { ...store.requests[existingIndex], ...newRequest };
    } else {
      store.requests.unshift(newRequest);
    }
    store.lastUpdated = new Date().toISOString();
    writeStore(store);

    res.json({
      success: true,
      request: newRequest,
      allRequests: store.requests,
      lastUpdated: store.lastUpdated
    });
  });

  // API 3: Creazione batch / multipla di richieste
  app.post('/api/requests/batch', (req, res) => {
    const { batch } = req.body;
    if (!Array.isArray(batch) || batch.length === 0) {
      return res.status(400).json({ error: 'Nessuna richiesta nel batch' });
    }

    const store = readStore();
    for (const reqItem of batch) {
      const idx = store.requests.findIndex(r => r.id === reqItem.id);
      if (idx >= 0) {
        store.requests[idx] = { ...store.requests[idx], ...reqItem };
      } else {
        store.requests.unshift(reqItem);
      }
    }
    store.lastUpdated = new Date().toISOString();
    writeStore(store);

    res.json({
      success: true,
      addedCount: batch.length,
      allRequests: store.requests,
      lastUpdated: store.lastUpdated
    });
  });

  // API 4: Aggiornamento stato o valorizzazione richiesta (da parte di Assistente Amm o DSGA)
  app.put('/api/requests/:id', (req, res) => {
    const { id } = req.params;
    const updates = req.body;
    const store = readStore();

    const idx = store.requests.findIndex(r => r.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Richiesta non trovata' });
    }

    store.requests[idx] = {
      ...store.requests[idx],
      ...updates
    };
    store.lastUpdated = new Date().toISOString();
    writeStore(store);

    res.json({
      success: true,
      request: store.requests[idx],
      allRequests: store.requests,
      lastUpdated: store.lastUpdated
    });
  });

  // API 4b: Eliminazione singola richiesta
  app.delete('/api/requests/:id', (req, res) => {
    const { id } = req.params;
    const store = readStore();
    const nextRequests = store.requests.filter(r => r.id !== id);
    if (nextRequests.length !== store.requests.length) {
      store.requests = nextRequests;
      store.lastUpdated = new Date().toISOString();
      writeStore(store);
    }
    res.json({
      success: true,
      allRequests: store.requests,
      lastUpdated: store.lastUpdated
    });
  });

  // API 5: Sincronizzazione completa (full sync / backup / seed)
  app.post('/api/sync', (req, res) => {
    const { requests } = req.body;
    if (Array.isArray(requests)) {
      const store = readStore();
      // Unisci le richieste esistenti con quelle inviate per non perdere nulla
      const mergedMap = new Map();
      // Prima metti quelle esistenti sul server
      store.requests.forEach(r => mergedMap.set(r.id, r));
      // Poi sovrascrivi / aggiungi quelle del client
      requests.forEach(r => mergedMap.set(r.id, r));

      store.requests = Array.from(mergedMap.values()).sort((a, b) => {
        const dateA = a.requestedDate || '';
        const dateB = b.requestedDate || '';
        return dateB.localeCompare(dateA);
      });
      store.lastUpdated = new Date().toISOString();
      writeStore(store);

      return res.json({
        success: true,
        requests: store.requests,
        lastUpdated: store.lastUpdated
      });
    }

    const store = readStore();
    res.json({
      success: true,
      requests: store.requests,
      lastUpdated: store.lastUpdated
    });
  });

  // API 6: Azzeramento completo demo richieste (per sole richieste reali)
  app.post('/api/requests/clear', (_req, res) => {
    const store = {
      requests: [],
      lastUpdated: new Date().toISOString()
    };
    writeStore(store);
    res.json({
      success: true,
      message: 'Archivio richieste azzerato. Pronto per sole richieste reali.',
      requests: [],
      lastUpdated: store.lastUpdated
    });
  });

  // API 7: Analisi PDF ordini/richieste tramite Gemini API server-side
  app.post('/api/parse-order-pdf', async (req, res) => {
    try {
      const { fileBase64, fileName, mimeType } = req.body || {};
      if (typeof fileBase64 !== 'string' || !fileBase64.trim()) {
        return res.status(400).json({ error: 'Contenuto PDF mancante o non valido.' });
      }
      // Limite ~20 MB in formato raw (~27 MB in base64)
      if (fileBase64.length > 28 * 1024 * 1024) {
        return res.status(413).json({ error: 'Il file PDF supera la dimensione massima consentita (15 MB).' });
      }

      const result = await parseOrderPdfWithGemini({
        fileBase64,
        fileName: typeof fileName === 'string' ? fileName : 'ordini.pdf',
        mimeType: typeof mimeType === 'string' ? mimeType : 'application/pdf'
      });

      return res.json({
        success: true,
        ...result
      });
    } catch (err: any) {
      const status = err instanceof PdfOrderParserError ? err.status : 500;
      const message = err?.message || 'Errore imprevisto durante la lettura del PDF.';
      console.error('[parse-order-pdf] Errore:', message);
      return res.status(status).json({ error: message });
    }
  });

  app.get('/health', (_req, res) => {
    res.status(200).json({ ok: true });
  });

  // Integrazione Vite Dev Server in modalità middleware o fallback produzione
  const distPath = path.join(__dirname, 'dist');
  const indexHtmlPath = path.join(distPath, 'index.html');

  if ((process.env.NODE_ENV === 'production' || !isAiStudioSandbox) && fs.existsSync(indexHtmlPath)) {
    // In produzione (es. Deploy to Cloud Run) serve i file compilati dalla cartella dist
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(indexHtmlPath);
    });
  } else {
    // In sviluppo (o se dist non è presente in produzione), usa Vite per servire la SPA.
    // Inizializza Vite senza bloccare app.listen(3000) e disabilita HMR/watch per evitare conflitti sulla porta 24678.
    const vitePromise = createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        watch: null,
        allowedHosts: true
      },
      appType: 'spa'
    });

    vitePromise.catch((err) => {
      console.error('Errore inizializzazione Vite middleware:', err);
    });

    app.use(async (req, res, next) => {
      if (req.originalUrl.startsWith('/api/') || req.originalUrl === '/health') {
        return next();
      }
      try {
        const vite = await vitePromise;
        return vite.middlewares(req, res, next);
      } catch (err) {
        return next(err);
      }
    });

    // Fallback esplicito per tutte le route non-API per evitare qualsiasi 404
    app.get('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api/') || req.originalUrl === '/health') {
        return next();
      }
      try {
        const vite = await vitePromise;
        const url = req.originalUrl;
        const templatePath = path.join(__dirname, 'index.html');
        if (fs.existsSync(templatePath)) {
          let template = fs.readFileSync(templatePath, 'utf-8');
          template = await vite.transformIndexHtml(url, template);
          res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
        } else {
          next();
        }
      } catch (e) {
        next(e);
      }
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Magazzino Facile] Server Express avviato su http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Errore avvio server:', err);
  process.exit(1);
});
