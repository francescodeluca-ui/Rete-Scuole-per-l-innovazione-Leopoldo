import React, { useState, useEffect } from 'react';
import { 
  ReintegrationRequest, 
  InventoryItem, 
  UserRole, 
  ItemCategory, 
  RequestPriority,
  Supplier,
  SchoolBudget,
  SCHOOL_BUILDINGS,
  DashboardSectionTarget,
  PurchaseOrder
} from '../types';
import { CATEGORY_LABELS } from '../data/mockData';
import { 
  resolveWorkflowState, 
  WORKFLOW_STATES_META, 
  isRequestVisibleForRole 
} from '../utils/workflowSecurity';
import { 
  FileText, 
  Plus, 
  Clock, 
  CheckCircle, 
  XCircle, 
  ShoppingCart, 
  PackageCheck, 
  AlertCircle,
  Building, 
  Search,
  Filter,
  Send,
  Calendar,
  X,
  PackagePlus,
  Layers,
  Info,
  Calculator,
  Percent,
  Euro,
  Workflow,
  ShieldCheck,
  RefreshCw,
  FileDown,
  CheckSquare,
  Square,
  FileCheck2,
  RotateCcw,
  Mail,
  FileUp,
  History
} from 'lucide-react';
import { BulkReintegrationModal, BulkSubmittedRequest } from './BulkReintegrationModal';
import { AdminPricingModal } from './AdminPricingModal';
import { QuoteRequestModal } from './QuoteRequestModal';
import { classifyWarehouse, getWarehouseBadgeInfo, WarehouseId } from '../utils/warehouseClassifier';
import { updateSharedRequest } from '../services/requestsApi';
import { QuoteRequestData } from '../types';
import { compareRequestsChronologicalAsc, compareRequestsChronologicalDesc } from '../utils/codeGenerators';

interface ReintegrationManagerProps {
  requests: ReintegrationRequest[];
  items: InventoryItem[];
  currentRole: UserRole;
  preselectedItem?: InventoryItem | null;
  onClearPreselectedItem?: () => void;
  onCreateRequest: (req: Omit<ReintegrationRequest, 'id' | 'requestCode' | 'requestedDate' | 'status'>) => void;
  onBatchCreateRequests?: (requests: BulkSubmittedRequest[]) => void;
  onApproveRequest?: (requestId: string, chapter: string, notes: string) => void;
  onRejectRequest?: (requestId: string, notes: string) => void;
  onForwardToOrder?: (request: ReintegrationRequest) => void;
  onOpenQuickIntegrate?: () => void;
  onPriceRequest?: (
    requestId: string,
    pricing: {
      quantity?: number;
      unitCost: number;
      ivaRate: number;
      supplierSuggested?: string;
      notes?: string;
    }
  ) => void;
  suppliers?: Supplier[];
  onSaveSupplier?: (supplier: Omit<Supplier, 'id'> & { id?: string }) => Supplier | void;
  budget?: SchoolBudget;
  schoolYear?: string;
  requesterName?: string;
  userEmail?: string;
  onOpenSecurityModal?: () => void;
  onMarkQuotesDownloaded?: (requestIds: string[], quoteInfo: { date: string; supplier: string; protocol: string }) => void;
  onCancelQuoteRequest?: (requestId: string) => void;
  onOpenSendAcquistiGmail?: () => void;
  canImportPdf?: boolean;
  orders?: PurchaseOrder[];
  navigationFocus?: { target: DashboardSectionTarget; nonce: number } | null;
  onConsumeNavigationFocus?: () => void;
}

export const ReintegrationManager: React.FC<ReintegrationManagerProps> = ({
  requests,
  items,
  currentRole,
  preselectedItem,
  onClearPreselectedItem,
  onCreateRequest,
  onBatchCreateRequests,
  onApproveRequest,
  onRejectRequest,
  onForwardToOrder,
  onOpenQuickIntegrate,
  onPriceRequest,
  suppliers = [],
  onSaveSupplier,
  budget,
  schoolYear = '2026/27',
  requesterName,
  userEmail,
  onOpenSecurityModal,
  onMarkQuotesDownloaded,
  onCancelQuoteRequest,
  onOpenSendAcquistiGmail,
  canImportPdf = true,
  orders = [],
  navigationFocus,
  onConsumeNavigationFocus
}) => {
  const [showCreateModal, setShowCreateModal] = useState(!!preselectedItem);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkModalInitialPdfMode, setBulkModalInitialPdfMode] = useState(false);
  const [pricingModalRequest, setPricingModalRequest] = useState<ReintegrationRequest | null>(null);
  const [viewMode, setViewMode] = useState<'in_corso' | 'storico'>('in_corso');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterWarehouse, setFilterWarehouse] = useState<'all' | WarehouseId>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  // Flag Selezione Richieste Magazzino per Richiesta Preventivo Fornitore (Word .docx)
  const [selectedRequestIds, setSelectedRequestIds] = useState<string[]>([]);
  const [quoteModalOpen, setQuoteModalOpen] = useState<boolean>(false);
  const [quoteSuccessBanner, setQuoteSuccessBanner] = useState<string>('');

  const isRequestValuedOrBeyond = (req: ReintegrationRequest): boolean => {
    const canonicalState = resolveWorkflowState(req);
    if (canonicalState !== 'INVIATA_DA_MAGAZZINO' && canonicalState !== 'BOZZA') {
      return true;
    }
    if (req.estimatedTotal !== undefined && req.estimatedTotal > 0) {
      return true;
    }
    if (!!req.adminPricedDate || !!req.associatedOrderId) {
      return true;
    }
    return false;
  };

  const isAwaitingQuote = (req: ReintegrationRequest): boolean => {
    return !!req.quoteRequested && !isRequestValuedOrBeyond(req);
  };

  const isFlaggableForQuote = (req: ReintegrationRequest): boolean => {
    return !isRequestValuedOrBeyond(req) && !req.quoteRequested;
  };

  // Rimuove automaticamente dal flag preventivo le richieste che diventano valorizzate o in attesa di preventivo
  useEffect(() => {
    setSelectedRequestIds(prev => {
      const next = prev.filter(id => {
        const target = requests.find(r => r.id === id);
        return target ? isFlaggableForQuote(target) : false;
      });
      return next.length === prev.length ? prev : next;
    });
  }, [requests]);

  const toggleSelectRequest = (id: string) => {
    const target = requests.find(r => r.id === id);
    // Se la richiesta è già valorizzata (o successiva) oppure è in attesa di preventivo, non è flaggabile
    if (!target || !isFlaggableForQuote(target)) return;

    setSelectedRequestIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSelectAllVisible = (requestList: ReintegrationRequest[]) => {
    // Seleziona solo le richieste non ancora valorizzate e non in attesa di preventivo
    const ids = requestList.filter(isFlaggableForQuote).map(r => r.id);
    setSelectedRequestIds(ids);
  };

  const handleClearSelection = () => {
    setSelectedRequestIds([]);
  };

  const handleRemoveItemFromQuote = (id: string) => {
    setSelectedRequestIds(prev => prev.filter(x => x !== id));
  };

  // Callback al completamento dello scarico del preventivo in Word
  const handleQuotesDownloaded = (requestIds: string[], quoteData: QuoteRequestData) => {
    // Deseleziona le richieste scaricate
    setSelectedRequestIds(prev => prev.filter(id => !requestIds.includes(id)));

    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const quoteInfo = {
      date: now,
      supplier: quoteData.supplierName,
      protocol: quoteData.protocolNumber
    };

    if (onMarkQuotesDownloaded) {
      onMarkQuotesDownloaded(requestIds, quoteInfo);
    } else {
      requestIds.forEach(id => {
        updateSharedRequest(id, {
          quoteRequested: true,
          quoteRequestedAt: now,
          quoteRequestedSupplier: quoteInfo.supplier,
          quoteProtocolNumber: quoteInfo.protocol
        });
      });
    }

    setQuoteSuccessBanner(
      `Preventivo Word scaricato con successo (${quoteData.protocolNumber}) per "${quoteData.supplierName}"! Le ${requestIds.length} richieste flaggate sono state bloccate e non sono più flaggabili. Puoi annullarle in qualunque momento con il comando "Annulla Richiesta Preventivo".`
    );
    setQuoteModalOpen(false);
  };

  // Comando Annulla Richiesta Preventivo: rende la riga di nuovo flaggabile
  const handleCancelQuoteRequestItem = (requestId: string) => {
    const target = requests.find(r => r.id === requestId);
    const itemName = target ? target.itemName : requestId;

    if (onCancelQuoteRequest) {
      onCancelQuoteRequest(requestId);
    } else {
      updateSharedRequest(requestId, {
        quoteRequested: false,
        quoteRequestedAt: undefined,
        quoteRequestedSupplier: undefined,
        quoteProtocolNumber: undefined
      });
    }

    setSelectedRequestIds(prev => prev.filter(x => x !== requestId));
    setQuoteSuccessBanner(
      `Richiesta preventivo annullata per "${itemName}". La riga è stata sbloccata ed è ora nuovamente flaggabile.`
    );
  };

  // I magazzinieri non devono vedere i flag della richiesta preventivo (riservato esclusivamente a DSGA e Ufficio Acquisti)
  const canManageQuotes = currentRole === 'ufficio_acquisti' || currentRole === 'dsga' || currentRole === 'editor' || currentRole === 'ds';


  // Form states (scheda richiesta prodotti: bene richiesto, categoria, quantita e unita di misura)
  const [selectedItemId, setSelectedItemId] = useState<string>(preselectedItem?.id || '');
  const [customItemName, setCustomItemName] = useState<string>(preselectedItem?.name || '');
  const [category, setCategory] = useState<ItemCategory>(preselectedItem?.category || 'cancelleria');
  const [requestedQty, setRequestedQty] = useState<number>(20);
  const [unit, setUnit] = useState<string>(preselectedItem?.unit || 'scatole');
  const [priority, setPriority] = useState<RequestPriority>('urgente');
  const [targetBuilding, setTargetBuilding] = useState<string>(preselectedItem?.building || 'plesso Cittadella');
  const [reason, setReason] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  // DSGA quick approval modal state
  const [decisionModalRequest, setDecisionModalRequest] = useState<ReintegrationRequest | null>(null);
  const [decisionType, setDecisionType] = useState<'approve' | 'reject'>('approve');
  const [decisionNotes, setDecisionNotes] = useState<string>('');
  const [decisionChapter, setDecisionChapter] = useState<string>(
    budget?.chapters && budget.chapters.length > 0 
      ? `${budget.chapters[0].code} - ${budget.chapters[0].name}`
      : 'A.1.1 - Funzionamento generale e decoro della scuola'
  );

  // When an inventory item is chosen in dropdown
  const handleItemSelect = (itemId: string) => {
    setSelectedItemId(itemId);
    const found = items.find(i => i.id === itemId);
    if (found) {
      setCustomItemName(found.name);
      setCategory(found.category);
      setUnit(found.unit);
      setTargetBuilding(found.building);
      if (found.quantity <= found.minThreshold) {
        setPriority('urgente');
        setReason(`Articolo in sottoscorta critica (${found.quantity} ${found.unit} rimanenti su soglia ${found.minThreshold}). Necessario reintegro scorte per continuazione didattica.`);
      }
    }
  };

  const handleOpenCreateModal = (item?: InventoryItem) => {
    if (item) {
      handleItemSelect(item.id);
    } else {
      setSelectedItemId('');
      setCustomItemName('');
      setCategory('cancelleria');
      setRequestedQty(10);
      setUnit('pz');
      setPriority('normale');
      setReason('');
    }
    setFormError('');
    setShowCreateModal(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customItemName.trim()) {
      setFormError('Specifica il bene richiesto / articolo da integrare.');
      return;
    }
    if (requestedQty <= 0) {
      setFormError('La quantità deve essere superiore a 0.');
      return;
    }
    if (!reason.trim()) {
      setFormError('Inserisci la motivazione o causale didattica della richiesta.');
      return;
    }

    const matchedItem = items.find(i => i.id === selectedItemId);
    const itemCode = matchedItem?.code || `INT-${Math.floor(1000 + Math.random() * 9000)}`;

    const senderName = requesterName || (
      currentRole === 'ufficio_acquisti'
        ? 'Assistente Ufficio Acquisti'
        : currentRole === 'referente'
        ? 'Referente Magazzino'
        : 'Operatore Scolastico'
    );

    onCreateRequest({
      itemId: selectedItemId || undefined,
      itemCode,
      itemName: customItemName.trim(),
      category,
      requestedQty,
      unit,
      priority,
      requestedBy: senderName,
      reason: reason.trim(),
      targetBuilding,
      warehouse: classifyWarehouse(targetBuilding)
    });

    setShowCreateModal(false);
    if (onClearPreselectedItem) onClearPreselectedItem();
  };

  const handleConfirmDecision = () => {
    if (!decisionModalRequest) return;
    if (decisionType === 'approve' && onApproveRequest) {
      onApproveRequest(decisionModalRequest.id, decisionChapter, decisionNotes.trim());
    } else if (decisionType === 'reject' && onRejectRequest) {
      onRejectRequest(decisionModalRequest.id, decisionNotes.trim());
    }
    setDecisionModalRequest(null);
    setDecisionNotes('');
  };

  // Filter requests with support for Workflow State Matrix (predefinito su tutte per ufficio acquisti)
  const [rowLevelFilter, setRowLevelFilter] = useState<'all' | 'my_role_active'>(() => {
    return currentRole === 'ufficio_acquisti' ? 'all' : 'all';
  });

  // Ad ogni cambio di ruolo, assicuriamo che l'ufficio acquisti veda tutte le richieste di magazzino
  useEffect(() => {
    if (currentRole === 'ufficio_acquisti') {
      setRowLevelFilter('all');
    }
  }, [currentRole]);

  useEffect(() => {
    if (!navigationFocus) return;
    if (navigationFocus.target === 'reintegri_in_corso') {
      setViewMode('in_corso');
      setFilterStatus('all');
      setRowLevelFilter('all');
      setFilterWarehouse('all');
      setSearchQuery('');
      setTimeout(() => {
        document.getElementById('reintegri-requests-list-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
    } else if (navigationFocus.target === 'reintegri_storico') {
      setViewMode('storico');
      setSortOrder('asc');
      setFilterStatus('all');
      setRowLevelFilter('all');
      setFilterWarehouse('all');
      setSearchQuery('');
      setTimeout(() => {
        document.getElementById('reintegri-requests-list-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
    } else if (navigationFocus.target === 'ordini_in_approvazione_dsga') {
      setViewMode('in_corso');
      setFilterStatus('in_attesa_dsga');
      setRowLevelFilter('all');
      setFilterWarehouse('all');
      setSearchQuery('');
      setTimeout(() => {
        document.getElementById('reintegri-requests-list-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
    } else if (navigationFocus.target === 'reintegri_nuova_singola') {
      setViewMode('in_corso');
      handleOpenCreateModal();
      onConsumeNavigationFocus?.();
    } else if (navigationFocus.target === 'reintegri_nuova_multipla') {
      setViewMode('in_corso');
      setBulkModalInitialPdfMode(false);
      setShowBulkModal(true);
      onConsumeNavigationFocus?.();
    } else if (navigationFocus.target === 'reintegri_nuova_pdf') {
      setViewMode('in_corso');
      setBulkModalInitialPdfMode(true);
      setShowBulkModal(true);
      onConsumeNavigationFocus?.();
    }
  }, [navigationFocus]);

  const activeOrdersById = React.useMemo(() => {
    const map = new Map<string, PurchaseOrder>();
    const reqOrderMap = new Map<string, PurchaseOrder>();
    const cancelledIds = new Set<string>();
    orders.forEach((o) => {
      if (o.status === 'annullato') {
        cancelledIds.add(o.id);
        return;
      }
      map.set(o.id, o);
      if (o.requestId) reqOrderMap.set(o.requestId, o);
      if (Array.isArray(o.requestIds)) {
        o.requestIds.forEach((id) => {
          if (id) reqOrderMap.set(id, o);
        });
      }
      if (Array.isArray(o.items)) {
        o.items.forEach((it) => {
          if (it.requestId) reqOrderMap.set(it.requestId, o);
        });
      }
    });
    return { map, reqOrderMap, cancelledIds };
  }, [orders]);

  const getLinkedOrderForRequest = (req: ReintegrationRequest): PurchaseOrder | undefined => {
    if (req.associatedOrderId && activeOrdersById.map.has(req.associatedOrderId)) {
      return activeOrdersById.map.get(req.associatedOrderId);
    }
    return activeOrdersById.reqOrderMap.get(req.id);
  };

  const isRequestAlreadyOrderedOrHistorical = (req: ReintegrationRequest): boolean => {
    const canonicalState = resolveWorkflowState(req);
    if (
      canonicalState === 'IN_ORDINE' ||
      canonicalState === 'CONSEGNATA_IN_MAGAZZINO' ||
      canonicalState === 'CHIUSA' ||
      canonicalState === 'RESPINTA'
    ) {
      return true;
    }
    if (
      req.status === 'ordinata' ||
      req.status === 'consegnata_in_magazzino' ||
      req.status === 'ricevuta_caricata' ||
      req.status === 'rifiutata'
    ) {
      return true;
    }
    if (activeOrdersById.reqOrderMap.has(req.id)) return true;
    if (req.associatedOrderId && !activeOrdersById.cancelledIds.has(req.associatedOrderId)) return true;
    return false;
  };

  const ongoingRequests = requests.filter(r => !isRequestAlreadyOrderedOrHistorical(r));
  const historicalRequests = requests.filter(r => isRequestAlreadyOrderedOrHistorical(r));
  const activePoolRequests = viewMode === 'in_corso' ? ongoingRequests : historicalRequests;

  const filteredRequests = activePoolRequests.filter((req) => {
    const canonicalState = resolveWorkflowState(req);

    // Filter by specific status/state
    if (filterStatus !== 'all') {
      if (filterStatus === 'in_attesa_amministrativo' && canonicalState !== 'INVIATA_DA_MAGAZZINO') return false;
      if (filterStatus === 'in_attesa_dsga' && canonicalState !== 'VERIFICATA_ASS_AMM') return false;
      if (filterStatus === 'approvata' && canonicalState !== 'APPROVATA_DSGA') return false;
      if (filterStatus === 'ordinata' && canonicalState !== 'IN_ORDINE' && !isRequestAlreadyOrderedOrHistorical(req)) return false;
      if (filterStatus === 'consegnata' && canonicalState !== 'CONSEGNATA_IN_MAGAZZINO') return false;
      if (filterStatus === 'ricevuta_caricata' && canonicalState !== 'CHIUSA') return false;
      if (filterStatus === 'rifiutata' && canonicalState !== 'RESPINTA') return false;
      if (filterStatus === 'preventivo_scaricato' && !isAwaitingQuote(req)) return false;
      if (filterStatus === 'preventivo_da_richiedere' && !isFlaggableForQuote(req)) return false;
    }

    // Row-level active filter for the current role
    if (rowLevelFilter === 'my_role_active') {
      if (!isRequestVisibleForRole(req, currentRole, userEmail, 'operativa')) {
        return false;
      }
    }

    // Filter by Warehouse (Cittadella vs Cucina Meda vs Detersivi Meda)
    if (filterWarehouse !== 'all') {
      const reqWarehouse = (req.warehouse && req.warehouse !== 'meda') 
        ? req.warehouse 
        : classifyWarehouse(req.targetBuilding, req.itemName, req.category);
      if (reqWarehouse !== filterWarehouse) {
        return false;
      }
    }

    const linkedOrder = getLinkedOrderForRequest(req);
    const matchesSearch = 
      req.itemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.itemCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.requestCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.reason.toLowerCase().includes(searchQuery.toLowerCase()) ||
      canonicalState.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (linkedOrder?.orderNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
    return matchesSearch;
  }).sort(sortOrder === 'asc' ? compareRequestsChronologicalAsc : compareRequestsChronologicalDesc);

  const pendingAdminCount = ongoingRequests.filter(r => resolveWorkflowState(r) === 'INVIATA_DA_MAGAZZINO').length;
  const pendingDsgaCount = ongoingRequests.filter(r => resolveWorkflowState(r) === 'VERIFICATA_ASS_AMM').length;
  const approvedCount = ongoingRequests.filter(r => resolveWorkflowState(r) === 'APPROVATA_DSGA').length;
  const orderedCount = historicalRequests.filter(r => resolveWorkflowState(r) === 'IN_ORDINE' || (isRequestAlreadyOrderedOrHistorical(r) && !['CONSEGNATA_IN_MAGAZZINO', 'CHIUSA', 'RESPINTA'].includes(resolveWorkflowState(r)))).length;
  const deliveredCount = historicalRequests.filter(r => resolveWorkflowState(r) === 'CONSEGNATA_IN_MAGAZZINO').length;
  const closedCount = historicalRequests.filter(r => resolveWorkflowState(r) === 'CHIUSA').length;
  const rejectedCount = historicalRequests.filter(r => resolveWorkflowState(r) === 'RESPINTA').length;

  return (
    <div className="space-y-6">
      {/* Top Banner: Soft Light Header with legible Blu / Verde / Rosso / Bianco actions */}
      <div className="bg-gradient-to-r from-blue-50/80 via-white to-emerald-50/50 text-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center flex-wrap gap-2.5">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {currentRole === 'referente' ? 'Fabbisogno Scorte & Richiesta Prodotti' : 'Richieste da Magazzino'}
            </h2>
            <span className="text-xs font-extrabold px-3 py-1 rounded-lg bg-blue-100/90 text-blue-800 border border-blue-200">
              {currentRole === 'referente' ? 'Richieste Rifornimento Magazzino' : 'Flusso 8 Stati • Google Workspace'}
            </span>
          </div>
          {currentRole === 'referente' ? (
            <p className="text-sm text-slate-600 font-medium mt-1.5 max-w-3xl leading-relaxed">
              Invia le richieste di reintegro prodotti o nuovo materiale per i laboratori e i plessi all&apos;Ufficio Acquisti,
              monitora lo stato di avanzamento delle tue richieste e prepara il controllo bolla DDT all&apos;arrivo della merce.
            </p>
          ) : (
            <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1.5 max-w-3xl leading-relaxed">
              <strong className="text-slate-900">1. Magazzino:</strong> invia (<code className="font-mono bg-blue-50 text-blue-800 border border-blue-200 px-1.5 py-0.5 rounded font-bold">INVIATA_DA_MAGAZZINO</code>) • 
              <strong className="text-slate-900"> 2. Ass. Amm.:</strong> valida (<code className="font-mono bg-sky-50 text-sky-800 border border-sky-200 px-1.5 py-0.5 rounded font-bold">VERIFICATA_ASS_AMM</code>) • 
              <strong className="text-slate-900"> 3. DSGA:</strong> approva (<code className="font-mono bg-emerald-50 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 rounded font-bold">APPROVATA_DSGA</code>) • 
              <strong className="text-slate-900"> 4. Ass. Amm.:</strong> ordina CIG (<code className="font-mono bg-emerald-50 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 rounded font-bold">IN_ORDINE</code>) • 
              <strong className="text-slate-900"> 5. Magazzino:</strong> DDT e carico (<code className="font-mono bg-slate-100 text-slate-800 border border-slate-200 px-1.5 py-0.5 rounded font-bold">CHIUSA</code>).
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {currentRole !== 'referente' && onOpenSecurityModal && (
            <button
              id="btn-open-workflow-security"
              onClick={onOpenSecurityModal}
              className="px-4 py-2.5 min-h-[42px] bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold rounded-xl flex items-center space-x-2 transition-colors whitespace-nowrap cursor-pointer border border-slate-300"
              title="Visualizza matrice permessi, security filter AppSheet, regole Firestore e SQL RLS"
            >
              <Workflow className="w-4 h-4 text-blue-600" />
              <span>Regole Sicurezza Flusso</span>
            </button>
          )}

          {(currentRole === 'referente' || currentRole === 'ufficio_acquisti' || currentRole === 'editor') && (
            <>
              {onOpenQuickIntegrate && (
                <button
                  id="btn-quick-integrate-header"
                  onClick={onOpenQuickIntegrate}
                  className="px-4 py-2.5 min-h-[42px] bg-blue-500 hover:bg-blue-600 text-white text-sm font-extrabold rounded-xl shadow-2xs flex items-center space-x-2 transition-colors whitespace-nowrap cursor-pointer"
                  title="Digita direttamente il nome del bene per iniziare l'integrazione e la formazione automatica della scorta"
                >
                  <PackagePlus className="w-4 h-4" />
                  <span>Integra Digitando Prodotto</span>
                </button>
              )}

              {/* Scheda con più richieste (fino a 200 ordini) */}
              <button
                id="btn-open-bulk-reintegration"
                onClick={() => {
                  setBulkModalInitialPdfMode(false);
                  setShowBulkModal(true);
                }}
                className="px-4 py-2.5 min-h-[42px] bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold rounded-xl shadow-2xs flex items-center space-x-2 transition-colors whitespace-nowrap cursor-pointer"
                title="Compila una scheda cumulativa con più richieste"
              >
                <Layers className="w-4 h-4 text-white" />
                <span>Scheda Più Richieste</span>
              </button>

              {canImportPdf && (
                <button
                  id="btn-open-pdf-reintegration"
                  onClick={() => {
                    setBulkModalInitialPdfMode(true);
                    setShowBulkModal(true);
                  }}
                  className="px-4 py-2.5 min-h-[42px] bg-blue-600 hover:bg-blue-700 text-white text-sm font-extrabold rounded-xl shadow-2xs flex items-center space-x-2 transition-colors whitespace-nowrap cursor-pointer"
                  title="Carica un PDF con richieste e trasforma le voci in richieste da magazzino in ordine cronologico (disponibile per tutti)"
                >
                  <FileUp className="w-4 h-4 text-white" />
                  <span>Carica PDF Richieste</span>
                </button>
              )}

              <button
                id="btn-open-create-request"
                onClick={() => handleOpenCreateModal()}
                className="px-4 py-2.5 min-h-[42px] bg-white hover:bg-blue-50 text-blue-800 border border-blue-200 text-sm font-extrabold rounded-xl shadow-2xs flex items-center space-x-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4 text-blue-700" />
                <span>Richiesta Singola</span>
              </button>

              {/* Genera Richiesta Preventivo Fornitore in Word (Solo DSGA & Ufficio Acquisti) */}
              {canManageQuotes && (
                <button
                  id="btn-open-quote-modal-header"
                  onClick={() => setQuoteModalOpen(true)}
                  disabled={selectedRequestIds.length === 0}
                  className="px-4 py-2.5 min-h-[42px] bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white text-sm font-extrabold rounded-xl shadow-2xs flex items-center space-x-2 transition-all whitespace-nowrap cursor-pointer"
                  title="Genera e scarica la richiesta di preventivo in Word (.docx) con le richieste del magazziniere flaggate"
                >
                  <FileDown className="w-4 h-4 text-white" />
                  <span>Genera Preventivo Word</span>
                  <span className={`px-2 py-0.5 rounded-lg font-mono text-xs font-black tabular-nums ${
                    selectedRequestIds.length > 0 ? 'bg-white text-blue-800' : 'bg-blue-400 text-white'
                  }`}>
                    {selectedRequestIds.length}
                  </span>
                </button>
              )}
            </>
          )}

          {currentRole === 'ufficio_acquisti' && pendingAdminCount > 0 && (
            <div className="px-3.5 py-2.5 bg-blue-50 text-blue-800 border border-blue-200 rounded-xl text-sm font-extrabold flex items-center space-x-2 tabular-nums">
              <Calculator className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Hai <strong>{pendingAdminCount}</strong> richieste da valorizzare</span>
            </div>
          )}

          {(currentRole === 'dsga' || currentRole === 'ds') && pendingDsgaCount > 0 && (
            <div className="px-3.5 py-2.5 bg-rose-50 text-rose-800 border border-rose-200 rounded-xl text-sm font-extrabold flex items-center space-x-2 tabular-nums">
              <Clock className="w-4 h-4 text-rose-600 shrink-0" />
              <span>Hai <strong>{pendingDsgaCount}</strong> richieste da autorizzare</span>
            </div>
          )}

          {currentRole !== 'referente' && onOpenSendAcquistiGmail && (pendingAdminCount + approvedCount) > 0 && (
            <button
              type="button"
              id="btn-reintegri-email-acquisti"
              onClick={onOpenSendAcquistiGmail}
              className="px-4 py-2.5 min-h-[42px] bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold rounded-xl shadow-2xs flex items-center space-x-2 transition-colors whitespace-nowrap cursor-pointer tabular-nums"
              title="Invia email Gmail riepilogativa all'Ufficio Acquisti con le richieste da valorizzare o ordinare"
            >
              <Mail className="w-4 h-4 text-white" />
              <span>Invia Mail Acquisti ({pendingAdminCount + approvedCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Quote Success Banner */}
      {quoteSuccessBanner && (
        <div className="p-4 rounded-xl bg-emerald-600 text-white text-sm flex items-center justify-between shadow-xs animate-in fade-in duration-200">
          <div className="flex items-center space-x-2.5">
            <CheckCircle className="w-5 h-5 text-white shrink-0" />
            <span className="font-bold">{quoteSuccessBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setQuoteSuccessBanner('')}
            className="text-white hover:text-emerald-100 font-bold text-lg px-2 cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {/* Banner Orientativo Assistente Amministrativo con Funzioni Preventivo */}
      {currentRole === 'ufficio_acquisti' && (
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-start space-x-3">
              <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                <FileDown className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-base font-black text-blue-800 flex flex-wrap items-center gap-2">
                  <span>Pannello Operativo Assistente Amministrativo (Ufficio Acquisti)</span>
                  <span className="px-2.5 py-0.5 bg-blue-50 text-blue-800 border border-blue-200 text-xs rounded-lg font-mono font-bold tabular-nums">
                    {requests.length} richieste magazzino
                  </span>
                  <span className="px-2.5 py-0.5 bg-slate-100 text-slate-800 border border-slate-200 text-xs rounded-lg font-extrabold tabular-nums">
                    {requests.filter(isAwaitingQuote).length} in attesa di preventivo
                  </span>
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 font-medium mt-1 leading-snug">
                  Seleziona con il <strong>Flag Richiesta Preventivo</strong> le voci non ancora valorizzate per cui richiedere preventivo ai fornitori, poi clicca su <strong>&ldquo;Scarica Preventivo Word&rdquo;</strong>. Il flag viene rimosso automaticamente quando l&apos;ordine è già <strong>valorizzato</strong> o <strong>in attesa di preventivo</strong>.
                </p>
              </div>
            </div>

            {pendingAdminCount > 0 && (
              <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-blue-100 text-blue-800 border border-blue-200 text-sm font-extrabold shrink-0 tabular-nums">
                <span>{pendingAdminCount} da valorizzare</span>
              </div>
            )}
          </div>

          {/* Quick Selection Toolbar for Quotes */}
          <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-sm">
            <div className="flex items-center space-x-2">
              <span className="font-extrabold text-blue-800 flex items-center space-x-1.5">
                <CheckSquare className="w-4 h-4 text-blue-700" />
                <span>Richieste Flaggate per Preventivo:</span>
                <strong className="px-2.5 py-0.5 rounded-lg bg-blue-700 text-white font-mono text-xs ml-1 tabular-nums">
                  {selectedRequestIds.length}
                </strong>
              </span>

              {selectedRequestIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearSelection}
                  className="text-xs sm:text-sm text-rose-700 hover:text-rose-900 underline font-bold cursor-pointer ml-1"
                >
                  Deseleziona tutte
                </button>
              )}
            </div>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => handleSelectAllVisible(filteredRequests)}
                className="px-3.5 py-2 bg-white hover:bg-blue-50 border border-blue-600 text-blue-800 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer"
                title="Seleziona tutte le richieste visibili non ancora valorizzate e non in attesa di preventivo"
              >
                Seleziona Flaggabili ({filteredRequests.filter(isFlaggableForQuote).length})
              </button>

              <button
                type="button"
                onClick={() => setQuoteModalOpen(true)}
                disabled={selectedRequestIds.length === 0}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-extrabold flex items-center space-x-1.5 shadow-2xs transition-colors cursor-pointer"
              >
                <FileDown className="w-4 h-4 text-white" />
                <span>Scarica Preventivo Word ({selectedRequestIds.length})</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filters and Search Bar with Row-Level Access Toggle */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              id="input-requests-search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cerca per codice, articolo, stato o causale..."
              className="w-full pl-10 pr-4 py-2.5 min-h-[42px] border border-slate-300 rounded-xl text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Row-Level Filter Toggle */}
          <div className="flex flex-wrap items-center gap-3 text-xs">
            {/* Warehouse Filter */}
            <div className="flex items-center space-x-1.5">
              <span className="text-slate-500 font-semibold flex items-center space-x-1">
                <span>Magazzino:</span>
              </span>
              <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-slate-50 p-0.5 gap-1">
                {[
                  { id: 'all' as const, label: 'Tutti' },
                  { id: 'cittadella' as const, label: '🏛️ Cittadella' },
                  { id: 'chimica' as const, label: '🧪 Chimica sede' },
                  { id: 'estetiste' as const, label: '💅 Estetiste' },
                  { id: 'serra' as const, label: '🌱 Serra' },
                  { id: 'informatica' as const, label: '💻 Informatica' },
                  { id: 'cantina' as const, label: '🍷 Cantina' },
                  { id: 'azienda_agraria' as const, label: '🚜 Azienda agraria' },
                  { id: 'palestra_cittadella' as const, label: '🏀 Palestra Cittadella' },
                  { id: 'palestra_meda' as const, label: '⚽ Palestra Meda' },
                  { id: 'cucina_meda' as const, label: '🍳 Cucina Meda' },
                  { id: 'detersivi_meda' as const, label: '🧼 Detersivi Meda' },
                ].map((wh) => (
                  <button
                    key={wh.id}
                    type="button"
                    onClick={() => setFilterWarehouse(wh.id)}
                    className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer text-xs font-bold ${
                      filterWarehouse === wh.id
                        ? 'bg-blue-100 text-blue-900 border border-blue-200 shadow-2xs'
                        : 'text-slate-700 hover:bg-white hover:text-slate-900'
                    }`}
                  >
                    {wh.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Visibility Filter */}
            <div className="flex items-center space-x-1.5">
              <span className="text-slate-600 font-bold flex items-center space-x-1">
                <ShieldCheck className="w-4 h-4 text-blue-700" />
                <span>Visibilità:</span>
              </span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                <button
                  type="button"
                  onClick={() => setRowLevelFilter('all')}
                  className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer font-bold ${
                    rowLevelFilter === 'all'
                      ? 'bg-slate-200/90 text-slate-900 shadow-2xs'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  Tutte ({activePoolRequests.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRowLevelFilter('my_role_active')}
                  className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer font-bold ${
                    rowLevelFilter === 'my_role_active'
                      ? 'bg-blue-100 text-blue-900 border border-blue-200 shadow-2xs'
                      : 'text-blue-700 hover:bg-blue-50'
                  }`}
                  title="Visualizza solo le richieste attive che richiedono azione per il tuo ruolo"
                >
                  Operative Tuo Ruolo
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Switcher Richieste in corso vs Storico richieste + Status Pills */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 gap-1 w-fit">
            <button
              type="button"
              id="btn-view-richieste-in-corso"
              onClick={() => {
                setViewMode('in_corso');
                setFilterStatus('all');
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold flex items-center space-x-1.5 transition-colors cursor-pointer ${
                viewMode === 'in_corso'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-blue-800 hover:bg-blue-50'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Richieste in corso ({ongoingRequests.length})</span>
            </button>
            <button
              type="button"
              id="btn-view-storico-richieste"
              onClick={() => {
                setViewMode('storico');
                setSortOrder('asc');
                setFilterStatus('all');
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold flex items-center space-x-1.5 transition-colors cursor-pointer ${
                viewMode === 'storico'
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'text-emerald-800 hover:bg-emerald-50'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Storico richieste ({historicalRequests.length})</span>
            </button>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            {viewMode === 'in_corso'
              ? 'Le richieste già ordinate sono archiviate automaticamente in Storico richieste.'
              : 'Elenco in ordine cronologico delle richieste già ordinate, consegnate o chiuse.'}
          </span>
        </div>

        {/* Status Pills: Toni tenui Bianco / Blu / Verde / Rosso */}
        <div className="flex items-center space-x-1 overflow-x-auto text-xs pt-2 border-t border-slate-100">
          <span className="text-slate-600 font-bold mr-1 flex items-center shrink-0">
            <Filter className="w-3.5 h-3.5 mr-1 text-blue-700" />
            Stato:
          </span>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 shrink-0 flex-wrap gap-1">
            <button
              onClick={() => setFilterStatus('all')}
              className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer font-bold ${
                filterStatus === 'all' ? 'bg-slate-200/90 text-slate-900 shadow-2xs' : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              {viewMode === 'in_corso' ? `Tutte in corso (${ongoingRequests.length})` : `Tutte nello storico (${historicalRequests.length})`}
            </button>
            {viewMode === 'in_corso' ? (
              <>
                <button
                  onClick={() => setFilterStatus('in_attesa_amministrativo')}
                  className={`px-2.5 py-1.5 rounded-md transition-colors flex items-center space-x-1 cursor-pointer font-bold ${
                    filterStatus === 'in_attesa_amministrativo' ? 'bg-blue-100 text-blue-900 border border-blue-200 shadow-2xs' : 'text-blue-800 hover:bg-blue-50'
                  }`}
                >
                  <span>{currentRole === 'referente' ? `Inviata a Uff. Acquisti (${pendingAdminCount})` : `INVIATA_DA_MAGAZZINO (${pendingAdminCount})`}</span>
                </button>
                <button
                  onClick={() => setFilterStatus('in_attesa_dsga')}
                  className={`px-2.5 py-1.5 rounded-md transition-colors flex items-center space-x-1 cursor-pointer font-bold ${
                    filterStatus === 'in_attesa_dsga' ? 'bg-rose-100 text-rose-900 border border-rose-200 shadow-2xs' : 'text-rose-800 hover:bg-rose-50'
                  }`}
                >
                  <span>{currentRole === 'referente' ? `In valutazione (${pendingDsgaCount})` : `VERIFICATA_ASS_AMM (${pendingDsgaCount})`}</span>
                </button>
                <button
                  onClick={() => setFilterStatus('approvata')}
                  className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer font-bold ${
                    filterStatus === 'approvata' ? 'bg-emerald-100 text-emerald-900 border border-emerald-200 shadow-2xs' : 'text-emerald-800 hover:bg-emerald-50'
                  }`}
                >
                  {currentRole === 'referente' ? `Approvata (${approvedCount})` : `APPROVATA_DSGA (${approvedCount})`}
                </button>
                {canManageQuotes && (
                  <>
                    <button
                      type="button"
                      onClick={() => setFilterStatus('preventivo_scaricato')}
                      className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer flex items-center space-x-1 font-bold ${
                        filterStatus === 'preventivo_scaricato'
                          ? 'bg-slate-200/90 text-slate-900 shadow-2xs'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                      title="Mostra solo le richieste in attesa di preventivo (non ancora valorizzate)"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                      <span>PREVENTIVO SCARICATO ({ongoingRequests.filter(isAwaitingQuote).length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterStatus('preventivo_da_richiedere')}
                      className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer flex items-center space-x-1 font-bold ${
                        filterStatus === 'preventivo_da_richiedere'
                          ? 'bg-blue-100 text-blue-900 border border-blue-200 shadow-2xs'
                          : 'text-blue-800 hover:bg-blue-50'
                      }`}
                      title="Mostra solo le richieste ancora da preventivare e non valorizzate (flaggabili)"
                    >
                      <span>DA PREVENTIVARE ({ongoingRequests.filter(isFlaggableForQuote).length})</span>
                    </button>
                  </>
                )}
              </>
            ) : (
              <>
                <button
                  onClick={() => setFilterStatus('ordinata')}
                  className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer font-bold ${
                    filterStatus === 'ordinata' ? 'bg-blue-100 text-blue-900 border border-blue-200 shadow-2xs' : 'text-blue-800 hover:bg-blue-50'
                  }`}
                >
                  {currentRole === 'referente' ? `Già Ordinate (${orderedCount})` : `IN_ORDINE (${orderedCount})`}
                </button>
                {deliveredCount > 0 && (
                  <button
                    onClick={() => setFilterStatus('consegnata')}
                    className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer font-bold ${
                      filterStatus === 'consegnata' ? 'bg-emerald-100 text-emerald-900 border border-emerald-200 shadow-2xs' : 'text-emerald-800 hover:bg-emerald-50'
                    }`}
                  >
                    CONSEGNATA ({deliveredCount})
                  </button>
                )}
                <button
                  onClick={() => setFilterStatus('ricevuta_caricata')}
                  className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer font-bold ${
                    filterStatus === 'ricevuta_caricata' ? 'bg-slate-200/90 text-slate-900 shadow-2xs' : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  {currentRole === 'referente' ? `Chiusa & Caricata (${closedCount})` : `CHIUSA (${closedCount})`}
                </button>
                {rejectedCount > 0 && (
                  <button
                    onClick={() => setFilterStatus('rifiutata')}
                    className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer font-bold ${
                      filterStatus === 'rifiutata' ? 'bg-rose-100 text-rose-900 border border-rose-200 shadow-2xs' : 'text-rose-800 hover:bg-rose-50'
                    }`}
                  >
                    {currentRole === 'referente' ? `Respinta (${rejectedCount})` : `RESPINTA (${rejectedCount})`}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Requests Table / Cards */}
      <div id="reintegri-requests-list-section" className="scroll-mt-32 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 bg-slate-100/90 text-slate-800 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <span className="font-extrabold uppercase tracking-wider text-slate-800">
            {viewMode === 'in_corso'
              ? `Richieste in Corso (${filteredRequests.length})`
              : `Storico Richieste Ordinate & Evase (${filteredRequests.length})`}
          </span>
          <button
            type="button"
            id="btn-toggle-requests-sort-order"
            onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
            className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold transition-colors cursor-pointer text-xs"
            title="Cambia tra ordine cronologico crescente (REQ-01 → REQ-X) e decrescente (più recenti in alto)"
          >
            {sortOrder === 'desc'
              ? 'Ordinamento: Più recenti in alto (REQ-X → REQ-01)'
              : 'Ordinamento: Cronologico progressivo (REQ-01 → REQ-X)'}
          </button>
        </div>

        {filteredRequests.length === 0 ? (
          <div className="p-12 text-center text-slate-500 space-y-1">
            <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">
              {viewMode === 'in_corso'
                ? ongoingRequests.length === 0
                  ? 'Nessuna richiesta attualmente in corso (quelle già ordinate sono in Storico richieste)'
                  : 'Nessuna richiesta in corso corrispondente ai filtri'
                : historicalRequests.length === 0
                ? 'Nessuna richiesta nello storico al momento'
                : 'Nessuna richiesta nello storico corrispondente ai filtri'}
            </p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              {viewMode === 'in_corso' && ongoingRequests.length === 0 && historicalRequests.length > 0
                ? 'Apri "Storico richieste" per consultare in ordine cronologico tutte le richieste già ordinate.'
                : 'Prova a modificare i filtri o il termine di ricerca.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredRequests.map((req) => {
              const linkedOrder = getLinkedOrderForRequest(req);
              const catInfo = CATEGORY_LABELS[req.category];
              const canonicalState = resolveWorkflowState(req);
              const stateMeta = WORKFLOW_STATES_META[canonicalState];
              const isPendingAdmin = canonicalState === 'INVIATA_DA_MAGAZZINO';
              const isPendingDsga = canonicalState === 'VERIFICATA_ASS_AMM';
              const isApproved = canonicalState === 'APPROVATA_DSGA';
              const isOrdered = canonicalState === 'IN_ORDINE';
              const isReceived = canonicalState === 'CHIUSA';
              const isRejected = canonicalState === 'RESPINTA';

              return (
                <div key={req.id} className="p-5 hover:bg-slate-50/70 transition-colors">
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                    {/* Left: Details */}
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-black px-2.5 py-0.5 rounded-lg bg-blue-700 text-white">
                          {req.requestCode}
                        </span>

                        {/* Canonical 8-States Workflow Badge (hidden raw code for Magazziniere) */}
                        {currentRole !== 'referente' && (
                          <span className={`inline-flex items-center space-x-1.5 px-3 py-0.5 rounded-lg font-mono text-xs font-black border ${stateMeta.badgeBg} ${stateMeta.badgeColor} ${stateMeta.badgeBorder}`}>
                            <span>{canonicalState}</span>
                          </span>
                        )}

                        <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold border border-slate-200">
                          {req.itemCode}
                        </span>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${catInfo.bg} ${catInfo.color} ${catInfo.border}`}>
                          {catInfo.label}
                        </span>

                        {/* Priority Badge */}
                        <span className={`text-xs uppercase font-extrabold px-2.5 py-0.5 rounded-full ${
                          req.priority === 'indifferibile' ? 'bg-rose-600 text-white' :
                          req.priority === 'urgente' ? 'bg-amber-500 text-white' :
                          'bg-slate-200 text-slate-800'
                        }`}>
                          Priorità {req.priority}
                        </span>

                        {/* Status Badges */}
                        {isPendingAdmin && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-extrabold bg-blue-100 text-blue-900 border border-blue-300">
                            <Calculator className="w-3.5 h-3.5 mr-1 text-blue-700" />
                            {currentRole === 'referente' ? 'In attesa lavorazione Uff. Acquisti' : 'In attesa preventivo Uff. Amm.'}
                          </span>
                        )}
                        {isPendingDsga && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-extrabold bg-amber-100 text-amber-950 border border-amber-300">
                            <Clock className="w-3.5 h-3.5 mr-1 text-amber-700" />
                            {currentRole === 'referente' ? 'In valutazione Direzione / DSGA' : 'In attesa approvazione DSGA'}
                          </span>
                        )}
                        {isApproved && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-extrabold bg-emerald-100 text-emerald-900 border border-emerald-300">
                            <CheckCircle className="w-3.5 h-3.5 mr-1 text-emerald-700" />
                            Approvata da DSGA
                          </span>
                        )}
                        {isRejected && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-extrabold bg-rose-100 text-rose-900 border border-rose-300">
                            <XCircle className="w-3.5 h-3.5 mr-1 text-rose-700" />
                            Rifiutata dal DSGA
                          </span>
                        )}
                        {(isOrdered || (linkedOrder && !isReceived && !isRejected)) && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-extrabold bg-indigo-100 text-indigo-900 border border-indigo-300">
                            <ShoppingCart className="w-3.5 h-3.5 mr-1 text-indigo-700" />
                            <span>
                              Ordinata a Fornitore{linkedOrder ? ` • ${linkedOrder.orderNumber}` : ''}
                            </span>
                          </span>
                        )}
                        {isReceived && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-extrabold bg-slate-200 text-slate-900 border border-slate-300">
                            <PackageCheck className="w-3.5 h-3.5 mr-1 text-slate-700" />
                            Ricevuta &amp; Caricata a Magazzino
                          </span>
                        )}
                        {currentRole !== 'referente' && isAwaitingQuote(req) && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-extrabold bg-purple-100 text-purple-950 border border-purple-300">
                            <FileCheck2 className="w-3.5 h-3.5 mr-1 text-purple-700" />
                            In attesa di preventivo {req.quoteProtocolNumber ? `(${req.quoteProtocolNumber})` : ''}
                          </span>
                        )}
                      </div>

                      <h4 className="text-base font-black text-slate-950 leading-snug">
                        {req.itemName}
                      </h4>

                      <p className="text-xs sm:text-sm text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200 font-medium">
                        <strong className="text-slate-900">Causale Referente: </strong>
                        {req.reason}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs sm:text-sm text-slate-600 pt-1">
                        <div className="flex items-center space-x-1">
                          <span>Richiedente: </span>
                          <strong className="text-slate-900">{req.requestedBy}</strong>
                          {req.requestedByEmail && (
                            <span className="text-slate-500 font-mono text-xs">({req.requestedByEmail})</span>
                          )}
                        </div>
                        <div>
                          <span>Data richiesta: </span>
                          <strong className="text-slate-800">{req.requestedDate}</strong>
                          {req.pdfOrderDate && (
                            <span className="ml-2 px-2 py-0.5 rounded bg-indigo-50 text-indigo-900 border border-indigo-200 text-xs font-bold">
                              Ordine PDF: {req.pdfOrderDate.split('-').reverse().join('/')}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center space-x-1.5 flex-wrap">
                          <span>Destinazione: </span>
                          <strong className="text-slate-800">{req.targetBuilding}</strong>
                          {(() => {
                            const whBadge = getWarehouseBadgeInfo(req.targetBuilding);
                            return (
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-extrabold border ${whBadge.badgeClass}`}>
                                <span>{whBadge.icon}</span>
                                <span>{whBadge.name}</span>
                              </span>
                            );
                          })()}
                        </div>
                      </div>

                      {/* Ufficio Amministrativo Pricing Details Banner (Nascosto a Magazziniere) */}
                      {currentRole !== 'referente' && req.adminPricedDate && (
                        <div className="mt-2 p-3 rounded-xl border border-blue-200 bg-blue-50/70 text-xs sm:text-sm text-blue-950 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="font-extrabold flex items-center space-x-1.5 text-blue-950">
                              <Calculator className="w-4 h-4 text-blue-700" />
                              <span>Quantificazione Ufficio Amministrativo ({req.adminPricedDate})</span>
                            </span>
                            {req.adminSupplierSuggested && (
                              <span className="font-bold text-blue-950 bg-blue-100 px-2.5 py-0.5 rounded-lg">
                                Fornitore: {req.adminSupplierSuggested}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 text-xs sm:text-sm text-blue-950 pt-0.5 tabular-nums">
                            <span>Imponibile: <strong>€ {((req.estimatedUnitCost || 0) * req.requestedQty).toFixed(2)}</strong></span>
                            <span>IVA {req.ivaRate ?? 22}%: <strong>€ {(req.ivaAmount || 0).toFixed(2)}</strong></span>
                            <span>Totale Impegno: <strong className="text-indigo-950 font-black">€ {(req.estimatedTotal || 0).toFixed(2)}</strong></span>
                          </div>
                          {req.adminNotes && (
                            <p className="text-slate-700 italic pt-0.5">
                              &ldquo;{req.adminNotes}&rdquo;
                            </p>
                          )}
                        </div>
                      )}

                      {/* DSGA Notes / Decision Display */}
                      {req.dsgaDecisionDate && (
                        <div className={`mt-2 p-3 rounded-xl border text-xs sm:text-sm ${
                          isApproved ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950' : 'bg-rose-50/70 border-rose-200 text-rose-950'
                        }`}>
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold flex items-center space-x-1.5">
                              {isApproved ? <CheckCircle className="w-4 h-4 text-emerald-600" /> : <XCircle className="w-4 h-4 text-rose-600" />}
                              <span>Decisione DSGA ({req.dsgaDecisionDate})</span>
                            </span>
                            {currentRole !== 'referente' && req.dsgaCapitoloSpesa && (
                              <span className="font-mono text-xs px-2 py-0.5 bg-white rounded border border-emerald-300 font-bold">
                                {req.dsgaCapitoloSpesa}
                              </span>
                            )}
                          </div>
                          {req.dsgaNotes && (
                            <p className="mt-1 text-slate-700 italic">
                              &ldquo;{req.dsgaNotes}&rdquo;
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Right: Quantities, Financials & Actions */}
                    <div className="lg:w-84 bg-slate-50/90 p-4 rounded-xl border border-slate-200 flex flex-col justify-between space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs sm:text-sm">
                          <span className="text-slate-600 font-medium">Quantità richiesta:</span>
                          <span className="font-black text-slate-950 text-base tabular-nums">{req.requestedQty} {req.unit}</span>
                        </div>
                        {currentRole !== 'referente' ? (
                          <>
                            <div className="flex items-center justify-between text-xs sm:text-sm">
                              <span className="text-slate-600 font-medium">Costo unitario (netto):</span>
                              <span className="text-slate-900 font-bold tabular-nums">
                                {req.estimatedUnitCost && req.estimatedUnitCost > 0
                                  ? `€ ${req.estimatedUnitCost.toFixed(2)}`
                                  : <span className="text-amber-800 italic">Da inserire Uff. Amm.</span>}
                              </span>
                            </div>
                            {req.ivaRate !== undefined && (
                              <div className="flex items-center justify-between text-xs text-slate-600">
                                <span>Aliquota IVA ({req.ivaRate}%):</span>
                                <span className="font-bold text-slate-800 tabular-nums">€ {(req.ivaAmount || 0).toFixed(2)}</span>
                              </div>
                            )}
                            <div className="h-px bg-slate-200 my-1" />
                            <div className="flex items-center justify-between">
                              <span className="text-xs sm:text-sm font-extrabold text-slate-800">Impegno Economico:</span>
                              <span className="text-base font-black text-indigo-950 font-mono tabular-nums">
                                {req.estimatedTotal && req.estimatedTotal > 0
                                  ? `€ ${req.estimatedTotal.toFixed(2)}`
                                  : <span className="text-xs text-amber-800 font-semibold italic font-sans">{req.quoteRequested ? 'In attesa preventivo' : 'Da quantificare'}</span>}
                              </span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="flex items-center justify-between text-xs sm:text-sm">
                              <span className="text-slate-600 font-medium">Plesso destinatario:</span>
                              <span className="text-slate-900 font-bold truncate max-w-[160px]">{req.targetBuilding}</span>
                            </div>
                            <div className="h-px bg-slate-200 my-1" />
                            <div className="flex items-center justify-between text-xs sm:text-sm gap-2">
                              <span className="text-slate-600 font-medium">Stato avanzamento:</span>
                              <span className="font-extrabold text-indigo-950 text-right">{stateMeta.label}</span>
                            </div>
                          </>
                        )}
                      </div>

                      {/* Action buttons depending on status and role */}
                      <div className="pt-2">
                        {/* 1. Administrative Pricing Step */}
                        {isPendingAdmin && (
                          <div>
                            {(currentRole === 'ufficio_acquisti' || currentRole === 'dsga' || currentRole === 'ds' || currentRole === 'editor') ? (
                              <button
                                id={`btn-price-req-${req.id}`}
                                onClick={() => setPricingModalRequest(req)}
                                className="w-full py-2.5 px-3.5 min-h-[42px] bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center space-x-1.5 shadow-xs transition-colors cursor-pointer"
                              >
                                <Calculator className="w-4 h-4 text-blue-100" />
                                <span>Inserisci Costo + IVA e Invia a DSGA</span>
                              </button>
                            ) : (
                              <div className="text-xs text-blue-900 bg-blue-50 p-2.5 rounded-xl border border-blue-200 text-center font-bold">
                                Inviata • In attesa di lavorazione da Ufficio Acquisti
                              </div>
                            )}
                          </div>
                        )}

                        {/* Flag Selezione per Richiesta Preventivo - Solo DSGA & Ufficio Acquisti e solo se NON valorizzato (rimosso quando valorizzato o in attesa di preventivo) */}
                        {canManageQuotes && !isRequestValuedOrBeyond(req) && (
                          <div className="mt-2.5 pt-2 border-t border-slate-200">
                            {req.quoteRequested ? (
                              /* Stato: In attesa di preventivo -> Flag preventivo rimosso, disponibile comando Annulla richiesta preventivo */
                              <div className="p-2.5 rounded-xl border border-purple-300 bg-purple-50/80 text-purple-950 shadow-2xs space-y-2">
                                <div className="flex items-start space-x-2.5 min-w-0">
                                  <div className="w-6 h-6 rounded-lg bg-purple-700 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                                    <FileCheck2 className="w-3.5 h-3.5 text-purple-100" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center space-x-1.5 flex-wrap">
                                      <span className="font-bold text-xs text-purple-950">In attesa di preventivo</span>
                                      <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-purple-200 text-purple-900 border border-purple-300">
                                        Flag rimosso
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-purple-800 leading-snug mt-0.5">
                                      {req.quoteProtocolNumber ? `Prot. ${req.quoteProtocolNumber}` : 'Preventivo scaricato'}
                                      {req.quoteRequestedSupplier ? ` • Ditta: ${req.quoteRequestedSupplier}` : ''}
                                      {req.quoteRequestedAt ? ` • Scaricato il ${req.quoteRequestedAt}` : ''}
                                    </p>
                                  </div>
                                </div>

                                {/* Comando Annulla Richiesta Preventivo */}
                                <div className="pt-2 border-t border-purple-200/90 flex flex-wrap items-center justify-between gap-1.5">
                                  <span className="text-[10px] text-purple-700 italic">
                                    Inclusa in preventivo Word
                                  </span>
                                  <button
                                    type="button"
                                    id={`btn-cancel-quote-${req.id}`}
                                    onClick={() => handleCancelQuoteRequestItem(req.id)}
                                    className="px-2.5 py-1.5 bg-white hover:bg-rose-50 text-rose-700 hover:text-rose-800 border border-rose-300 hover:border-rose-400 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer shadow-2xs shrink-0"
                                    title="Annulla la richiesta di preventivo: sblocca la riga e la rende nuovamente flaggabile"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5 text-rose-600" />
                                    <span>Annulla richiesta preventivo</span>
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <label
                                htmlFor={`flag-quote-req-${req.id}`}
                                className={`flex items-center space-x-2.5 p-2 rounded-lg border transition-all cursor-pointer select-none ${
                                  selectedRequestIds.includes(req.id)
                                    ? 'bg-blue-100/90 border-blue-500 text-blue-950 shadow-2xs font-bold ring-1 ring-blue-400/60'
                                    : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  id={`flag-quote-req-${req.id}`}
                                  checked={selectedRequestIds.includes(req.id)}
                                  onChange={() => toggleSelectRequest(req.id)}
                                  className="w-4 h-4 text-blue-600 border-slate-400 rounded focus:ring-blue-500 cursor-pointer shrink-0"
                                />
                                <div className="text-xs flex-1 min-w-0">
                                  <div className="flex items-center justify-between">
                                    <span className="font-bold flex items-center space-x-1.5 truncate">
                                      <span>Flag Richiesta Preventivo</span>
                                      {selectedRequestIds.includes(req.id) ? (
                                        <span className="text-[9px] bg-blue-700 text-white px-1.5 py-0.2 rounded font-mono font-black shrink-0 uppercase tracking-wider">
                                          Flaggata ✓
                                        </span>
                                      ) : (
                                        <span className="text-[9px] text-slate-400 font-normal">
                                          Clicca per flaggare
                                        </span>
                                      )}
                                    </span>
                                  </div>
                                  <p className="text-[10px] text-slate-500 leading-tight truncate">
                                    Includi nella Richiesta Preventivo in Word (.docx)
                                  </p>
                                </div>
                              </label>
                            )}
                          </div>
                        )}

                        {/* 2. DSGA Approval Step */}
                        {isPendingDsga && (
                          <div>
                            {(currentRole === 'dsga' || currentRole === 'ds' || currentRole === 'editor') ? (
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  id={`btn-approve-req-${req.id}`}
                                  onClick={() => {
                                    setDecisionModalRequest(req);
                                    setDecisionType('approve');
                                    setDecisionNotes('Autorizzo l\'acquisto e l\'impegno sul capitolo del programma annuale.');
                                  }}
                                  className="w-full py-1.5 px-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center justify-center space-x-1 shadow-xs transition-colors"
                                >
                                  <CheckCircle className="w-3.5 h-3.5" />
                                  <span>Approva Spesa</span>
                                </button>

                                <button
                                  id={`btn-reject-req-${req.id}`}
                                  onClick={() => {
                                    setDecisionModalRequest(req);
                                    setDecisionType('reject');
                                    setDecisionNotes('Mancanza di copertura sul capitolo di bilancio.');
                                  }}
                                  className="w-full py-1.5 px-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold flex items-center justify-center space-x-1 shadow-xs transition-colors"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>Rifiuta</span>
                                </button>
                              </div>
                            ) : (
                              <div className="space-y-2">
                                <div className="text-[11px] text-amber-800 bg-amber-50 p-2 rounded-lg border border-amber-200 text-center font-medium">
                                  {currentRole === 'referente'
                                    ? 'In valutazione presso la Direzione / DSGA'
                                    : "Preventivata dall'Uff. Amm. • In attesa firma DSGA"}
                                </div>
                                {currentRole === 'ufficio_acquisti' && onPriceRequest && (
                                  <button
                                    type="button"
                                    id={`btn-edit-price-req-${req.id}`}
                                    onClick={() => setPricingModalRequest(req)}
                                    className="w-full py-1.5 px-3 bg-white hover:bg-blue-50 text-blue-700 border border-blue-300 rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 shadow-2xs transition-colors cursor-pointer"
                                  >
                                    <Calculator className="w-3.5 h-3.5 text-blue-600" />
                                    <span>Modifica Quantità / Costo</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {/* 3. Ufficio Acquisti Order Step for Approved Requests */}
                        {isApproved && (
                          <div>
                            {(currentRole === 'ufficio_acquisti' || currentRole === 'editor') ? (
                              <button
                                id={`btn-create-order-for-${req.id}`}
                                onClick={() => onForwardToOrder && onForwardToOrder(req)}
                                className="w-full py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 shadow-xs transition-colors"
                              >
                                <ShoppingCart className="w-3.5 h-3.5" />
                                <span>Emetti Ordine CIG & Spedisci</span>
                              </button>
                            ) : (
                              <div className="text-[11px] text-emerald-800 bg-emerald-50 p-2 rounded-lg border border-emerald-200 text-center font-medium">
                                Approvata dal DSGA • In carico all'Ufficio Acquisti per emissione ordine
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal: Inserisci Cosa da Integrare (Referente Magazzino) */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-xl w-full max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 sticky top-0 z-10">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Scheda Richiesta Prodotti</h3>
                  <p className="text-[11px] text-slate-500">Compilazione bene richiesto, categoria, quantità e unità di misura</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  if (onClearPreselectedItem) onClearPreselectedItem();
                }}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
              {/* Select from existing inventory */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Seleziona Bene dall'Inventario Esistente (oppure inserisci sotto a testo libero)
                </label>
                <select
                  value={selectedItemId}
                  onChange={(e) => handleItemSelect(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500 bg-white"
                >
                  <option value="">-- Nuovo Articolo Non a Catalogo --</option>
                  {items.map((item) => {
                    const isUnder = item.quantity <= item.minThreshold;
                    return (
                      <option key={item.id} value={item.id}>
                        {isUnder ? '⚠️ [SOTTOSCORTA] ' : ''} {item.code} - {item.name} (Giacenza: {item.quantity} {item.unit})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Bene Richiesto */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Bene Richiesto / Descrizione *
                </label>
                <input
                  type="text"
                  value={customItemName}
                  onChange={(e) => setCustomItemName(e.target.value)}
                  placeholder="es. Risme Carta A4 80g per fotocopiatrici"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              {/* Categoria Merceologica & Priorità */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Categoria Merceologica *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ItemCategory)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-emerald-500"
                  >
                    {(Object.keys(CATEGORY_LABELS) as ItemCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_LABELS[cat].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Priorità di Reintegro *
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as RequestPriority)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="normale">Normale (Ordinaria)</option>
                    <option value="urgente">Urgente (Scorte in esaurimento)</option>
                    <option value="indifferibile">Indifferibile (Blocco didattico/igiene)</option>
                  </select>
                </div>
              </div>

              {/* Quantità e Unità di Misura (Costo unitario e totale esclusi) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Quantità Richiesta *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={requestedQty}
                    onChange={(e) => setRequestedQty(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Unità di Misura *
                  </label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="es. scatole, risme, pz, flaconi, confezioni..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>
              </div>

              {/* Note Amministrativa: Inoltro a Ufficio Acquisti e DSGA */}
              <div className="p-3 bg-blue-50/90 border border-blue-200 rounded-xl flex items-start space-x-2.5 text-xs">
                <Send className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <div className="text-blue-900">
                  <p className="font-bold">Destinatari Richiesta: Ufficio Acquisti & DSGA</p>
                  <p className="text-[11px] text-blue-800 mt-0.5">
                    La richiesta sarà notificata e visualizzata immediatamente da <strong>Ufficio Acquisti</strong> per la quantificazione del Costo Unitario + IVA e inoltrata al <strong>DSGA</strong> per il visto contabile sul capitolo di bilancio. Il magazziniere non deve inserire i costi.
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-700">
                    Plesso di Destinazione / Magazzino *
                  </label>
                  {(() => {
                    const whBadge = getWarehouseBadgeInfo(targetBuilding);
                    return (
                      <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border ${whBadge.badgeClass}`}>
                        <span>{whBadge.icon}</span>
                        <span>{whBadge.name}</span>
                      </span>
                    );
                  })()}
                </div>
                <select
                  value={targetBuilding}
                  onChange={(e) => setTargetBuilding(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-indigo-500 font-medium"
                >
                  {SCHOOL_BUILDINGS.map(b => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Motivazione della Richiesta & Giustificativo Didattico *
                </label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Spiega per quale attività didattica o plesso è necessario il rifornimento..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 resize-none"
                  required
                />
              </div>

              {formError && (
                <p className="text-xs font-semibold text-rose-600 bg-rose-50 p-2.5 rounded-lg border border-rose-200">
                  {formError}
                </p>
              )}

              <div className="pt-2 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  id="btn-submit-reintegration-request"
                  className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs flex items-center space-x-1.5 transition-all cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Invia richiesta a Ufficio Acquisti</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: DSGA Decision Dialog */}
      {decisionModalRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
            <div className={`px-6 py-4 border-b flex items-center justify-between text-white ${
              decisionType === 'approve' ? 'bg-emerald-700' : 'bg-rose-700'
            }`}>
              <div className="flex items-center space-x-2">
                {decisionType === 'approve' ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                <h3 className="text-sm font-bold">
                  {decisionType === 'approve' ? 'Approvazione Spesa & Imputazione Capitolo (DSGA)' : 'Rifiuto Richiesta di Reintegro'}
                </h3>
              </div>
              <button
                onClick={() => setDecisionModalRequest(null)}
                className="p-1 rounded-md text-white/80 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Codice Richiesta:</span>
                  <span className="font-mono font-bold text-slate-800">{decisionModalRequest.requestCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Bene Richiesto:</span>
                  <span className="font-semibold text-slate-900">{decisionModalRequest.itemName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Fabbisogno quantitativo:</span>
                  <span className="font-bold text-slate-800">{decisionModalRequest.requestedQty} {decisionModalRequest.unit}</span>
                </div>

                {/* Financial details from Ufficio Amministrativo */}
                <div className="pt-2 border-t border-slate-200 space-y-1">
                  <div className="flex justify-between text-slate-600">
                    <span>Costo unitario stimato (netto):</span>
                    <span className="font-semibold text-slate-800">
                      {decisionModalRequest.estimatedUnitCost ? `€ ${decisionModalRequest.estimatedUnitCost.toFixed(2)}` : 'N/D'}
                    </span>
                  </div>
                  {decisionModalRequest.ivaRate !== undefined && (
                    <div className="flex justify-between text-slate-600">
                      <span>IVA applicata ({decisionModalRequest.ivaRate}%):</span>
                      <span className="font-semibold text-slate-800">€ {(decisionModalRequest.ivaAmount || 0).toFixed(2)}</span>
                    </div>
                  )}
                  {decisionModalRequest.adminSupplierSuggested && (
                    <div className="flex justify-between text-slate-600">
                      <span>Fornitore indicato da Uff. Amm.:</span>
                      <span className="font-semibold text-blue-900">{decisionModalRequest.adminSupplierSuggested}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-1 border-t border-slate-200">
                    <span className="font-bold text-slate-800">Totale Spesa da Impegnare su Bilancio:</span>
                    <span className="text-sm font-extrabold text-indigo-900">
                      € {(decisionModalRequest.estimatedTotal || 0).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {decisionType === 'approve' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Imputazione Capitolo di Bilancio (Programma Annuale) *
                    </label>
                    <span className="text-[11px] text-emerald-700 font-semibold">
                      Lo stanziamento verrà scalato automaticamente
                    </span>
                  </div>
                  <select
                    value={decisionChapter}
                    onChange={(e) => setDecisionChapter(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-emerald-500 font-medium"
                  >
                    {budget?.chapters && budget.chapters.length > 0 ? (
                      budget.chapters.map((ch) => {
                        const remaining = ch.allocated - ch.spent;
                        return (
                          <option key={ch.code} value={`${ch.code} - ${ch.name}`}>
                            {ch.code} - {ch.name} (Disponibile: € {remaining.toLocaleString('it-IT', { minimumFractionDigits: 2 })})
                          </option>
                        );
                      })
                    ) : (
                      <>
                        <option value="A.1.1 - Funzionamento generale e decoro della scuola">
                          A.1.1 - Funzionamento generale e decoro della scuola
                        </option>
                        <option value="A.2.1 - Funzionamento amministrativo">
                          A.2.1 - Funzionamento amministrativo
                        </option>
                        <option value="A.3.1 - Didattica e azioni per il miglioramento dell'offerta formativa">
                          A.3.1 - Didattica e azioni per il miglioramento dell'offerta formativa
                        </option>
                        <option value="A.3.4 - Progetto Pal (eventi e colazioni alberghiero)">
                          A.3.4 - Progetto Pal (eventi e colazioni alberghiero)
                        </option>
                        <option value="G.1.1 - Azienda agraria">
                          G.1.1 - Azienda agraria
                        </option>
                        <option value="A01/01 - Funzionamento Didattico Generale & Cancelleria">
                          A01/01 - Funzionamento Didattico Generale & Cancelleria
                        </option>
                        <option value="A01/02 - Igiene, Sanificazione & Decoro Plessi">
                          A01/02 - Igiene, Sanificazione & Decoro Plessi
                        </option>
                        <option value="A01/03 - Sicurezza D.Lgs 81/08 & Presidi Sanitari">
                          A01/03 - Sicurezza D.Lgs 81/08 & Presidi Sanitari
                        </option>
                        <option value="P02/01 - Informatica, LIM & Reti Multimediali">
                          P02/01 - Informatica, LIM & Reti Multimediali
                        </option>
                        <option value="P03/02 - Laboratori Scientifici, Chimici & Agrari">
                          P03/02 - Laboratori Scientifici, Chimici & Agrari
                        </option>
                      </>
                    )}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {decisionType === 'approve' ? 'Note / Istruzioni del DSGA per l\'Ufficio Acquisti' : 'Motivazione del Rifiuto *'}
                </label>
                <textarea
                  rows={3}
                  value={decisionNotes}
                  onChange={(e) => setDecisionNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 resize-none"
                  placeholder={decisionType === 'approve' ? 'es. Autorizzo affidamento diretto su Consip/MePA con imputazione sul capitolo selezionato' : 'es. Impossibile autorizzare per esaurimento capitolo'}
                />
              </div>

              <div className="pt-2 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setDecisionModalRequest(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Annulla
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDecision}
                  className={`px-5 py-2 text-xs font-bold text-white rounded-lg shadow-xs flex items-center space-x-1.5 ${
                    decisionType === 'approve'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {decisionType === 'approve' ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                  <span>{decisionType === 'approve' ? 'Conferma Approvazione & Scala Capitolo' : 'Conferma Rifiuto'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Administrative Pricing Modal (Ufficio Amministrativo: Costo + IVA) */}
      <AdminPricingModal
        isOpen={!!pricingModalRequest}
        onClose={() => setPricingModalRequest(null)}
        request={pricingModalRequest}
        suppliers={suppliers}
        budget={budget}
        onConfirmPricing={(reqId, pricing) => {
          if (onPriceRequest) {
            onPriceRequest(reqId, pricing);
          }
          setPricingModalRequest(null);
        }}
      />

      {/* Bulk Reintegration Modal (Scheda con più richieste + Caricamento PDF) */}
      <BulkReintegrationModal
        isOpen={showBulkModal}
        onClose={() => {
          setShowBulkModal(false);
          setBulkModalInitialPdfMode(false);
        }}
        items={items}
        existingRequests={requests}
        currentRole={currentRole}
        currentSchoolYear={schoolYear}
        requesterName={requesterName}
        canImportPdf={canImportPdf}
        initialOpenPdfPanel={bulkModalInitialPdfMode}
        onSubmitBatchRequests={(batch) => {
          if (onBatchCreateRequests) {
            onBatchCreateRequests(batch);
          } else {
            batch.forEach(r => onCreateRequest(r));
          }
        }}
      />

      {/* Floating Bar: Richieste Flaggate per Preventivo (Solo DSGA & Ufficio Acquisti) */}
      {canManageQuotes && selectedRequestIds.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-white/95 backdrop-blur-md text-slate-900 px-5 py-3 rounded-2xl shadow-xl border border-blue-200 flex items-center space-x-4 animate-in slide-in-from-bottom duration-200 max-w-[95vw]">
          <div className="flex items-center space-x-2.5">
            <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-800 border border-blue-200 font-bold text-xs flex items-center justify-center font-mono">
              {selectedRequestIds.length}
            </span>
            <div className="text-xs">
              <p className="font-bold text-slate-900">
                {selectedRequestIds.length === 1 ? '1 richiesta flaggata' : `${selectedRequestIds.length} richieste flaggate`}
              </p>
              <p className="text-[11px] text-blue-700 font-medium">
                Pronte per generare la Richiesta di Preventivo (.docx)
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              id="btn-floating-generate-quote"
              type="button"
              onClick={() => setQuoteModalOpen(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center space-x-2 shadow-xs cursor-pointer transition-all"
            >
              <FileDown className="w-4 h-4 text-white" />
              <span>Genera Richiesta Preventivo Word (.docx)</span>
            </button>
            <button
              type="button"
              onClick={handleClearSelection}
              className="px-2.5 py-2 text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              title="Deseleziona tutte"
            >
              Annulla
            </button>
          </div>
        </div>
      )}

      {/* Quote Request Modal (Word .docx Generation & Download) */}
      <QuoteRequestModal
        isOpen={quoteModalOpen}
        onClose={() => setQuoteModalOpen(false)}
        selectedRequests={requests.filter(r => selectedRequestIds.includes(r.id))}
        suppliers={suppliers}
        onSaveSupplier={onSaveSupplier}
        onRemoveItemFromQuote={handleRemoveItemFromQuote}
        onQuoteDownloaded={handleQuotesDownloaded}
        administrativeAssistantName={requesterName || 'Valerio Ierace'}
        dsgaName="Francesco De Luca"
        onSuccessNotice={(msg) => {
          setQuoteSuccessBanner(msg);
          setQuoteModalOpen(false);
          setTimeout(() => setQuoteSuccessBanner(''), 8000);
        }}
      />
    </div>
  );
};

