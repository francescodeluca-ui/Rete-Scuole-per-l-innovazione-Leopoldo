import React, { useState, useMemo, useEffect } from 'react';
import {
  PurchaseOrder,
  ReintegrationRequest,
  InventoryItem,
  UserRole,
  OrderStatus,
  Supplier,
  SchoolLetterheadConfig,
  SchoolBudget,
  AuthenticatedUser,
  ItemCategory,
  OrderItem,
  WarehouseType,
  DashboardSectionTarget
} from '../types';
import {
  ShoppingCart,
  Plus,
  PackageCheck,
  Truck,
  CheckCircle2,
  Search,
  Filter,
  Building,
  X,
  Send,
  ClipboardCheck,
  FileCheck,
  Printer,
  Calculator,
  Clock,
  FileDown,
  CheckSquare,
  Square,
  Trash2,
  Sparkles,
  Save,
  Layers,
  RotateCcw,
  Edit3,
  Archive,
  ArchiveRestore,
  FolderArchive,
  FileUp,
  Award,
  AlertTriangle
} from 'lucide-react';
import { downloadPurchaseOrderWordDocx } from '../utils/orderWordExport';
import { calculateOrderIvaBreakdown } from '../utils/ivaBreakdown';
import { getNextOrderNumber, generateSmartCIG, compareRequestsChronologicalAsc } from '../utils/codeGenerators';
import { classifyWarehouse } from '../utils/warehouseClassifier';
import { ensureRequiredProgrammaAnnualeChapters, findMatchingChapterIndex } from '../utils/budgetUtils';
import { generateRegularExecutionCertificatePdf } from '../utils/regularExecutionCertificatePdf';
import { AdminPricingModal } from './AdminPricingModal';

const isValidOrderCig = (raw?: string): boolean => {
  const normalized = (raw || '').trim().toUpperCase();
  return (
    normalized.length >= 5 &&
    !normalized.includes('DA-DEFINIR') &&
    !normalized.includes('DA DEFINIR') &&
    !normalized.includes('NON INDICAT')
  );
};

interface OrderManagerProps {
  orders: PurchaseOrder[];
  approvedRequests: ReintegrationRequest[];
  valuedRequests?: ReintegrationRequest[];
  pendingAdminRequests?: ReintegrationRequest[];
  items: InventoryItem[];
  currentRole: UserRole;
  suppliers?: Supplier[];
  onSaveSupplier?: (supplier: Omit<Supplier, 'id'> & { id?: string }) => Supplier;
  schoolYear?: string;
  budget?: SchoolBudget;
  preselectedRequestForOrder?: ReintegrationRequest | null;
  onClearPreselectedRequest?: () => void;
  onCreateOrder: (order: Omit<PurchaseOrder, 'id'>) => void;
  onUpdateOrder?: (order: PurchaseOrder) => void;
  onSaveOrderDraft?: (order: PurchaseOrder) => void;
  onCancelOrder?: (orderId: string) => void;
  onToggleArchiveOrder?: (orderId: string, archive: boolean) => void;
  onReceiveAndStockOrder: (order: PurchaseOrder) => void;
  onUpdateOrderStatus: (orderId: string, newStatus: OrderStatus) => void;
  onOpenDeliveryCheck?: (order: PurchaseOrder) => void;
  onOpenAddSupplier?: () => void;
  onOpenEditSupplier?: (supplier: Supplier) => void;
  onOpenPrintModal?: (orderId?: string) => void;
  onNavigateToAllOrders?: () => void;
  onNotifyArrival?: (orderId: string) => void;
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
  onMarkRequestAsOrdered?: (requestId: string) => void;
  onDeleteRequest?: (requestId: string) => void;
  letterheadConfig?: SchoolLetterheadConfig | null;
  currentUser?: AuthenticatedUser | null;
  canImportPdf?: boolean;
  onOpenBulkPdfRequests?: () => void;
  navigationFocus?: { target: DashboardSectionTarget; nonce: number } | null;
}

interface DraftOrderLine {
  localId: string;
  requestId?: string;
  requestCode?: string;
  itemId?: string;
  itemCode: string;
  name: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  ivaRate: number;
  category?: ItemCategory;
  targetBuilding?: string;
  targetCabinet?: string;
  warehouse?: WarehouseType;
  checked?: boolean;
  receivedQty?: number;
}

export const OrderManager: React.FC<OrderManagerProps> = ({
  orders,
  approvedRequests,
  valuedRequests = [],
  pendingAdminRequests = [],
  items,
  currentRole,
  suppliers = [],
  onSaveSupplier,
  schoolYear = '2026/27',
  budget,
  preselectedRequestForOrder,
  onClearPreselectedRequest,
  onCreateOrder,
  onUpdateOrder,
  onSaveOrderDraft,
  onCancelOrder,
  onToggleArchiveOrder,
  onReceiveAndStockOrder,
  onUpdateOrderStatus,
  onOpenDeliveryCheck,
  onOpenAddSupplier,
  onOpenEditSupplier,
  onOpenPrintModal,
  onNavigateToAllOrders,
  onNotifyArrival,
  onPriceRequest,
  onMarkRequestAsOrdered,
  onDeleteRequest,
  letterheadConfig,
  currentUser,
  canImportPdf = false,
  onOpenBulkPdfRequests,
  navigationFocus
}) => {
  const [showCreateModal, setShowCreateModal] = useState(!!preselectedRequestForOrder);
  const [editingOrder, setEditingOrder] = useState<PurchaseOrder | null>(null);
  const [pricingModalRequest, setPricingModalRequest] = useState<ReintegrationRequest | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [confirmCancelOrderId, setConfirmCancelOrderId] = useState<string | null>(null);
  const [confirmDismissReqId, setConfirmDismissReqId] = useState<string | null>(null);
  const [showArchivedInList, setShowArchivedInList] = useState<boolean>(false);
  const [forceShowValuationSection, setForceShowValuationSection] = useState<boolean>(false);
  const [forceShowCreateOrderSection, setForceShowCreateOrderSection] = useState<boolean>(false);

  useEffect(() => {
    if (!navigationFocus) return;
    const { target } = navigationFocus;
    if (target === 'ordini_da_valorizzare') {
      setForceShowValuationSection(true);
      setTimeout(() => {
        document.getElementById('ordini-richieste-da-valorizzare-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
    } else if (target === 'ordini_crea_ordine') {
      setForceShowCreateOrderSection(true);
      setTimeout(() => {
        document.getElementById('ordini-crea-ordine-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
    } else if (target === 'ordini_storico') {
      setFilterStatus('all');
      setSearchQuery('');
      setShowArchivedInList(true);
      setTimeout(() => {
        document.getElementById('registro-ordini-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
    }
  }, [navigationFocus]);

  // Flag selezione richieste valorizzate/approvate per Ordine Collettivo
  const [selectedOrderRequestIds, setSelectedOrderRequestIds] = useState<string[]>([]);

  // Stati del modulo Ordine (Singolo o Collettivo)
  const [orderNumber, setOrderNumber] = useState<string>(getNextOrderNumber(orders));
  const [orderDate, setOrderDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [cigCode, setCigCode] = useState<string>('');
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState<string>(() =>
    new Date(Date.now() + 10 * 86400000).toISOString().split('T')[0]
  );
  const [financialChapter, setFinancialChapter] = useState<string>('A01/01 - Didattica e cancelleria');
  const [notes, setNotes] = useState<string>('Affidamento diretto su MePA. Consegna al piano terra / magazzino indicato.');

  // Dati Fornitore (con salvataggio automatico in memoria)
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>('custom');
  const [supplierName, setSupplierName] = useState<string>('');
  const [supplierPiva, setSupplierPiva] = useState<string>('');
  const [supplierEmail, setSupplierEmail] = useState<string>('');
  const [supplierAddress, setSupplierAddress] = useState<string>('');
  const [supplierPhone, setSupplierPhone] = useState<string>('');
  const [supplierMepaCode, setSupplierMepaCode] = useState<string>('');
  const [supplierSavedBadge, setSupplierSavedBadge] = useState<boolean>(false);

  // Righe articoli dell'ordine (collettivo o singolo)
  const [draftItems, setDraftItems] = useState<DraftOrderLine[]>([]);
  const [formError, setFormError] = useState<string>('');
  const [savedModificationFeedback, setSavedModificationFeedback] = useState<string | null>(null);
  const [isGeneratingWord, setIsGeneratingWord] = useState<boolean>(false);

  // ID richieste già associate a un ordine attivo (non annullato) nel Registro Ordini
  const activeOrderedRequestIds = useMemo(() => {
    const ids = new Set<string>();
    orders.forEach((o) => {
      if (o.status === 'annullato') return;
      if (o.requestId) ids.add(o.requestId);
      if (Array.isArray(o.requestIds)) {
        o.requestIds.forEach((id) => {
          if (id) ids.add(id);
        });
      }
      if (Array.isArray(o.items)) {
        o.items.forEach((it) => {
          if (it.requestId) ids.add(it.requestId);
        });
      }
    });
    return ids;
  }, [orders]);

  const cancelledOrderIds = useMemo(() => {
    return new Set(orders.filter((o) => o.status === 'annullato').map((o) => o.id));
  }, [orders]);

  // Combina richieste Approvate DSGA + Valorizzate pronte (escludendo rigorosamente quelle già confluite in ordini)
  const orderableRequests = useMemo(() => {
    const excludedStatuses = new Set([
      'ordinata',
      'consegnata_in_magazzino',
      'ricevuta_caricata',
      'rifiutata'
    ]);
    const excludedWorkflowStates = new Set([
      'IN_ORDINE',
      'CONSEGNATA_IN_MAGAZZINO',
      'CHIUSA',
      'RESPINTA'
    ]);
    const canBeOrdered = (r: ReintegrationRequest) => {
      if (activeOrderedRequestIds.has(r.id)) return false;
      if (r.associatedOrderId && !cancelledOrderIds.has(r.associatedOrderId)) return false;
      if (excludedStatuses.has(r.status)) return false;
      if (r.workflowState && excludedWorkflowStates.has(r.workflowState)) return false;
      return true;
    };

    const map = new Map<string, ReintegrationRequest>();
    approvedRequests.forEach((r) => {
      if (canBeOrdered(r)) map.set(r.id, r);
    });
    valuedRequests.forEach((r) => {
      if (canBeOrdered(r) && !map.has(r.id)) map.set(r.id, r);
    });
    return Array.from(map.values());
  }, [approvedRequests, valuedRequests, activeOrderedRequestIds, cancelledOrderIds]);

  const scrollToRegistroOrdini = () => {
    setFilterStatus('all');
    setSearchQuery('');
    setShowArchivedInList(false);
    setTimeout(() => {
      document.getElementById('registro-ordini-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  };

  // Pulisci eventuali flag di richieste non più in elenco
  useEffect(() => {
    const validIds = new Set(orderableRequests.map((r) => r.id));
    setSelectedOrderRequestIds((prev) => prev.filter((id) => validIds.has(id)));
  }, [orderableRequests]);

  // Helper per applicare un fornitore da memoria
  const applySupplierFromMemory = (supNameOrId?: string) => {
    if (!supNameOrId) {
      setSelectedSupplierId('custom');
      setSupplierName('');
      setSupplierPiva('');
      setSupplierEmail('');
      setSupplierAddress('');
      setSupplierPhone('');
      setSupplierMepaCode('');
      return;
    }
    const found = suppliers.find(
      (s) =>
        s.id === supNameOrId ||
        s.name.trim().toLowerCase() === supNameOrId.trim().toLowerCase()
    );
    if (found) {
      setSelectedSupplierId(found.id);
      setSupplierName(found.name);
      setSupplierPiva(found.piva || '');
      setSupplierEmail(found.email || '');
      setSupplierAddress(found.address || '');
      setSupplierPhone(found.phone || '');
      setSupplierMepaCode(found.mepaCode || '');
    } else {
      setSelectedSupplierId('custom');
      setSupplierName(supNameOrId);
      setSupplierPiva('');
      setSupplierEmail('');
      setSupplierAddress('');
      setSupplierPhone('');
      setSupplierMepaCode('');
    }
  };

  // Se arriva preselectedRequestForOrder dall'esterno (es. clic "Inoltra a Ordine")
  useEffect(() => {
    if (preselectedRequestForOrder) {
      openOrderSheetWithRequests([preselectedRequestForOrder]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectedRequestForOrder]);

  const openOrderSheetWithRequests = (reqs: ReintegrationRequest[]) => {
    setEditingOrder(null);
    setOrderNumber(getNextOrderNumber(orders));
    setOrderDate(new Date().toISOString().split('T')[0]);
    setCigCode('');
    setExpectedDeliveryDate(new Date(Date.now() + 10 * 86400000).toISOString().split('T')[0]);
    setNotes('Affidamento diretto su MePA. Consegna al piano terra / magazzino indicato.');
    setFormError('');
    setSavedModificationFeedback(null);
    setSupplierSavedBadge(false);

    if (reqs.length > 0) {
      const mappedRows: DraftOrderLine[] = reqs.map((req) => ({
        localId: `line-${req.id}`,
        requestId: req.id,
        requestCode: req.requestCode,
        itemId: req.itemId,
        itemCode: req.itemCode || 'ART-ORD',
        name: req.itemName,
        quantity: req.requestedQty || 1,
        unit: req.unit || 'pz',
        unitPrice: req.estimatedUnitCost || 0,
        ivaRate: req.ivaRate ?? 22,
        category: req.category,
        targetBuilding: req.targetBuilding,
        warehouse: req.warehouse || classifyWarehouse(req.targetBuilding, req.itemName, req.category)
      }));
      setDraftItems(mappedRows);

      const normalizedChapters = ensureRequiredProgrammaAnnualeChapters(
        budget || { schoolYear: '2026/27', totalAllocated: 0, totalSpent: 0, totalCommitted: 0, chapters: [] }
      ).chapters;
      const defaultChapterLabel = normalizedChapters.length > 0
        ? `${normalizedChapters[0].code} - ${normalizedChapters[0].name}`
        : 'A.1.1 - Funzionamento generale e decoro della scuola';

      const firstWithChapter = reqs.find((r) => r.dsgaCapitoloSpesa);
      setFinancialChapter(firstWithChapter?.dsgaCapitoloSpesa || defaultChapterLabel);

      const firstWithSupplier = reqs.find((r) => r.adminSupplierSuggested || r.quoteRequestedSupplier || r.supplierSuggested);
      const suggestedSup =
        firstWithSupplier?.adminSupplierSuggested ||
        firstWithSupplier?.quoteRequestedSupplier ||
        firstWithSupplier?.supplierSuggested;
      applySupplierFromMemory(suggestedSup);
    } else {
      const normalizedChapters = ensureRequiredProgrammaAnnualeChapters(
        budget || { schoolYear: '2026/27', totalAllocated: 0, totalSpent: 0, totalCommitted: 0, chapters: [] }
      ).chapters;
      const defaultChapterLabel = normalizedChapters.length > 0
        ? `${normalizedChapters[0].code} - ${normalizedChapters[0].name}`
        : 'A.1.1 - Funzionamento generale e decoro della scuola';
      setDraftItems([
        {
          localId: `line-manual-${Date.now()}`,
          itemCode: 'ART-01',
          name: '',
          quantity: 1,
          unit: 'pz',
          unitPrice: 0,
          ivaRate: 22,
          category: 'cancelleria',
          targetBuilding: 'plesso Cittadella'
        }
      ]);
      setFinancialChapter(defaultChapterLabel);
      applySupplierFromMemory(undefined);
    }

    setShowCreateModal(true);
  };

  const openEditOrderModal = (order: PurchaseOrder) => {
    setEditingOrder(order);
    setOrderNumber(order.orderNumber);
    setOrderDate(order.orderDate || new Date().toISOString().split('T')[0]);
    setCigCode(isValidOrderCig(order.cigCode) ? order.cigCode.trim().toUpperCase() : '');
    setExpectedDeliveryDate(order.expectedDeliveryDate || new Date().toISOString().split('T')[0]);
    setFinancialChapter(order.financialChapter || 'A.1.1 - Funzionamento generale e decoro della scuola');
    setNotes(order.notes || '');
    setFormError('');
    setSavedModificationFeedback(null);
    setSupplierSavedBadge(false);

    const matchedSup = suppliers.find(
      (s) =>
        s.name.trim().toLowerCase() === (order.supplierName || '').trim().toLowerCase() ||
        (order.supplierPiva && s.piva && s.piva.trim().toUpperCase() === order.supplierPiva.trim().toUpperCase())
    );
    setSelectedSupplierId(matchedSup ? matchedSup.id : 'custom');
    setSupplierName(order.supplierName || '');
    setSupplierPiva(order.supplierPiva || matchedSup?.piva || '');
    setSupplierEmail(order.supplierEmail || matchedSup?.email || '');
    setSupplierAddress(order.supplierAddress || matchedSup?.address || '');
    setSupplierPhone(order.supplierPhone || matchedSup?.phone || '');
    setSupplierMepaCode(order.supplierMepaCode || matchedSup?.mepaCode || '');

    const mappedRows: DraftOrderLine[] = (order.items || []).map((it, idx) => ({
      localId: `edit-line-${order.id}-${idx}-${it.requestId || it.itemCode || idx}`,
      requestId: it.requestId,
      requestCode: it.requestCode,
      itemId: it.itemId,
      itemCode: it.itemCode || `ART-0${idx + 1}`,
      name: it.name,
      quantity: it.quantity || 1,
      unit: it.unit || 'pz',
      unitPrice: Number(it.unitPrice) || 0,
      ivaRate: it.ivaRate ?? order.ivaRate ?? 22,
      category: it.category || 'cancelleria',
      targetBuilding: it.targetBuilding || 'Magazzino Cittadella',
      targetCabinet: it.targetCabinet,
      warehouse: it.warehouse || classifyWarehouse(it.targetBuilding || it.targetCabinet, it.name, it.category),
      checked: it.checked,
      receivedQty: it.receivedQty
    }));
    setDraftItems(
      mappedRows.length > 0
        ? mappedRows
        : [
            {
              localId: `edit-line-empty-${Date.now()}`,
              itemCode: 'ART-01',
              name: '',
              quantity: 1,
              unit: 'pz',
              unitPrice: 0,
              ivaRate: 22,
              category: 'cancelleria',
              targetBuilding: 'plesso Cittadella'
            }
          ]
    );
    setShowCreateModal(true);
  };

  // Toggle flag singolo
  const toggleRequestFlag = (reqId: string) => {
    setSelectedOrderRequestIds((prev) =>
      prev.includes(reqId) ? prev.filter((id) => id !== reqId) : [...prev, reqId]
    );
  };

  // Seleziona tutte / Deseleziona tutte
  const handleToggleSelectAll = () => {
    if (selectedOrderRequestIds.length === orderableRequests.length) {
      setSelectedOrderRequestIds([]);
    } else {
      setSelectedOrderRequestIds(orderableRequests.map((r) => r.id));
    }
  };

  // Clic su "Crea Ordine" per aprire la scheda con tutte le righe flaggate
  const handleOpenCollectiveOrderSheet = () => {
    const flagged = orderableRequests.filter((r) => selectedOrderRequestIds.includes(r.id));
    if (flagged.length === 0) {
      // Se nulla è flaggato ma ci sono richieste pronte, seleziona le richieste o apri scheda vuota
      openOrderSheetWithRequests(orderableRequests);
      return;
    }
    openOrderSheetWithRequests(flagged);
  };

  // Gestione cambio fornitore nel select
  const handleSupplierDropdownChange = (supId: string) => {
    setSelectedSupplierId(supId);
    setSupplierSavedBadge(false);
    if (supId === 'custom') {
      setSupplierName('');
      setSupplierPiva('');
      setSupplierEmail('');
      setSupplierAddress('');
      setSupplierPhone('');
      setSupplierMepaCode('');
      return;
    }
    applySupplierFromMemory(supId);
  };

  // Salva / aggiorna fornitore in memoria persistente
  const persistCurrentSupplierToMemory = (): Supplier | null => {
    const trimmedName = supplierName.trim();
    if (!trimmedName) return null;

    if (onSaveSupplier) {
      const saved = onSaveSupplier({
        id: selectedSupplierId !== 'custom' ? selectedSupplierId : undefined,
        name: trimmedName,
        piva: supplierPiva.trim().toUpperCase(),
        email: supplierEmail.trim().toLowerCase(),
        address: supplierAddress.trim(),
        phone: supplierPhone.trim(),
        mepaCode: supplierMepaCode.trim(),
        category: 'Fornitore MePA / Accreditato'
      });
      setSelectedSupplierId(saved.id);
      setSupplierSavedBadge(true);
      return saved;
    }
    return null;
  };

  // Calcoli economici in tempo reale sulla scheda ordine collettivo (con aliquote IVA separate 4%, 5%, 10%, 22%)
  const draftTotals = useMemo(() => {
    return calculateOrderIvaBreakdown(draftItems, 22);
  }, [draftItems]);

  const handleUpdateDraftRow = (localId: string, patch: Partial<DraftOrderLine>) => {
    setDraftItems((prev) => prev.map((row) => (row.localId === localId ? { ...row, ...patch } : row)));
  };

  const handleAddManualRow = () => {
    setDraftItems((prev) => [
      ...prev,
      {
        localId: `line-manual-${Date.now()}-${prev.length}`,
        itemCode: `ART-0${prev.length + 1}`,
        name: '',
        quantity: 1,
        unit: 'pz',
        unitPrice: 0,
        ivaRate: 22,
        category: 'cancelleria',
        targetBuilding: 'plesso Cittadella'
      }
    ]);
  };

  const handleRemoveDraftRow = (localId: string) => {
    setDraftItems((prev) => prev.filter((row) => row.localId !== localId));
  };

  // Costruisce l'oggetto PurchaseOrder completo dai dati del modal
  const buildOrderPayload = (allowDraftWithoutSupplier = false): Omit<PurchaseOrder, 'id'> | null => {
    const cleanSupplierName = supplierName.trim();
    if (!allowDraftWithoutSupplier && (!cleanSupplierName || cleanSupplierName === 'Fornitore da definire')) {
      setFormError('Inserisci la Ragione Sociale / Denominazione del Fornitore.');
      return null;
    }
    const cleanCig = cigCode.trim().toUpperCase();
    if (!isValidOrderCig(cleanCig)) {
      setFormError('Inserisci il Codice CIG obbligatorio (es. ZB43F9A12B) per la tracciabilità L. 136/2010 in ogni parte dell\'ordine.');
      return null;
    }
    const validLines = draftItems.filter((row) => row.name.trim().length > 0 && row.quantity > 0);
    if (validLines.length === 0) {
      setFormError('Inserisci almeno un articolo con descrizione e quantità valida.');
      return null;
    }

    const orderItems: OrderItem[] = validLines.map((row) => {
      const matchedInv = items.find((i) => i.name.toLowerCase() === row.name.trim().toLowerCase());
      const rowSubtotal = Number((row.quantity * row.unitPrice).toFixed(2));
      const rowIvaAmount = Number((rowSubtotal * (row.ivaRate / 100)).toFixed(2));
      return {
        itemId: row.itemId || matchedInv?.id,
        itemCode: row.requestCode || row.itemCode || orderNumber.trim(),
        name: row.name.trim(),
        quantity: row.quantity,
        unit: row.unit.trim() || 'pz',
        unitPrice: Number(row.unitPrice) || 0,
        ivaRate: row.ivaRate,
        ivaAmount: rowIvaAmount,
        total: rowSubtotal,
        category: row.category || matchedInv?.category || 'cancelleria',
        targetBuilding: row.targetBuilding || matchedInv?.building || 'Magazzino Cittadella',
        targetCabinet: row.targetCabinet,
        warehouse:
          row.warehouse ||
          matchedInv?.warehouse ||
          classifyWarehouse(row.targetBuilding || matchedInv?.building, row.name, row.category || matchedInv?.category),
        requestId: row.requestId,
        requestCode: row.requestCode,
        checked: row.checked,
        receivedQty: row.receivedQty
      };
    });

    const linkedRequestIds = Array.from(
      new Set(validLines.map((r) => r.requestId).filter((id): id is string => Boolean(id)))
    );

    return {
      orderNumber: orderNumber.trim() || getNextOrderNumber(orders),
      cigCode: cleanCig,
      supplierName: cleanSupplierName || 'Fornitore da definire',
      supplierEmail: supplierEmail.trim(),
      supplierPiva: supplierPiva.trim().toUpperCase() || undefined,
      supplierAddress: supplierAddress.trim() || undefined,
      supplierPhone: supplierPhone.trim() || undefined,
      supplierMepaCode: supplierMepaCode.trim() || undefined,
      orderDate: orderDate || new Date().toISOString().split('T')[0],
      expectedDeliveryDate,
      items: orderItems,
      subtotal: draftTotals.subtotal,
      ivaRate: draftTotals.effectiveIvaRate,
      totalAmount: draftTotals.totalAmount,
      status: editingOrder ? editingOrder.status : 'inviato_fornitore',
      requestId: linkedRequestIds[0] || undefined,
      requestIds: linkedRequestIds.length > 0 ? linkedRequestIds : undefined,
      createdBy: editingOrder?.createdBy
        ? editingOrder.createdBy
        : currentUser?.name
        ? `${currentUser.name} (${currentUser.roleTitle || 'Ufficio Acquisti'})`
        : 'Assistente Amministrativo (Ufficio Acquisti)',
      financialChapter: financialChapter.trim() || 'A01/01 - Didattica e cancelleria',
      notes: notes.trim()
    };
  };

  // Salva Modifica nella Scheda Ordine d'Acquisto (senza chiudere o trasmettere prematuramente)
  const handleSaveModification = () => {
    setFormError('');
    setSavedModificationFeedback(null);
    const payload = buildOrderPayload(true);
    if (!payload) return;

    if (supplierName.trim() && supplierName.trim() !== 'Fornitore da definire') {
      persistCurrentSupplierToMemory();
    }

    const timeLabel = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    if (editingOrder) {
      const updatedOrder: PurchaseOrder = {
        ...editingOrder,
        ...payload,
        id: editingOrder.id,
        status: editingOrder.status,
        actualDeliveryDate: editingOrder.actualDeliveryDate,
        ddtNumber: editingOrder.ddtNumber,
        ddtDate: editingOrder.ddtDate,
        carrier: editingOrder.carrier,
        packagesCount: editingOrder.packagesCount,
        packagingCondition: editingOrder.packagingCondition,
        checkedBy: editingOrder.checkedBy,
        checkedDate: editingOrder.checkedDate,
        checkedNotes: editingOrder.checkedNotes,
        stockSyncedToInventory: editingOrder.stockSyncedToInventory,
        archived: editingOrder.archived,
        archivedAt: editingOrder.archivedAt,
        archivedBy: editingOrder.archivedBy
      };
      if (onUpdateOrder) {
        onUpdateOrder(updatedOrder);
      } else if (onSaveOrderDraft) {
        onSaveOrderDraft(updatedOrder);
      }
      setEditingOrder(updatedOrder);
      setSavedModificationFeedback(`Modifica salvata alle ${timeLabel}`);
      return;
    }

    const draftOrder: PurchaseOrder = {
      ...payload,
      id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      status: 'in_attesa_approvazione'
    };

    if (onSaveOrderDraft) {
      onSaveOrderDraft(draftOrder);
    } else {
      onCreateOrder({ ...payload, status: 'in_attesa_approvazione' });
    }
    setEditingOrder(draftOrder);
    setSelectedOrderRequestIds([]);
    setFilterStatus('all');
    setSearchQuery('');
    setShowArchivedInList(false);
    setSavedModificationFeedback(`Modifica salvata in bozza alle ${timeLabel}`);
  };

  // Conferma & Emetti Ordine Collettivo oppure Salva Modifiche Ordine
  const handleCreateOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const payload = buildOrderPayload(false);
    if (!payload) return;

    persistCurrentSupplierToMemory();
    if (editingOrder && onUpdateOrder) {
      const nextStatus: OrderStatus =
        editingOrder.status === 'in_attesa_approvazione' ? 'inviato_fornitore' : editingOrder.status;
      const updatedOrder: PurchaseOrder = {
        ...editingOrder,
        ...payload,
        id: editingOrder.id,
        status: nextStatus,
        actualDeliveryDate: editingOrder.actualDeliveryDate,
        ddtNumber: editingOrder.ddtNumber,
        ddtDate: editingOrder.ddtDate,
        carrier: editingOrder.carrier,
        packagesCount: editingOrder.packagesCount,
        packagingCondition: editingOrder.packagingCondition,
        checkedBy: editingOrder.checkedBy,
        checkedDate: editingOrder.checkedDate,
        checkedNotes: editingOrder.checkedNotes,
        stockSyncedToInventory: editingOrder.stockSyncedToInventory,
        archived: editingOrder.archived,
        archivedAt: editingOrder.archivedAt,
        archivedBy: editingOrder.archivedBy
      };
      onUpdateOrder(updatedOrder);
      setSelectedOrderRequestIds([]);
      setEditingOrder(null);
      setSavedModificationFeedback(null);
      setShowCreateModal(false);
      scrollToRegistroOrdini();
      if (onClearPreselectedRequest) onClearPreselectedRequest();
      return;
    }

    onCreateOrder(payload);
    setSelectedOrderRequestIds([]);
    setEditingOrder(null);
    setSavedModificationFeedback(null);
    setShowCreateModal(false);
    scrollToRegistroOrdini();
    if (onClearPreselectedRequest) onClearPreselectedRequest();
  };

  // Stampa / Scarica Ordine in Word (.docx) direttamente dalla scheda
  const handlePrintOrderInWordFromModal = async () => {
    setFormError('');
    const validLines = draftItems.filter((row) => row.name.trim().length > 0 && row.quantity > 0);
    if (validLines.length === 0) {
      setFormError('Inserisci almeno un articolo per generare e stampare l\'ordine in Word.');
      return;
    }
    const cleanCig = cigCode.trim().toUpperCase();
    if (!isValidOrderCig(cleanCig)) {
      setFormError('Inserisci il Codice CIG obbligatorio prima di stampare o esportare il Buono d\'Ordine in Word.');
      return;
    }
    if (!supplierName.trim()) {
      setFormError('Inserisci i dati del Fornitore prima di stampare l\'ordine in Word (verrà anche salvato in memoria).');
      return;
    }

    try {
      setIsGeneratingWord(true);
      persistCurrentSupplierToMemory();
      const draftOrder: PurchaseOrder = {
        id: editingOrder?.id || `draft-${Date.now()}`,
        orderNumber: orderNumber.trim() || getNextOrderNumber(orders),
        cigCode: cleanCig,
        supplierName: supplierName.trim(),
        supplierEmail: supplierEmail.trim(),
        supplierPiva: supplierPiva.trim().toUpperCase() || undefined,
        supplierAddress: supplierAddress.trim() || undefined,
        supplierPhone: supplierPhone.trim() || undefined,
        supplierMepaCode: supplierMepaCode.trim() || undefined,
        orderDate: orderDate || new Date().toISOString().split('T')[0],
        expectedDeliveryDate,
        items: validLines.map((row) => {
          const rowSub = Number((row.quantity * row.unitPrice).toFixed(2));
          const rowIvaAmt = Number((rowSub * ((Number(row.ivaRate) || 0) / 100)).toFixed(2));
          return {
            itemId: row.itemId,
            itemCode: row.requestCode || row.itemCode || orderNumber.trim(),
            name: row.name.trim(),
            quantity: row.quantity,
            unit: row.unit.trim() || 'pz',
            unitPrice: Number(row.unitPrice) || 0,
            ivaRate: row.ivaRate,
            ivaAmount: rowIvaAmt,
            total: rowSub,
            category: row.category || 'cancelleria',
            targetBuilding: row.targetBuilding || 'plesso Cittadella',
            requestId: row.requestId,
            requestCode: row.requestCode
          };
        }),
        subtotal: draftTotals.subtotal,
        ivaRate: draftTotals.effectiveIvaRate,
        totalAmount: draftTotals.totalAmount,
        status: editingOrder?.status || 'inviato_fornitore',
        createdBy: editingOrder?.createdBy
          ? editingOrder.createdBy
          : currentUser?.name
          ? `${currentUser.name} (${currentUser.roleTitle || 'Ufficio Acquisti'})`
          : 'Assistente Amministrativo (Ufficio Acquisti)',
        financialChapter: financialChapter.trim() || 'A01/01 - Didattica e cancelleria',
        notes: notes.trim()
      };
      await downloadPurchaseOrderWordDocx(draftOrder, schoolYear, letterheadConfig);
    } catch (err) {
      console.error('Errore generazione Word ordine:', err);
      setFormError('Si è verificato un errore durante la generazione del documento Word (.docx).');
    } finally {
      setIsGeneratingWord(false);
    }
  };

  // Emetti in sequenza tutti gli ordini pronti (approvati/valorizzati)
  const handleBatchEmitApprovedOrders = () => {
    const targetReqs =
      selectedOrderRequestIds.length > 0
        ? orderableRequests.filter((r) => selectedOrderRequestIds.includes(r.id))
        : orderableRequests;
    if (targetReqs.length === 0) return;

    let currentOrderList = [...orders];

    targetReqs.forEach((req) => {
      const nextNum = getNextOrderNumber(currentOrderList);
      const subtotal = req.estimatedSubtotal || Number(((req.estimatedUnitCost || 10) * req.requestedQty).toFixed(2));
      const iva = req.ivaRate ?? 22;
      const totalAmount = req.estimatedTotal || Number((subtotal * (1 + iva / 100)).toFixed(2));
      const cig = generateSmartCIG();
      const sup = req.adminSupplierSuggested || suppliers[0]?.name || 'Borgione Centro Didattico S.r.l.';
      const supObj = suppliers.find((s) => s.name.toLowerCase() === sup.toLowerCase());

      const newOrd: PurchaseOrder = {
        id: `ord-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        orderNumber: nextNum,
        cigCode: cig,
        supplierName: sup,
        supplierEmail: supObj?.email || 'commerciale@fornitoriscuola.it',
        supplierPiva: supObj?.piva,
        supplierAddress: supObj?.address,
        supplierPhone: supObj?.phone,
        orderDate: new Date().toISOString().split('T')[0],
        expectedDeliveryDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
        items: [
          {
            itemId: req.itemId,
            itemCode: nextNum,
            name: req.itemName,
            quantity: req.requestedQty,
            unit: req.unit,
            unitPrice: req.estimatedUnitCost || 10,
            ivaRate: iva,
            ivaAmount: Number((subtotal * (iva / 100)).toFixed(2)),
            total: subtotal,
            category: req.category,
            targetBuilding: req.targetBuilding,
            warehouse: req.warehouse || classifyWarehouse(req.targetBuilding, req.itemName, req.category),
            requestId: req.id,
            requestCode: req.requestCode
          }
        ],
        subtotal,
        ivaRate: iva,
        totalAmount,
        status: 'inviato_fornitore',
        requestId: req.id,
        requestIds: [req.id],
        createdBy: currentUser?.name
          ? `${currentUser.name} (${currentUser.roleTitle || 'Ufficio Acquisti'})`
          : 'Assistente Amministrativo (Ufficio Acquisti)',
        financialChapter: req.dsgaCapitoloSpesa || 'A.1.1 - Funzionamento generale e decoro della scuola',
        notes: `Buono d'ordine emesso in sequenza per richiesta ${req.requestCode}`
      };

      currentOrderList.push(newOrd);
      onCreateOrder(newOrd);
    });

    setSelectedOrderRequestIds([]);
    scrollToRegistroOrdini();
  };

  const archivedOrdersCount = orders.filter((o) => Boolean(o.archived)).length;

  const filteredOrders = useMemo(() => {
    return [...orders]
      .filter((ord) => {
        if (currentRole === 'referente' && (ord.status === 'annullato' || ord.status === 'in_attesa_approvazione')) {
          return false;
        }
        if (currentRole !== 'referente' && !showArchivedInList && ord.archived) {
          return false;
        }
        const matchesStatus = filterStatus === 'all' || ord.status === filterStatus;
        const q = searchQuery.toLowerCase();
        const matchesSearch =
          ord.orderNumber.toLowerCase().includes(q) ||
          (currentRole !== 'referente' && ord.cigCode.toLowerCase().includes(q)) ||
          ord.supplierName.toLowerCase().includes(q) ||
          ord.items.some((i) => i.name.toLowerCase().includes(q));
        return matchesStatus && matchesSearch;
      })
      .sort((a, b) => {
        const matchA = a.orderNumber.match(/ORD[- /]?0*(\d+)[/|-]?(\d*)/i);
        const matchB = b.orderNumber.match(/ORD[- /]?0*(\d+)[/|-]?(\d*)/i);
        if (matchA && matchB) {
          const yrA = matchA[2] ? parseInt(matchA[2], 10) : 26;
          const yrB = matchB[2] ? parseInt(matchB[2], 10) : 26;
          if (yrA !== yrB) return yrA - yrB;
          return parseInt(matchA[1], 10) - parseInt(matchB[1], 10);
        }
        return a.orderNumber.localeCompare(b.orderNumber);
      });
  }, [orders, filterStatus, searchQuery, currentRole, showArchivedInList]);

  const activeOrdersCount = orders.filter(
    (o) => o.status !== 'consegnato_caricato' && o.status !== 'annullato' && !o.archived && (currentRole !== 'referente' || o.status !== 'in_attesa_approvazione')
  ).length;

  return (
    <div className="space-y-6 pb-16">
      {/* Top Banner: Soft Light Header */}
      {currentRole === 'referente' ? (
        <div className="bg-gradient-to-r from-emerald-50/75 via-white to-blue-50/60 text-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center flex-wrap gap-2.5">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">Arrivo Merci &amp; Controllo Bolle DDT</h2>
              <span className="text-xs font-extrabold px-3 py-1 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-200">
                Logistica Magazzino
              </span>
            </div>
            <p className="text-sm text-slate-600 font-medium mt-1.5 max-w-2xl">
              Elenco delle consegne attese dai fornitori e delle bolle DDT già caricate in magazzino. All&apos;arrivo della merce, premi{' '}
              <strong className="text-emerald-700">Prodotti Arrivati: Compila Scheda DDT e Crea Giacenza</strong> per spuntare gli articoli ricevuti e aggiornare lo stock.
            </p>
          </div>
          {canImportPdf && onOpenBulkPdfRequests && (
            <button
              id="btn-order-manager-referente-pdf-requests"
              onClick={onOpenBulkPdfRequests}
              className="px-4 py-2.5 min-h-[42px] bg-blue-500 hover:bg-blue-600 text-white text-sm font-extrabold rounded-xl shadow-2xs flex items-center space-x-2 transition-colors whitespace-nowrap cursor-pointer shrink-0"
              title="Apri la Scheda Richiesta da Magazzino e carica un PDF ordini in ordine cronologico"
            >
              <FileUp className="w-4 h-4 text-white" />
              <span>Carica PDF Ordini → Richiesta Magazzino</span>
            </button>
          )}
        </div>
      ) : (
        <div className="bg-gradient-to-r from-blue-50/75 via-white to-emerald-50/50 text-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center flex-wrap gap-2.5">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">Ufficio Acquisti &amp; Gestione Ordini Collettivi CIG</h2>
              <span className="text-xs font-extrabold px-3 py-1 rounded-lg bg-blue-100 text-blue-800 border border-blue-200">
                Tracciabilità Flussi L. 136/2010
              </span>
            </div>
            <p className="text-sm text-slate-600 font-medium mt-1.5 max-w-2xl">
              Flagga le schede valorizzate o approvate dal DSGA e premi <strong className="text-emerald-700">Crea Ordine</strong> per aprire il prospetto collettivo,
              inserire <strong className="text-slate-900">CIG</strong> e <strong className="text-slate-900">Fornitore</strong> e stampare il buono d&apos;ordine in <strong className="text-blue-700">Word (.docx)</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onOpenAddSupplier && (
              <button
                id="btn-open-add-supplier-top"
                onClick={onOpenAddSupplier}
                className="px-3.5 py-2.5 min-h-[42px] bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold rounded-xl border border-slate-300 flex items-center space-x-1.5 transition-colors cursor-pointer"
                title="Visualizza, aggiungi o modifica le aziende nell'anagrafica fornitori accreditati MePA"
              >
                <Building className="w-4 h-4 text-blue-600" />
                <span>Anagrafica Fornitori ({suppliers.length})</span>
              </button>
            )}

            {onNavigateToAllOrders && (
              <button
                id="btn-nav-all-orders"
                onClick={onNavigateToAllOrders}
                className="px-3.5 py-2.5 min-h-[42px] bg-white hover:bg-slate-50 text-slate-700 text-sm font-extrabold rounded-xl border border-slate-300 flex items-center space-x-1.5 transition-colors cursor-pointer"
                title="Apri lo spazio di archiviazione degli ordini inviati"
              >
                <FolderArchive className="w-4 h-4 text-emerald-600" />
                <span>Archivio Ordini Inviati</span>
              </button>
            )}

            {canImportPdf && onOpenBulkPdfRequests && (
              <button
                id="btn-order-manager-pdf-requests"
                onClick={onOpenBulkPdfRequests}
                className="px-4 py-2.5 min-h-[42px] bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold rounded-xl shadow-2xs flex items-center space-x-2 transition-colors whitespace-nowrap cursor-pointer"
                title="Apri la Scheda Richiesta da Magazzino e carica un PDF ordini per generare le richieste in ordine cronologico"
              >
                <FileUp className="w-4 h-4 text-white" />
                <span>Carica PDF Ordini → Scheda Magazzino</span>
              </button>
            )}

            <button
              id="btn-create-purchase-order"
              onClick={() => openOrderSheetWithRequests([])}
              className="px-4 py-2.5 min-h-[42px] bg-blue-500 hover:bg-blue-600 text-white text-sm font-extrabold rounded-xl shadow-2xs flex items-center space-x-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nuovo Ordine Manuale</span>
            </button>
          </div>
        </div>
      )}

      {/* 1. Pending Warehouse Requests to be Priced (Fase 2: Da Valorizzare - BLU) */}
      {(currentRole !== 'referente' || forceShowValuationSection) && ((pendingAdminRequests && pendingAdminRequests.length > 0) || forceShowValuationSection) && (
        <div id="ordini-richieste-da-valorizzare-section" className="scroll-mt-32 bg-white border-2 border-blue-500 rounded-2xl p-5 shadow-xs space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center space-x-2.5">
              <Calculator className="w-5 h-5 text-blue-700" />
              <h3 className="text-sm sm:text-base font-black uppercase tracking-tight text-blue-800">
                Richieste Magazziniere da Valorizzare con Costo + IVA ({pendingAdminRequests.length})
              </h3>
            </div>
            <span className="text-xs font-extrabold text-blue-800 bg-blue-100 border border-blue-200 px-3 py-1 rounded-lg">
              Fase 2 del flusso • Attesa quantificazione
            </span>
          </div>

          {pendingAdminRequests.length === 0 ? (
            <div className="p-4 bg-blue-50/50 border border-blue-200 rounded-xl text-sm text-slate-700 font-medium">
              Nessuna richiesta del magazziniere in attesa di valorizzazione al momento. Tutte le richieste ricevute risultano già valorizzate o ordinate.
            </div>
          ) : (
          <>
          <p className="text-sm text-slate-700 font-medium leading-relaxed">
            Questi articoli sono stati richiesti dal <strong className="text-slate-900">Referente di Magazzino</strong>. Inserisci il costo unitario netto e
            l&apos;aliquota IVA per valorizzare la scheda e renderla pronta per l&apos;ordine collettivo e il visto del DSGA.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
            {[...pendingAdminRequests].sort(compareRequestsChronologicalAsc).map((req) => (
              <div
                key={req.id}
                className="bg-white p-4 rounded-xl border-2 border-blue-200 shadow-2xs flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-black px-2 py-0.5 rounded-md bg-blue-100 text-blue-950 border border-blue-300">
                      {req.requestCode}
                    </span>
                    <span className="text-xs font-extrabold text-amber-900 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-300 flex items-center space-x-1">
                      <Clock className="w-3.5 h-3.5 text-amber-700" />
                      <span>Da Valorizzare</span>
                    </span>
                  </div>
                  <h4 className="text-sm sm:text-[15px] font-black text-slate-950 mt-2 line-clamp-1">{req.itemName}</h4>
                  <p className="text-xs sm:text-sm text-slate-700 mt-1 tabular-nums">
                    Quantità: <strong className="text-slate-950">{req.requestedQty} {req.unit}</strong> • {req.targetBuilding}
                  </p>
                  <p className="text-xs text-slate-700 italic mt-1.5 line-clamp-2 bg-slate-50 p-2 rounded-lg border border-slate-200">
                    &ldquo;{req.reason}&rdquo;
                  </p>
                  <p className="text-xs text-slate-500 font-medium mt-1.5">
                    Richiesto da <strong className="text-slate-700">{req.requestedBy}</strong> • {req.requestedDate}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      id={`btn-order-price-req-${req.id}`}
                      onClick={() => setPricingModalRequest(req)}
                      className="flex-1 py-2.5 px-3 min-h-[40px] bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center space-x-1.5 shadow-2xs transition-colors cursor-pointer"
                    >
                      <Calculator className="w-4 h-4 text-blue-100" />
                      <span>Valorizza (Costo + IVA)</span>
                    </button>

                    {(onMarkRequestAsOrdered || onDeleteRequest) && (
                      <button
                        type="button"
                        id={`btn-dismiss-price-req-${req.id}`}
                        onClick={() => setConfirmDismissReqId(prev => (prev === req.id ? null : req.id))}
                        className="py-2.5 px-3 min-h-[40px] bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 rounded-xl text-xs sm:text-sm font-extrabold flex items-center space-x-1 transition-colors cursor-pointer shrink-0"
                        title="Cancella questa richiesta dalla schermata valorizzazione"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Cancella</span>
                      </button>
                    )}
                  </div>

                  {confirmDismissReqId === req.id && (
                    <div className="p-2.5 bg-rose-50 border border-rose-300 rounded-xl text-xs flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-bold text-rose-950">Rimuovi dalla valorizzazione:</span>
                      <div className="flex items-center gap-1">
                        {onMarkRequestAsOrdered && (
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDismissReqId(null);
                              onMarkRequestAsOrdered(req.id);
                            }}
                            className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded cursor-pointer"
                            title="Segna come già valorizzata e ordinata mantenendo la numerazione progressiva"
                          >
                            Già ordinata
                          </button>
                        )}
                        {onDeleteRequest && (
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDismissReqId(null);
                              onDeleteRequest(req.id);
                            }}
                            className="px-2 py-0.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded cursor-pointer"
                            title="Elimina definitivamente questa richiesta"
                          >
                            Elimina
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setConfirmDismissReqId(null)}
                          className="px-2 py-0.5 bg-white border border-slate-300 text-slate-700 font-semibold rounded cursor-pointer"
                        >
                          Annulla
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          </>
          )}
        </div>
      )}

      {/* 2. Schede Valorizzate & Approvate Pronte per Ordine Collettivo (con FLAG) - VERDE */}
      {(currentRole !== 'referente' || forceShowCreateOrderSection) && (orderableRequests.length > 0 || forceShowCreateOrderSection) && (
        <div id="ordini-crea-ordine-section" className="scroll-mt-32 bg-white border-2 border-emerald-500 rounded-2xl p-5 shadow-xs space-y-3.5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center space-x-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
              <div>
                <h3 className="text-sm sm:text-base font-black uppercase tracking-tight text-emerald-800">
                  Crea Ordine • Schede Valorizzate &amp; Approvate Pronte ({orderableRequests.length})
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 font-medium mt-0.5">
                  {orderableRequests.length > 0
                    ? <>Spunta (flag) gli articoli da raggruppare nello stesso buono e premi <strong className="text-emerald-800">Crea Ordine</strong> per aprire la scheda riepilogativa.</>
                    : 'Nessuna scheda già valorizzata in coda: puoi comunque compilare subito un nuovo buono d\'ordine manuale.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {orderableRequests.length > 0 && (
                <button
                  type="button"
                  id="btn-toggle-all-order-flags"
                  onClick={handleToggleSelectAll}
                  className="px-3.5 py-2 min-h-[40px] bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-600 rounded-xl text-xs sm:text-sm font-extrabold flex items-center space-x-1.5 transition-colors cursor-pointer"
                >
                  {selectedOrderRequestIds.length === orderableRequests.length ? (
                    <>
                      <CheckSquare className="w-4 h-4 text-emerald-700" />
                      <span>Deseleziona Tutte</span>
                    </>
                  ) : (
                    <>
                      <Square className="w-4 h-4 text-emerald-700" />
                      <span>Seleziona Tutte ({orderableRequests.length})</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                id="btn-crea-ordine-collettivo"
                onClick={() =>
                  orderableRequests.length > 0
                    ? handleOpenCollectiveOrderSheet()
                    : openOrderSheetWithRequests([])
                }
                className="px-4 py-2 min-h-[40px] bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-extrabold flex items-center space-x-1.5 shadow-sm transition-colors cursor-pointer"
              >
                <Layers className="w-4 h-4 text-white" />
                <span>
                  {orderableRequests.length === 0
                    ? 'Crea Nuovo Ordine'
                    : selectedOrderRequestIds.length > 0
                    ? `Crea Ordine (${selectedOrderRequestIds.length} selezionati)`
                    : `Crea Ordine (${orderableRequests.length})`}
                </span>
              </button>

              {orderableRequests.length > 1 && (
                <button
                  type="button"
                  onClick={handleBatchEmitApprovedOrders}
                  className="px-3.5 py-2 min-h-[40px] bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-extrabold flex items-center space-x-1.5 shadow-2xs transition-colors cursor-pointer"
                  title="Genera buoni d'ordine separati sequenziali per ogni scheda pronta"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>Ordini Separati</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {orderableRequests.map((req) => {
              const isFlagged = selectedOrderRequestIds.includes(req.id);
              const isDsgaApproved = req.status === 'approvata' || req.workflowState === 'APPROVATA_DSGA';

              return (
                <div
                  key={req.id}
                  onClick={() => toggleRequestFlag(req.id)}
                  className={`bg-white p-4 rounded-xl border-2 transition-all flex flex-col justify-between space-y-3 cursor-pointer select-none ${
                    isFlagged
                      ? 'border-indigo-600 ring-2 ring-indigo-500/30 bg-indigo-50/40 shadow-sm'
                      : 'border-emerald-200 hover:border-indigo-400 shadow-2xs'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={isFlagged}
                          onChange={() => {}}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleRequestFlag(req.id);
                          }}
                          className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                          aria-label={`Seleziona ${req.itemName} per ordine collettivo`}
                        />
                        <span className="font-mono text-xs font-black px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-950">
                          {req.requestCode}
                        </span>
                      </div>

                      <span
                        className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${
                          isDsgaApproved
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                            : 'bg-indigo-100 text-indigo-900 border-indigo-200'
                        }`}
                      >
                        {isDsgaApproved ? 'Approvata DSGA' : 'Valorizzata'}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between mt-2 gap-2">
                      <h4 className="text-sm font-black text-slate-950 line-clamp-1">{req.itemName}</h4>
                      <span className="text-sm font-black text-indigo-950 shrink-0 font-mono tabular-nums">
                        {req.estimatedTotal && req.estimatedTotal > 0
                          ? `€ ${req.estimatedTotal.toFixed(2)}`
                          : 'Da quantificare'}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-700 mt-1 tabular-nums">
                      Quantità: <strong>{req.requestedQty} {req.unit}</strong> • IVA {req.ivaRate ?? 22}% •{' '}
                      <span className="text-slate-600">{req.targetBuilding}</span>
                    </p>

                    {req.adminSupplierSuggested && (
                      <p className="text-xs text-blue-800 font-bold mt-1 truncate">
                        Fornitore prev.: {req.adminSupplierSuggested}
                      </p>
                    )}

                    <p className="text-xs text-emerald-800 font-semibold mt-0.5 truncate">
                      Capitolo: {req.dsgaCapitoloSpesa || 'Programma Annuale'}
                    </p>
                  </div>

                  <div className="space-y-2 pt-1" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleRequestFlag(req.id)}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center space-x-1.5 border transition-colors cursor-pointer ${
                          isFlagged
                            ? 'bg-indigo-600 text-white border-indigo-700'
                            : 'bg-slate-50 hover:bg-indigo-50 text-slate-800 border-slate-300'
                        }`}
                      >
                        {isFlagged ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                        <span>{isFlagged ? 'Flaggato' : 'Flagga'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openOrderSheetWithRequests([req])}
                        className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold flex items-center justify-center space-x-1.5 shadow-2xs transition-colors cursor-pointer"
                        title="Apri la scheda ordine solo per questa riga"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        <span>Ordine Singolo</span>
                      </button>

                      {(onMarkRequestAsOrdered || onDeleteRequest) && (
                        <button
                          type="button"
                          id={`btn-dismiss-orderable-req-${req.id}`}
                          onClick={() => setConfirmDismissReqId(prev => (prev === req.id ? null : req.id))}
                          className="py-2 px-2.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 rounded-xl text-xs font-extrabold flex items-center space-x-1 transition-colors cursor-pointer shrink-0"
                          title="Rimuovi questa richiesta dalle schede da ordinare"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Cancella</span>
                        </button>
                      )}
                    </div>

                    {confirmDismissReqId === req.id && (
                      <div className="p-2.5 bg-rose-50 border border-rose-300 rounded-xl text-xs flex flex-wrap items-center justify-between gap-1.5">
                        <span className="font-bold text-rose-950">Rimuovi da ordini da emettere:</span>
                        <div className="flex items-center gap-1">
                          {onMarkRequestAsOrdered && (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDismissReqId(null);
                                onMarkRequestAsOrdered(req.id);
                              }}
                              className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded cursor-pointer"
                              title="Segna come già ordinata mantenendo lo storico"
                            >
                              Già ordinata
                            </button>
                          )}
                          {onDeleteRequest && (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDismissReqId(null);
                                onDeleteRequest(req.id);
                              }}
                              className="px-2 py-0.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded cursor-pointer"
                              title="Elimina definitivamente questa richiesta"
                            >
                              Elimina
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setConfirmDismissReqId(null)}
                            className="px-2 py-0.5 bg-white border border-slate-300 text-slate-700 font-semibold rounded cursor-pointer"
                          >
                            Annulla
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Orders Filter and Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            id="input-orders-search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={currentRole === 'referente' ? 'Cerca per N. Consegna, fornitore o articolo...' : 'Cerca per N. Ordine, CIG, fornitore o articolo...'}
            className="w-full pl-10 pr-4 py-2.5 min-h-[42px] border border-slate-300 rounded-xl text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
          <span className="text-slate-600 font-bold mr-1 flex items-center">
            <Filter className="w-4 h-4 mr-1 text-blue-700" />
            Filtra Stato:
          </span>
          <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-50 p-1 gap-1">
            <button
              onClick={() => setFilterStatus('all')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer font-bold text-xs sm:text-sm ${
                filterStatus === 'all' ? 'bg-slate-200/90 text-slate-900 shadow-2xs' : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              Tutti ({orders.length})
            </button>
            <button
              onClick={() => setFilterStatus('inviato_fornitore')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer font-bold text-xs sm:text-sm ${
                filterStatus === 'inviato_fornitore' ? 'bg-blue-100 text-blue-900 border border-blue-200 shadow-2xs' : 'text-blue-800 hover:bg-blue-50'
              }`}
            >
              Inviati
            </button>
            <button
              onClick={() => setFilterStatus('in_spedizione')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer font-bold text-xs sm:text-sm ${
                filterStatus === 'in_spedizione' ? 'bg-rose-100 text-rose-900 border border-rose-200 shadow-2xs' : 'text-rose-800 hover:bg-rose-50'
              }`}
            >
              In Spedizione
            </button>
            <button
              onClick={() => setFilterStatus('consegnato_caricato')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer font-bold text-xs sm:text-sm ${
                filterStatus === 'consegnato_caricato' ? 'bg-emerald-100 text-emerald-900 border border-emerald-200 shadow-2xs' : 'text-emerald-800 hover:bg-emerald-50'
              }`}
            >
              Consegnati &amp; Caricati
            </button>
          </div>
          {currentRole !== 'referente' && archivedOrdersCount > 0 && (
            <button
              type="button"
              onClick={() => setShowArchivedInList((prev) => !prev)}
              className={`px-3 py-2 rounded-xl border text-xs font-extrabold transition-colors cursor-pointer ${
                showArchivedInList
                  ? 'bg-blue-100 text-blue-900 border-blue-300'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              {showArchivedInList ? `Nascondi archiviati (${archivedOrdersCount})` : `Mostra archiviati (${archivedOrdersCount})`}
            </button>
          )}
        </div>
      </div>

      {/* Orders List */}
      <div id="registro-ordini-section" className="scroll-mt-32 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 bg-slate-100/90 text-slate-800 border-b border-slate-200 flex items-center justify-between text-xs sm:text-sm">
          <span className="font-extrabold uppercase tracking-wider text-slate-800">
            {currentRole === 'referente'
              ? `Consegne Attese & Bolle DDT (${filteredOrders.length})`
              : `Registro Ordini Fornitori MePA (${filteredOrders.length})`}
          </span>
          <span className="text-slate-600 font-medium tabular-nums">
            {currentRole === 'referente' ? 'Consegne in attesa di riscontro: ' : 'Ordini in corso di evasione: '}
            <strong className="text-slate-900 font-black">{activeOrdersCount}</strong>
          </span>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="p-12 text-center text-slate-500 space-y-2">
            <ShoppingCart className="w-8 h-8 text-slate-400 mx-auto mb-1" />
            <p className="text-sm font-semibold text-slate-700">
              {orders.length === 0 ? 'Nessun ordine registrato (Gestione azzerata)' : 'Nessun ordine trovato con i criteri attuali'}
            </p>
            {orders.length === 0 && (
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                I buoni d'acquisto (singoli o collettivi) verranno emessi dall'Ufficio Acquisti a seguito di valorizzazione / approvazione DSGA.
              </p>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredOrders.map((order: PurchaseOrder) => {
              const isDelivered = order.status === 'consegnato_caricato';
              const isInTransit = order.status === 'in_spedizione';
              const isSent = order.status === 'inviato_fornitore';

              return (
                <div key={order.id} className="p-5 hover:bg-slate-50/70 transition-colors">
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                    {/* Order Details */}
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                          {order.orderNumber}
                        </span>
                        {isValidOrderCig(order.cigCode) ? (
                          <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-semibold" title="Codice Identificativo Gara">
                            CIG: {order.cigCode}
                          </span>
                        ) : (
                          <span className="inline-flex items-center space-x-1 font-mono text-xs px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-300 font-bold" title="Inserire Codice CIG obbligatorio">
                            <AlertTriangle className="w-3 h-3" />
                            <span>CIG MANCANTE</span>
                          </span>
                        )}

                        {order.items.length > 1 && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                            <Layers className="w-3 h-3 mr-1" />
                            {currentRole === 'referente'
                              ? `Consegna Multipla (${order.items.length} articoli)`
                              : `Ordine Collettivo (${order.items.length} articoli)`}
                          </span>
                        )}

                        {/* Status badge */}
                        {order.status === 'in_attesa_approvazione' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-800 border border-slate-300">
                            <Clock className="w-3 h-3 mr-1 text-slate-600" />
                            Modifiche Salvate (Bozza da Trasmettere)
                          </span>
                        )}
                        {isSent && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
                            <Send className="w-3 h-3 mr-1" />
                            Inviato a Fornitore
                          </span>
                        )}
                        {isInTransit && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                            <Truck className="w-3 h-3 mr-1" />
                            In Consegna / Corriere
                          </span>
                        )}
                        {isDelivered && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                            <PackageCheck className="w-3 h-3 mr-1" />
                            Merce Ricevuta & Caricata in Magazzino
                          </span>
                        )}
                      </div>

                      <div className="text-sm font-bold text-slate-900">
                        Fornitore: <span className="text-blue-900">{order.supplierName}</span>
                        {currentRole !== 'referente' && order.supplierPiva && (
                          <span className="ml-2 text-xs font-mono font-normal text-slate-500">
                            (P.IVA: {order.supplierPiva})
                          </span>
                        )}
                      </div>
                      {currentRole !== 'referente' && (order.supplierAddress || order.supplierEmail || order.supplierPhone) && (
                        <p className="text-[11px] text-slate-500">
                          {[order.supplierAddress, order.supplierEmail, order.supplierPhone].filter(Boolean).join(' • ')}
                        </p>
                      )}

                      {/* Items Ordered List */}
                      <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          {currentRole === 'referente' ? `Articoli Attesi (${order.items.length}):` : `Articoli Ordinati (${order.items.length}):`}
                        </p>
                        <div className="space-y-1">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="flex items-center justify-between text-xs gap-2">
                              <div className="flex items-center space-x-2 min-w-0">
                                <span className="font-mono text-slate-400 text-[11px] shrink-0">{item.itemCode}</span>
                                <span className="font-medium text-slate-800 truncate">{item.name}</span>
                                {item.targetBuilding && (
                                  <span className="text-[10px] text-slate-500 hidden sm:inline">({item.targetBuilding})</span>
                                )}
                              </div>
                              <span className="font-bold text-slate-700 shrink-0 font-mono">
                                {currentRole === 'referente'
                                  ? `${item.quantity} ${item.unit}`
                                  : `${item.quantity} ${item.unit} × € ${item.unitPrice.toFixed(2)} = € ${item.total.toFixed(2)}`}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-slate-500">
                        <span>Data Ordine: <strong>{order.orderDate}</strong></span>
                        <span>Consegna Prevista: <strong>{order.expectedDeliveryDate}</strong></span>
                        {order.actualDeliveryDate && (
                          <span className="text-emerald-700 font-semibold">
                            Ricevuto il: {order.actualDeliveryDate}
                          </span>
                        )}
                        {currentRole !== 'referente' && (
                          <span>Capitolo: <strong className="text-slate-700">{order.financialChapter}</strong></span>
                        )}
                      </div>
                    </div>

                    {/* Right Price & Actions */}
                    <div className="lg:w-72 bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col justify-between space-y-3">
                      {currentRole !== 'referente' ? (
                        (() => {
                          const breakdown = calculateOrderIvaBreakdown(
                            order.items,
                            order.ivaRate ?? 22,
                            order.subtotal,
                            order.totalAmount
                          );
                          return (
                            <div className="space-y-1">
                              <div className="flex justify-between text-xs text-slate-600">
                                <span>Imponibile:</span>
                                <span className="font-mono font-semibold">€ {breakdown.subtotal.toFixed(2)}</span>
                              </div>
                              {breakdown.allRates.map((entry) => (
                                <div
                                  key={entry.rate}
                                  className={`flex justify-between text-[11px] ${
                                    entry.ivaAmount > 0 ? 'text-slate-700 font-medium' : 'text-slate-400'
                                  }`}
                                >
                                  <span>IVA {entry.rate}%:</span>
                                  <span className="font-mono">€ {entry.ivaAmount.toFixed(2)}</span>
                                </div>
                              ))}
                              <div className="flex justify-between text-xs font-bold text-indigo-800 border-t border-slate-200 pt-1">
                                <span>Totale IVA:</span>
                                <span className="font-mono">€ {breakdown.totalIva.toFixed(2)}</span>
                              </div>
                              <div className="h-px bg-slate-300 my-1" />
                              <div className="flex justify-between items-baseline">
                                <span className="text-xs font-bold text-slate-700">Totale Ordine:</span>
                                <span className="text-base font-extrabold text-blue-950 font-mono">
                                  € {breakdown.totalAmount.toFixed(2)}
                                </span>
                              </div>
                            </div>
                          );
                        })()
                      ) : (
                        <div className="text-xs text-slate-600 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500">Articoli in consegna:</span>
                            <strong className="text-slate-900">{order.items.length}</strong>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500">Consegna prevista:</span>
                            <strong className="text-slate-900">{order.expectedDeliveryDate}</strong>
                          </div>
                        </div>
                      )}

                      {/* Action: Receive & Stock Goods Button / In Spedizione */}
                      {!isDelivered ? (
                        <div className="space-y-2 pt-2">
                          {order.status !== 'in_attesa_approvazione' && (currentRole === 'referente' || currentRole === 'ufficio_acquisti' || currentRole === 'editor' || order.status === 'in_spedizione') && (
                            <button
                              id={`btn-receive-order-${order.id}`}
                              onClick={() => {
                                if (onOpenDeliveryCheck) {
                                  onOpenDeliveryCheck(order);
                                } else {
                                  onReceiveAndStockOrder(order);
                                }
                              }}
                              className="w-full py-2.5 px-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 shadow-xs transition-all cursor-pointer"
                              title="Apre il controllo della bolla di consegna con la spunta di conformità per ciascun articolo e crea la giacenza magazzino"
                            >
                              <ClipboardCheck className="w-4 h-4 text-emerald-200" />
                              <span>Prodotti Arrivati: Compila Scheda DDT e Crea Giacenza</span>
                            </button>
                          )}

                          {order.status !== 'in_attesa_approvazione' && order.status !== 'in_spedizione' && order.status !== 'consegnato_caricato' && currentRole !== 'referente' && (
                            <button
                              type="button"
                              id={`btn-ship-order-${order.id}`}
                              onClick={() => {
                                if (onNotifyArrival) {
                                  onNotifyArrival(order.id);
                                } else {
                                  onUpdateOrderStatus(order.id, 'in_spedizione');
                                }
                              }}
                              className="w-full py-2 px-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 shadow-xs transition-colors cursor-pointer"
                              title="Mette l'ordine in spedizione e passa la palla al Magazziniere per il controllo DDT all'arrivo"
                            >
                              <Truck className="w-3.5 h-3.5 text-blue-200" />
                              <span>Clicca: Metti In Spedizione (Passa al Magazziniere)</span>
                            </button>
                          )}

                          {order.status === 'in_spedizione' && currentRole !== 'referente' && (
                            <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg text-center">
                              <span className="text-[11px] font-bold text-amber-900 flex items-center justify-center space-x-1">
                                <Truck className="w-3.5 h-3.5 text-amber-600" />
                                <span>In Spedizione • Palla passata al Magazziniere</span>
                              </span>
                              <p className="text-[10px] text-amber-700 mt-0.5">
                                Il magazziniere controllerà la bolla DDT all'arrivo e creerà la giacenza.
                              </p>
                            </div>
                          )}

                          {currentRole !== 'referente' && (
                            <>
                              <div className="pt-2 border-t border-slate-200/80 space-y-2">
                                <label className="flex items-center space-x-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                                  <input
                                    type="checkbox"
                                    checked={
                                      order.status === 'inviato_fornitore' ||
                                      order.status === 'in_spedizione' ||
                                      order.status === 'consegnato_caricato'
                                    }
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        onUpdateOrderStatus(order.id, 'inviato_fornitore');
                                      } else {
                                        onUpdateOrderStatus(order.id, 'in_attesa_approvazione');
                                      }
                                    }}
                                    className="w-4 h-4 text-blue-600 rounded-xs border-slate-300 focus:ring-blue-500"
                                  />
                                  <span>Trasmesso a Fornitore</span>
                                </label>

                              </div>

                              {/* Modifica & Annulla Ordine */}
                              <div className="space-y-2">
                                <div className={`grid gap-1.5 ${onUpdateOrder && onCancelOrder ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                  {onUpdateOrder && (
                                    <button
                                      type="button"
                                      id={`btn-edit-order-${order.id}`}
                                      onClick={() => openEditOrderModal(order)}
                                      className="w-full py-1.5 px-2.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                                      title="Modifica numero ordine, CIG, fornitore, articoli, quantità o prezzi"
                                    >
                                      <Edit3 className="w-3.5 h-3.5 text-amber-700" />
                                      <span>Modifica</span>
                                    </button>
                                  )}

                                  {onCancelOrder && (
                                    <button
                                      type="button"
                                      id={`btn-cancel-order-${order.id}`}
                                      onClick={() =>
                                        setConfirmCancelOrderId(prev => (prev === order.id ? null : order.id))
                                      }
                                      className={`w-full py-1.5 px-2.5 rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1.5 border transition-colors cursor-pointer ${
                                        confirmCancelOrderId === order.id
                                          ? 'bg-rose-600 text-white border-rose-700'
                                          : 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-300'
                                      }`}
                                      title="Annulla ordine e riporta le richieste singole tra gli ordini da emettere (schede verdi)"
                                    >
                                      <RotateCcw className="w-3.5 h-3.5" />
                                      <span>Annulla</span>
                                    </button>
                                  )}
                                </div>

                                {onCancelOrder && confirmCancelOrderId === order.id && (
                                  <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg space-y-2">
                                    <p className="text-[11px] text-rose-900 leading-snug">
                                      Confermi l&apos;annullamento di <strong>{order.orderNumber}</strong>? Le richieste singole collegate torneranno tra gli ordini da emettere (<strong>schede verdi</strong>).
                                    </p>
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        id={`btn-confirm-cancel-order-${order.id}`}
                                        onClick={() => {
                                          onCancelOrder(order.id);
                                          setConfirmCancelOrderId(null);
                                        }}
                                        className="flex-1 py-1.5 px-2 bg-rose-600 hover:bg-rose-700 text-white rounded text-[11px] font-bold flex items-center justify-center space-x-1 shadow-2xs transition-colors cursor-pointer"
                                      >
                                        <RotateCcw className="w-3 h-3" />
                                        <span>Conferma Annulla</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmCancelOrderId(null)}
                                        className="py-1.5 px-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded text-[11px] font-semibold transition-colors cursor-pointer"
                                      >
                                        Chiudi
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Stampa in Word (.docx) & Anteprima Stampa */}
                              <div className="grid grid-cols-2 gap-1.5 pt-1">
                                <button
                                  type="button"
                                  onClick={() => downloadPurchaseOrderWordDocx(order, schoolYear, letterheadConfig)}
                                  className="py-1.5 px-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1 transition-colors cursor-pointer"
                                  title="Stampa e scarica il Buono d'Ordine in Word (.docx)"
                                >
                                  <FileDown className="w-3.5 h-3.5 text-indigo-600" />
                                  <span>Word (.docx)</span>
                                </button>

                                {onOpenPrintModal && (
                                  <button
                                    type="button"
                                    onClick={() => onOpenPrintModal(order.id)}
                                    className="py-1.5 px-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1 transition-colors cursor-pointer"
                                    title="Anteprima stampa buono d'ordine ufficiale"
                                  >
                                    <Printer className="w-3.5 h-3.5 text-slate-600" />
                                    <span>Stampa</span>
                                  </button>
                                )}
                              </div>

                              {onToggleArchiveOrder && (isSent || isInTransit) && (
                                <button
                                  type="button"
                                  onClick={() => onToggleArchiveOrder(order.id, !order.archived)}
                                  className={`w-full py-1.5 px-2.5 rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1.5 border transition-colors cursor-pointer ${
                                    order.archived
                                      ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                                      : 'bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-800 border-slate-200'
                                  }`}
                                >
                                  {order.archived ? (
                                    <>
                                      <ArchiveRestore className="w-3.5 h-3.5 text-amber-700" />
                                      <span>Ripristina da Archivio</span>
                                    </>
                                  ) : (
                                    <>
                                      <Archive className="w-3.5 h-3.5 text-indigo-600" />
                                      <span>Archivia Ordine Inviato</span>
                                    </>
                                  )}
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      ) : (
                        <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 space-y-1.5 text-left">
                          <div className="flex items-center space-x-1.5 text-xs font-bold text-emerald-900">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>Bolla Controllata & Caricata</span>
                          </div>
                          <div className="text-[11px] text-emerald-800 space-y-0.5">
                            {order.ddtNumber && (
                              <p>
                                Bolla/DDT: <strong>{order.ddtNumber}</strong>
                              </p>
                            )}
                            {order.actualDeliveryDate && (
                              <p>
                                Data Consegna: <strong>{order.actualDeliveryDate}</strong>
                              </p>
                            )}
                            {order.checkedBy && (
                              <p>
                                Verificato da: <strong>{order.checkedBy}</strong>
                              </p>
                            )}
                            {order.checkedNotes && (
                              <p className="italic text-[10px] text-emerald-700 pt-0.5 border-t border-emerald-200/60">
                                "{order.checkedNotes}"
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            id={`btn-cert-rup-${order.id}`}
                            onClick={() =>
                              generateRegularExecutionCertificatePdf({
                                order,
                                letterheadConfig,
                                schoolYear,
                                verifierName: order.checkedBy
                              })
                            }
                            className="w-full py-1.5 px-2.5 bg-indigo-700 hover:bg-indigo-800 text-white rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1.5 shadow-2xs transition-colors cursor-pointer"
                            title="Stampa Certificato di Regolare Esecuzione (PDF) con firma in calce del RUP Prof. Claudio Simoni"
                          >
                            <Award className="w-3.5 h-3.5 text-amber-300" />
                            <span>Certificato Reg. Esecuzione (RUP PDF)</span>
                          </button>

                          {currentRole !== 'referente' && (
                            <>
                              {onUpdateOrder && (
                                <button
                                  type="button"
                                  id={`btn-edit-order-${order.id}`}
                                  onClick={() => openEditOrderModal(order)}
                                  className="w-full py-1.5 px-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1 transition-colors cursor-pointer"
                                  title="Modifica dati amministrativi ordine (CIG, fornitore, prezzi, note)"
                                >
                                  <Edit3 className="w-3.5 h-3.5 text-amber-700" />
                                  <span>Modifica Ordine</span>
                                </button>
                              )}

                              <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-emerald-200">
                                <button
                                  type="button"
                                  onClick={() => downloadPurchaseOrderWordDocx(order, schoolYear, letterheadConfig)}
                                  className="py-1.5 px-2 bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1 transition-colors cursor-pointer"
                                >
                                  <FileDown className="w-3.5 h-3.5" />
                                  <span>Word (.docx)</span>
                                </button>
                                {onOpenPrintModal && (
                                  <button
                                    type="button"
                                    onClick={() => onOpenPrintModal(order.id)}
                                    className="py-1.5 px-2 bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1 transition-colors cursor-pointer"
                                  >
                                    <Printer className="w-3.5 h-3.5" />
                                    <span>Stampa</span>
                                  </button>
                                )}
                              </div>

                              {onToggleArchiveOrder && (
                                <button
                                  type="button"
                                  onClick={() => onToggleArchiveOrder(order.id, !order.archived)}
                                  className={`w-full py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1 border transition-colors cursor-pointer ${
                                    order.archived
                                      ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                                      : 'bg-white hover:bg-indigo-50 text-indigo-800 border-indigo-200'
                                  }`}
                                >
                                  {order.archived ? (
                                    <>
                                      <ArchiveRestore className="w-3.5 h-3.5 text-amber-700" />
                                      <span>Ripristina da Archivio</span>
                                    </>
                                  ) : (
                                    <>
                                      <Archive className="w-3.5 h-3.5 text-indigo-600" />
                                      <span>Archivia Ordine Inviato</span>
                                    </>
                                  )}
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Bar per Flag Ordine Collettivo (come Preventivi) */}
      {currentRole !== 'referente' && selectedOrderRequestIds.length > 0 && !showCreateModal && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-white/95 backdrop-blur-md text-slate-900 px-5 py-3 rounded-2xl shadow-xl border border-blue-200 flex items-center space-x-4 animate-in slide-in-from-bottom duration-200 max-w-[95vw]">
          <div className="flex items-center space-x-2.5">
            <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-800 border border-blue-200 font-bold text-xs flex items-center justify-center font-mono">
              {selectedOrderRequestIds.length}
            </span>
            <div className="text-xs">
              <p className="font-bold text-slate-900">
                {selectedOrderRequestIds.length === 1
                  ? '1 articolo flaggato per l\'ordine'
                  : `${selectedOrderRequestIds.length} articoli flaggati per Ordine Collettivo`}
              </p>
              <p className="text-[11px] text-blue-700 font-medium">
                Premi Crea Ordine per aprire la scheda riepilogativa con CIG, fornitore e stampa Word
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              id="btn-floating-create-collective-order"
              type="button"
              onClick={handleOpenCollectiveOrderSheet}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold flex items-center space-x-2 shadow-xs cursor-pointer transition-all"
            >
              <ShoppingCart className="w-4 h-4 text-white" />
              <span>Crea Ordine ({selectedOrderRequestIds.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedOrderRequestIds([])}
              className="px-2.5 py-2 text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              title="Deseleziona tutti"
            >
              Annulla
            </button>
          </div>
        </div>
      )}

      {/* Modal: Scheda Ordine Collettivo / Singolo con CIG, Fornitore in Memoria & Stampa Word */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-5xl w-full max-h-[94vh] flex flex-col overflow-hidden">
            {/* Header Modal */}
            <div className="px-6 py-4 border-b border-blue-950 flex items-center justify-between bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white shrink-0">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 text-blue-100 flex items-center justify-center">
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="text-sm sm:text-base font-extrabold">
                      {editingOrder
                        ? `Modifica Ordine ${editingOrder.orderNumber}`
                        : `Scheda ${draftItems.length > 1 ? 'Ordine Collettivo' : 'Ordine d\'Acquisto'} con CIG`}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-blue-500/30 border border-blue-400/40 text-[10px] font-mono text-blue-100">
                      {draftItems.length} {draftItems.length === 1 ? 'articolo' : 'articoli'}
                    </span>
                    {editingOrder && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[10px] font-extrabold uppercase">
                        Modalità Modifica
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-blue-200/90">
                    I.S.I.S. "Leopoldo II di Lorena" • P.IVA: 00224160531 • Cod. Univoco Ufficio: UFT7MY • PEO: gris00600c@istruzione.it
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingOrder(null);
                  if (onClearPreselectedRequest) onClearPreselectedRequest();
                }}
                className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOrderSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs">
              {editingOrder?.status === 'consegnato_caricato' && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs leading-snug">
                  <strong>Nota ordine già caricato:</strong> questo ordine risulta già ricevuto con DDT. Le modifiche aggiorneranno i dati dell&apos;ordine e i riferimenti (CIG / fornitore) senza duplicare le giacenze già caricate in magazzino.
                </div>
              )}

              {/* 1. Estremi Ordine & CIG */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Numero Ordine *
                  </label>
                  <input
                    type="text"
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold bg-white focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Data Ordine *
                  </label>
                  <input
                    type="date"
                    value={orderDate}
                    onChange={(e) => setOrderDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-blue-900 mb-1 flex items-center justify-between">
                    <span>Codice CIG (L. 136/2010) *</span>
                    <button
                      type="button"
                      onClick={() => setCigCode(generateSmartCIG())}
                      className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center space-x-0.5 cursor-pointer"
                      title="Genera nuovo codice CIG"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Genera</span>
                    </button>
                  </label>
                  <input
                    type="text"
                    id="input-collective-cig"
                    value={cigCode}
                    onChange={(e) => setCigCode(e.target.value.toUpperCase())}
                    placeholder="Obbligatorio (es. ZB43F9A12B)"
                    className={`w-full px-3 py-2 border rounded-lg text-xs font-mono font-bold bg-white focus:ring-2 uppercase ${
                      isValidOrderCig(cigCode)
                        ? 'border-blue-300 text-blue-950 focus:ring-blue-500'
                        : 'border-rose-400 text-rose-900 focus:ring-rose-500 bg-rose-50/40'
                    }`}
                    required
                  />
                  {!isValidOrderCig(cigCode) && (
                    <p className="text-[10px] text-rose-700 font-semibold mt-0.5">
                      Obbligatorio: inserisci il CIG prima di salvare o emettere l&apos;ordine.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Consegna Prevista *
                  </label>
                  <input
                    type="date"
                    value={expectedDeliveryDate}
                    onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Scheda Illustrativa / Capitolo P.A.
                  </label>
                  {(() => {
                    const paChapters = ensureRequiredProgrammaAnnualeChapters(
                      budget || { schoolYear: '2026/27', totalAllocated: 0, totalSpent: 0, totalCommitted: 0, chapters: [] }
                    ).chapters;
                    const optionValues = paChapters.map((ch) => `${ch.code} - ${ch.name}`);
                    const matchedIdx = findMatchingChapterIndex(paChapters, financialChapter);
                    const selectValue =
                      matchedIdx >= 0
                        ? optionValues[matchedIdx]
                        : financialChapter;
                    const hasCustomValue = Boolean(financialChapter) && matchedIdx < 0;

                    return (
                      <select
                        id="select-order-financial-chapter"
                        value={selectValue}
                        onChange={(e) => setFinancialChapter(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500 font-medium text-slate-800"
                      >
                        {hasCustomValue && (
                          <option value={financialChapter}>{financialChapter}</option>
                        )}
                        {paChapters.map((ch) => {
                          const val = `${ch.code} - ${ch.name}`;
                          const rem = (Number(ch.allocated) || 0) - (Number(ch.spent) || 0);
                          return (
                            <option key={ch.code} value={val}>
                              {ch.code} - {ch.name} (Disp.: € {rem.toLocaleString('it-IT', { minimumFractionDigits: 2 })})
                            </option>
                          );
                        })}
                      </select>
                    );
                  })()}
                </div>
              </div>

              {/* 2. Dati Fornitore Affidatario (con Memoria Automatica) */}
              <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-blue-200/80">
                  <div className="flex items-center space-x-2">
                    <Building className="w-4 h-4 text-blue-700" />
                    <span className="font-bold text-slate-900 text-xs">
                      Dati Fornitore (Salvati Automaticamente in Memoria)
                    </span>
                    {supplierSavedBadge && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                        ✓ Salvato in memoria
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      id="select-saved-supplier"
                      value={selectedSupplierId}
                      onChange={(e) => handleSupplierDropdownChange(e.target.value)}
                      className="px-2.5 py-1.5 border border-blue-300 rounded-lg text-xs bg-white font-semibold text-blue-950 focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="custom">✏️ Nuovo Fornitore (Inserisci dati)...</option>
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} {s.piva ? `(P.IVA ${s.piva})` : ''}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={persistCurrentSupplierToMemory}
                      disabled={!supplierName.trim()}
                      className="px-2.5 py-1.5 bg-white hover:bg-blue-100 disabled:opacity-50 text-blue-800 border border-blue-300 rounded-lg text-[11px] font-bold flex items-center space-x-1 transition-colors cursor-pointer"
                      title="Salva subito questo fornitore in memoria per gli ordini futuri"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Salva Fornitore in Memoria</span>
                    </button>

                    {onOpenEditSupplier && selectedSupplierId !== 'custom' && (
                      <button
                        type="button"
                        onClick={() => {
                          const selectedSup = suppliers.find((s) => s.id === selectedSupplierId);
                          if (selectedSup) onOpenEditSupplier(selectedSup);
                        }}
                        className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-[11px] font-bold flex items-center space-x-1 transition-colors cursor-pointer"
                        title="Modifica l'anagrafica di questo fornitore"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-amber-700" />
                        <span>Modifica Anagrafica</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Ragione Sociale / Denominazione *
                    </label>
                    <input
                      type="text"
                      id="input-supplier-name"
                      value={supplierName}
                      onChange={(e) => {
                        setSupplierName(e.target.value);
                        setSupplierSavedBadge(false);
                      }}
                      placeholder="es. Gruppo Spaggiari / Ditta locale..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500 font-bold text-slate-900"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Partita IVA / Codice Fiscale Fornitore
                    </label>
                    <input
                      type="text"
                      id="input-supplier-piva"
                      value={supplierPiva}
                      onChange={(e) => {
                        setSupplierPiva(e.target.value.toUpperCase());
                        setSupplierSavedBadge(false);
                      }}
                      placeholder="es. 00150470342"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500 font-mono uppercase"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Email / PEC Fornitore
                    </label>
                    <input
                      type="email"
                      id="input-supplier-email"
                      value={supplierEmail}
                      onChange={(e) => {
                        setSupplierEmail(e.target.value);
                        setSupplierSavedBadge(false);
                      }}
                      placeholder="es. ordini@ditta.it o ditta@pec.it"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Indirizzo Sede Legale / Operativa Fornitore
                    </label>
                    <input
                      type="text"
                      id="input-supplier-address"
                      value={supplierAddress}
                      onChange={(e) => {
                        setSupplierAddress(e.target.value);
                        setSupplierSavedBadge(false);
                      }}
                      placeholder="es. Via Roma 25, 58100 Grosseto (GR)"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Telefono
                      </label>
                      <input
                        type="text"
                        value={supplierPhone}
                        onChange={(e) => {
                          setSupplierPhone(e.target.value);
                          setSupplierSavedBadge(false);
                        }}
                        placeholder="es. 0564 000000"
                        className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Cod. MePA
                      </label>
                      <input
                        type="text"
                        value={supplierMepaCode}
                        onChange={(e) => {
                          setSupplierMepaCode(e.target.value);
                          setSupplierSavedBadge(false);
                        }}
                        placeholder="MePA"
                        className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white font-mono focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Tabella Articoli e Cifre dell'Ordine Collettivo */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-800 text-xs flex items-center space-x-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Prospetto Articoli e Cifre dell'Ordine ({draftItems.length})</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleAddManualRow}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold border border-slate-300 flex items-center space-x-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Aggiungi Riga Articolo</span>
                  </button>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-x-auto shadow-2xs">
                  <table className="w-full text-left border-collapse text-xs min-w-[760px]">
                    <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-2 text-center w-8">N.</th>
                        <th className="py-2 px-2 w-24">Rif. / Cod.</th>
                        <th className="py-2 px-2">Descrizione Articolo & Plesso</th>
                        <th className="py-2 px-2 text-center w-20">Q.tà</th>
                        <th className="py-2 px-2 text-center w-20">U.M.</th>
                        <th className="py-2 px-2 text-right w-28">Prezzo Unit. (€)</th>
                        <th className="py-2 px-2 text-center w-20">IVA %</th>
                        <th className="py-2 px-2 text-right w-28">Imponibile (€)</th>
                        <th className="py-2 px-2 text-right w-28">Totale c/IVA</th>
                        <th className="py-2 px-2 text-center w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {draftItems.map((row, idx) => {
                        const rowSub = (Number(row.quantity) || 0) * (Number(row.unitPrice) || 0);
                        const rowTot = rowSub * (1 + (Number(row.ivaRate) || 0) / 100);
                        return (
                          <tr key={row.localId} className="hover:bg-slate-50/70">
                            <td className="py-2 px-2 text-center font-mono font-bold text-slate-400">
                              {idx + 1}
                            </td>
                            <td className="py-2 px-2 font-mono text-[11px] font-bold text-blue-900">
                              {row.requestCode || row.itemCode}
                            </td>
                            <td className="py-2 px-2 space-y-1">
                              <input
                                type="text"
                                value={row.name}
                                onChange={(e) => handleUpdateDraftRow(row.localId, { name: e.target.value })}
                                placeholder="Descrizione bene..."
                                className="w-full px-2 py-1 border border-slate-300 rounded text-xs font-semibold text-slate-900"
                                required
                              />
                              <input
                                type="text"
                                value={row.targetBuilding || ''}
                                onChange={(e) => handleUpdateDraftRow(row.localId, { targetBuilding: e.target.value })}
                                placeholder="Plesso / Magazzino destinazione"
                                className="w-full px-2 py-0.5 border border-slate-200 rounded text-[10px] text-slate-600 bg-slate-50"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <input
                                type="number"
                                min="1"
                                value={row.quantity}
                                onChange={(e) =>
                                  handleUpdateDraftRow(row.localId, {
                                    quantity: Math.max(1, parseInt(e.target.value, 10) || 1)
                                  })
                                }
                                className="w-full px-2 py-1 border border-slate-300 rounded text-xs font-bold text-center"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <input
                                type="text"
                                value={row.unit}
                                onChange={(e) => handleUpdateDraftRow(row.localId, { unit: e.target.value })}
                                className="w-full px-2 py-1 border border-slate-300 rounded text-xs text-center"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={row.unitPrice}
                                onChange={(e) =>
                                  handleUpdateDraftRow(row.localId, {
                                    unitPrice: parseFloat(e.target.value) || 0
                                  })
                                }
                                className="w-full px-2 py-1 border border-slate-300 rounded text-xs font-mono text-right font-semibold"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <select
                                value={row.ivaRate}
                                onChange={(e) =>
                                  handleUpdateDraftRow(row.localId, {
                                    ivaRate: parseFloat(e.target.value) || 0
                                  })
                                }
                                className="w-full px-1.5 py-1 border border-slate-300 rounded text-xs font-mono text-center bg-white"
                              >
                                <option value={22}>22%</option>
                                <option value={10}>10%</option>
                                <option value={5}>5%</option>
                                <option value={4}>4%</option>
                                <option value={0}>0%</option>
                              </select>
                            </td>
                            <td className="py-2 px-2 text-right font-mono font-semibold text-slate-700">
                              € {rowSub.toFixed(2)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono font-extrabold text-blue-950">
                              € {rowTot.toFixed(2)}
                            </td>
                            <td className="py-2 px-2 text-center">
                              {draftItems.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveDraftRow(row.localId)}
                                  className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                                  title="Rimuovi riga"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Riepilogo Cifre Complessive con dettaglio aliquote IVA separate (4%, 5%, 10%, 22%) */}
                <div className="bg-indigo-50/70 p-3.5 rounded-xl border border-indigo-200 space-y-2.5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {draftTotals.allRates.map((entry) => (
                      <div
                        key={entry.rate}
                        className={`px-2.5 py-2 rounded-lg border flex items-center justify-between ${
                          entry.ivaAmount > 0
                            ? 'bg-white border-indigo-200 text-slate-900 shadow-2xs'
                            : 'bg-white/60 border-indigo-100 text-slate-400'
                        }`}
                      >
                        <div>
                          <span className="text-[10px] font-bold uppercase block">IVA {entry.rate}%</span>
                          {entry.taxable > 0 && (
                            <span className="text-[9px] text-slate-500 font-mono block">
                              su € {entry.taxable.toFixed(2)}
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-xs font-extrabold font-mono ${
                            entry.ivaAmount > 0 ? 'text-indigo-700' : 'text-slate-400'
                          }`}
                        >
                          € {entry.ivaAmount.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-white p-2.5 rounded-lg border border-indigo-100 flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-500 uppercase">Imponibile Totale</span>
                      <span className="text-sm font-extrabold font-mono text-slate-900">
                        € {draftTotals.subtotal.toFixed(2)}
                      </span>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-indigo-200 flex items-center justify-between">
                      <span className="text-[11px] font-bold text-indigo-800 uppercase">Totale IVA</span>
                      <span className="text-sm font-extrabold font-mono text-indigo-700">
                        € {draftTotals.totalIva.toFixed(2)}
                      </span>
                    </div>
                    <div className="bg-indigo-800 text-white p-2.5 rounded-lg flex items-center justify-between shadow-xs">
                      <span className="text-[11px] font-bold uppercase text-indigo-100">Totale Ordine (c/IVA)</span>
                      <span className="text-base font-black font-mono">
                        € {draftTotals.totalAmount.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. Note di Consegna */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Note e Modalità di Consegna
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>

              {formError && (
                <p className="text-xs font-semibold text-rose-700 bg-rose-50 p-3 rounded-lg border border-rose-200">
                  {formError}
                </p>
              )}

              {savedModificationFeedback && (
                <div className="text-xs font-bold text-emerald-800 bg-emerald-50 p-3 rounded-lg border border-emerald-200 flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{savedModificationFeedback} — Dati salvati correttamente nell&apos;archivio ordini e nelle richieste collegate.</span>
                </div>
              )}

              {/* Footer Modal Actions */}
              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setEditingOrder(null);
                    setSavedModificationFeedback(null);
                    if (onClearPreselectedRequest) onClearPreselectedRequest();
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Annulla
                </button>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    id="btn-print-order-word-modal"
                    onClick={handlePrintOrderInWordFromModal}
                    disabled={isGeneratingWord}
                    className="px-4 py-2 text-xs font-bold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-300 rounded-xl flex items-center space-x-1.5 transition-all cursor-pointer disabled:opacity-50"
                    title="Genera, salva il fornitore in memoria e scarica il Buono d'Ordine in formato Word (.docx)"
                  >
                    <FileDown className="w-4 h-4 text-indigo-600" />
                    <span>{isGeneratingWord ? 'Generazione Word...' : 'Stampa Ordine in Word (.docx)'}</span>
                  </button>

                  <button
                    type="button"
                    id="btn-save-order-modification"
                    onClick={handleSaveModification}
                    className="px-4 py-2.5 text-xs font-extrabold text-amber-950 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-xl shadow-2xs flex items-center space-x-1.5 transition-all cursor-pointer"
                    title="Salva subito le modifiche apportate nella Scheda Ordine d'Acquisto"
                  >
                    <Save className="w-4 h-4 text-amber-700" />
                    <span>Salva Modifica</span>
                  </button>

                  <button
                    type="submit"
                    id="btn-confirm-order"
                    className={`px-5 py-2.5 text-xs font-extrabold text-white rounded-xl shadow-sm flex items-center space-x-1.5 transition-all cursor-pointer ${
                      editingOrder && editingOrder.status !== 'in_attesa_approvazione'
                        ? 'bg-emerald-700 hover:bg-emerald-800'
                        : 'bg-blue-700 hover:bg-blue-800'
                    }`}
                  >
                    {editingOrder && editingOrder.status !== 'in_attesa_approvazione' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>
                      {editingOrder && editingOrder.status !== 'in_attesa_approvazione'
                        ? `Salva e Chiudi (€ ${draftTotals.totalAmount.toFixed(2)})`
                        : draftItems.length > 1
                        ? `Emetti Ordine Collettivo (€ ${draftTotals.totalAmount.toFixed(2)})`
                        : `Trasmetti Ordine al Fornitore (€ ${draftTotals.totalAmount.toFixed(2)})`}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pricing Modal for Pending Warehouse Requests */}
      {pricingModalRequest && onPriceRequest && (
        <AdminPricingModal
          isOpen={!!pricingModalRequest}
          onClose={() => setPricingModalRequest(null)}
          request={pricingModalRequest}
          suppliers={suppliers}
          budget={budget}
          onConfirmPricing={(reqId, pricing) => {
            onPriceRequest(reqId, pricing);
            setPricingModalRequest(null);
          }}
        />
      )}
    </div>
  );
};
