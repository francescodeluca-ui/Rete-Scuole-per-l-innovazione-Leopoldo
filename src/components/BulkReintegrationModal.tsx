import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Copy,
  Send,
  AlertTriangle,
  CheckCircle2,
  Printer,
  Layers,
  FileUp,
  Loader2,
  ArrowUpDown,
  Calendar
} from 'lucide-react';
import {
  InventoryItem,
  ItemCategory,
  RequestPriority,
  ReintegrationRequest,
  UserRole
} from '../types';
import { CATEGORY_LABELS, SCHOOL_BUILDINGS } from '../data/mockData';
import { classifyWarehouse, getWarehouseBadgeInfo } from '../utils/warehouseClassifier';
import { parseOrderPdfFile } from '../utils/pdfOrderParser';
import { getHighestRequestNumber, formatRequestCode } from '../utils/codeGenerators';

const MAX_BULK_ROWS = 200;

export interface BulkRequestRow {
  id: string;
  itemId?: string;
  itemCode?: string;
  itemName: string;
  category: ItemCategory;
  targetBuilding: string;
  requestedQty: number;
  unit: string;
  priority: RequestPriority;
  reason: string;
  sourceDate?: string; // YYYY-MM-DD (data cronologica da PDF o manuale)
  orderRef?: string;   // Riferimento ordine/documento PDF
  sequenceIndex?: number;
}

export type BulkSubmittedRequest = Omit<
  ReintegrationRequest,
  'id' | 'requestCode' | 'requestedDate' | 'status'
> & {
  requestedDate?: string;
};

interface BulkReintegrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: InventoryItem[];
  existingRequests?: ReintegrationRequest[];
  currentRole: UserRole;
  currentSchoolYear?: string;
  requesterName?: string;
  canImportPdf?: boolean;
  initialOpenPdfPanel?: boolean;
  onNotify?: (title: string, message: string, type?: 'success' | 'info' | 'alert') => void;
  onSubmitBatchRequests: (requests: BulkSubmittedRequest[]) => void;
}

const DEFAULT_ROW = (): BulkRequestRow => ({
  id: `row-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
  itemName: '',
  category: 'cancelleria',
  targetBuilding: 'plesso Cittadella',
  requestedQty: 10,
  unit: 'pz',
  priority: 'normale',
  reason: 'Reintegro scorte per fabbisogno didattico',
  sourceDate: '',
  orderRef: ''
});

function formatItalianDate(isoDate?: string): string {
  if (!isoDate) return '';
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return isoDate;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function sortRowsChronologically(inputRows: BulkRequestRow[]): BulkRequestRow[] {
  return [...inputRows]
    .map((row, idx) => ({ row, originalIdx: idx }))
    .sort((a, b) => {
      const dateA = (a.row.sourceDate || '').trim();
      const dateB = (b.row.sourceDate || '').trim();
      if (dateA && dateB) {
        const cmp = dateA.localeCompare(dateB);
        if (cmp !== 0) return cmp;
      } else if (dateA && !dateB) {
        return -1;
      } else if (!dateA && dateB) {
        return 1;
      }
      return a.originalIdx - b.originalIdx;
    })
    .map(entry => entry.row);
}

function findMatchingInventoryItem(
  items: InventoryItem[],
  rawName: string,
  rawCode?: string
): InventoryItem | undefined {
  const codeNeedle = (rawCode || '').trim().toLowerCase();
  if (codeNeedle) {
    const byCode = items.find(i => i.code.trim().toLowerCase() === codeNeedle);
    if (byCode) return byCode;
  }

  const needle = rawName.trim().toLowerCase();
  if (!needle) return undefined;

  const exact = items.find(
    i => i.name.trim().toLowerCase() === needle || i.code.trim().toLowerCase() === needle
  );
  if (exact) return exact;

  // Corrispondenza parziale solo se univoca e abbastanza specifica (>= 4 caratteri)
  if (needle.length >= 4) {
    const partialMatches = items.filter(i => {
      const iName = i.name.trim().toLowerCase();
      return iName.includes(needle) || (iName.length >= 4 && needle.includes(iName));
    });
    if (partialMatches.length === 1) {
      return partialMatches[0];
    }
  }
  return undefined;
}

export const BulkReintegrationModal: React.FC<BulkReintegrationModalProps> = ({
  isOpen,
  onClose,
  items,
  existingRequests = [],
  currentSchoolYear = '2026/27',
  requesterName,
  canImportPdf = true,
  initialOpenPdfPanel = false,
  onNotify,
  onSubmitBatchRequests
}) => {
  const [rows, setRows] = useState<BulkRequestRow[]>([
    DEFAULT_ROW(),
    DEFAULT_ROW(),
    DEFAULT_ROW()
  ]);
  const [globalBuilding, setGlobalBuilding] = useState<string>('plesso Cittadella');
  const [globalReason, setGlobalReason] = useState<string>('Reintegro scorte per inizio trimestre / anno scolastico');
  const [formError, setFormError] = useState<string>('');

  // Stato caricamento PDF richieste/ordini (abilitato per tutti gli utenti)
  const [pdfPanelOpen, setPdfPanelOpen] = useState<boolean>(false);
  const [pdfImportMode, setPdfImportMode] = useState<'replace' | 'append'>('replace');
  const [isParsingPdf, setIsParsingPdf] = useState<boolean>(false);
  const [pdfError, setPdfError] = useState<string>('');
  const [isDraggingPdf, setIsDraggingPdf] = useState<boolean>(false);
  const [pdfSummary, setPdfSummary] = useState<{
    fileName: string;
    documentTitle: string;
    importedCount: number;
    dateRangeText: string;
  } | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPdfError('');
      setFormError('');
      setPdfPanelOpen(Boolean(canImportPdf && initialOpenPdfPanel));
    }
  }, [isOpen, canImportPdf, initialOpenPdfPanel]);

  if (!isOpen) return null;

  const hasAnyDates = canImportPdf || rows.some(r => Boolean(r.sourceDate));

  // Add 1 row
  const handleAddRow = () => {
    if (rows.length >= MAX_BULK_ROWS) {
      setFormError(`Raggiunto il limite massimo di ${MAX_BULK_ROWS} richieste per scheda.`);
      return;
    }
    setFormError('');
    setRows(prev => [
      ...prev,
      {
        ...DEFAULT_ROW(),
        targetBuilding: globalBuilding,
        reason: globalReason || 'Reintegro scorte per fabbisogno didattico'
      }
    ]);
  };

  // Add multiple rows (5 or 10)
  const handleAddMultipleRows = (count: number) => {
    const availableSpace = MAX_BULK_ROWS - rows.length;
    const toAdd = Math.min(count, availableSpace);
    if (toAdd <= 0) {
      setFormError(`Raggiunto il limite massimo di ${MAX_BULK_ROWS} richieste.`);
      return;
    }
    setFormError('');
    const newRows: BulkRequestRow[] = Array.from({ length: toAdd }, () => ({
      ...DEFAULT_ROW(),
      targetBuilding: globalBuilding,
      reason: globalReason || 'Reintegro scorte per fabbisogno didattico'
    }));
    setRows(prev => [...prev, ...newRows]);
  };

  // Duplicate a row
  const handleDuplicateRow = (index: number) => {
    if (rows.length >= MAX_BULK_ROWS) {
      setFormError(`Raggiunto il limite massimo di ${MAX_BULK_ROWS} richieste.`);
      return;
    }
    const target = rows[index];
    const duplicated: BulkRequestRow = {
      ...target,
      id: `row-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`
    };
    const nextRows = [...rows];
    nextRows.splice(index + 1, 0, duplicated);
    setRows(nextRows);
  };

  // Remove a row
  const handleRemoveRow = (id: string) => {
    if (rows.length <= 1) {
      setFormError('La scheda deve contenere almeno 1 richiesta.');
      return;
    }
    setFormError('');
    setRows(prev => prev.filter(r => r.id !== id));
  };

  // Update specific field of a row
  const handleUpdateRow = (id: string, field: keyof BulkRequestRow, value: any) => {
    setRows(prev => prev.map(row => {
      if (row.id !== id) return row;
      return { ...row, [field]: value };
    }));
  };

  // When an existing inventory item is chosen for a row
  const handleSelectExistingItem = (id: string, selectedName: string) => {
    const matched = items.find(
      i => i.name.toLowerCase() === selectedName.trim().toLowerCase() || i.code.toLowerCase() === selectedName.trim().toLowerCase()
    );

    setRows(prev => prev.map(row => {
      if (row.id !== id) return row;
      if (matched) {
        return {
          ...row,
          itemId: matched.id,
          itemCode: matched.code,
          itemName: matched.name,
          category: matched.category,
          unit: matched.unit,
          targetBuilding: matched.building || row.targetBuilding,
          priority: matched.quantity <= matched.minThreshold ? 'urgente' : row.priority,
          reason: matched.quantity <= matched.minThreshold
            ? `Sottoscorta critica (${matched.quantity} ${matched.unit} su soglia ${matched.minThreshold}). Reintegro immediato.`
            : row.reason
        };
      } else {
        return {
          ...row,
          itemId: undefined,
          itemCode: row.itemCode || '',
          itemName: selectedName
        };
      }
    }));
  };

  // Import all low-stock items automatically
  const handleImportLowStockItems = () => {
    const lowStock = items.filter(i => i.quantity <= i.minThreshold);
    if (lowStock.length === 0) {
      setFormError('Nessun articolo attualmente in sottoscorta critica nell\'inventario.');
      return;
    }

    const newRows: BulkRequestRow[] = lowStock.map(item => ({
      id: `row-${Date.now()}-${item.id}`,
      itemId: item.id,
      itemCode: item.code,
      itemName: item.name,
      category: item.category,
      targetBuilding: item.building || globalBuilding,
      requestedQty: Math.max(item.minThreshold * 2 - item.quantity, 10),
      unit: item.unit,
      priority: 'urgente' as RequestPriority,
      reason: `Sottoscorta critica (${item.quantity} ${item.unit} su soglia ${item.minThreshold}). Reintegro urgente per continuità didattica.`,
      sourceDate: ''
    })).slice(0, MAX_BULK_ROWS);

    setRows(newRows);
    setFormError('');
  };

  // Ordina manualmente o post-importazione le righe in ordine cronologico
  const handleSortChronological = () => {
    setRows(prev => sortRowsChronologically(prev));
    if (onNotify) {
      onNotify(
        'Ordine Cronologico Applicato',
        'Le richieste in scheda sono state ordinate dalla data più vecchia alla più recente.',
        'info'
      );
    }
  };

  // Caricamento e analisi PDF ordini
  const handlePdfFileSelected = async (file: File | null | undefined) => {
    if (!file || !canImportPdf) return;
    setPdfError('');
    setFormError('');
    setIsParsingPdf(true);

    try {
      const parsed = await parseOrderPdfFile(file);
      const baseTime = Date.now();

      const extractedRows: BulkRequestRow[] = parsed.requests.map((reqItem, idx) => {
        const matched = findMatchingInventoryItem(items, reqItem.itemName, reqItem.itemCode);
        const refParts: string[] = [];
        if (reqItem.requestDate) refParts.push(`Ordine del ${formatItalianDate(reqItem.requestDate)}`);
        if (reqItem.orderRef) refParts.push(`Rif. ${reqItem.orderRef}`);
        const baseReason = reqItem.reason || 'Richiesta da PDF ordini';
        const fullReason = refParts.length > 0 && !baseReason.includes(refParts[0])
          ? `${baseReason} • [${refParts.join(' • ')}]`
          : baseReason;

        return {
          id: `pdf-row-${baseTime}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
          itemId: matched?.id,
          itemCode: reqItem.itemCode?.trim() || matched?.code || '',
          itemName: matched ? matched.name : reqItem.itemName,
          category: reqItem.category || matched?.category || 'cancelleria',
          targetBuilding: reqItem.targetBuilding || matched?.building || globalBuilding,
          requestedQty: Math.max(1, Number(reqItem.quantity) || 1),
          unit: reqItem.unit || matched?.unit || 'pz',
          priority: reqItem.priority || 'normale',
          reason: fullReason,
          sourceDate: reqItem.requestDate || '',
          orderRef: reqItem.orderRef || '',
          sequenceIndex: reqItem.sequenceIndex ?? idx + 1
        };
      });

      const hasOnlyBlankRows = rows.every(r => !r.itemName.trim());
      const shouldReplace = pdfImportMode === 'replace' || hasOnlyBlankRows;

      const combinedRows = shouldReplace
        ? extractedRows
        : [...rows.filter(r => r.itemName.trim().length > 0), ...extractedRows];

      const chronologicallySorted = sortRowsChronologically(combinedRows).slice(0, MAX_BULK_ROWS);
      setRows(chronologicallySorted);

      const validDates = extractedRows
        .map(r => r.sourceDate || '')
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b));

      const dateRangeText =
        validDates.length > 0
          ? validDates[0] === validDates[validDates.length - 1]
            ? `Data rilevata: ${formatItalianDate(validDates[0])}`
            : `Periodo cronologico: dal ${formatItalianDate(validDates[0])} al ${formatItalianDate(validDates[validDates.length - 1])}`
          : 'Ordine sequenziale del documento preservato';

      setPdfSummary({
        fileName: file.name,
        documentTitle: parsed.documentTitle,
        importedCount: extractedRows.length,
        dateRangeText
      });

      if (combinedRows.length > MAX_BULK_ROWS) {
        setFormError(`Il PDF conteneva ${combinedRows.length} righe: caricate le prime ${MAX_BULK_ROWS} in ordine cronologico.`);
      }

      if (onNotify) {
        onNotify(
          'PDF Ordini Caricato in Scheda',
          `Importate ${extractedRows.length} richieste da "${file.name}" in ordine cronologico (${dateRangeText}).`,
          'success'
        );
      }
    } catch (err: any) {
      const msg = err?.message || 'Impossibile estrarre le richieste dal PDF.';
      setPdfError(msg);
    } finally {
      setIsParsingPdf(false);
      if (pdfInputRef.current) {
        pdfInputRef.current.value = '';
      }
    }
  };

  // Cancella il PDF caricato e rimuove dalla scheda le righe importate da quel PDF
  const handleClearLoadedPdf = () => {
    setPdfSummary(null);
    setPdfError('');
    setFormError('');
    if (pdfInputRef.current) {
      pdfInputRef.current.value = '';
    }
    setRows(prev => {
      const remainingManualRows = prev.filter(r => !r.id.startsWith('pdf-row-'));
      if (remainingManualRows.length > 0) {
        return remainingManualRows;
      }
      return [
        { ...DEFAULT_ROW(), targetBuilding: globalBuilding, reason: globalReason || 'Reintegro scorte per fabbisogno didattico' },
        { ...DEFAULT_ROW(), targetBuilding: globalBuilding, reason: globalReason || 'Reintegro scorte per fabbisogno didattico' },
        { ...DEFAULT_ROW(), targetBuilding: globalBuilding, reason: globalReason || 'Reintegro scorte per fabbisogno didattico' }
      ];
    });
    if (onNotify) {
      onNotify(
        'PDF Rimosso dalla Scheda',
        'Il file PDF caricato e le relative righe estratte sono stati cancellati.',
        'info'
      );
    }
  };

  // Apply building to all rows
  const handleApplyBuildingToAll = () => {
    setRows(prev => prev.map(r => ({ ...r, targetBuilding: globalBuilding })));
  };

  // Apply reason to all rows
  const handleApplyReasonToAll = () => {
    if (!globalReason.trim()) return;
    setRows(prev => prev.map(r => ({ ...r, reason: globalReason.trim() })));
  };

  // Summary computations
  const totalItemsCount = rows.reduce((sum, r) => sum + (Number(r.requestedQty) || 0), 0);
  const urgentCount = rows.filter(r => r.priority === 'urgente' || r.priority === 'indifferibile').length;

  // Submit all rows
  const handleSubmitAll = (e: React.FormEvent) => {
    e.preventDefault();
    const emptyItemIndex = rows.findIndex(r => !r.itemName.trim());
    if (emptyItemIndex !== -1) {
      setFormError(`La riga #${emptyItemIndex + 1} non ha alcun bene specificato.`);
      return;
    }

    const invalidQtyIndex = rows.findIndex(r => !r.requestedQty || r.requestedQty <= 0);
    if (invalidQtyIndex !== -1) {
      setFormError(`La riga #${invalidQtyIndex + 1} (${rows[invalidQtyIndex].itemName}) ha una quantità non valida.`);
      return;
    }

    // Assicura l'ordine cronologico finale prima di generare i codici sequenziali REQ-XX/26
    const orderedRows = rows.some(r => Boolean(r.sourceDate))
      ? sortRowsChronologically(rows)
      : rows;

    const formattedRequests: BulkSubmittedRequest[] = orderedRows.map((r, idx) => {
      const baseReason = r.reason.trim() || 'Reintegro scorte d\'istituto';
      const dateBadge = r.sourceDate ? `Ordine del ${formatItalianDate(r.sourceDate)}` : '';
      const finalReason =
        dateBadge && !baseReason.includes(dateBadge)
          ? `${baseReason} • [${dateBadge}]`
          : baseReason;

      return {
        itemId: r.itemId,
        itemCode: r.itemCode || `ART-${Date.now().toString().slice(-4)}-${idx + 1}`,
        itemName: r.itemName.trim(),
        category: r.category,
        requestedQty: Number(r.requestedQty),
        unit: r.unit.trim() || 'pz',
        priority: r.priority,
        requestedBy: requesterName || 'Personale di Magazzino (I.S.I.S. Leopoldo II di Lorena)',
        reason: finalReason,
        targetBuilding: r.targetBuilding,
        warehouse: classifyWarehouse(r.targetBuilding),
        pdfOrderDate: r.sourceDate || undefined,
        pdfOrderRef: r.orderRef || undefined
      };
    });

    onSubmitBatchRequests(formattedRequests);
    onClose();
  };

  // Print draft sheet
  const handlePrintSheet = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-6xl w-full max-h-[92vh] flex flex-col overflow-hidden my-auto">

        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-linear-to-r from-emerald-900 to-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 flex items-center justify-center shadow-inner">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center flex-wrap gap-2">
                <h3 className="text-base font-bold text-white tracking-tight">
                  Scheda Richiesta Prodotti Cumulativa
                </h3>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500 text-emerald-950">
                  Fino a {MAX_BULK_ROWS} Ordini
                </span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-emerald-200">
                  A.S. {currentSchoolYear}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                I.S.I.S. &quot;Leopoldo II di Lorena&quot; • Compilazione massiva per la DSGA e l&apos;Ufficio Acquisti
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {canImportPdf && (
              <button
                type="button"
                id="btn-toggle-pdf-import-header"
                onClick={() => setPdfPanelOpen(prev => !prev)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer ${
                  pdfPanelOpen
                    ? 'bg-indigo-500 text-white shadow-xs'
                    : 'bg-indigo-600/90 hover:bg-indigo-500 text-white'
                }`}
                title="Carica un PDF con ordini per popolare automaticamente la scheda in ordine cronologico"
              >
                <FileUp className="w-3.5 h-3.5" />
                <span>Carica PDF Ordini</span>
              </button>
            )}
            <button
              type="button"
              onClick={handlePrintSheet}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center space-x-1.5 transition-colors"
              title="Stampa anteprima scheda"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Stampa Scheda</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Pannello Caricamento PDF Richieste (abilitato per tutti gli utenti) */}
        {canImportPdf && pdfPanelOpen && (
          <div className="px-6 py-4 bg-indigo-50/90 border-b border-indigo-200 shrink-0 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <FileUp className="w-4 h-4 text-indigo-700" />
                  <h4 className="text-xs font-extrabold text-indigo-950 uppercase tracking-wide">
                    Importazione Automatica Ordini da PDF (Ordine Cronologico)
                  </h4>
                </div>
                <p className="text-[11px] text-indigo-800 mt-0.5">
                  Carica il file PDF contenente gli ordini o la lista prodotti: il sistema estrae ogni articolo nell&apos;<strong>esatto ordine della lista</strong> (e cronologico se presenti date). La valorizzazione economica resta a cura dell&apos;Assistente Amministrativo.
                </p>
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                <span className="text-[11px] font-bold text-indigo-900">Modalità:</span>
                <select
                  value={pdfImportMode}
                  onChange={(e) => setPdfImportMode(e.target.value as 'replace' | 'append')}
                  className="px-2.5 py-1 bg-white border border-indigo-300 rounded-lg text-xs font-semibold text-indigo-950"
                  disabled={isParsingPdf}
                >
                  <option value="replace">Sostituisci righe della scheda</option>
                  <option value="append">Aggiungi alle righe esistenti</option>
                </select>
              </div>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingPdf(true);
              }}
              onDragLeave={() => setIsDraggingPdf(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingPdf(false);
                const droppedFile = e.dataTransfer?.files?.[0];
                if (droppedFile) {
                  handlePdfFileSelected(droppedFile);
                }
              }}
              className={`border-2 border-dashed rounded-xl p-3.5 transition-all flex flex-col sm:flex-row items-center justify-between gap-3 ${
                isDraggingPdf
                  ? 'border-indigo-600 bg-indigo-100/80'
                  : 'border-indigo-300 bg-white/90 hover:border-indigo-400'
              }`}
            >
              <input
                ref={pdfInputRef}
                id="input-upload-order-pdf"
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => handlePdfFileSelected(e.target.files?.[0])}
                disabled={isParsingPdf}
              />

              <div className="flex items-center space-x-3 text-xs text-slate-700">
                {isParsingPdf ? (
                  <>
                    <Loader2 className="w-5 h-5 text-indigo-600 animate-spin shrink-0" />
                    <div>
                      <p className="font-bold text-indigo-950">Lettura ed estrazione cronologica del PDF in corso...</p>
                      <p className="text-[11px] text-indigo-700">
                        Riconoscimento articoli, quantità, plessi e date degli ordini. Attendi qualche secondo.
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                      <FileUp className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-800">
                        Trascina qui il PDF degli ordini oppure selezionalo dal computer
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Formato supportato: .pdf (max 15 MB) • Le richieste verranno ordinate automaticamente per data cronologica
                      </p>
                    </div>
                  </>
                )}
              </div>

              <button
                type="button"
                id="btn-select-order-pdf"
                disabled={isParsingPdf}
                onClick={() => pdfInputRef.current?.click()}
                className="px-4 py-2 bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-xs flex items-center space-x-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                {isParsingPdf ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Elaborazione...</span>
                  </>
                ) : (
                  <>
                    <FileUp className="w-3.5 h-3.5" />
                    <span>Scegli File PDF</span>
                  </>
                )}
              </button>
            </div>

            {pdfError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="font-semibold">{pdfError}</span>
              </div>
            )}

            {pdfSummary && !pdfError && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg text-xs flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    <strong>{pdfSummary.importedCount} richieste caricate</strong> da <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-emerald-200">{pdfSummary.fileName}</code> ({pdfSummary.documentTitle})
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                    {pdfSummary.dateRangeText}
                  </span>
                  <button
                    type="button"
                    id="btn-clear-loaded-pdf"
                    onClick={handleClearLoadedPdf}
                    className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold rounded-md shadow-2xs flex items-center space-x-1 transition-colors cursor-pointer"
                    title="Cancella il PDF caricato e rimuovi dalla scheda le righe importate"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Cancella PDF</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Global Toolbar */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 shrink-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">

            {/* Fast row additions */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                id="btn-add-single-row"
                onClick={handleAddRow}
                disabled={rows.length >= MAX_BULK_ROWS}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-2xs flex items-center space-x-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Aggiungi Riga</span>
              </button>

              <button
                type="button"
                onClick={() => handleAddMultipleRows(5)}
                disabled={rows.length > MAX_BULK_ROWS - 5}
                className="px-2.5 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg shadow-2xs transition-colors"
              >
                +5 Righe
              </button>

              <button
                type="button"
                onClick={() => handleAddMultipleRows(10)}
                disabled={rows.length > MAX_BULK_ROWS - 10}
                className="px-2.5 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg shadow-2xs transition-colors"
              >
                +10 Righe
              </button>

              <button
                type="button"
                onClick={handleImportLowStockItems}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg shadow-2xs flex items-center space-x-1.5 transition-colors"
                title="Popola automaticamente con tutti gli articoli attualmente sotto la soglia minima"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-200" />
                <span>Importa Sottoscorta Inventario</span>
              </button>

              {canImportPdf && !pdfPanelOpen && (
                <button
                  type="button"
                  id="btn-open-pdf-panel-toolbar"
                  onClick={() => setPdfPanelOpen(true)}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-2xs flex items-center space-x-1.5 transition-colors cursor-pointer"
                  title="Carica un PDF con ordini per popolare la scheda in ordine cronologico"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  <span>Importa da PDF Ordini</span>
                </button>
              )}

              {hasAnyDates && (
                <button
                  type="button"
                  id="btn-sort-rows-chronological"
                  onClick={handleSortChronological}
                  className="px-2.5 py-1.5 bg-white border border-indigo-300 hover:bg-indigo-50 text-indigo-800 text-xs font-bold rounded-lg shadow-2xs flex items-center space-x-1 transition-colors cursor-pointer"
                  title="Ordina tutte le righe dalla data più vecchia alla più recente"
                >
                  <ArrowUpDown className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Ordine Cronologico</span>
                </button>
              )}
            </div>

            {/* Row counter + continuità codici REQ */}
            <div className="flex flex-wrap items-center gap-2">
              {(() => {
                const highestSeq = getHighestRequestNumber(existingRequests);
                const firstCode = formatRequestCode(highestSeq + 1);
                const lastCode = formatRequestCode(highestSeq + rows.length);
                return (
                  <span
                    className="text-[11px] font-bold px-2.5 py-1 rounded-md border bg-emerald-50 text-emerald-900 border-emerald-200"
                    title="Le richieste della scheda proseguono la numerazione progressiva esistente"
                  >
                    {highestSeq > 0
                      ? `Dopo ${formatRequestCode(highestSeq)} → ${firstCode} .. ${lastCode}`
                      : `Numerazione: ${firstCode} .. ${lastCode}`}
                  </span>
                );
              })()}
              <span className={`text-xs font-bold px-2.5 py-1 rounded-md border ${
                rows.length >= MAX_BULK_ROWS - 10
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-indigo-50 text-indigo-800 border-indigo-200'
              }`}>
                {rows.length} di {MAX_BULK_ROWS} righe
              </span>
            </div>
          </div>

          {/* Mass-apply controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-200/80">
            <div className="flex items-center space-x-2">
              <label className="text-[11px] font-bold text-slate-600 whitespace-nowrap">
                Plesso per Tutte:
              </label>
              {(() => {
                const whBadge = getWarehouseBadgeInfo(globalBuilding);
                return (
                  <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border ${whBadge.badgeClass}`}>
                    <span>{whBadge.icon}</span>
                    <span>{whBadge.name}</span>
                  </span>
                );
              })()}
              <select
                value={globalBuilding}
                onChange={(e) => setGlobalBuilding(e.target.value)}
                className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 focus:ring-1 focus:ring-emerald-500 font-medium"
              >
                {SCHOOL_BUILDINGS.map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleApplyBuildingToAll}
                className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-800 text-[11px] font-bold rounded-md transition-colors cursor-pointer"
              >
                Applica
              </button>
            </div>

            <div className="flex items-center space-x-2">
              <label className="text-[11px] font-bold text-slate-600 whitespace-nowrap">
                Motivazione per Tutte:
              </label>
              <input
                type="text"
                value={globalReason}
                onChange={(e) => setGlobalReason(e.target.value)}
                placeholder="Es. Reintegro inizio anno..."
                className="flex-1 px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 focus:ring-1 focus:ring-emerald-500"
              />
              <button
                type="button"
                onClick={handleApplyReasonToAll}
                className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-800 text-[11px] font-bold rounded-md transition-colors"
              >
                Applica
              </button>
            </div>
          </div>
        </div>

        {/* Error message */}
        {formError && (
          <div className="mx-6 mt-3 p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center space-x-2 shrink-0">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="font-semibold">{formError}</span>
          </div>
        )}

        {/* Spreadsheet Table */}
        <div className="flex-1 overflow-auto p-4 sm:p-6">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-300 sticky top-0 z-10">
                <th className="py-2.5 px-2 text-center w-24">N. / Codice</th>
                {hasAnyDates && (
                  <th className="py-2.5 px-2 w-32">
                    <span className="inline-flex items-center space-x-1">
                      <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Data Ordine</span>
                    </span>
                  </th>
                )}
                <th className="py-2.5 px-2 w-32">Codice Art.</th>
                <th className="py-2.5 px-3 min-w-[200px]">Bene / Prodotto *</th>
                <th className="py-2.5 px-2 w-36">Categoria *</th>
                <th className="py-2.5 px-2 w-44">Plesso Destinazione</th>
                <th className="py-2.5 px-2 text-center w-24">Quantità *</th>
                <th className="py-2.5 px-2 text-center w-24">Unità di Misura *</th>
                <th className="py-2.5 px-2 w-28">Priorità</th>
                <th className="py-2.5 px-2 min-w-[160px]">Note / Motivazione</th>
                <th className="py-2.5 px-2 text-center w-20">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {(() => {
                const highestSeq = getHighestRequestNumber(existingRequests);
                return rows.map((row, index) => {
                  const previewReqCode = formatRequestCode(highestSeq + index + 1);
                  return (
                  <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">

                    {/* Row Index + Preview Sequential Code */}
                    <td className="py-2 px-2 text-center font-mono">
                      <div className="font-bold text-slate-400">{index + 1}</div>
                      <div className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded px-1 py-0.5 mt-0.5 whitespace-nowrap">
                        {previewReqCode}
                      </div>
                    </td>

                    {/* Chronological Order Date */}
                    {hasAnyDates && (
                      <td className="py-2 px-2">
                        <input
                          type="date"
                          value={row.sourceDate || ''}
                          onChange={(e) => handleUpdateRow(row.id, 'sourceDate', e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-[11px] font-mono text-slate-800 bg-white focus:ring-1 focus:ring-indigo-500"
                          title="Data cronologica della richiesta"
                        />
                      </td>
                    )}

                    {/* Product Code */}
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.itemCode || ''}
                        onChange={(e) => handleUpdateRow(row.id, 'itemCode', e.target.value)}
                        placeholder="Cod. art."
                        className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-[11px] font-mono font-semibold text-slate-800 bg-white focus:ring-1 focus:ring-indigo-500"
                        title="Codice articolo estratto dal PDF o dell'inventario"
                      />
                    </td>

                    {/* Item Name (input with datalist for easy inventory selection) */}
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.itemName}
                        onChange={(e) => handleSelectExistingItem(row.id, e.target.value)}
                        placeholder="Digita bene o scegli dall'inventario..."
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 bg-white focus:ring-1 focus:ring-emerald-500"
                        list={`inventory-suggestions-${row.id}`}
                        required
                      />
                      <datalist id={`inventory-suggestions-${row.id}`}>
                        {items.map(item => (
                          <option key={item.id} value={item.name}>
                            {item.code} - {item.name} ({item.building})
                          </option>
                        ))}
                      </datalist>
                    </td>

                    {/* Category */}
                    <td className="py-2 px-2">
                      <select
                        value={row.category}
                        onChange={(e) => handleUpdateRow(row.id, 'category', e.target.value as ItemCategory)}
                        className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:ring-1 focus:ring-emerald-500"
                      >
                        {Object.entries(CATEGORY_LABELS).map(([catVal, catInfo]) => (
                          <option key={catVal} value={catVal}>{catInfo.label}</option>
                        ))}
                      </select>
                    </td>

                    {/* Building */}
                    <td className="py-2 px-2">
                      <select
                        value={row.targetBuilding}
                        onChange={(e) => handleUpdateRow(row.id, 'targetBuilding', e.target.value)}
                        className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:ring-1 focus:ring-emerald-500"
                      >
                        {SCHOOL_BUILDINGS.map(b => (
                          <option key={b} value={b}>{b}</option>
                        ))}
                      </select>
                    </td>

                    {/* Quantity */}
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        min="1"
                        value={row.requestedQty}
                        onChange={(e) => handleUpdateRow(row.id, 'requestedQty', Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs font-bold text-center text-slate-900 bg-white focus:ring-1 focus:ring-emerald-500"
                        required
                      />
                    </td>

                    {/* Unit */}
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.unit}
                        onChange={(e) => handleUpdateRow(row.id, 'unit', e.target.value)}
                        placeholder="pz/scat."
                        className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs text-center text-slate-700 bg-white focus:ring-1 focus:ring-emerald-500"
                        required
                      />
                    </td>

                    {/* Priority */}
                    <td className="py-2 px-2">
                      <select
                        value={row.priority}
                        onChange={(e) => handleUpdateRow(row.id, 'priority', e.target.value as RequestPriority)}
                        className={`w-full px-2 py-1.5 border rounded-lg text-xs font-bold focus:ring-1 focus:ring-emerald-500 ${
                          row.priority === 'urgente' || row.priority === 'indifferibile'
                            ? 'bg-rose-50 border-rose-300 text-rose-800'
                            : 'bg-white border-slate-300 text-slate-700'
                        }`}
                      >
                        <option value="normale">Normale</option>
                        <option value="urgente">Urgente</option>
                        <option value="indifferibile">Indifferibile</option>
                      </select>
                    </td>

                    {/* Reason */}
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.reason}
                        onChange={(e) => handleUpdateRow(row.id, 'reason', e.target.value)}
                        placeholder="Motivazione acquisto..."
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-700 bg-white focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Actions: Duplicate & Delete */}
                    <td className="py-2 px-2 text-center">
                      <div className="flex items-center justify-center space-x-1">
                        <button
                          type="button"
                          onClick={() => handleDuplicateRow(index)}
                          className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                          title="Duplica riga"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(row.id)}
                          disabled={rows.length <= 1}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors disabled:opacity-30"
                          title="Elimina riga"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              });
              })()}
            </tbody>
          </table>
        </div>

        {/* Footer Summary & Submission Bar */}
        <div className="px-6 py-4 bg-slate-900 text-white border-t border-slate-800 shrink-0 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Beni Richiesti</span>
              <span className="text-sm font-black text-white">{rows.length} prodotti</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Quantità Totale</span>
              <span className="text-sm font-bold text-slate-200">{totalItemsCount.toLocaleString('it-IT')} unità</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Richieste Urgenti</span>
              <span className={`text-sm font-bold ${urgentCount > 0 ? 'text-amber-400' : 'text-slate-300'}`}>
                {urgentCount} critiche
              </span>
            </div>
            <div className="border-l border-slate-700 pl-4">
              <span className="text-blue-400 block text-[10px] uppercase font-bold">Nota Amministrativa</span>
              <span className="text-xs text-slate-300">
                Costo unitario e totale a cura dell&apos;Assistente Amministrativo in fase d&apos;ordine
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition-colors"
            >
              Annulla
            </button>
            <button
              type="button"
              id="btn-submit-batch-requests"
              onClick={handleSubmitAll}
              className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-emerald-950 font-black text-xs rounded-xl shadow-lg flex items-center space-x-2 transition-all transform hover:scale-[1.02] cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Invia richiesta a Ufficio Acquisti ({rows.length} Richieste)</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
