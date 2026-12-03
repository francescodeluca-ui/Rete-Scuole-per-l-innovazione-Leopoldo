import React, { useState, useMemo, useEffect } from 'react';
import { 
  InventoryItem, 
  ItemCategory, 
  StockMovement, 
  UserRole, 
  PurchaseOrder,
  ReintegrationRequest,
  SCHOOL_BUILDINGS,
  SchoolLetterheadConfig,
  DashboardSectionTarget
} from '../types';
import { CATEGORY_LABELS } from '../data/mockData';
import { resolveWorkflowState } from '../utils/workflowSecurity';
import { 
  classifyWarehouse, 
  getWarehouseBadgeInfo, 
  ORDERED_WAREHOUSE_IDS,
  WAREHOUSES, 
  WarehouseId 
} from '../utils/warehouseClassifier';
import { 
  Search, 
  Filter, 
  AlertTriangle, 
  ArrowDownRight, 
  ArrowUpRight, 
  Plus, 
  History, 
  Layers, 
  Building, 
  FileSpreadsheet, 
  Sparkles,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  Trash2,
  PackagePlus,
  PackageMinus,
  ClipboardCheck,
  Truck,
  ArrowRight,
  ClipboardList,
  Printer,
  ShieldCheck,
  Scale,
  PackageCheck,
  Boxes,
  Calendar,
  Edit3,
  User,
  Download,
  CheckSquare
} from 'lucide-react';
import { PrintDischargeRegisterModal } from './PrintDischargeRegisterModal';

interface InventoryTrackerProps {
  items: InventoryItem[];
  movements: StockMovement[];
  currentRole: UserRole;
  orders?: PurchaseOrder[];
  requests?: ReintegrationRequest[];
  onOpenMovementModal: (item: InventoryItem) => void;
  onOpenNewItemModal: () => void;
  onOpenDischargeModal: () => void;
  onOpenHistoryModal: () => void;
  onRequestReintegrationForItem: (item: InventoryItem) => void;
  onOpenStockResetModal?: () => void;
  onDeleteItem?: (itemId: string) => void;
  onEditItem?: (item: InventoryItem) => void;
  onZeroSingleItem?: (itemId: string) => void;
  onOpenQuickIntegrate?: (initialQuery?: string) => void;
  onOpenBulkRequests?: () => void;
  onOpenBulkPdfRequests?: () => void;
  canImportPdf?: boolean;
  onOpenDeliveryCheck?: (order: PurchaseOrder) => void;
  onOpenCheckRequests?: () => void;
  onOpenPrintOrder?: () => void;
  onOpenPrintInventory?: () => void;
  onOpenAuthorizeOrder?: () => void;
  onOpenDetermina?: () => void;
  letterheadConfig?: SchoolLetterheadConfig | null;
  schoolYear?: string;
  onOpenLetterheadModal?: () => void;
  lastIntegratedItemId?: string | null;
  navigationFocus?: { target: DashboardSectionTarget; nonce: number } | null;
}

export const InventoryTracker: React.FC<InventoryTrackerProps> = ({
  items,
  movements,
  currentRole,
  orders = [],
  requests = [],
  onOpenMovementModal,
  onOpenNewItemModal,
  onOpenDischargeModal,
  onOpenHistoryModal,
  onRequestReintegrationForItem,
  onOpenStockResetModal,
  onDeleteItem,
  onEditItem,
  onZeroSingleItem,
  onOpenQuickIntegrate,
  onOpenBulkRequests,
  onOpenBulkPdfRequests,
  canImportPdf = false,
  onOpenDeliveryCheck,
  onOpenCheckRequests,
  onOpenPrintOrder,
  onOpenPrintInventory,
  onOpenAuthorizeOrder,
  onOpenDetermina,
  letterheadConfig,
  schoolYear,
  onOpenLetterheadModal,
  lastIntegratedItemId,
  navigationFocus
}) => {
  const [selectedWarehouse, setSelectedWarehouse] = useState<
    'all' | 'cittadella' | 'chimica' | 'estetiste' | 'serra' | 'informatica' | 'cantina' | 'azienda_agraria' | 'palestra_cittadella' | 'palestra_meda' | 'cucina_meda' | 'detersivi_meda'
  >('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStockFilter, setSelectedStockFilter] = useState<'all' | 'under_threshold' | 'normal'>('all');
  const [selectedBuilding, setSelectedBuilding] = useState<string>('all');

  // Quando viene salvato un nuovo bene con Integra Magazzino, assicura visibilità immediata nelle scorte
  useEffect(() => {
    if (lastIntegratedItemId) {
      setSelectedWarehouse('all');
      setSearchTerm('');
      setSelectedCategory('all');
      setSelectedStockFilter('all');
      setSelectedBuilding('all');
    }
  }, [lastIntegratedItemId]);
  const [quickProductInput, setQuickProductInput] = useState('');
  const [selectedIncomingOrderId, setSelectedIncomingOrderId] = useState<string>('');
  const [noIncomingOrderNotice, setNoIncomingOrderNotice] = useState<boolean>(false);
  const [dischargeSearch, setDischargeSearch] = useState('');
  const [dischargeWarehouseFilter, setDischargeWarehouseFilter] = useState<'all' | WarehouseId>('all');
  const [dischargeDateFrom, setDischargeDateFrom] = useState('');
  const [dischargeDateTo, setDischargeDateTo] = useState('');
  const [flaggedDischargeIds, setFlaggedDischargeIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('magazzino_flagged_discharge_ids');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [printDischargeRegisterOpen, setPrintDischargeRegisterOpen] = useState(false);
  const [forceShowIncomingSection, setForceShowIncomingSection] = useState(false);

  useEffect(() => {
    if (!navigationFocus) return;
    const { target } = navigationFocus;
    if (target === 'inventario_tutti_magazzini') {
      setSelectedWarehouse('all');
      setSelectedBuilding('all');
      setSelectedCategory('all');
      setSelectedStockFilter('all');
      setSearchTerm('');
      setTimeout(() => {
        document.getElementById('tutti-i-magazzini-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
    } else if (target === 'inventario_storico_scarichi') {
      setTimeout(() => {
        document.getElementById('storico-scarichi-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
    } else if (target === 'inventario_ordini_arrivo') {
      setForceShowIncomingSection(true);
      setTimeout(() => {
        const el =
          document.getElementById('ordini-in-arrivo-section') ||
          document.getElementById('admin-incoming-orders-list');
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
    }
  }, [navigationFocus]);

  // Orders awaiting delivery check
  const incomingOrders = useMemo(() => {
    return orders.filter(o => o.status === 'in_spedizione' || o.status === 'inviato_fornitore');
  }, [orders]);

  const activeIncomingOrder = useMemo(() => {
    if (incomingOrders.length === 0) return null;
    return incomingOrders.find(o => o.id === selectedIncomingOrderId) || incomingOrders[0];
  }, [incomingOrders, selectedIncomingOrderId]);

  // Calcolo statistiche suddivise per gli 11 Magazzini d'Istituto
  const cittadellaItems = useMemo(() => {
    return items.filter(i => classifyWarehouse(i.building || i.location, i.name, i.category, i.warehouse) === 'cittadella');
  }, [items]);

  const chimicaItems = useMemo(() => {
    return items.filter(i => classifyWarehouse(i.building || i.location, i.name, i.category, i.warehouse) === 'chimica');
  }, [items]);

  const estetisteItems = useMemo(() => {
    return items.filter(i => classifyWarehouse(i.building || i.location, i.name, i.category, i.warehouse) === 'estetiste');
  }, [items]);

  const serraItems = useMemo(() => {
    return items.filter(i => classifyWarehouse(i.building || i.location, i.name, i.category, i.warehouse) === 'serra');
  }, [items]);

  const informaticaItems = useMemo(() => {
    return items.filter(i => classifyWarehouse(i.building || i.location, i.name, i.category, i.warehouse) === 'informatica');
  }, [items]);

  const cantinaItems = useMemo(() => {
    return items.filter(i => classifyWarehouse(i.building || i.location, i.name, i.category, i.warehouse) === 'cantina');
  }, [items]);

  const aziendaAgrariaItems = useMemo(() => {
    return items.filter(i => classifyWarehouse(i.building || i.location, i.name, i.category, i.warehouse) === 'azienda_agraria');
  }, [items]);

  const palestraCittadellaItems = useMemo(() => {
    return items.filter(i => classifyWarehouse(i.building || i.location, i.name, i.category, i.warehouse) === 'palestra_cittadella');
  }, [items]);

  const palestraMedaItems = useMemo(() => {
    return items.filter(i => classifyWarehouse(i.building || i.location, i.name, i.category, i.warehouse) === 'palestra_meda');
  }, [items]);

  const cucinaMedaItems = useMemo(() => {
    return items.filter(i => classifyWarehouse(i.building || i.location, i.name, i.category, i.warehouse) === 'cucina_meda');
  }, [items]);

  const detersiviMedaItems = useMemo(() => {
    return items.filter(i => classifyWarehouse(i.building || i.location, i.name, i.category, i.warehouse) === 'detersivi_meda');
  }, [items]);

  // Valori
  const cittadellaValue = useMemo(() => cittadellaItems.reduce((sum, item) => sum + (item.quantity * item.unitCostEstimate), 0), [cittadellaItems]);
  const chimicaValue = useMemo(() => chimicaItems.reduce((sum, item) => sum + (item.quantity * item.unitCostEstimate), 0), [chimicaItems]);
  const estetisteValue = useMemo(() => estetisteItems.reduce((sum, item) => sum + (item.quantity * item.unitCostEstimate), 0), [estetisteItems]);
  const serraValue = useMemo(() => serraItems.reduce((sum, item) => sum + (item.quantity * item.unitCostEstimate), 0), [serraItems]);
  const informaticaValue = useMemo(() => informaticaItems.reduce((sum, item) => sum + (item.quantity * item.unitCostEstimate), 0), [informaticaItems]);
  const cantinaValue = useMemo(() => cantinaItems.reduce((sum, item) => sum + (item.quantity * item.unitCostEstimate), 0), [cantinaItems]);
  const aziendaAgrariaValue = useMemo(() => aziendaAgrariaItems.reduce((sum, item) => sum + (item.quantity * item.unitCostEstimate), 0), [aziendaAgrariaItems]);
  const palestraCittadellaValue = useMemo(() => palestraCittadellaItems.reduce((sum, item) => sum + (item.quantity * item.unitCostEstimate), 0), [palestraCittadellaItems]);
  const palestraMedaValue = useMemo(() => palestraMedaItems.reduce((sum, item) => sum + (item.quantity * item.unitCostEstimate), 0), [palestraMedaItems]);
  const cucinaMedaValue = useMemo(() => cucinaMedaItems.reduce((sum, item) => sum + (item.quantity * item.unitCostEstimate), 0), [cucinaMedaItems]);
  const detersiviMedaValue = useMemo(() => detersiviMedaItems.reduce((sum, item) => sum + (item.quantity * item.unitCostEstimate), 0), [detersiviMedaItems]);

  // Pezzi
  const cittadellaPieces = useMemo(() => cittadellaItems.reduce((sum, item) => sum + item.quantity, 0), [cittadellaItems]);
  const chimicaPieces = useMemo(() => chimicaItems.reduce((sum, item) => sum + item.quantity, 0), [chimicaItems]);
  const estetistePieces = useMemo(() => estetisteItems.reduce((sum, item) => sum + item.quantity, 0), [estetisteItems]);
  const serraPieces = useMemo(() => serraItems.reduce((sum, item) => sum + item.quantity, 0), [serraItems]);
  const informaticaPieces = useMemo(() => informaticaItems.reduce((sum, item) => sum + item.quantity, 0), [informaticaItems]);
  const cantinaPieces = useMemo(() => cantinaItems.reduce((sum, item) => sum + item.quantity, 0), [cantinaItems]);
  const aziendaAgrariaPieces = useMemo(() => aziendaAgrariaItems.reduce((sum, item) => sum + item.quantity, 0), [aziendaAgrariaItems]);
  const palestraCittadellaPieces = useMemo(() => palestraCittadellaItems.reduce((sum, item) => sum + item.quantity, 0), [palestraCittadellaItems]);
  const palestraMedaPieces = useMemo(() => palestraMedaItems.reduce((sum, item) => sum + item.quantity, 0), [palestraMedaItems]);
  const cucinaMedaPieces = useMemo(() => cucinaMedaItems.reduce((sum, item) => sum + item.quantity, 0), [cucinaMedaItems]);
  const detersiviMedaPieces = useMemo(() => detersiviMedaItems.reduce((sum, item) => sum + item.quantity, 0), [detersiviMedaItems]);

  // Sottoscorta
  const cittadellaCriticalCount = useMemo(() => cittadellaItems.filter(i => i.quantity <= i.minThreshold).length, [cittadellaItems]);
  const chimicaCriticalCount = useMemo(() => chimicaItems.filter(i => i.quantity <= i.minThreshold).length, [chimicaItems]);
  const estetisteCriticalCount = useMemo(() => estetisteItems.filter(i => i.quantity <= i.minThreshold).length, [estetisteItems]);
  const serraCriticalCount = useMemo(() => serraItems.filter(i => i.quantity <= i.minThreshold).length, [serraItems]);
  const informaticaCriticalCount = useMemo(() => informaticaItems.filter(i => i.quantity <= i.minThreshold).length, [informaticaItems]);
  const cantinaCriticalCount = useMemo(() => cantinaItems.filter(i => i.quantity <= i.minThreshold).length, [cantinaItems]);
  const aziendaAgrariaCriticalCount = useMemo(() => aziendaAgrariaItems.filter(i => i.quantity <= i.minThreshold).length, [aziendaAgrariaItems]);
  const palestraCittadellaCriticalCount = useMemo(() => palestraCittadellaItems.filter(i => i.quantity <= i.minThreshold).length, [palestraCittadellaItems]);
  const palestraMedaCriticalCount = useMemo(() => palestraMedaItems.filter(i => i.quantity <= i.minThreshold).length, [palestraMedaItems]);
  const cucinaMedaCriticalCount = useMemo(() => cucinaMedaItems.filter(i => i.quantity <= i.minThreshold).length, [cucinaMedaItems]);
  const detersiviMedaCriticalCount = useMemo(() => detersiviMedaItems.filter(i => i.quantity <= i.minThreshold).length, [detersiviMedaItems]);

  // Pending items counts for badges
  // Warehouse requests waiting for administrative review / pricing or approval
  const warehouseRequestsCount = requests.filter(
    r => {
      const state = resolveWorkflowState(r);
      return state === 'INVIATA_DA_MAGAZZINO' || state === 'VERIFICATA_ASS_AMM' || state === 'APPROVATA_DSGA' ||
             r.status === 'in_attesa_amministrativo' || r.status === 'in_attesa_dsga' || r.status === 'approvata';
    }
  ).length;
  const pendingRequestsCount = warehouseRequestsCount;
  const pendingDSGACount = requests.filter(r => r.status === 'in_attesa_dsga').length + orders.filter(o => o.status === 'in_attesa_approvazione').length;

  // Filtered Items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch = 
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.location.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesWarehouse = 
        selectedWarehouse === 'all' 
          ? true 
          : classifyWarehouse(item.building || item.location, item.name, item.category, item.warehouse) === selectedWarehouse;

      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
      const matchesBuilding = selectedBuilding === 'all' || item.building === selectedBuilding;

      const isUnderThreshold = item.quantity <= item.minThreshold;
      const matchesStock = 
        selectedStockFilter === 'all' ? true :
        selectedStockFilter === 'under_threshold' ? isUnderThreshold :
        !isUnderThreshold;

      return matchesWarehouse && matchesSearch && matchesCategory && matchesBuilding && matchesStock;
    });
  }, [items, selectedWarehouse, searchTerm, selectedCategory, selectedBuilding, selectedStockFilter]);

  // Sort items: just-integrated item first (if active), then items from approved orders in order of date, followed by integrated/catalog items
  const sortedAndFilteredItems = useMemo(() => {
    return [...filteredItems].sort((a, b) => {
      if (lastIntegratedItemId) {
        if (a.id === lastIntegratedItemId && b.id !== lastIntegratedItemId) return -1;
        if (b.id === lastIntegratedItemId && a.id !== lastIntegratedItemId) return 1;
      }

      // If both have orderDate, sort in chronological order
      if (a.orderDate && b.orderDate) {
        const cmp = a.orderDate.localeCompare(b.orderDate);
        if (cmp !== 0) return cmp;
        return (a.orderNumber || a.code).localeCompare(b.orderNumber || b.code);
      }
      if (a.orderDate) return -1;
      if (b.orderDate) return 1;

      // Check for ORD-XX/YY pattern
      const matchA = (a.orderNumber || a.code).match(/ORD[- ]?0*(\d+)/i);
      const matchB = (b.orderNumber || b.code).match(/ORD[- ]?0*(\d+)/i);
      if (matchA && matchB) {
        return parseInt(matchA[1], 10) - parseInt(matchB[1], 10);
      }
      if (matchA) return -1;
      if (matchB) return 1;

      return a.name.localeCompare(b.name);
    });
  }, [filteredItems, lastIntegratedItemId]);

  // Storico Scarichi Effettuati (solo movimenti di tipo 'scarico', ordinati cronologicamente dal più recente)
  const dischargeMovements = useMemo(() => {
    return movements
      .filter(m => m.type === 'scarico')
      .sort((a, b) => {
        const keyA = `${a.deliveryDate || (a.date ? a.date.slice(0, 10) : '')} ${a.date || ''}`;
        const keyB = `${b.deliveryDate || (b.date ? b.date.slice(0, 10) : '')} ${b.date || ''}`;
        return keyB.localeCompare(keyA);
      });
  }, [movements]);

  const filteredDischarges = useMemo(() => {
    const q = dischargeSearch.trim().toLowerCase();
    return dischargeMovements.filter(m => {
      const mWh = m.warehouse
        ? (m.warehouse === 'meda' ? 'cucina_meda' : m.warehouse)
        : classifyWarehouse(m.recipient || m.itemName, m.itemName);

      if (dischargeWarehouseFilter !== 'all' && mWh !== dischargeWarehouseFilter) {
        return false;
      }

      const effectiveDate = m.deliveryDate || (m.date ? m.date.slice(0, 10) : '');
      if (dischargeDateFrom && effectiveDate && effectiveDate < dischargeDateFrom) {
        return false;
      }
      if (dischargeDateTo && effectiveDate && effectiveDate > dischargeDateTo) {
        return false;
      }

      if (!q) return true;
      return (
        (m.recipientName || '').toLowerCase().includes(q) ||
        (m.recipient || '').toLowerCase().includes(q) ||
        (m.itemName || '').toLowerCase().includes(q) ||
        (m.itemCode || '').toLowerCase().includes(q) ||
        (m.reason || '').toLowerCase().includes(q) ||
        (m.operator || '').toLowerCase().includes(q)
      );
    });
  }, [dischargeMovements, dischargeSearch, dischargeWarehouseFilter, dischargeDateFrom, dischargeDateTo]);

  const totalDischargedQty = useMemo(
    () => filteredDischarges.reduce((sum, m) => sum + (m.quantity || 0), 0),
    [filteredDischarges]
  );

  // Gestione Flag per ogni scarico nello Storico Scarichi
  useEffect(() => {
    const existingIds = new Set(dischargeMovements.map(m => m.id));
    setFlaggedDischargeIds(prev => {
      const cleaned = prev.filter(id => existingIds.has(id));
      if (cleaned.length !== prev.length) {
        try {
          localStorage.setItem('magazzino_flagged_discharge_ids', JSON.stringify(cleaned));
        } catch {}
        return cleaned;
      }
      return prev;
    });
  }, [dischargeMovements]);

  const flaggedDischargeSet = useMemo(() => new Set(flaggedDischargeIds), [flaggedDischargeIds]);

  const flaggedDischargesList = useMemo(
    () => dischargeMovements.filter(m => flaggedDischargeSet.has(m.id)),
    [dischargeMovements, flaggedDischargeSet]
  );

  const areAllFilteredDischargesFlagged = useMemo(
    () => filteredDischarges.length > 0 && filteredDischarges.every(m => flaggedDischargeSet.has(m.id)),
    [filteredDischarges, flaggedDischargeSet]
  );

  const persistFlaggedIds = (nextIds: string[]) => {
    try {
      localStorage.setItem('magazzino_flagged_discharge_ids', JSON.stringify(nextIds));
    } catch {}
  };

  const toggleDischargeFlag = (id: string) => {
    setFlaggedDischargeIds(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      persistFlaggedIds(next);
      return next;
    });
  };

  const toggleAllFilteredDischarges = () => {
    if (filteredDischarges.length === 0) return;
    setFlaggedDischargeIds(prev => {
      const filteredIds = filteredDischarges.map(m => m.id);
      const allSelected = filteredIds.every(id => prev.includes(id));
      let next: string[];
      if (allSelected) {
        const toRemove = new Set(filteredIds);
        next = prev.filter(id => !toRemove.has(id));
      } else {
        next = Array.from(new Set([...prev, ...filteredIds]));
      }
      persistFlaggedIds(next);
      return next;
    });
  };

  const clearAllDischargeFlags = () => {
    setFlaggedDischargeIds([]);
    persistFlaggedIds([]);
  };

  const activeDischargeFiltersSummary = useMemo(() => {
    const parts: string[] = [];
    if (dischargeWarehouseFilter !== 'all') {
      parts.push(`Magazzino: ${WAREHOUSES[dischargeWarehouseFilter]?.name || dischargeWarehouseFilter}`);
    }
    if (dischargeDateFrom) {
      parts.push(`Dal ${new Date(`${dischargeDateFrom}T00:00:00`).toLocaleDateString('it-IT')}`);
    }
    if (dischargeDateTo) {
      parts.push(`Al ${new Date(`${dischargeDateTo}T00:00:00`).toLocaleDateString('it-IT')}`);
    }
    if (dischargeSearch.trim()) {
      parts.push(`Ricerca: "${dischargeSearch.trim()}"`);
    }
    return parts.join(' • ');
  }, [dischargeWarehouseFilter, dischargeDateFrom, dischargeDateTo, dischargeSearch]);

  const handleExportDischargesCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const sourceDischarges = flaggedDischargesList.length > 0 ? flaggedDischargesList : filteredDischarges;
    const headers = [
      'Flaggato',
      'Data Consegna',
      'Data/Ora Registrazione',
      'Nome e Cognome Dipendente',
      'Destinatario Completo / Sede',
      'Codice Articolo',
      'Bene Scaricato',
      'Quantita',
      'Unita',
      'Magazzino',
      'Motivazione',
      'Magazziniere Operatore'
    ];
    const rows = sourceDischarges.map(m => {
      const dDate = m.deliveryDate || (m.date ? m.date.slice(0, 10) : '');
      const formattedDate = dDate
        ? new Date(`${dDate}T00:00:00`).toLocaleDateString('it-IT')
        : '';
      const whId = m.warehouse
        ? (m.warehouse === 'meda' ? 'cucina_meda' : m.warehouse)
        : classifyWarehouse(m.recipient || m.itemName, m.itemName);
      const whName = WAREHOUSES[whId]?.name || 'Magazzino';
      const empName = m.recipientName || m.recipient;
      const itemRef = items.find(i => i.id === m.itemId);
      const unitLabel = m.unit || itemRef?.unit || 'pz';
      return [
        flaggedDischargeSet.has(m.id) ? 'Sì' : 'No',
        formattedDate,
        m.date || '',
        empName,
        m.recipient || '',
        m.itemCode || '',
        m.itemName || '',
        m.quantity,
        unitLabel,
        whName,
        m.reason || '',
        m.operator || ''
      ].map(esc).join(';');
    });
    const csvContent = '\uFEFF' + [headers.map(esc).join(';'), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Storico_Scarichi_Magazzino_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Key KPI stats
  const totalItemsCount = items.length;
  const criticalItemsCount = items.filter(i => i.quantity <= i.minThreshold).length;
  const totalInventoryValue = items.reduce((sum, item) => sum + (item.quantity * item.unitCostEstimate), 0);
  const totalPieces = items.reduce((sum, item) => sum + item.quantity, 0);

  const allBuildings = Array.from(new Set([...SCHOOL_BUILDINGS, ...items.map(i => i.building)]));
  const buildingsList = useMemo(() => {
    if (selectedWarehouse === 'all') return allBuildings;
    return allBuildings.filter(b => classifyWarehouse(b) === selectedWarehouse);
  }, [allBuildings, selectedWarehouse]);

  const currentStats = useMemo(() => {
    switch (selectedWarehouse) {
      case 'cittadella':
        return {
          label: 'Ref. Cittadella',
          count: cittadellaItems.length,
          pieces: cittadellaPieces,
          critical: cittadellaCriticalCount,
          value: cittadellaValue
        };
      case 'chimica':
        return {
          label: 'Ref. Chimica',
          count: chimicaItems.length,
          pieces: chimicaPieces,
          critical: chimicaCriticalCount,
          value: chimicaValue
        };
      case 'estetiste':
        return {
          label: 'Ref. Estetiste',
          count: estetisteItems.length,
          pieces: estetistePieces,
          critical: estetisteCriticalCount,
          value: estetisteValue
        };
      case 'serra':
        return {
          label: 'Ref. Serra',
          count: serraItems.length,
          pieces: serraPieces,
          critical: serraCriticalCount,
          value: serraValue
        };
      case 'informatica':
        return {
          label: 'Ref. Informatica',
          count: informaticaItems.length,
          pieces: informaticaPieces,
          critical: informaticaCriticalCount,
          value: informaticaValue
        };
      case 'cantina':
        return {
          label: 'Ref. Cantina',
          count: cantinaItems.length,
          pieces: cantinaPieces,
          critical: cantinaCriticalCount,
          value: cantinaValue
        };
      case 'azienda_agraria':
        return {
          label: 'Ref. Azienda agraria',
          count: aziendaAgrariaItems.length,
          pieces: aziendaAgrariaPieces,
          critical: aziendaAgrariaCriticalCount,
          value: aziendaAgrariaValue
        };
      case 'palestra_cittadella':
        return {
          label: 'Ref. Palestra Cittadella',
          count: palestraCittadellaItems.length,
          pieces: palestraCittadellaPieces,
          critical: palestraCittadellaCriticalCount,
          value: palestraCittadellaValue
        };
      case 'palestra_meda':
        return {
          label: 'Ref. Palestra Meda',
          count: palestraMedaItems.length,
          pieces: palestraMedaPieces,
          critical: palestraMedaCriticalCount,
          value: palestraMedaValue
        };
      case 'cucina_meda':
        return {
          label: 'Ref. Cucina',
          count: cucinaMedaItems.length,
          pieces: cucinaMedaPieces,
          critical: cucinaMedaCriticalCount,
          value: cucinaMedaValue
        };
      case 'detersivi_meda':
        return {
          label: 'Ref. Detersivi',
          count: detersiviMedaItems.length,
          pieces: detersiviMedaPieces,
          critical: detersiviMedaCriticalCount,
          value: detersiviMedaValue
        };
      default:
        return {
          label: 'Referenze',
          count: totalItemsCount,
          pieces: totalPieces,
          critical: criticalItemsCount,
          value: totalInventoryValue
        };
    }
  }, [
    selectedWarehouse, totalItemsCount, totalPieces, criticalItemsCount, totalInventoryValue,
    cittadellaItems.length, cittadellaPieces, cittadellaCriticalCount, cittadellaValue,
    chimicaItems.length, chimicaPieces, chimicaCriticalCount, chimicaValue,
    estetisteItems.length, estetistePieces, estetisteCriticalCount, estetisteValue,
    serraItems.length, serraPieces, serraCriticalCount, serraValue,
    informaticaItems.length, informaticaPieces, informaticaCriticalCount, informaticaValue,
    cantinaItems.length, cantinaPieces, cantinaCriticalCount, cantinaValue,
    aziendaAgrariaItems.length, aziendaAgrariaPieces, aziendaAgrariaCriticalCount, aziendaAgrariaValue,
    palestraCittadellaItems.length, palestraCittadellaPieces, palestraCittadellaCriticalCount, palestraCittadellaValue,
    palestraMedaItems.length, palestraMedaPieces, palestraMedaCriticalCount, palestraMedaValue,
    cucinaMedaItems.length, cucinaMedaPieces, cucinaMedaCriticalCount, cucinaMedaValue,
    detersiviMedaItems.length, detersiviMedaPieces, detersiviMedaCriticalCount, detersiviMedaValue
  ]);

  return (
    <div className="space-y-6">
      
      {/* ========================================================================= */}
      {/* PANNELLO OPERATIVO: MAGAZZINIERE vs UFFICIO ACQUISTI & DSGA              */}
      {/* ========================================================================= */}
      {currentRole === 'referente' ? (
        /* PANNELLO MAGAZZINIERE: Funzioni Semplici (Invia richiesta - Integra prodotti - Controllo magazzino) */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="bg-gradient-to-r from-blue-50/75 via-white to-emerald-50/60 text-slate-900 px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center flex-wrap gap-2.5">
                <h2 className="text-xl font-black text-slate-900 tracking-tight">Pannello Magazziniere</h2>
                <span className="text-xs font-extrabold px-3 py-1 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Operatore Magazzino
                </span>
              </div>
              <p className="text-sm text-slate-600 font-medium mt-1">
                Azioni rapide intuitive: invia richieste acquisti (<span className="text-blue-700 font-bold">Blu</span>), carica nuove scorte (<span className="text-emerald-700 font-bold">Verde</span>), registra scarichi (<span className="text-rose-700 font-bold">Rosso</span>) o consulta lo storico.
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Notifica Merce in Spedizione / Arrivata da Fornitore — Ordini visualizzati distintamente */}
            {(incomingOrders.length > 0 || forceShowIncomingSection) && (
              <div id="ordini-in-arrivo-section" className="scroll-mt-32 bg-white border-2 border-emerald-500 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs animate-in fade-in">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center space-x-3">
                    <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                      <Truck className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm sm:text-base font-black text-emerald-800 uppercase tracking-wide">
                          Ordini in Arrivo da Caricare
                        </span>
                        <span className="px-2.5 py-0.5 rounded-lg text-xs font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200 tabular-nums">
                          {incomingOrders.length} {incomingOrders.length === 1 ? 'ordine' : 'ordini'}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 font-medium">
                        {incomingOrders.length > 0
                          ? 'Seleziona lo specifico ordine arrivato per compilare la scheda di controllo DDT e creare la giacenza'
                          : 'Nessun ordine in spedizione o in attesa di carico DDT al momento.'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {incomingOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="bg-slate-50 border border-slate-200 hover:border-emerald-500 rounded-xl p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center flex-wrap gap-2">
                          <span className="font-mono text-sm font-black px-2.5 py-0.5 rounded-lg bg-blue-700 text-white">
                            {ord.orderNumber}
                          </span>
                          <span className={`text-xs font-extrabold px-2.5 py-0.5 rounded-lg border ${
                            ord.status === 'in_spedizione'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : 'bg-blue-50 text-blue-800 border-blue-300'
                          }`}>
                            {ord.status === 'in_spedizione' ? 'In Spedizione' : 'Trasmesso a Fornitore'}
                          </span>
                          <span className="text-sm font-extrabold text-slate-950">
                            {ord.supplierName}
                          </span>
                          {ord.orderDate && (
                            <span className="text-xs text-slate-600 font-semibold">
                              • Del {new Date(ord.orderDate).toLocaleDateString('it-IT')}
                            </span>
                          )}
                        </div>
                        <div className="text-xs sm:text-sm text-slate-700 leading-snug">
                          <strong className="text-slate-900">Articoli ({ord.items.length}):</strong>{' '}
                          {ord.items.map(it => `${it.name} (${it.quantity} ${it.unit})`).join(' • ')}
                        </div>
                      </div>

                      <button
                        type="button"
                        id={`btn-magazziniere-arrivato-ddt-${ord.id}`}
                        onClick={() => onOpenDeliveryCheck && onOpenDeliveryCheck(ord)}
                        className="w-full md:w-auto px-4 py-2.5 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-extrabold flex items-center justify-center space-x-2 shadow-sm transition-colors cursor-pointer shrink-0"
                        title={`Compila scheda DDT per l'ordine ${ord.orderNumber} (${ord.supplierName})`}
                      >
                        <ClipboardCheck className="w-4 h-4 text-white" />
                        <span>Arrivato: Compila Scheda DDT e Crea Giacenza</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* FUNZIONI OPERATIVE MAGAZZINIERE: Blu Richieste - Verde Integra - Rosso Scarica - Slate Storico */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {/* 1. Invia richiesta (Blu) */}
              <button
                id="btn-magazziniere-invia-richiesta"
                onClick={() => {
                  if (onOpenBulkRequests) {
                    onOpenBulkRequests();
                  } else if (onOpenQuickIntegrate) {
                    onOpenQuickIntegrate('');
                  }
                }}
                className="p-4 sm:p-5 bg-white hover:bg-blue-50/60 border border-slate-200 hover:border-blue-400 rounded-2xl text-left transition-all group flex flex-col justify-between space-y-3 cursor-pointer shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-700 border border-blue-200 flex items-center justify-center">
                    <PackagePlus className="w-6 h-6" />
                  </div>
                  <ArrowRight className="w-5 h-5 text-blue-600 group-hover:translate-x-1 transition-transform" />
                </div>
                <div>
                  <h3 className="text-base font-black text-blue-800">Invia richiesta a Ufficio Acquisti</h3>
                  <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1 leading-snug">
                    {canImportPdf
                      ? 'Compila la scheda o carica un PDF ordini in ordine cronologico'
                      : 'Richiedi rifornimenti o nuovo materiale per i plessi'}
                  </p>
                  {canImportPdf && onOpenBulkPdfRequests && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenBulkPdfRequests();
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          onOpenBulkPdfRequests();
                        }
                      }}
                      className="mt-2.5 inline-flex items-center px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold transition-colors shadow-2xs"
                    >
                      Carica da PDF Ordini →
                    </span>
                  )}
                </div>
              </button>

              {/* 2. Integra Magazzino / Prodotti (Verde = Carico Positivo) */}
              <button
                id="btn-magazziniere-integra-prodotti"
                onClick={onOpenNewItemModal}
                className="p-4 sm:p-5 bg-white hover:bg-emerald-50/60 border border-slate-200 hover:border-emerald-400 rounded-2xl text-left transition-all group flex flex-col justify-between space-y-3 cursor-pointer shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center justify-center">
                    <Plus className="w-6 h-6" />
                  </div>
                  <ArrowRight className="w-5 h-5 text-emerald-600 group-hover:translate-x-1 transition-transform" />
                </div>
                <div>
                  <h3 className="text-base font-black text-emerald-800">Integra Magazzino</h3>
                  <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1 leading-snug">
                    Salva nuovi beni direttamente nelle scorte permanenti
                  </p>
                </div>
              </button>

              {/* 3. Scarica & Consegna a Dipendente (Rosso = Uscita Merce) */}
              <button
                id="btn-magazziniere-scarica-beni"
                onClick={onOpenDischargeModal}
                className="p-4 sm:p-5 bg-white hover:bg-rose-50/60 border border-slate-200 hover:border-rose-400 rounded-2xl text-left transition-all group flex flex-col justify-between space-y-3 cursor-pointer shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-rose-100 text-rose-700 border border-rose-200 flex items-center justify-center">
                    <PackageMinus className="w-6 h-6" />
                  </div>
                  <ArrowRight className="w-5 h-5 text-rose-600 group-hover:translate-x-1 transition-transform" />
                </div>
                <div>
                  <h3 className="text-base font-black text-rose-800">Scarica e Consegna Beni</h3>
                  <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1 leading-snug">
                    Registra consegna a dipendente, data e motivazione
                  </p>
                </div>
              </button>

              {/* 4. Storico Scarichi (Slate / Blu = Archivio Cronologico) */}
              <button
                id="btn-magazziniere-storico-scarichi"
                onClick={() => {
                  const el = document.getElementById('storico-scarichi-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="p-4 sm:p-5 bg-white hover:bg-slate-50 border border-slate-200 hover:border-blue-400 rounded-2xl text-left transition-all group flex flex-col justify-between space-y-3 cursor-pointer shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center">
                    <History className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 border border-rose-200 tabular-nums">
                    {dischargeMovements.length} scarichi
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Storico Scarichi</h3>
                  <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1 leading-snug">
                    Registro consegne ai dipendenti con date e motivazioni
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* PANNELLO UFFICIO ACQUISTI & DSGA: Flusso lineare notifiche -> quantifica -> visto DSGA -> ordine CIG & spedizione */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="bg-gradient-to-r from-blue-50/75 via-white to-emerald-50/60 text-slate-900 px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center flex-wrap gap-2.5">
                <h2 className="text-xl font-black text-slate-900 tracking-tight">Pannello Ufficio Acquisti &amp; DSGA</h2>
                <span className="text-xs font-extrabold px-3 py-1 rounded-lg bg-blue-100 text-blue-800 border border-blue-200">
                  {currentRole === 'ufficio_acquisti' ? 'Assistente Amministrativo' : currentRole === 'ds' ? 'DS' : 'DSGA'}
                </span>
              </div>
              <p className="text-sm text-slate-600 font-medium mt-1">
                Flusso operativo: <strong className="text-blue-700">1. Valorizza richieste</strong> → <strong className="text-rose-700">2. Visto DSGA</strong> → <strong className="text-emerald-700">3. Ordini CIG, Stampe &amp; Arrivo DDT</strong>
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Fase 1: Richieste Magazziniere & Quantificazione (BLU) */}
              <div className="p-4 sm:p-5 rounded-2xl border-2 border-slate-200 bg-white space-y-3 flex flex-col justify-between shadow-2xs">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-blue-800 uppercase tracking-tight">
                      1. Richieste Magazziniere
                    </span>
                    {warehouseRequestsCount > 0 && (
                      <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-blue-600 text-white tabular-nums">
                        {warehouseRequestsCount} in arrivo
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 font-medium leading-snug">
                    Verifica le richieste inviate dal magazziniere e quantifica i costi (prezzo + IVA).
                  </p>
                </div>
                <button
                  id="btn-admin-richieste-magazziniere"
                  onClick={onOpenCheckRequests}
                  className="w-full px-4 py-2.5 min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-extrabold flex items-center justify-between transition-all shadow-sm cursor-pointer"
                >
                  <span className="flex items-center space-x-2">
                    <ClipboardList className="w-4 h-4" />
                    <span>Richieste del Magazziniere</span>
                  </span>
                  <span className="text-xs bg-blue-800 text-white px-2.5 py-0.5 rounded-md font-bold">Quantifica →</span>
                </button>
              </div>

              {/* Fase 2: Visto Contabile DSGA (ROSSO / BLU) */}
              <div className="p-4 sm:p-5 rounded-2xl border-2 border-slate-200 bg-white space-y-3 flex flex-col justify-between shadow-2xs">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-rose-800 uppercase tracking-tight">
                      2. Visto &amp; Copertura DSGA
                    </span>
                    {pendingDSGACount > 0 && (
                      <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-rose-600 text-white tabular-nums">
                        {pendingDSGACount} da autorizzare
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 font-medium leading-snug">
                    Autorizzazione spesa con visto contabile sul capitolo di bilancio e determina MePA.
                  </p>
                </div>
                <div className="space-y-2">
                  <button
                    id="btn-admin-autorizza-ordine"
                    onClick={onOpenAuthorizeOrder}
                    className="w-full px-4 py-2.5 min-h-[42px] bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-extrabold flex items-center justify-between transition-all shadow-sm cursor-pointer"
                  >
                    <span className="flex items-center space-x-2">
                      <ShieldCheck className="w-4 h-4 text-white" />
                      <span>Autorizza Spesa DSGA</span>
                    </span>
                    <span className="text-xs font-bold bg-rose-800 text-white px-2.5 py-0.5 rounded-md tabular-nums">
                      {pendingDSGACount > 0 ? `${pendingDSGACount} da vistare` : 'Visto →'}
                    </span>
                  </button>
                  <button
                    id="btn-admin-crea-determina"
                    onClick={onOpenDetermina}
                    className="w-full px-4 py-2.5 min-h-[42px] bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-xl text-sm font-extrabold flex items-center justify-between transition-all shadow-2xs cursor-pointer"
                  >
                    <span className="flex items-center space-x-2">
                      <Scale className="w-4 h-4 text-blue-600" />
                      <span>Determina a Contrarre</span>
                    </span>
                    <span className="text-xs text-slate-500 font-semibold">D.Lgs. 36/2023</span>
                  </button>
                </div>
              </div>

              {/* Fase 3: Ordini CIG, Stampe & In Spedizione (VERDE) */}
              <div className="p-4 sm:p-5 rounded-2xl border-2 border-slate-200 bg-white space-y-3 flex flex-col justify-between shadow-2xs">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-emerald-800 uppercase tracking-tight">
                      3. Ordini CIG &amp; Stampe
                    </span>
                    <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white">
                      Uff. Acquisti
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 font-medium leading-snug">
                    Inserimento CIG e fornitore, funzioni di stampa ufficiale e controllo merci arrivate.
                  </p>
                </div>
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      id="btn-admin-stampa-ordine"
                      onClick={onOpenPrintOrder}
                      className="px-3 py-2.5 min-h-[42px] bg-white hover:bg-blue-50 text-blue-800 border border-slate-300 hover:border-blue-500 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                    >
                      <Printer className="w-4 h-4 text-blue-700 shrink-0" />
                      <span>Stampa Ordine</span>
                    </button>
                    <button
                      id="btn-admin-stampa-magazzino"
                      onClick={onOpenPrintInventory}
                      className="px-3 py-2.5 min-h-[42px] bg-white hover:bg-emerald-50 text-emerald-800 border border-slate-300 hover:border-emerald-500 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>Stampa Scorte</span>
                    </button>
                  </div>
                  {(currentRole === 'ufficio_acquisti' || currentRole === 'editor') && (
                    <button
                      type="button"
                      id="btn-admin-prodotti-arrivati"
                      onClick={() => {
                        if (incomingOrders.length === 1 && onOpenDeliveryCheck) {
                          setNoIncomingOrderNotice(false);
                          onOpenDeliveryCheck(incomingOrders[0]);
                        } else if (incomingOrders.length > 1) {
                          setNoIncomingOrderNotice(false);
                          const el = document.getElementById('admin-incoming-orders-list');
                          if (el) {
                            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          } else if (activeIncomingOrder && onOpenDeliveryCheck) {
                            onOpenDeliveryCheck(activeIncomingOrder);
                          }
                        } else {
                          setNoIncomingOrderNotice(true);
                        }
                      }}
                      className="w-full px-4 py-2.5 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-extrabold flex items-center justify-between transition-all shadow-sm cursor-pointer"
                      title="Apri la scheda di controllo DDT per i prodotti arrivati e crea la giacenza a magazzino"
                    >
                      <span className="flex items-center space-x-2">
                        <ClipboardCheck className="w-4 h-4 text-white" />
                        <span>Prodotti Arrivati • DDT</span>
                      </span>
                      <span className="text-xs bg-emerald-800 text-white px-2.5 py-0.5 rounded-md font-bold tabular-nums">
                        {incomingOrders.length > 0 ? `${incomingOrders.length} in arrivo` : 'Scheda DDT'}
                      </span>
                    </button>
                  )}
                  {noIncomingOrderNotice && incomingOrders.length === 0 && (
                    <div className="p-2.5 bg-rose-50 border border-rose-300 rounded-xl text-xs text-rose-900 font-semibold">
                      Nessun ordine in attesa di consegna al momento. Emetti un ordine in <strong>Gestione Ordini CIG</strong> per compilare la scheda di controllo DDT.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Notifica / Azione Rapida Prodotti Arrivati -> Compila Scheda Controllo DDT */}
            {(incomingOrders.length > 0 || forceShowIncomingSection) && (
              <div id="ordini-in-arrivo-section" className="scroll-mt-32">
                <div id="admin-incoming-orders-list" className="bg-white border-2 border-emerald-500 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs animate-in fade-in">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center space-x-3">
                    <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                      <Truck className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2 flex-wrap">
                        <span className="text-sm sm:text-base font-black text-emerald-800 uppercase tracking-wide">
                          Ordini in Arrivo da Caricare • Controllo Bolla DDT
                        </span>
                        <span className="px-2.5 py-0.5 rounded-lg text-xs font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200 tabular-nums">
                          {incomingOrders.length} {incomingOrders.length === 1 ? 'ordine in arrivo' : 'ordini in arrivo'}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 font-medium">
                        {incomingOrders.length > 0
                          ? 'Ordini visualizzati distintamente: clicca sull\'ordine arrivato per compilare la scheda di controllo DDT e creare la giacenza'
                          : 'Nessun ordine in spedizione o attesa consegna da caricare al momento.'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {incomingOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="bg-slate-50 border border-slate-200 hover:border-emerald-500 rounded-xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 transition-colors"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center flex-wrap gap-2">
                          <span className="font-mono text-sm font-black px-2.5 py-0.5 rounded-lg bg-blue-700 text-white">
                            {ord.orderNumber}
                          </span>
                          <span className={`text-xs font-extrabold px-2.5 py-0.5 rounded-lg border ${
                            ord.status === 'in_spedizione'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : 'bg-blue-50 text-blue-800 border-blue-300'
                          }`}>
                            {ord.status === 'in_spedizione' ? 'In Spedizione' : 'Trasmesso a Fornitore'}
                          </span>
                          <span className="text-sm font-extrabold text-slate-950">
                            {ord.supplierName}
                          </span>
                          <span className="text-xs font-mono text-slate-700 font-semibold">
                            • CIG: <strong>{ord.cigCode}</strong>
                          </span>
                          {ord.orderDate && (
                            <span className="text-xs text-slate-600 font-semibold">
                              • Del {new Date(ord.orderDate).toLocaleDateString('it-IT')}
                            </span>
                          )}
                        </div>
                        <div className="text-xs sm:text-sm text-slate-700 leading-snug">
                          <strong className="text-slate-900">Articoli ({ord.items.length}):</strong>{' '}
                          {ord.items.map(it => `${it.name} (${it.quantity} ${it.unit})`).join(' • ')}
                        </div>
                      </div>

                      <button
                        type="button"
                        id={`btn-admin-arrivato-ddt-${ord.id}`}
                        onClick={() => onOpenDeliveryCheck && onOpenDeliveryCheck(ord)}
                        className="w-full lg:w-auto px-4 py-2.5 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-extrabold flex items-center justify-center space-x-2 shadow-sm transition-colors cursor-pointer shrink-0"
                        title={`Riempi la scheda di controllo DDT per l'ordine ${ord.orderNumber} (${ord.supplierName})`}
                      >
                        <ClipboardCheck className="w-4 h-4 text-white" />
                        <span>Prodotti Arrivati: Compila Scheda DDT</span>
                      </button>
                    </div>
                  ))}
                </div>
                </div>
              </div>
            )}

            {/* ANTEPRIMA IMMEDIATA DELLE RICHIESTE DEL MAGAZZINIERE (Visibile per Ufficio Acquisti & DSGA) */}
            {(currentRole === 'ufficio_acquisti' || currentRole === 'editor') && requests.length > 0 && (
              <div className="mt-4 pt-4 border-t border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="flex items-center space-x-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-2xs shrink-0">
                      <ClipboardList className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-blue-800 uppercase tracking-tight">
                        Richieste del Magazziniere da Lavorare ({requests.filter(r => r.status === 'in_attesa_amministrativo').length} Nuove da Quantificare)
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-700 font-medium">
                        Inoltrate dal personale di magazzino per fornitura plessi. Clicca per quantificare Costo + IVA o apri la gestione completa:
                      </p>
                    </div>
                  </div>
                  {onOpenCheckRequests && (
                    <button
                      onClick={onOpenCheckRequests}
                      className="px-4 py-2.5 min-h-[42px] bg-blue-600 hover:bg-blue-700 text-white text-sm font-extrabold rounded-xl shadow-xs flex items-center space-x-1.5 transition-colors cursor-pointer self-start sm:self-auto shrink-0"
                    >
                      <span>Apri Gestione Richieste Magazzino</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {requests
                    .filter(r => r.status === 'in_attesa_amministrativo' || r.status === 'in_attesa_dsga')
                    .slice(0, 4)
                    .map(req => {
                      const isNew = req.status === 'in_attesa_amministrativo';
                      return (
                        <div
                          key={req.id}
                          className="p-3.5 bg-white rounded-xl border border-slate-200 hover:border-blue-500 transition-all shadow-2xs flex items-start justify-between gap-3 text-sm"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center flex-wrap gap-2">
                              <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-md bg-blue-700 text-white">
                                {req.requestCode}
                              </span>
                              <span className="font-extrabold text-slate-950 truncate">{req.itemName}</span>
                              <span className="text-blue-800 font-extrabold shrink-0 tabular-nums">({req.requestedQty} {req.unit})</span>
                            </div>
                            <div className="text-xs text-slate-700">
                              Richiesto da: <strong className="text-slate-900">{req.requestedBy}</strong> • {req.targetBuilding}
                            </div>
                            <div className="text-xs text-slate-600 italic line-clamp-1">
                              &ldquo;{req.reason}&rdquo;
                            </div>
                          </div>

                          {onOpenCheckRequests && (
                            <button
                              onClick={onOpenCheckRequests}
                              className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs sm:text-sm font-extrabold shrink-0 transition-all cursor-pointer shadow-2xs flex items-center space-x-1.5 ${
                                isNew
                                  ? 'bg-blue-500 hover:bg-blue-600 text-white'
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300'
                              }`}
                            >
                              <span>{isNew ? 'Quantifica' : 'Dettagli'}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SEZIONE PRINCIPALE: CHE C'È IN MAGAZZINO?                                */}
      {/* ========================================================================= */}
      <div id="inventory-list-section" className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Soft Clean Light Banner (Testo Scuro + Azioni Tenui Bianco / Blu / Verde / Rosso) */}
        <div className="bg-gradient-to-r from-blue-50/70 via-white to-emerald-50/60 text-slate-900 px-5 sm:px-6 py-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center flex-wrap gap-3">
              <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-700 border border-blue-200 flex items-center justify-center shrink-0">
                <Boxes className="w-6 h-6" />
              </div>
              <h1 className="text-2xl sm:text-[26px] font-black text-slate-900 tracking-tight">
                CHE C&apos;È IN MAGAZZINO?
              </h1>
              <div className="flex flex-wrap items-center gap-2 ml-0 sm:ml-2">
                {currentRole !== 'ufficio_acquisti' && (
                  <button
                    type="button"
                    onClick={onOpenDischargeModal}
                    className="px-3.5 py-2 min-h-[40px] bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                  >
                    <PackageMinus className="w-4 h-4" />
                    <span>Scarica Prodotto</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('storico-scarichi-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-3.5 py-2 min-h-[40px] bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums"
                >
                  <History className="w-4 h-4 text-rose-600" />
                  <span>Storico Scarichi ({dischargeMovements.length})</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenHistoryModal}
                  className="px-3.5 py-2 min-h-[40px] bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums"
                >
                  <span>Registro Movimenti ({movements.length})</span>
                </button>
              </div>
            </div>
            <p className="text-sm text-slate-600 font-medium mt-1.5 max-w-2xl">
              {currentRole === 'referente'
                ? 'Prospetto in tempo reale delle scorte, ubicazioni e soglie minime di allerta per l\'I.S.I.S. Leopoldo II di Lorena.'
                : 'Prospetto in tempo reale delle scorte, ubicazioni, soglie minime di allerta e valorizzazione economica per l\'I.S.I.S. Leopoldo II di Lorena.'}
            </p>
          </div>

          {/* KPI Mini-Cards Tenui: Bianco, Blu, Rosso/Verde, Verde */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="px-4 py-2.5 bg-white rounded-xl border border-slate-200 text-center min-w-[115px] shadow-2xs">
              <span className="text-xs text-slate-600 font-extrabold uppercase tracking-wide block">
                {currentStats.label}
              </span>
              <strong className="text-slate-900 text-lg font-black tabular-nums">
                {currentStats.count} articoli
              </strong>
            </div>

            <div className="px-4 py-2.5 bg-blue-50/70 rounded-xl border border-blue-200 text-center min-w-[115px]">
              <span className="text-xs text-blue-700 font-extrabold uppercase tracking-wide block">Pezzi Giacenza</span>
              <strong className="text-blue-800 text-lg font-black tabular-nums">
                {currentStats.pieces} pz
              </strong>
            </div>

            <div className={`px-4 py-2.5 rounded-xl border text-center min-w-[115px] ${
              currentStats.critical > 0 
                ? 'bg-rose-50/80 border-rose-200 text-rose-800' 
                : 'bg-emerald-50/80 border-emerald-200 text-emerald-800'
            }`}>
              <span className="text-xs font-extrabold uppercase tracking-wide block">Sotto Scorta</span>
              <strong className={`text-lg font-black tabular-nums ${currentStats.critical > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                {currentStats.critical} allerte
              </strong>
            </div>

            {currentRole !== 'referente' && (
              <div className="px-4 py-2.5 bg-emerald-50/70 border border-emerald-200 rounded-xl text-center min-w-[130px]">
                <span className="text-xs text-emerald-700 font-extrabold uppercase tracking-wide block">Valore Stimato</span>
                <strong className="text-lg font-mono font-black text-emerald-800 tabular-nums">
                  € {currentStats.value.toFixed(2)}
                </strong>
              </div>
            )}
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* ========================================================================= */}
          {/* SELETTORE SUDDIVISIONE MAGAZZINI D'ISTITUTO (11 MAGAZZINI SPECIFICI)      */}
          {/* ========================================================================= */}
          <div id="tutti-i-magazzini-section" className="scroll-mt-32 bg-slate-50 p-3.5 sm:p-4 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 px-1">
              <div className="flex items-center space-x-2">
                <Building className="w-5 h-5 text-blue-700" />
                <span className="text-sm font-black text-slate-900 uppercase tracking-wide">
                  Suddivisione Magazzini d&apos;Istituto (11 Magazzini)
                </span>
              </div>
              <span className="text-xs text-slate-600 font-semibold">
                Smistamento automatico per plesso e laboratori • <em>Stampe e cronologici complessivi</em>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5">
              {[
                {
                  id: 'all' as const,
                  domId: 'tab-warehouse-all',
                  icon: '🏫',
                  title: 'Tutti i Magazzini',
                  subtitle: `Complessivo (${totalItemsCount} ref)`,
                  count: totalItemsCount,
                  pieces: totalPieces,
                  value: totalInventoryValue,
                  critical: criticalItemsCount,
                },
                {
                  id: 'cittadella' as const,
                  domId: 'tab-warehouse-cittadella',
                  icon: '🏛️',
                  title: 'Magazzino Cittadella',
                  subtitle: 'Detersivi e Cancelleria',
                  count: cittadellaItems.length,
                  pieces: cittadellaPieces,
                  value: cittadellaValue,
                  critical: cittadellaCriticalCount,
                },
                {
                  id: 'chimica' as const,
                  domId: 'tab-warehouse-chimica',
                  icon: '🧪',
                  title: 'Magazzino Chimica sede',
                  subtitle: 'Chimica agraria • Reagenti • Vetreria',
                  count: chimicaItems.length,
                  pieces: chimicaPieces,
                  value: chimicaValue,
                  critical: chimicaCriticalCount,
                },
                {
                  id: 'estetiste' as const,
                  domId: 'tab-warehouse-estetiste',
                  icon: '💅',
                  title: 'Magazzino Estetiste',
                  subtitle: 'Estetica • Viso/Corpo • Benessere',
                  count: estetisteItems.length,
                  pieces: estetistePieces,
                  value: estetisteValue,
                  critical: estetisteCriticalCount,
                },
                {
                  id: 'serra' as const,
                  domId: 'tab-warehouse-serra',
                  icon: '🌱',
                  title: 'Magazzino Serra',
                  subtitle: 'Serra • Florovivaismo • Substrati',
                  count: serraItems.length,
                  pieces: serraPieces,
                  value: serraValue,
                  critical: serraCriticalCount,
                },
                {
                  id: 'informatica' as const,
                  domId: 'tab-warehouse-informatica',
                  icon: '💻',
                  title: 'Magazzino Informatica',
                  subtitle: 'Server • Reti • Toner & Hardware',
                  count: informaticaItems.length,
                  pieces: informaticaPieces,
                  value: informaticaValue,
                  critical: informaticaCriticalCount,
                },
                {
                  id: 'cantina' as const,
                  domId: 'tab-warehouse-cantina',
                  icon: '🍷',
                  title: 'Magazzino Cantina',
                  subtitle: 'Enologia • Bottiglie • Mosti',
                  count: cantinaItems.length,
                  pieces: cantinaPieces,
                  value: cantinaValue,
                  critical: cantinaCriticalCount,
                },
                {
                  id: 'azienda_agraria' as const,
                  domId: 'tab-warehouse-azienda-agraria',
                  icon: '🚜',
                  title: 'Magazzino Azienda agraria',
                  subtitle: 'Mezzi • Concimi • Irrigazione',
                  count: aziendaAgrariaItems.length,
                  pieces: aziendaAgrariaPieces,
                  value: aziendaAgrariaValue,
                  critical: aziendaAgrariaCriticalCount,
                },
                {
                  id: 'palestra_cittadella' as const,
                  domId: 'tab-warehouse-palestra-cittadella',
                  icon: '🏀',
                  title: 'Magazzino Palestra Cittadella',
                  subtitle: 'Attrezzi • Palloni • Fitness',
                  count: palestraCittadellaItems.length,
                  pieces: palestraCittadellaPieces,
                  value: palestraCittadellaValue,
                  critical: palestraCittadellaCriticalCount,
                },
                {
                  id: 'palestra_meda' as const,
                  domId: 'tab-warehouse-palestra-meda',
                  icon: '⚽',
                  title: 'Magazzino Palestra Meda',
                  subtitle: 'Volley • Calcetto • Ginnica',
                  count: palestraMedaItems.length,
                  pieces: palestraMedaPieces,
                  value: palestraMedaValue,
                  critical: palestraMedaCriticalCount,
                },
                {
                  id: 'cucina_meda' as const,
                  domId: 'tab-warehouse-cucina-meda',
                  icon: '🍳',
                  title: 'Magazzino Cucina Meda',
                  subtitle: 'Cucina • Sala • Alimenti',
                  count: cucinaMedaItems.length,
                  pieces: cucinaMedaPieces,
                  value: cucinaMedaValue,
                  critical: cucinaMedaCriticalCount,
                },
                {
                  id: 'detersivi_meda' as const,
                  domId: 'tab-warehouse-detersivi-meda',
                  icon: '🧼',
                  title: 'Magazzino detersivi Meda',
                  subtitle: 'Detersivi • Igiene • Pulizie',
                  count: detersiviMedaItems.length,
                  pieces: detersiviMedaPieces,
                  value: detersiviMedaValue,
                  critical: detersiviMedaCriticalCount,
                },
              ].map((wh) => {
                const isActive = selectedWarehouse === wh.id;
                return (
                  <button
                    key={wh.id}
                    type="button"
                    id={wh.domId}
                    onClick={() => {
                      setSelectedWarehouse(wh.id);
                      setSelectedBuilding('all');
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                      isActive
                        ? 'bg-blue-50/90 border-blue-400 text-slate-900 shadow-xs ring-1 ring-blue-300'
                        : 'bg-white hover:border-blue-300 border-slate-200 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 ${
                        isActive ? 'bg-blue-100 text-blue-700 border border-blue-200' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {wh.icon}
                      </div>
                      <div className="truncate">
                        <div className="flex items-center space-x-1.5">
                          <span className={`font-extrabold text-sm truncate ${isActive ? 'text-blue-900' : 'text-slate-900'}`}>
                            {wh.title}
                          </span>
                        </div>
                        <div className={`text-xs truncate font-medium ${isActive ? 'text-blue-700' : 'text-slate-600'}`}>
                          {wh.subtitle}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0 ml-2">
                      {currentRole === 'referente' ? (
                        <>
                          <span className={`text-sm font-black block font-mono tabular-nums ${isActive ? 'text-blue-900' : 'text-blue-800'}`}>
                            {wh.count} ref
                          </span>
                          <span className={`text-xs font-bold tabular-nums ${
                            wh.critical > 0
                              ? 'text-rose-700'
                              : 'text-emerald-700'
                          }`}>
                            {wh.pieces} pz
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-sm font-black block font-mono tabular-nums text-emerald-700">
                            € {wh.value.toFixed(2)}
                          </span>
                          <span className={`text-xs font-bold tabular-nums ${
                            wh.critical > 0
                              ? 'text-rose-700'
                              : 'text-blue-700'
                          }`}>
                            {wh.count} ref
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Product Fast-Integrate Bar (Richiedi Prodotto Rapido per Magazziniere) */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center space-x-2.5 text-sm">
              <Sparkles className="w-5 h-5 text-blue-700 shrink-0" />
              <span className="font-extrabold text-blue-800">
                Serve un prodotto mancante o nuovo?
              </span>
              <span className="text-slate-700 font-medium hidden md:inline">
                Digitalo qui sotto per inoltrare la richiesta immediata:
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (onOpenQuickIntegrate) {
                  onOpenQuickIntegrate(quickProductInput);
                  setQuickProductInput('');
                }
              }}
              className="flex items-center space-x-2 w-full sm:w-auto"
            >
              <input
                type="text"
                value={quickProductInput}
                onChange={(e) => setQuickProductInput(e.target.value)}
                placeholder="Es. Risme A4, Toner stampante, Guanti monouso..."
                className="px-3.5 py-2.5 min-h-[42px] text-sm bg-white border border-slate-300 rounded-xl w-full sm:w-72 focus:outline-hidden focus:ring-2 focus:ring-blue-600 font-medium"
              />
              <button
                type="submit"
                className="px-4 py-2.5 min-h-[42px] bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm rounded-xl shadow-xs whitespace-nowrap transition-colors cursor-pointer"
              >
                + Richiedi
              </button>
            </form>
          </div>

        {/* Search, Filter & View Controls */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pt-1">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              id="input-inventory-search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cerca per codice, nome bene o scaffale..."
              className="w-full pl-11 pr-4 py-2.5 min-h-[42px] border border-slate-300 rounded-xl text-sm bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 font-medium placeholder:text-slate-400"
            />
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {/* Stock state filter */}
            <div className="inline-flex rounded-xl border border-slate-300 bg-slate-100 p-1 font-bold">
              <button
                onClick={() => setSelectedStockFilter('all')}
                className={`px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer text-xs sm:text-sm ${
                  selectedStockFilter === 'all' 
                    ? 'bg-white text-slate-950 shadow-xs font-extrabold' 
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                Tutti ({items.length})
              </button>
              <button
                onClick={() => setSelectedStockFilter('under_threshold')}
                className={`px-3.5 py-1.5 rounded-lg transition-colors flex items-center space-x-1 cursor-pointer text-xs sm:text-sm ${
                  selectedStockFilter === 'under_threshold' 
                    ? 'bg-rose-600 text-white shadow-xs font-extrabold' 
                    : 'text-rose-800 hover:bg-rose-100'
                }`}
              >
                <span>⚠️ Sotto Scorta ({criticalItemsCount})</span>
              </button>
            </div>

            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3.5 py-2.5 min-h-[42px] bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-800"
            >
              <option value="all">Tutte le Categorie</option>
              {Object.entries(CATEGORY_LABELS).map(([k, catObj]) => (
                <option key={k} value={k}>{catObj.label}</option>
              ))}
            </select>

            {/* Building filter */}
            <select
              value={selectedBuilding}
              onChange={(e) => setSelectedBuilding(e.target.value)}
              className="px-3.5 py-2.5 min-h-[42px] bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-800"
            >
              <option value="all">Tutti i Plessi / Sedi</option>
              {buildingsList.map(b => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>

            {/* Reset Stock Button */}
            {onOpenStockResetModal && currentRole !== 'referente' && (
              <button
                onClick={onOpenStockResetModal}
                className="px-3.5 py-2.5 min-h-[42px] border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 text-sm font-extrabold rounded-xl flex items-center space-x-1.5 transition-colors cursor-pointer"
                title="Azzera o svuota le giacenze per nuovo anno scolastico"
              >
                <RotateCcw className="w-4 h-4" />
                <span className="hidden sm:inline">Azzera Scorte</span>
              </button>
            )}
          </div>
        </div>

        {/* Table of "CHE C'È IN MAGAZZINO?" */}
        <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100/90 text-slate-700 border-b border-slate-200 text-xs font-extrabold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Codice</th>
                  <th className="py-3.5 px-4">Articolo / Prodotto</th>
                  <th className="py-3.5 px-4">Categoria</th>
                  <th className="py-3.5 px-4">Ubicazione &amp; Plesso</th>
                  <th className="py-3.5 px-4 text-center">Giacenza Attuale</th>
                  <th className="py-3.5 px-4 text-center">Stato</th>
                  {currentRole !== 'referente' && (
                    <>
                      <th className="py-3.5 px-4 text-right">Prezzo Unit.</th>
                      <th className="py-3.5 px-4 text-right">Valore Totale</th>
                    </>
                  )}
                  <th className="py-3.5 px-4 text-right">Azioni Magazzino</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {sortedAndFilteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={currentRole === 'referente' ? 7 : 9} className="py-12 text-center text-slate-500">
                      <Boxes className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                      <p className="font-bold text-slate-700">
                        {items.length === 0 ? 'Il magazzino è vuoto (0 articoli censiti)' : 'Nessun articolo trovato con i filtri selezionati'}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {items.length === 0 
                          ? 'Nessuna giacenza fittizia presente: i prodotti compariranno automaticamente dopo il controllo bolla DDT o inserimento reale.'
                          : 'Reimposta i filtri o la ricerca per visualizzare gli altri articoli.'}
                      </p>
                    </td>
                  </tr>
                ) : (
                  sortedAndFilteredItems.map((item) => {
                    const isUnder = item.quantity <= item.minThreshold;
                    const isZero = item.quantity === 0;
                    const itemTotalValue = item.quantity * item.unitCostEstimate;
                    const isProtectedIntegration = Boolean(
                      item.isWarehouseIntegration ||
                        (!item.orderId && item.id.startsWith('item-') && !/^item-(?:[1-9]|1[0-3])$/.test(item.id))
                    );
                    const isJustIntegrated = Boolean(lastIntegratedItemId && item.id === lastIntegratedItemId);

                    return (
                      <tr
                        key={item.id}
                        className={`transition-colors ${
                          isJustIntegrated
                            ? 'bg-emerald-50/90 ring-2 ring-inset ring-emerald-500'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        {/* Codice: Numero Ordine/Anno approvati in ordine di data */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex flex-col items-start">
                            <span className="font-mono font-extrabold text-xs sm:text-sm text-blue-800 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-md inline-flex items-center space-x-1">
                              <span>{item.orderNumber || item.code}</span>
                            </span>
                            {(item.orderDate || item.lastRestockedDate) && (
                              <span className="text-xs text-slate-600 mt-1 flex items-center gap-1 font-semibold">
                                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>{new Date(item.orderDate || item.lastRestockedDate).toLocaleDateString('it-IT')}</span>
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Nome Articolo */}
                        <td className="py-3.5 px-4 font-extrabold text-[15px] text-slate-950">
                          <div className="flex flex-wrap items-center gap-2">
                            <span>{item.name}</span>
                            {isProtectedIntegration && (
                              <span
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-300"
                                title="Bene salvato con Integra Magazzino: sempre presente nelle scorte e protetto da cancellazione"
                              >
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                                <span>{isJustIntegrated ? 'Appena Integrato' : 'Integrazione Magazzino'}</span>
                              </span>
                            )}
                          </div>
                          {item.notes && (
                            <span className="text-xs text-slate-600 font-medium whitespace-normal break-words block max-w-sm leading-snug mt-1">
                              {item.notes}
                            </span>
                          )}
                        </td>

                        {/* Categoria */}
                        <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                          <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                            CATEGORY_LABELS[item.category]?.bg || 'bg-slate-100'
                          } ${
                            CATEGORY_LABELS[item.category]?.color || 'text-slate-800'
                          } ${
                            CATEGORY_LABELS[item.category]?.border || 'border-slate-200'
                          }`}>
                            {CATEGORY_LABELS[item.category]?.label || item.category}
                          </span>
                        </td>

                        {/* Ubicazione & Magazzino */}
                        <td className="py-3.5 px-4 text-slate-700 text-xs sm:text-sm">
                          {(() => {
                            const whBadge = getWarehouseBadgeInfo(item.building || item.location, item.name, item.category, item.warehouse);
                            return (
                              <div className="space-y-1">
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-extrabold border ${whBadge.badgeClass}`}>
                                  <span>{whBadge.icon}</span>
                                  <span>{whBadge.name}</span>
                                </span>
                                <div className="font-bold text-slate-900 whitespace-normal break-words max-w-xs leading-snug">{item.location}</div>
                                <div className="text-xs text-slate-600 font-medium">{item.building}</div>
                              </div>
                            );
                          })()}
                        </td>

                        {/* Giacenza: Verde se disponibile, Rosso se esaurito o sotto soglia */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <div className="flex flex-col items-center">
                            <span className={`text-base font-black tabular-nums ${isZero || isUnder ? 'text-rose-700' : 'text-emerald-700'}`}>
                              {item.quantity} <span className="text-sm font-semibold text-slate-600">{item.unit}</span>
                            </span>
                            <span className="text-xs text-slate-500 font-medium tabular-nums">
                              Soglia: {item.minThreshold} {item.unit}
                            </span>
                          </div>
                        </td>

                        {/* Stato Badge */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          {isZero ? (
                            <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-rose-600 text-white inline-block">
                              Esaurito (0)
                            </span>
                          ) : isUnder ? (
                            <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-rose-50 text-rose-800 border border-rose-300 inline-flex items-center justify-center space-x-1">
                              <AlertTriangle className="w-3.5 h-3.5 text-rose-700" />
                              <span>Sotto Scorta</span>
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-300 inline-block">
                              ✓ Disponibile
                            </span>
                          )}
                        </td>

                        {currentRole !== 'referente' && (
                          <>
                            {/* Prezzo Unit. */}
                            <td className="py-3.5 px-4 text-right font-mono text-sm font-bold text-blue-800 whitespace-nowrap tabular-nums">
                              € {item.unitCostEstimate.toFixed(2)}
                            </td>

                            {/* Valore Totale */}
                            <td className="py-3.5 px-4 text-right font-mono text-sm font-black text-emerald-800 whitespace-nowrap tabular-nums">
                              € {itemTotalValue.toFixed(2)}
                            </td>
                          </>
                        )}

                        {/* Azioni riga */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end space-x-2">
                            {/* Scarica rapido (Rosso) */}
                            {currentRole !== 'ufficio_acquisti' && (
                              <button
                                onClick={() => onOpenMovementModal(item)}
                                className="px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-extrabold transition-colors cursor-pointer shadow-2xs"
                                title="Scarica / Consegna questo bene"
                              >
                                Scarica
                              </button>
                            )}

                            {/* Richiedi reintegro (Blu) */}
                            <button
                              onClick={() => onRequestReintegrationForItem(item)}
                              className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-extrabold transition-colors cursor-pointer shadow-2xs"
                              title="Richiedi reintegro per questo bene"
                            >
                              Richiedi
                            </button>

                            {/* Modifica Articolo */}
                            {onEditItem && (
                              <button
                                onClick={() => onEditItem(item)}
                                className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-xl text-xs font-extrabold transition-colors flex items-center space-x-1 cursor-pointer"
                                title="Modifica parametri articolo"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Modifica</span>
                              </button>
                            )}

                            {/* Protezione integrazione magazzino: non cancellabile */}
                            {isProtectedIntegration ? (
                              <span
                                className="p-2 text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl inline-flex items-center"
                                title="Integrazione magazzino protetta: non cancellabile dalle scorte"
                              >
                                <ShieldCheck className="w-4 h-4" />
                              </span>
                            ) : (
                              onDeleteItem && (
                                <button
                                  onClick={() => onDeleteItem(item.id)}
                                  className="p-2 text-rose-600 hover:text-white hover:bg-rose-600 rounded-xl transition-colors cursor-pointer"
                                  title="Elimina referenza"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SEZIONE DEDICATA: STORICO SCARICHI EFFETTUATI (CONSEGNE AI DIPENDENTI)    */}
      {/* ========================================================================= */}
      <div id="storico-scarichi-section" className="scroll-mt-32 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="bg-rose-50/50 text-slate-900 px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start space-x-3">
            <div className="w-11 h-11 rounded-xl bg-rose-100 text-rose-700 border border-rose-200 flex items-center justify-center shrink-0">
              <History className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center flex-wrap gap-2">
                <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                  STORICO SCARICHI EFFETTUATI
                </h2>
                <span className="px-2.5 py-0.5 rounded-lg text-xs font-extrabold bg-rose-100 text-rose-800 border border-rose-200 tabular-nums">
                  {filteredDischarges.length} {filteredDischarges.length === 1 ? 'consegna' : 'consegne'}
                </span>
                <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-white text-slate-700 border border-slate-200 tabular-nums">
                  {totalDischargedQty} unità scaricate
                </span>
              </div>
              <p className="text-sm text-slate-600 font-medium mt-0.5">
                Registro cronologico dei beni scaricati con nome e cognome del dipendente consegnatario, data di consegna e motivazione
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {currentRole !== 'ufficio_acquisti' && (
              <button
                type="button"
                onClick={onOpenDischargeModal}
                className="px-4 py-2.5 min-h-[42px] bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-sm font-extrabold flex items-center space-x-1.5 shadow-2xs transition-colors cursor-pointer"
              >
                <PackageMinus className="w-4 h-4" />
                <span>Nuovo Scarico</span>
              </button>
            )}
            <button
              type="button"
              id="btn-stampa-registro-scarichi"
              onClick={() => setPrintDischargeRegisterOpen(true)}
              disabled={filteredDischarges.length === 0 && flaggedDischargesList.length === 0}
              className={`px-4 py-2.5 min-h-[42px] rounded-xl text-sm font-extrabold flex items-center space-x-1.5 transition-colors ${
                filteredDischarges.length === 0 && flaggedDischargesList.length === 0
                  ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                  : 'bg-blue-500 hover:bg-blue-600 text-white shadow-2xs cursor-pointer'
              }`}
              title={
                flaggedDischargesList.length > 0
                  ? `Stampa Registro Consegne Materiali con i ${flaggedDischargesList.length} scarichi flaggati`
                  : 'Stampa il Registro Consegne Materiali'
              }
            >
              <Printer className="w-4 h-4" />
              <span>
                {flaggedDischargesList.length > 0
                  ? `Registro Consegne Materiali (${flaggedDischargesList.length})`
                  : 'Registro Consegne Materiali'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleExportDischargesCsv}
              disabled={filteredDischarges.length === 0 && flaggedDischargesList.length === 0}
              className={`px-3.5 py-2.5 min-h-[42px] rounded-xl text-sm font-extrabold flex items-center space-x-1.5 transition-colors ${
                filteredDischarges.length === 0 && flaggedDischargesList.length === 0
                  ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-2xs'
              }`}
              title="Scarica il registro degli scarichi in formato Excel/CSV"
            >
              <Download className="w-4 h-4" />
              <span>Esporta CSV</span>
            </button>
            <button
              type="button"
              onClick={onOpenHistoryModal}
              className="px-3.5 py-2.5 min-h-[42px] bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl text-sm font-bold flex items-center space-x-1.5 transition-colors cursor-pointer"
            >
              <History className="w-4 h-4 text-slate-600" />
              <span>Tutti i Movimenti</span>
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          {/* Filtri Storico Scarichi */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 text-sm">
            <div className="relative md:col-span-5">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={dischargeSearch}
                onChange={(e) => setDischargeSearch(e.target.value)}
                placeholder="Cerca per dipendente, articolo, codice o motivazione..."
                className="w-full pl-10 pr-3 py-2.5 min-h-[42px] border border-slate-300 rounded-xl text-sm bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-600 font-medium"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={dischargeWarehouseFilter}
                onChange={(e) => setDischargeWarehouseFilter(e.target.value as 'all' | WarehouseId)}
                className="w-full px-3 py-2.5 min-h-[42px] bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-800"
              >
                <option value="all">Tutti i Magazzini</option>
                {ORDERED_WAREHOUSE_IDS.map((whId) => {
                  const wh = WAREHOUSES[whId];
                  return (
                    <option key={wh.id} value={wh.id}>
                      {wh.icon} {wh.name}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="md:col-span-2">
              <input
                type="date"
                value={dischargeDateFrom}
                onChange={(e) => setDischargeDateFrom(e.target.value)}
                title="Data consegna da"
                className="w-full px-3 py-2.5 min-h-[42px] bg-white border border-slate-300 rounded-xl text-sm text-slate-800 font-medium"
              />
            </div>

            <div className="md:col-span-2 flex items-center gap-1.5">
              <input
                type="date"
                value={dischargeDateTo}
                onChange={(e) => setDischargeDateTo(e.target.value)}
                title="Data consegna a"
                className="w-full px-3 py-2.5 min-h-[42px] bg-white border border-slate-300 rounded-xl text-sm text-slate-800 font-medium"
              />
              {(dischargeSearch || dischargeWarehouseFilter !== 'all' || dischargeDateFrom || dischargeDateTo) && (
                <button
                  type="button"
                  onClick={() => {
                    setDischargeSearch('');
                    setDischargeWarehouseFilter('all');
                    setDischargeDateFrom('');
                    setDischargeDateTo('');
                  }}
                  className="px-3 py-2.5 min-h-[42px] bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-extrabold shrink-0 cursor-pointer"
                  title="Reimposta filtri"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Barra Gestione Flag Scarichi */}
          {dischargeMovements.length > 0 && (
            <div className={`px-4 py-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm ${
              flaggedDischargesList.length > 0
                ? 'bg-blue-50 border-blue-300 text-blue-950'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}>
              <div className="flex items-center gap-2">
                <CheckSquare className={`w-4 h-4 shrink-0 ${flaggedDischargesList.length > 0 ? 'text-blue-700' : 'text-slate-500'}`} />
                {flaggedDischargesList.length > 0 ? (
                  <span>
                    <strong className="text-blue-900">
                      {flaggedDischargesList.length} {flaggedDischargesList.length === 1 ? 'scarico flaggato' : 'scarichi flaggati'}
                    </strong>{' '}
                    per la stampa del registro ufficiale
                  </span>
                ) : (
                  <span>
                    Spunta il <strong>flag</strong> accanto a ogni scarico per includerlo nella stampa selettiva, oppure stampa tutti gli scarichi visibili.
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {filteredDischarges.length > 0 && !areAllFilteredDischargesFlagged && (
                  <button
                    type="button"
                    onClick={toggleAllFilteredDischarges}
                    className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-lg text-xs font-extrabold transition-colors cursor-pointer"
                  >
                    Flagga Tutti ({filteredDischarges.length})
                  </button>
                )}
                {flaggedDischargesList.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={clearAllDischargeFlags}
                      className="px-3 py-1.5 bg-white hover:bg-rose-50 text-rose-800 border border-rose-300 rounded-lg text-xs font-extrabold transition-colors cursor-pointer"
                    >
                      Rimuovi Flag
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrintDischargeRegisterOpen(true)}
                      className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-extrabold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Stampa Registro Consegne Materiali ({flaggedDischargesList.length})</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Tabella Storico Scarichi */}
          <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-100/90 text-slate-700 border-b border-slate-200 text-xs font-extrabold uppercase tracking-wider">
                  <tr>
                    <th className="py-3.5 px-3 text-center w-16 whitespace-nowrap">
                      <label
                        className="inline-flex items-center justify-center gap-1.5 cursor-pointer select-none"
                        title="Seleziona o deseleziona tutti gli scarichi visibili"
                      >
                        <input
                          type="checkbox"
                          checked={areAllFilteredDischargesFlagged}
                          onChange={toggleAllFilteredDischarges}
                          disabled={filteredDischarges.length === 0}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                        <span>Flag</span>
                      </label>
                    </th>
                    <th className="py-3.5 px-3.5 whitespace-nowrap">Data di Consegna</th>
                    <th className="py-3.5 px-3.5">Dipendente (Presa in Consegna)</th>
                    <th className="py-3.5 px-3.5">Bene Scaricato</th>
                    <th className="py-3.5 px-3.5 text-center whitespace-nowrap">Quantità</th>
                    <th className="py-3.5 px-3.5">Motivazione dello Scarico</th>
                    <th className="py-3.5 px-3.5">Magazziniere</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {filteredDischarges.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-500">
                        <History className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                        <p className="font-bold text-slate-700">
                          {dischargeMovements.length === 0
                            ? 'Nessuno scarico registrato finora.'
                            : 'Nessuno scarico corrisponde ai filtri selezionati.'}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Ogni scarico registrato dal magazziniere comparirà automaticamente qui con dipendente, data e motivazione.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredDischarges.map((m) => {
                      const whId = m.warehouse
                        ? (m.warehouse === 'meda' ? 'cucina_meda' : m.warehouse)
                        : classifyWarehouse(m.recipient || m.itemName, m.itemName);
                      const whBadge = WAREHOUSES[whId] || WAREHOUSES.cittadella;
                      const itemRef = items.find(i => i.id === m.itemId);
                      const unitLabel = m.unit || itemRef?.unit || 'pz';
                      const rawDelivery = m.deliveryDate || (m.date ? m.date.slice(0, 10) : '');
                      const parsedDelivery = rawDelivery
                        ? new Date(rawDelivery.length === 10 ? `${rawDelivery}T00:00:00` : rawDelivery)
                        : null;
                      const displayDeliveryDate =
                        parsedDelivery && !Number.isNaN(parsedDelivery.getTime())
                          ? parsedDelivery.toLocaleDateString('it-IT')
                          : (m.date || '—');
                      const employeeDisplay = m.recipientName || m.recipient || '—';
                      const extraLocation =
                        m.recipientName && m.recipient && m.recipient !== m.recipientName
                          ? m.recipient.replace(m.recipientName, '').replace(/^\s*\(|\)\s*$/g, '')
                          : '';
                      const isFlagged = flaggedDischargeSet.has(m.id);

                      return (
                        <tr
                          key={m.id}
                          className={`transition-colors ${
                            isFlagged
                              ? 'bg-blue-50/70 hover:bg-blue-100/50'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-3.5 px-3 text-center align-middle">
                            <label
                              htmlFor={`flag-discharge-${m.id}`}
                              className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-extrabold cursor-pointer select-none transition-colors ${
                                isFlagged
                                  ? 'bg-blue-600 text-white border-blue-700 shadow-2xs'
                                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                              }`}
                              title={isFlagged ? 'Rimuovi flag scarico' : 'Flagga scarico per stampa registro'}
                            >
                              <input
                                id={`flag-discharge-${m.id}`}
                                type="checkbox"
                                checked={isFlagged}
                                onChange={() => toggleDischargeFlag(m.id)}
                                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                              />
                              <span className="hidden sm:inline">{isFlagged ? 'Sì' : ''}</span>
                            </label>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-1.5 font-extrabold text-slate-950">
                              <Calendar className="w-4 h-4 text-rose-600 shrink-0" />
                              <span>{displayDeliveryDate}</span>
                            </div>
                            {m.date && m.date.length > 10 && (
                              <span className="text-xs text-slate-500 font-mono block pl-5.5">
                                ore {m.date.slice(11, 16)}
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2 font-extrabold text-slate-950">
                              <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                                <User className="w-4 h-4" />
                              </span>
                              <span>{employeeDisplay}</span>
                            </div>
                            {extraLocation && (
                              <span className="text-xs text-slate-600 font-medium block pl-9">
                                {extraLocation}
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-extrabold text-[15px] text-slate-950">{m.itemName}</div>
                            <div className="flex items-center flex-wrap gap-1.5 mt-1">
                              <span className="font-mono text-xs font-bold px-2 py-0.5 bg-slate-100 text-slate-800 rounded border border-slate-300">
                                {m.itemCode}
                              </span>
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-extrabold border ${whBadge.badgeClass}`}>
                                <span>{whBadge.icon}</span>
                                <span>{whBadge.name}</span>
                              </span>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <span className="inline-flex items-center px-3 py-1.5 rounded-xl bg-rose-600 text-white text-sm font-black tabular-nums">
                              <ArrowDownRight className="w-4 h-4 mr-1" />
                              {m.quantity} {unitLabel}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-slate-800 font-medium max-w-xs whitespace-normal break-words leading-snug">
                            {m.reason || '—'}
                          </td>

                          <td className="py-3.5 px-4 text-slate-800 font-bold whitespace-nowrap">
                            {m.operator}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Stampa Registro Scarichi */}
      <PrintDischargeRegisterModal
        isOpen={printDischargeRegisterOpen}
        onClose={() => setPrintDischargeRegisterOpen(false)}
        allDischarges={filteredDischarges}
        flaggedDischarges={flaggedDischargesList}
        items={items}
        letterheadConfig={letterheadConfig}
        onOpenLetterheadModal={onOpenLetterheadModal}
        schoolYear={schoolYear}
        activeFiltersSummary={activeDischargeFiltersSummary}
      />

    </div>
  );
};
