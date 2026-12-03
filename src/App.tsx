import React, { useState, useEffect, useRef } from 'react';
import { 
  UserRole, 
  UserProfile,
  InventoryItem, 
  StockMovement, 
  ReintegrationRequest, 
  PurchaseOrder, 
  EmailLogEntry, 
  AppNotification, 
  SchoolBudget,
  MovementType,
  OrderStatus,
  AuthenticatedUser,
  SchoolLetterheadConfig,
  Supplier,
  DashboardSectionTarget
} from './types';
import { 
  INITIAL_ITEMS, 
  INITIAL_MOVEMENTS, 
  INITIAL_REINTEGRATIONS, 
  INITIAL_ORDERS, 
  INITIAL_EMAILS, 
  INITIAL_NOTIFICATIONS, 
  SCHOOL_BUDGET_DATA,
  USER_PROFILES,
  INITIAL_USER_PROFILES,
  INITIAL_SUPPLIERS
} from './data/mockData';
import { classifyWarehouse, WAREHOUSES } from './utils/warehouseClassifier';

import { Navbar } from './components/Navbar';
import { InventoryTracker } from './components/InventoryTracker';
import { StockMovementModal } from './components/StockMovementModal';
import { NewItemModal } from './components/NewItemModal';
import { ReintegrationManager } from './components/ReintegrationManager';
import { DSGAApprovalCenter } from './components/DSGAApprovalCenter';
import { OrderManager } from './components/OrderManager';
import { SentOrdersArchive } from './components/SentOrdersArchive';
import { ExpenseReporting } from './components/ExpenseReporting';
import { EmailNotificationsCenter } from './components/EmailNotificationsCenter';
import { NotificationsModal } from './components/NotificationsModal';
import { MovementHistoryModal } from './components/MovementHistoryModal';
import { SchoolAuthGate, SCHOOL_OPERATORS_STORAGE_KEY } from './components/SchoolAuthGate';
import { SchoolAdminModal } from './components/SchoolAdminModal';
import { DeploymentGuideModal } from './components/DeploymentGuideModal';
import { StockResetModal } from './components/StockResetModal';
import { BudgetConfigModal } from './components/BudgetConfigModal';
import { UserProfilingModal } from './components/UserProfilingModal';
import { EditorControlModal } from './components/EditorControlModal';
import { EditItemModal } from './components/EditItemModal';
import { ShareBalboLinkModal } from './components/ShareBalboLinkModal';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { DeliveryCheckModal, DeliveryCheckResult } from './components/DeliveryCheckModal';
import { QuickIntegrateModal } from './components/QuickIntegrateModal';
import { WorkflowSecurityModal } from './components/WorkflowSecurityModal';
import { resolveWorkflowState } from './utils/workflowSecurity';

// Modal del Flusso Semplificato per Magazziniere, Assistente Amministrativo e DSGA
import { StockDischargeModal } from './components/StockDischargeModal';
import { PrintOrderModal } from './components/PrintOrderModal';
import { PrintInventoryModal } from './components/PrintInventoryModal';
import { DeterminaModal } from './components/DeterminaModal';
import { CheckRequestsModal } from './components/CheckRequestsModal';
import { AuthorizeOrderModal } from './components/AuthorizeOrderModal';
import { SchoolYearModal } from './components/SchoolYearModal';
import { BulkReintegrationModal, BulkSubmittedRequest } from './components/BulkReintegrationModal';
import { GoogleDriveLetterheadModal } from './components/GoogleDriveLetterheadModal';
import { LandingDatabaseModal } from './components/LandingDatabaseModal';
import { AddSupplierModal } from './components/AddSupplierModal';
import { SendAcquistiGmailModal } from './components/SendAcquistiGmailModal';
import { WarehousePrintModal } from './components/WarehousePrintModal';
import { getAcquistiPendingRequests } from './services/gmailService';
import {
  getNextRequestCode,
  getNextOrderNumber,
  getHighestRequestNumber,
  formatRequestCode,
  parseRequestCodeParts,
  compareRequestsChronologicalDesc
} from './utils/codeGenerators';
import { isPdfOrderImportEnabled } from './utils/userPermissions';
import {
  ensureRequiredProgrammaAnnualeChapters,
  findMatchingChapterIndex,
  applyOrderCompletionToBudget,
  revertOrderCompletionFromBudget
} from './utils/budgetUtils';
import {
  fetchSharedRequests,
  postSharedRequest,
  postBatchSharedRequests,
  updateSharedRequest,
  deleteSharedRequest,
  subscribeToRealtimeUpdates,
  syncAllRequestsToServer,
  clearSharedRequests
} from './services/requestsApi';
import { 
  testLandingConnection,
  saveLandingOrder,
  updateLandingOrder,
  deleteLandingOrder,
  subscribeToLandingOrders,
  saveLandingNotification,
  deleteLandingNotification,
  subscribeToLandingNotifications,
  saveLandingUser,
  deleteLandingUser,
  subscribeToLandingUsers,
  saveLandingSupplier,
  subscribeToLandingSuppliers,
  saveLandingItem,
  fetchLandingItems,
  saveBatchLandingItems,
  deleteLandingItem,
  subscribeToLandingItems,
  clearNonIntegratedLandingItems,
  fetchLandingOrders,
  saveLandingMovement,
  fetchLandingMovements,
  saveBatchLandingMovements,
  subscribeToLandingMovements,
  clearLandingMovements,
  subscribeToLandingBudget,
  saveLandingBudget,
  saveBatchLandingRequests
} from './services/firebase';
import { generateRegularExecutionCertificatePdf } from './utils/regularExecutionCertificatePdf';

import { 
  AlertTriangle, 
  CheckCircle2, 
  Mail, 
  X, 
  ExternalLink, 
  Layers, 
  Package, 
  FileText 
} from 'lucide-react';

const normalizeBuildingName = (b?: string): string => {
  if (!b) return 'Magazzino Cittadella';
  const lower = b.toLowerCase();
  if (lower.includes('palestra meda')) return 'Magazzino Palestra Meda';
  if (lower.includes('palestra cittadella')) return 'Magazzino Palestra Cittadella';
  if (lower.includes('informatica')) return 'Magazzino Informatica';
  if (lower.includes('azienda agraria') || lower.includes('macchiascandona')) return 'Magazzino Azienda agraria';
  if (lower.includes('cucina meda')) return 'Magazzino Cucina Meda';
  if (lower.includes('detersivi meda')) return 'Magazzino detersivi Meda';
  if (lower.includes('magazzino cittadella')) return 'Magazzino Cittadella';
  if (lower.includes('magazzino serra')) return 'Magazzino Serra';
  if (lower.includes('cantina')) return 'Magazzino Cantina';
  if (lower.includes('cittadella') || lower.includes('centrale')) return 'plesso Cittadella';
  if (lower.includes('meda') || lower.includes('agraria')) return 'plesso via Meda';
  if (lower.includes('serra')) return 'Laboratorio Serra';
  if (lower.includes('chimica')) return 'Laboratorio Chimica';
  if (lower.includes('estetist')) return 'Laboratorio Estetiste';
  if (lower.includes('cucina')) return 'Laboratorio Cucina';
  if (lower.includes('sala') || lower.includes('sale')) return 'Laboratorio Sala';
  if (lower.includes('crisba')) return 'Crisba';
  return b;
};

const SCHOOL_VALID_DOMAINS = ['isisleopoldo2dilorena.edu.it', 'leopoldo2dilorena.edu.it'];
const BLOCKED_FAKE_EMAILS = new Set(['acquisti@isisleopoldo2dilorena.edu.it', 'acquisti@leopoldo2dilorena.edu.it']);

const isBlockedProfile = (p?: { id?: string; email?: string } | null): boolean => {
  if (!p) return true;
  const emailLower = (p.email || '').trim().toLowerCase();
  return p.id === 'user_acquisti_gen' || BLOCKED_FAKE_EMAILS.has(emailLower);
};

const matchSchoolUserProfile = (
  profiles: UserProfile[],
  rawEmail: string,
  displayNameHint?: string
): UserProfile | undefined => {
  const emailLower = (rawEmail || '').trim().toLowerCase();
  if (!emailLower || BLOCKED_FAKE_EMAILS.has(emailLower)) return undefined;

  const activeProfiles = profiles.filter((p) => !isBlockedProfile(p));

  const exact = activeProfiles.find((p) => p.email.trim().toLowerCase() === emailLower);
  if (exact) return exact;

  const [userPart, domainPart] = emailLower.split('@');
  if (!userPart || !domainPart || !SCHOOL_VALID_DOMAINS.includes(domainPart)) {
    return undefined;
  }

  // Alias istituzionale Workspace del Dirigente Scolastico RUP (claudio.simoni@)
  if (userPart === 'claudio.simoni' || userPart === 'simoni.claudio') {
    const dsProfile = activeProfiles.find((p) => p.role === 'ds' || p.id === 'user_simoni');
    if (dsProfile) return dsProfile;
  }

  const sameUsername = activeProfiles.find((p) => {
    const [pu, pd] = p.email.trim().toLowerCase().split('@');
    return pu === userPart && SCHOOL_VALID_DOMAINS.includes(pd);
  });
  if (sameUsername) return sameUsername;

  // Consenti variante nome.cognome <-> cognome.nome, iniziale.cognome (es. l.vagheggini) o cognome univoco (es. vagheggini)
  const cleanUser = userPart.replace(/[^a-z0-9]/g, '');
  const tokens = userPart.split(/[._-]+/).filter((t) => t.length >= 2);
  const allParts = userPart.split(/[._-]+/).filter(Boolean);
  const nameHintLower = (displayNameHint || '').trim().toLowerCase();

  const tokenMatched = activeProfiles.find((p) => {
    const [pu, pd] = p.email.trim().toLowerCase().split('@');
    if (!pu || !SCHOOL_VALID_DOMAINS.includes(pd)) return false;

    const cleanPu = pu.replace(/[^a-z0-9]/g, '');
    if (cleanPu === cleanUser) return true;

    const pTokens = pu.split(/[._-]+/).filter((t) => t.length >= 2);
    if (tokens.length >= 2 && pTokens.length >= 2) {
      const allPresent = pTokens.every((pt) => tokens.some((ut) => ut === pt));
      if (allPresent) return true;
    }

    // Match iniziale nome + cognome (es. l.vagheggini@...) oppure solo cognome univoco (>= 4 caratteri)
    if (allParts.length >= 1 && pTokens.length >= 2) {
      const pFirst = pTokens[0];
      const pLast = pTokens[pTokens.length - 1];
      const hasLast = allParts.some((ap) => ap === pLast && pLast.length >= 4);
      if (hasLast) {
        if (allParts.length === 1) return true;
        const firstToken = allParts[0];
        if (firstToken === pFirst || (firstToken.length === 1 && pFirst.startsWith(firstToken))) {
          return true;
        }
      }
    }

    const nameParts = p.name.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (nameHintLower && nameParts.length >= 2 && nameParts.every((np) => nameHintLower.includes(np))) {
      return true;
    }

    return false;
  });

  if (tokenMatched) return tokenMatched;

  return undefined;
};

const getMergedUserProfilesSnapshot = (): UserProfile[] => {
  if (typeof window === 'undefined') return INITIAL_USER_PROFILES.filter((p) => !isBlockedProfile(p));
  try {
    const saved = localStorage.getItem('magazzino_user_profiles');
    if (!saved) return INITIAL_USER_PROFILES.filter((p) => !isBlockedProfile(p));
    const parsed: UserProfile[] = JSON.parse(saved);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return INITIAL_USER_PROFILES.filter((p) => !isBlockedProfile(p));
    }

    const filteredSaved = parsed.filter((p) => !isBlockedProfile(p));
    const alignedInitial = INITIAL_USER_PROFILES.filter((p) => !isBlockedProfile(p)).map((init) => {
      const found = filteredSaved.find(
        (p) => p.id === init.id || p.email.trim().toLowerCase() === init.email.trim().toLowerCase()
      );
      if (!found) return init;
      if (found._editedAt) return found;
      return {
        ...found,
        name: init.name,
        email: init.email,
        role: init.role,
        roleTitle: init.roleTitle,
        roleBadge: init.roleBadge,
        description: init.description,
        isEditor: init.isEditor,
        hasFullControl: init.hasFullControl
      };
    });
    const extraSaved = filteredSaved.filter(
      (p) =>
        !INITIAL_USER_PROFILES.some(
          (init) => init.id === p.id || init.email.trim().toLowerCase() === p.email.trim().toLowerCase()
        )
    );
    return [...alignedInitial, ...extraSaved];
  } catch {
    return INITIAL_USER_PROFILES.filter((p) => !isBlockedProfile(p));
  }
};

const findDirectUrlProfile = (profiles: UserProfile[]): UserProfile | undefined => {
  if (typeof window === 'undefined') return undefined;
  try {
    const params = new URLSearchParams(window.location.search);
    const roleParam = (params.get('role') || '').trim().toLowerCase();
    const rawQuery = (params.get('auth') || params.get('user') || params.get('editor') || '').trim().toLowerCase();
    const rawHash = (window.location.hash || '').replace(/^#\/?/, '').trim().toLowerCase();
    const hashValue = rawHash.includes('=') ? (new URLSearchParams(rawHash).get('auth') || new URLSearchParams(rawHash).get('user') || '') : rawHash;
    const pathSegments = window.location.pathname
      .split('/')
      .map((s) => s.trim().toLowerCase())
      .filter((s) => Boolean(s) && s !== 'index.html' && s !== 'api' && s !== 'health');
    const pathSlug = pathSegments.length === 1 ? pathSegments[0] : '';

    const rawParam = rawQuery || hashValue || pathSlug;
    if (!rawParam || BLOCKED_FAKE_EMAILS.has(rawParam)) return undefined;

    const activeProfiles = profiles.filter((p) => !isBlockedProfile(p));
    if (rawParam.includes('@')) {
      return matchSchoolUserProfile(activeProfiles, rawParam);
    }

    const cleanRaw = rawParam.replace(/[^a-z0-9]/g, '');
    const prioritizedProfiles = roleParam
      ? [
          ...activeProfiles.filter((p) => p.role === roleParam),
          ...activeProfiles.filter((p) => p.role !== roleParam)
        ]
      : activeProfiles;

    return prioritizedProfiles.find((p) => {
      const emailLower = p.email.trim().toLowerCase();
      const emailUser = emailLower.split('@')[0] || '';
      const cleanEmailUser = emailUser.replace(/[^a-z0-9]/g, '');
      const emailTokens = emailUser.split(/[._-]+/).filter(Boolean);
      const nameTokens = p.name.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const cleanName = p.name.trim().toLowerCase().replace(/[^a-z0-9]/g, '');

      return (
        emailUser === rawParam ||
        cleanEmailUser === cleanRaw ||
        emailTokens.includes(rawParam) ||
        nameTokens.includes(rawParam) ||
        cleanName === cleanRaw
      );
    });
  } catch {}
  return undefined;
};

const buildAuthFromProfile = (profile: UserProfile): AuthenticatedUser => {
  const domain = profile.email.split('@')[1] || 'isisleopoldo2dilorena.edu.it';
  return {
    email: profile.email,
    name: profile.name,
    role: profile.role,
    roleTitle: profile.roleTitle,
    avatarBg: profile.avatarBg,
    domain,
    isSchoolDomain: SCHOOL_VALID_DOMAINS.includes(domain.toLowerCase()),
    loginTime: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }),
    isEditor: Boolean(profile.isEditor),
    hasFullControl: Boolean(profile.hasFullControl),
    building: profile.building
  };
};

const PROTECTED_INTEGRATION_LOCAL_KEY = 'magazzino_protected_integrations';

const isProtectedWarehouseIntegration = (item: InventoryItem | null | undefined): boolean => {
  if (!item || typeof item.id !== 'string') return false;
  if (item.isWarehouseIntegration === true) return true;
  return !item.orderId && item.id.startsWith('item-') && !/^item-(?:[1-9]|1[0-3])$/.test(item.id);
};

export default function App() {
  // Pulizia integrale per azzeramento demo e avvio con sole richieste e notifiche reali
  // Azzeramento locale demo su cambio versione (senza cancellare il database condiviso)
  const DATA_CLEAN_VERSION = 'v34_no_fake_stock';
  if (typeof window !== 'undefined') {
    const currentVersion = localStorage.getItem('magazzino_data_version');
    if (currentVersion !== DATA_CLEAN_VERSION) {
      try {
        const savedItemsRaw = localStorage.getItem('magazzino_items');
        if (savedItemsRaw) {
          const parsedItems = JSON.parse(savedItemsRaw);
          if (Array.isArray(parsedItems)) {
            const realOnly = parsedItems.filter(
              (it: any) => it && typeof it.id === 'string' && !/^item-(?:[1-9]|1[0-3])$/.test(it.id)
            );
            localStorage.setItem('magazzino_items', JSON.stringify(realOnly));
          }
        }
      } catch {}
      localStorage.setItem('magazzino_data_version', DATA_CLEAN_VERSION);
    }
  }

  // Workflow Security & Row-Level Rules Modal State
  const [workflowSecurityModalOpen, setWorkflowSecurityModalOpen] = useState<boolean>(false);
  const [editorControlModalOpen, setEditorControlModalOpen] = useState<boolean>(false);
  const [editItemModalOpen, setEditItemModalOpen] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [shareBalboLinkModalOpen, setShareBalboLinkModalOpen] = useState<boolean>(false);

  // Authentication state with School Account - supporta accesso diretto ?auth=<profilo> per TUTTI gli account e ripristino sessione
  const [authenticatedUser, setAuthenticatedUser] = useState<AuthenticatedUser | null>(() => {
    if (typeof window !== 'undefined') {
      try {
        const params = new URLSearchParams(window.location.search);
        const roleParam = params.get('role')?.toLowerCase();
        const mergedProfiles = getMergedUserProfilesSnapshot();

        // 1. Accesso diretto tramite link personale (?auth=..., ?user=..., #..., /cognome) per qualsiasi profilo autorizzato
        const directProfile = findDirectUrlProfile(mergedProfiles);
        if (directProfile) {
          const authDirect = buildAuthFromProfile(directProfile);
          localStorage.setItem('magazzino_auth_user', JSON.stringify(authDirect));
          localStorage.setItem('magazzino_current_role', authDirect.role);
          if (authDirect.role === 'ds' || authDirect.role === 'dsga') {
            localStorage.setItem('magazzino_dirigenza_session', authDirect.role);
            localStorage.setItem('magazzino_dirigenza_email', authDirect.email);
            localStorage.setItem('magazzino_dirigenza_name', authDirect.name);
          } else {
            localStorage.removeItem('magazzino_dirigenza_session');
            localStorage.removeItem('magazzino_dirigenza_email');
            localStorage.removeItem('magazzino_dirigenza_name');
          }
          return authDirect;
        }

        // 2. Ripristino sessione salvata (con controllo contro tutti i profili, inclusi quelli aggiunti/modificati)
        const saved = localStorage.getItem('magazzino_auth_user');
        if (saved) {
          const parsed: AuthenticatedUser = JSON.parse(saved);
          if (roleParam && ['referente', 'ufficio_acquisti', 'dsga', 'ds', 'editor'].includes(roleParam)) {
            if (parsed.role !== roleParam) {
              localStorage.removeItem('magazzino_auth_user');
              return null;
            }
          }

          const matched = matchSchoolUserProfile(mergedProfiles, parsed.email, parsed.name);
          if (matched && !isBlockedProfile(matched)) {
            return {
              ...parsed,
              email: matched.email,
              role: matched.role,
              name: matched.name,
              roleTitle: matched.roleTitle,
              isEditor: matched.isEditor,
              hasFullControl: matched.hasFullControl,
              avatarBg: matched.avatarBg,
              building: matched.building
            };
          }
          localStorage.removeItem('magazzino_auth_user');
          return null;
        }
      } catch (e) {
        console.error('Errore ripristino sessione:', e);
      }
    }

    return null;
  });

  const [deployGuideOpen, setDeployGuideOpen] = useState<boolean>(false);

  // Ruolo corrente (allineato con sessione autenticata, URL ?role=..., o fallback)
  const [currentRole, setCurrentRole] = useState<UserRole>(() => {
    if (authenticatedUser?.role) {
      return authenticatedUser.role;
    }
    if (typeof window !== 'undefined') {
      try {
        const params = new URLSearchParams(window.location.search);
        const roleParam = params.get('role')?.toLowerCase();
        const path = window.location.pathname.toLowerCase();

        if (roleParam && ['referente', 'ufficio_acquisti', 'dsga', 'ds', 'editor'].includes(roleParam)) {
          return roleParam as UserRole;
        }
        if (path.includes('/referente') || path.includes('/magazzin')) {
          return 'referente';
        }
      } catch {}
    }
    const savedRole = localStorage.getItem('magazzino_current_role');
    if (savedRole && ['referente', 'ufficio_acquisti', 'dsga', 'ds', 'editor'].includes(savedRole)) {
      return savedRole as UserRole;
    }
    const savedAuth = localStorage.getItem('magazzino_auth_user');
    if (savedAuth) {
      try {
        const parsed = JSON.parse(savedAuth);
        if (parsed.role) return parsed.role;
      } catch {}
    }
    return 'referente';
  });

  const [dashboardNavTarget, setDashboardNavTarget] = useState<{
    target: DashboardSectionTarget;
    nonce: number;
  } | null>(null);

  const handleNavigateSection = (target: DashboardSectionTarget) => {
    if (target === 'stampe_tutti_magazzini') {
      setWarehousePrintInitialMode('all');
      setWarehousePrintModalOpen(true);
      return;
    }
    if (target === 'stampe_singolo_magazzino') {
      setWarehousePrintInitialMode('single');
      setWarehousePrintModalOpen(true);
      return;
    }
    if (target === 'reintegri_nuova_multipla') {
      setActiveTab('reintegri');
      setBulkReintegrationPdfMode(false);
      setBulkReintegrationModalOpen(true);
      setDashboardNavTarget({ target: 'reintegri_in_corso', nonce: Date.now() });
      return;
    }
    if (target === 'reintegri_nuova_pdf') {
      setActiveTab('reintegri');
      setBulkReintegrationPdfMode(true);
      setBulkReintegrationModalOpen(true);
      setDashboardNavTarget({ target: 'reintegri_in_corso', nonce: Date.now() });
      return;
    }
    if (target.startsWith('inventario_')) {
      setActiveTab('inventario');
    } else if (target.startsWith('reintegri_')) {
      setActiveTab('reintegri');
    } else if (target === 'ordini_in_approvazione_dsga') {
      setActiveTab(currentRole === 'referente' ? 'reintegri' : 'approvazioni');
    } else if (target.startsWith('ordini_')) {
      setActiveTab('ordini');
    }
    setDashboardNavTarget({ target, nonce: Date.now() });
  };

  const [activeTab, setActiveTab] = useState<string>(() => {
    const resolvedRole = authenticatedUser?.role;
    if (resolvedRole === 'ufficio_acquisti') return 'reintegri';
    if (resolvedRole === 'dsga' || resolvedRole === 'ds') return 'approvazioni';

    if (typeof window !== 'undefined') {
      try {
        const params = new URLSearchParams(window.location.search);
        const roleParam = params.get('role')?.toLowerCase();
        if (roleParam === 'ufficio_acquisti') return 'reintegri';
        if (roleParam === 'dsga' || roleParam === 'ds') return 'approvazioni';
        if (roleParam === 'referente') return 'inventario';
      } catch {}
    }
    const saved = localStorage.getItem('magazzino_active_tab');
    const savedRole = localStorage.getItem('magazzino_current_role');
    if (saved) {
      if (savedRole === 'referente' && (saved === 'approvazioni' || saved === 'report' || saved === 'archivio_ordini')) {
        return 'inventario';
      }
      return saved;
    }
    if (savedRole === 'ufficio_acquisti') return 'reintegri';
    if (savedRole === 'dsga' || savedRole === 'ds') return 'approvazioni';
    return 'inventario';
  });

  useEffect(() => {
    if (currentRole === 'referente' && (activeTab === 'approvazioni' || activeTab === 'report' || activeTab === 'archivio_ordini')) {
      setActiveTab('inventario');
      localStorage.setItem('magazzino_active_tab', 'inventario');
    }
  }, [currentRole, activeTab]);

  const [items, setItems] = useState<InventoryItem[]>(() => {
    const mergedMap = new Map<string, InventoryItem>();
    const normalizeInit = (item: InventoryItem): InventoryItem => ({
      ...item,
      building: normalizeBuildingName(item.building),
      warehouse:
        item.warehouse && item.warehouse !== ('meda' as any) && item.warehouse !== ('cantina_didattica' as any)
          ? item.warehouse
          : classifyWarehouse(item.building || item.location, item.name, item.category)
    });

    try {
      const saved = localStorage.getItem('magazzino_items');
      if (saved) {
        const parsed: InventoryItem[] = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          parsed.forEach(item => {
            if (item && item.id) mergedMap.set(item.id, normalizeInit(item));
          });
        }
      }
    } catch (e) {
      console.error(e);
    }

    try {
      const savedProtected = localStorage.getItem(PROTECTED_INTEGRATION_LOCAL_KEY);
      if (savedProtected) {
        const parsedProtected: InventoryItem[] = JSON.parse(savedProtected);
        if (Array.isArray(parsedProtected)) {
          parsedProtected.forEach(item => {
            if (item && item.id && !mergedMap.has(item.id)) {
              mergedMap.set(item.id, normalizeInit({ ...item, isWarehouseIntegration: true }));
            }
          });
        }
      }
    } catch (e) {
      console.error(e);
    }

    return mergedMap.size > 0 ? Array.from(mergedMap.values()) : INITIAL_ITEMS;
  });

  const [movements, setMovements] = useState<StockMovement[]>(() => {
    const saved = localStorage.getItem('magazzino_movements');
    if (saved) {
      try {
        const parsed: StockMovement[] = JSON.parse(saved);
        return parsed.map(m => ({
          ...m,
          operator: m.operator ? m.operator.replace(/Marco Rossi|Mario Rossi/gi, 'Referente Magazzino') : 'Referente Magazzino',
          warehouse: (m.warehouse && m.warehouse !== ('meda' as any) && m.warehouse !== ('cantina_didattica' as any))
            ? m.warehouse
            : classifyWarehouse(m.recipient, m.itemName)
        }));
      } catch (e) {
        console.error(e);
      }
    }
    return INITIAL_MOVEMENTS;
  });

  const [requests, setRequests] = useState<ReintegrationRequest[]>(() => {
    const saved = localStorage.getItem('magazzino_requests');
    if (saved) {
      try {
        const parsed: ReintegrationRequest[] = JSON.parse(saved);
        if (parsed && Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(r => ({
            ...r,
            requestedBy: r.requestedBy ? r.requestedBy.replace(/Marco Rossi|Mario Rossi/gi, 'Referente Magazzino') : 'Referente Magazzino',
            targetBuilding: normalizeBuildingName(r.targetBuilding),
            warehouse: (r.warehouse && r.warehouse !== ('meda' as any) && r.warehouse !== ('cantina_didattica' as any))
              ? r.warehouse
              : classifyWarehouse(r.targetBuilding, r.itemName, r.category)
          }));
        }
      } catch (e) {
        console.error(e);
      }
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('magazzino_requests', JSON.stringify(INITIAL_REINTEGRATIONS));
    }
    return INITIAL_REINTEGRATIONS;
  });

  const [orders, setOrders] = useState<PurchaseOrder[]>(() => {
    const saved = localStorage.getItem('magazzino_orders');
    if (saved) {
      try {
        const parsed: PurchaseOrder[] = JSON.parse(saved);
        return parsed.map(ord => ({
          ...ord,
          createdBy: ord.createdBy ? ord.createdBy.replace(/Luisa Moretti|Marco Rossi|Mario Rossi/gi, 'Ufficio Acquisti') : 'Ufficio Acquisti',
          items: ord.items.map(it => ({
            ...it,
            targetBuilding: it.targetBuilding ? normalizeBuildingName(it.targetBuilding) : undefined
          }))
        }));
      } catch (e) {
        console.error(e);
      }
    }
    return INITIAL_ORDERS;
  });

  const [emails, setEmails] = useState<EmailLogEntry[]>(() => {
    const saved = localStorage.getItem('magazzino_emails');
    return saved ? JSON.parse(saved) : INITIAL_EMAILS;
  });

  const [readNotificationIds, setReadNotificationIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('magazzino_read_notif_ids');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [clearedNotificationIds, setClearedNotificationIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('magazzino_cleared_notif_ids');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [sessionUnreadNotifIds, setSessionUnreadNotifIds] = useState<string[]>([]);

  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    const saved = localStorage.getItem('magazzino_notifications');
    return saved ? JSON.parse(saved) : INITIAL_NOTIFICATIONS;
  });

  const [budget, setBudget] = useState<SchoolBudget>(() => {
    try {
      const saved = localStorage.getItem('magazzino_budget');
      return ensureRequiredProgrammaAnnualeChapters(saved ? JSON.parse(saved) : SCHOOL_BUDGET_DATA);
    } catch {
      return ensureRequiredProgrammaAnnualeChapters(SCHOOL_BUDGET_DATA);
    }
  });

  // User profiles list state (solo profili autorizzati del personale scolastico, esclusi indirizzi inesistenti)
  const [userProfiles, setUserProfiles] = useState<UserProfile[]>(() => {
    return getMergedUserProfilesSnapshot();
  });

  // Anagrafica Fornitori persistente (localStorage + Firestore fornitori)
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => {
    const saved = localStorage.getItem('magazzino_suppliers');
    if (saved) {
      try {
        const parsed: Supplier[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const mergedMap = new Map<string, Supplier>();
          INITIAL_SUPPLIERS.forEach(s => mergedMap.set(s.name.trim().toLowerCase(), s));
          parsed.forEach(s => {
            if (s && s.name) {
              mergedMap.set(s.name.trim().toLowerCase(), s);
            }
          });
          return Array.from(mergedMap.values());
        }
      } catch (e) {
        console.error(e);
      }
    }
    return INITIAL_SUPPLIERS;
  });

  // Sync readiness & reconciliation refs for Firestore real-time convergence
  const hasLoadedRemoteItemsRef = useRef(false);
  const hasLoadedRemoteMovementsRef = useRef(false);
  const hasLoadedRemoteBudgetRef = useRef(false);
  const budgetRef = useRef<SchoolBudget>(budget);
  const reconciledOrderIdsRef = useRef<Set<string>>(new Set());
  const reconciledReq12To23IdsRef = useRef<Set<string>>(new Set());
  const sessionCreatedReqIdsRef = useRef<Set<string>>(new Set());
  const pendingItemSavesRef = useRef<Map<string, InventoryItem>>(new Map());
  const [remoteSyncReady, setRemoteSyncReady] = useState({
    items: false,
    orders: false,
    requests: false
  });

  // Modal controls
  const [movementModalItem, setMovementModalItem] = useState<InventoryItem | null>(null);
  const [newItemModalOpen, setNewItemModalOpen] = useState(false);
  const [newItemInitialName, setNewItemInitialName] = useState('');
  const [lastIntegratedItemId, setLastIntegratedItemId] = useState<string | null>(null);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [emailCenterOpen, setEmailCenterOpen] = useState(false);
  const [sendAcquistiGmailModalOpen, setSendAcquistiGmailModalOpen] = useState(false);
  const [notificationsModalOpen, setNotificationsModalOpen] = useState(false);
  const [stockResetModalOpen, setStockResetModalOpen] = useState(false);
  const [budgetConfigModalOpen, setBudgetConfigModalOpen] = useState(false);
  const [profilingModalOpen, setProfilingModalOpen] = useState(false);
  const [changePasswordModalOpen, setChangePasswordModalOpen] = useState(false);
  const [isForcedTemporaryPassword, setIsForcedTemporaryPassword] = useState(false);
  const [deliveryCheckModalOpen, setDeliveryCheckModalOpen] = useState(false);
  const [selectedOrderForDeliveryCheck, setSelectedOrderForDeliveryCheck] = useState<PurchaseOrder | null>(null);
  const [quickIntegrateModalOpen, setQuickIntegrateModalOpen] = useState(false);
  const [quickIntegrateQuery, setQuickIntegrateQuery] = useState('');
  const [landingDbModalOpen, setLandingDbModalOpen] = useState(false);
  const [addSupplierModalOpen, setAddSupplierModalOpen] = useState(false);
  const [editingSupplierForModal, setEditingSupplierForModal] = useState<Supplier | null>(null);

  // 3 Profili Workflow Modals
  const [dischargeModalOpen, setDischargeModalOpen] = useState(false);
  const [printOrderModalOpen, setPrintOrderModalOpen] = useState(false);
  const [preselectedPrintOrderId, setPreselectedPrintOrderId] = useState<string | undefined>(undefined);
  const [printInventoryModalOpen, setPrintInventoryModalOpen] = useState(false);
  const [warehousePrintModalOpen, setWarehousePrintModalOpen] = useState(false);
  const [warehousePrintInitialMode, setWarehousePrintInitialMode] = useState<'all' | 'single'>('all');
  const [determinaModalOpen, setDeterminaModalOpen] = useState(false);
  const [checkRequestsModalOpen, setCheckRequestsModalOpen] = useState(false);
  const [authorizeOrderModalOpen, setAuthorizeOrderModalOpen] = useState(false);

  // Workflow bridge state
  const [preselectedItemForReintegration, setPreselectedItemForReintegration] = useState<InventoryItem | null>(null);
  const [preselectedRequestForOrder, setPreselectedRequestForOrder] = useState<ReintegrationRequest | null>(null);

  // Anno Scolastico (default 2026/27, persistito e sincronizzato)
  const [schoolYear, setSchoolYear] = useState<string>(() => {
    return localStorage.getItem('magazzino_school_year') || '2026/27';
  });
  const [schoolYearModalOpen, setSchoolYearModalOpen] = useState(false);
  const [bulkReintegrationModalOpen, setBulkReintegrationModalOpen] = useState(false);
  const [bulkReintegrationPdfMode, setBulkReintegrationPdfMode] = useState(false);

  const canImportOrderPdf = isPdfOrderImportEnabled(authenticatedUser?.email, authenticatedUser?.name);

  // Carta Intestata della Scuola (da Google Drive o impostazioni)
  const [letterheadConfig, setLetterheadConfig] = useState<SchoolLetterheadConfig | null>(() => {
    const saved = localStorage.getItem('magazzino_drive_letterhead');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    return null;
  });
  const [driveLetterheadModalOpen, setDriveLetterheadModalOpen] = useState<boolean>(false);

  const handleSaveLetterhead = (config: SchoolLetterheadConfig | null) => {
    setLetterheadConfig(config);
    if (config) {
      localStorage.setItem('magazzino_drive_letterhead', JSON.stringify(config));
      showToast(
        'Carta Intestata Aggiornata',
        `La carta intestata della scuola (${config.schoolName}) è ora attiva per tutte le stampe ufficiali.`,
        'success'
      );
    } else {
      localStorage.removeItem('magazzino_drive_letterhead');
      showToast(
        'Carta Intestata Ripristinata',
        'È stata ripristinata la carta intestata istituzionale predefinita.',
        'info'
      );
    }
  };

  // Toast feedback
  const [toast, setToast] = useState<{
    id: string;
    title: string;
    message: string;
    type: 'success' | 'alert' | 'email' | 'info';
  } | null>(null);

  const showToast = (title: string, message: string, type: 'success' | 'alert' | 'email' | 'info' = 'success') => {
    setToast({
      id: String(Date.now()),
      title,
      message,
      type
    });
    setTimeout(() => {
      setToast(null);
    }, 6000);
  };

  const handleSaveSchoolYear = (newYear: string) => {
    setSchoolYear(newYear);
    showToast(
      'Anno Scolastico Aggiornato',
      `Anno scolastico impostato a ${newYear}. Tutti i registri e i documenti recepiscono l'aggiornamento.`,
      'success'
    );
  };

  // Sync state to localStorage
  useEffect(() => {
    localStorage.setItem('magazzino_current_role', currentRole);
  }, [currentRole]);

  useEffect(() => {
    localStorage.setItem('magazzino_active_tab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    localStorage.setItem('magazzino_items', JSON.stringify(items));
    try {
      const existingProtectedRaw = localStorage.getItem(PROTECTED_INTEGRATION_LOCAL_KEY);
      const existingProtected: InventoryItem[] = existingProtectedRaw ? JSON.parse(existingProtectedRaw) : [];
      const protectedMap = new Map<string, InventoryItem>();
      if (Array.isArray(existingProtected)) {
        existingProtected.forEach(it => {
          if (it && it.id) protectedMap.set(it.id, it);
        });
      }
      items.forEach(it => {
        if (isProtectedWarehouseIntegration(it)) {
          protectedMap.set(it.id, { ...it, isWarehouseIntegration: true });
        }
      });
      localStorage.setItem(PROTECTED_INTEGRATION_LOCAL_KEY, JSON.stringify(Array.from(protectedMap.values())));
    } catch {}
  }, [items]);

  useEffect(() => {
    localStorage.setItem('magazzino_movements', JSON.stringify(movements));
  }, [movements]);

  useEffect(() => {
    localStorage.setItem('magazzino_requests', JSON.stringify(requests));
  }, [requests]);

  useEffect(() => {
    localStorage.setItem('magazzino_orders', JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem('magazzino_emails', JSON.stringify(emails));
  }, [emails]);

  useEffect(() => {
    localStorage.setItem('magazzino_notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    budgetRef.current = budget;
    localStorage.setItem('magazzino_budget', JSON.stringify(budget));
  }, [budget]);

  const updateAndPersistBudget = (updater: (prev: SchoolBudget) => SchoolBudget): SchoolBudget => {
    const nextBudget = ensureRequiredProgrammaAnnualeChapters(updater(budgetRef.current));
    budgetRef.current = nextBudget;
    setBudget(nextBudget);
    localStorage.setItem('magazzino_budget', JSON.stringify(nextBudget));
    saveLandingBudget(nextBudget).catch(() => {});
    return nextBudget;
  };

  useEffect(() => {
    localStorage.setItem('magazzino_user_profiles', JSON.stringify(userProfiles));
  }, [userProfiles]);

  useEffect(() => {
    if (authenticatedUser || typeof window === 'undefined') return;
    const directProfile = findDirectUrlProfile(userProfiles);
    if (directProfile) {
      const authDirect = buildAuthFromProfile(directProfile);
      setAuthenticatedUser(authDirect);
      setCurrentRole(authDirect.role);
      localStorage.setItem('magazzino_auth_user', JSON.stringify(authDirect));
      localStorage.setItem('magazzino_current_role', authDirect.role);
      if (authDirect.role === 'ufficio_acquisti') {
        setActiveTab('reintegri');
      } else if (authDirect.role === 'dsga' || authDirect.role === 'ds') {
        setActiveTab('approvazioni');
        localStorage.setItem('magazzino_dirigenza_session', authDirect.role);
        localStorage.setItem('magazzino_dirigenza_email', authDirect.email);
        localStorage.setItem('magazzino_dirigenza_name', authDirect.name);
      } else {
        setActiveTab('inventario');
      }
    }
  }, [userProfiles, authenticatedUser]);

  useEffect(() => {
    localStorage.setItem('magazzino_school_year', schoolYear);
  }, [schoolYear]);

  useEffect(() => {
    localStorage.setItem('magazzino_suppliers', JSON.stringify(suppliers));
  }, [suppliers]);

  // Sincronizzazione in Tempo Reale delle Richieste, Ordini e Notifiche tra Magazziniere, Ufficio Acquisti e DSGA
  useEffect(() => {
    // 0. Connessione e verifica del Database Firestore di atterraggio
    testLandingConnection().catch(() => {});

    const normalizeRemoteItem = (item: InventoryItem): InventoryItem => {
      const normalizedBuilding = normalizeBuildingName(item.building);
      return {
        ...item,
        building: normalizedBuilding,
        warehouse:
          item.warehouse && item.warehouse !== ('meda' as any) && item.warehouse !== ('cantina_didattica' as any)
            ? item.warehouse
            : classifyWarehouse(normalizedBuilding || item.location, item.name, item.category)
      };
    };

    const mergeRemoteWithProtectedItems = (remoteItems: InventoryItem[]): InventoryItem[] => {
      const normalizedRemote = remoteItems.map(normalizeRemoteItem);
      const remoteIds = new Set(normalizedRemote.map(it => it.id));
      const mergedMap = new Map<string, InventoryItem>();
      normalizedRemote.forEach(it => mergedMap.set(it.id, it));

      const missingOnRemote: InventoryItem[] = [];

      // Overlay any pending local writes/updates so stale snapshots never overwrite recent saves/discharges
      pendingItemSavesRef.current.forEach((pendingItem, id) => {
        const normalizedPending = normalizeRemoteItem(pendingItem);
        mergedMap.set(id, normalizedPending);
        if (!remoteIds.has(id)) {
          missingOnRemote.push(normalizedPending);
        }
      });

      // Preserve ALL saved warehouse integrations stored locally even if missing from remote snapshot
      const localSources: InventoryItem[] = [];
      try {
        const rawProt = localStorage.getItem(PROTECTED_INTEGRATION_LOCAL_KEY);
        if (rawProt) {
          const parsed = JSON.parse(rawProt);
          if (Array.isArray(parsed)) localSources.push(...parsed);
        }
      } catch {}
      try {
        const rawItems = localStorage.getItem('magazzino_items');
        if (rawItems) {
          const parsed = JSON.parse(rawItems);
          if (Array.isArray(parsed)) {
            parsed.forEach((it: InventoryItem) => {
              if (isProtectedWarehouseIntegration(it)) localSources.push(it);
            });
          }
        }
      } catch {}

      localSources.forEach(prot => {
        if (!prot || !prot.id || /^item-(?:[1-9]|1[0-3])$/.test(prot.id)) return;
        if (!mergedMap.has(prot.id)) {
          const normalizedProt = normalizeRemoteItem({ ...prot, isWarehouseIntegration: true });
          mergedMap.set(prot.id, normalizedProt);
          if (!remoteIds.has(prot.id)) {
            missingOnRemote.push(normalizedProt);
          }
        }
      });

      if (missingOnRemote.length > 0) {
        saveBatchLandingItems(missingOnRemote).catch(() => {});
      }

      return Array.from(mergedMap.values());
    };

    // 1. Caricamento iniziale dal Database di Atterraggio Firestore
    fetchSharedRequests()
      .then(sharedReqs => {
        if (sharedReqs && Array.isArray(sharedReqs) && sharedReqs.length > 0) {
          setRequests(sharedReqs);
          localStorage.setItem('magazzino_requests', JSON.stringify(sharedReqs));
        }
      })
      .finally(() => {
        setRemoteSyncReady(prev => (prev.requests ? prev : { ...prev, requests: true }));
      });

    // 2. Iscrizione in tempo reale alle Richieste da Firestore Cloud
    const unsubscribeRequests = subscribeToRealtimeUpdates((event) => {
      if (event.type === 'FIRESTORE_SNAPSHOT' && Array.isArray(event.data)) {
        // Aggiornamento istantaneo dal Database di Atterraggio Firestore
        setRequests(event.data);
        localStorage.setItem('magazzino_requests', JSON.stringify(event.data));
        setRemoteSyncReady(prev => (prev.requests ? prev : { ...prev, requests: true }));
      } else if (event.type === 'NEW_REQUEST' && event.data) {
        const newReq = event.data as ReintegrationRequest;
        setRequests(prev => {
          if (prev.some(r => r.id === newReq.id)) return prev;
          return [newReq, ...prev].sort(compareRequestsChronologicalDesc);
        });
        showToast(
          '🔔 Nuova Richiesta dal Magazziniere!',
          `Ricevuta richiesta ${newReq.requestCode} per "${newReq.itemName}" (${newReq.requestedQty} ${newReq.unit}). Pronta per la quantificazione con Costo + IVA.`,
          'info'
        );
      } else if (event.type === 'BATCH_REQUEST' && Array.isArray(event.data)) {
        const batchReqs = event.data as ReintegrationRequest[];
        setRequests(prev => {
          const existingIds = new Set(prev.map(r => r.id));
          const toAdd = batchReqs.filter(r => !existingIds.has(r.id));
          return [...toAdd, ...prev].sort(compareRequestsChronologicalDesc);
        });
        showToast(
          '🔔 Scheda Richieste Ricevuta',
          `Il magazziniere ha inviato ${batchReqs.length} nuove richieste di approvvigionamento.`,
          'info'
        );
      } else if (event.type === 'UPDATE_REQUEST' && event.data) {
        const { id, updates } = event.data;
        setRequests(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r));
      } else if (event.type === 'DELETE_REQUEST' && event.data?.id) {
        const deletedId = event.data.id;
        setRequests(prev => prev.filter(r => r.id !== deletedId));
      } else if (event.type === 'STORAGE_UPDATE' && Array.isArray(event.data)) {
        setRequests(event.data);
      }
    });

    // 3. Iscrizione in tempo reale agli Ordini CIG (comunicazione Ufficio Acquisti <-> Magazziniere)
    const unsubscribeOrders = subscribeToLandingOrders(
      (remoteOrders) => {
        if (Array.isArray(remoteOrders)) {
          setOrders(remoteOrders);
          localStorage.setItem('magazzino_orders', JSON.stringify(remoteOrders));
        }
        setRemoteSyncReady(prev => (prev.orders ? prev : { ...prev, orders: true }));
      },
      () => {
        setRemoteSyncReady(prev => (prev.orders ? prev : { ...prev, orders: true }));
      }
    );

    // 3b. Iscrizione in tempo reale all'Inventario di Magazzino condiviso su Firestore (inventario)
    const unsubscribeItems = subscribeToLandingItems(
      (remoteItems) => {
        const isFirstSnapshot = !hasLoadedRemoteItemsRef.current;
        hasLoadedRemoteItemsRef.current = true;
        if (isFirstSnapshot && remoteItems.length === 0) {
          try {
            const savedRaw = localStorage.getItem('magazzino_items');
            const parsed: InventoryItem[] = savedRaw ? JSON.parse(savedRaw) : [];
            const realLocal = Array.isArray(parsed)
              ? parsed
                  .filter(it => it && typeof it.id === 'string' && !/^item-(?:[1-9]|1[0-3])$/.test(it.id))
                  .map(normalizeRemoteItem)
              : [];
            const mergedFirst = mergeRemoteWithProtectedItems(realLocal);
            setItems(mergedFirst);
            if (mergedFirst.length > 0) {
              saveBatchLandingItems(mergedFirst).catch(() => {});
            }
          } catch {
            const fallbackProtected = mergeRemoteWithProtectedItems([]);
            setItems(fallbackProtected);
          }
        } else {
          const merged = mergeRemoteWithProtectedItems(remoteItems);
          setItems(merged);
          localStorage.setItem('magazzino_items', JSON.stringify(merged));
        }
        setRemoteSyncReady(prev => (prev.items ? prev : { ...prev, items: true }));
      },
      () => {
        hasLoadedRemoteItemsRef.current = true;
        setRemoteSyncReady(prev => (prev.items ? prev : { ...prev, items: true }));
      }
    );

    // 3c. Iscrizione in tempo reale ai Movimenti di Magazzino su Firestore (movimenti)
    const unsubscribeMovements = subscribeToLandingMovements(
      (remoteMovs) => {
        const isFirstSnapshot = !hasLoadedRemoteMovementsRef.current;
        hasLoadedRemoteMovementsRef.current = true;
        if (isFirstSnapshot && remoteMovs.length === 0) {
          try {
            const savedRaw = localStorage.getItem('magazzino_movements');
            const parsed: StockMovement[] = savedRaw ? JSON.parse(savedRaw) : [];
            if (Array.isArray(parsed) && parsed.length > 0) {
              saveBatchLandingMovements(parsed).catch(() => {});
            }
          } catch {}
        } else {
          setMovements(remoteMovs);
          localStorage.setItem('magazzino_movements', JSON.stringify(remoteMovs));
        }
      },
      () => {
        hasLoadedRemoteMovementsRef.current = true;
      }
    );

    // 4. Iscrizione in tempo reale alle Notifiche di sistema tra tutti i ruoli
    const unsubscribeNotifs = subscribeToLandingNotifications((remoteNotifs) => {
      if (Array.isArray(remoteNotifs)) {
        let readIds: string[] = [];
        let clearedIds: string[] = [];
        try {
          const rRaw = localStorage.getItem('magazzino_read_notif_ids');
          const cRaw = localStorage.getItem('magazzino_cleared_notif_ids');
          readIds = rRaw ? JSON.parse(rRaw) : [];
          clearedIds = cRaw ? JSON.parse(cRaw) : [];
        } catch {}
        const readSet = new Set(Array.isArray(readIds) ? readIds : []);
        const clearedSet = new Set(Array.isArray(clearedIds) ? clearedIds : []);

        const mergedNotifs = remoteNotifs
          .filter(n => !clearedSet.has(n.id))
          .map(n => {
            const scopeEmail = (authenticatedUser?.email || '').toLowerCase();
            const activeRole = (localStorage.getItem('magazzino_current_role') as UserRole | null) || currentRole;
            const isReadByScope =
              n.isRead ||
              readSet.has(n.id) ||
              (Array.isArray(n.readBy) &&
                (n.readBy.includes(activeRole) || (scopeEmail ? n.readBy.includes(scopeEmail) : false)));
            return isReadByScope ? { ...n, isRead: true } : n;
          });

        setNotifications(mergedNotifs);
        localStorage.setItem('magazzino_notifications', JSON.stringify(mergedNotifs));
      }
    });

    // 4b. Iscrizione in tempo reale ai profili utente su Firestore (utenti) con rimozione indirizzi non esistenti
    deleteLandingUser('acquisti@isisleopoldo2dilorena.edu.it').catch(() => {});
    let hasSeededCanonicalUsers = false;
    const unsubscribeUsers = subscribeToLandingUsers((remoteUsers) => {
      if (Array.isArray(remoteUsers)) {
        remoteUsers.forEach((ru) => {
          if (isBlockedProfile(ru)) {
            deleteLandingUser(ru.email).catch(() => {});
          }
        });

        if (!hasSeededCanonicalUsers) {
          hasSeededCanonicalUsers = true;
          const remoteEmails = new Set(remoteUsers.map((ru) => (ru.email || '').trim().toLowerCase()));
          INITIAL_USER_PROFILES.filter((p) => !isBlockedProfile(p)).forEach((init) => {
            const em = init.email.trim().toLowerCase();
            if (!remoteEmails.has(em)) {
              saveLandingUser(init).catch(() => {});
            }
          });
        }

        if (remoteUsers.length > 0) {
          setUserProfiles(prev => {
            const mergedMap = new Map<string, UserProfile>();
            prev.filter(p => !isBlockedProfile(p)).forEach(p => mergedMap.set(p.id || p.email.trim().toLowerCase(), p));
            remoteUsers.forEach(ru => {
              if (isBlockedProfile(ru)) return;
              const key = ru.email.trim().toLowerCase();
              const isCanonical = INITIAL_USER_PROFILES.some(
                init => init.id === ru.id || init.email.trim().toLowerCase() === key
              );
              if (!isCanonical || Boolean(ru._editedAt)) {
                mergedMap.set(ru.id || key, ru);
              }
            });
            return Array.from(mergedMap.values());
          });
        }
      }
    });

    // 4c. Iscrizione in tempo reale all'anagrafica fornitori su Firestore (fornitori)
    const unsubscribeSuppliers = subscribeToLandingSuppliers((remoteSuppliers) => {
      if (Array.isArray(remoteSuppliers) && remoteSuppliers.length > 0) {
        setSuppliers(prev => {
          const mergedMap = new Map<string, Supplier>();
          prev.forEach(s => mergedMap.set(s.name.trim().toLowerCase(), s));
          remoteSuppliers.forEach(rs => {
            if (rs && rs.name) {
              mergedMap.set(rs.name.trim().toLowerCase(), rs);
            }
          });
          return Array.from(mergedMap.values());
        });
      }
    });

    // 4d. Iscrizione in tempo reale al Budget e Programma Annuale su Firestore (bilancio/corrente)
    const unsubscribeBudget = subscribeToLandingBudget((remoteBudget) => {
      const isFirstSnapshot = !hasLoadedRemoteBudgetRef.current;
      hasLoadedRemoteBudgetRef.current = true;
      if (!remoteBudget) {
        if (isFirstSnapshot) {
          const normalizedLocal = ensureRequiredProgrammaAnnualeChapters(budgetRef.current);
          saveLandingBudget(normalizedLocal).catch(() => {});
        }
        return;
      }
      const normalizedRemote = ensureRequiredProgrammaAnnualeChapters(remoteBudget);
      const addedMissingChapters =
        (remoteBudget.chapters?.length || 0) !== normalizedRemote.chapters.length;
      if (addedMissingChapters) {
        saveLandingBudget(normalizedRemote).catch(() => {});
      }
      if (JSON.stringify(budgetRef.current) !== JSON.stringify(normalizedRemote)) {
        budgetRef.current = normalizedRemote;
        setBudget(normalizedRemote);
        localStorage.setItem('magazzino_budget', JSON.stringify(normalizedRemote));
      }
    });

    // 5. Aggiornamento al focus della finestra (richieste, inventario, ordini e movimenti)
    const handleFocus = () => {
      fetchSharedRequests().then(sharedReqs => {
        if (sharedReqs && Array.isArray(sharedReqs) && sharedReqs.length > 0) {
          setRequests(sharedReqs);
        }
      });
      fetchLandingItems().then(remoteItems => {
        if (Array.isArray(remoteItems) && (remoteItems.length > 0 || pendingItemSavesRef.current.size > 0)) {
          const merged = mergeRemoteWithProtectedItems(remoteItems);
          setItems(merged);
          localStorage.setItem('magazzino_items', JSON.stringify(merged));
        }
      });
      fetchLandingOrders().then(remoteOrders => {
        if (Array.isArray(remoteOrders) && remoteOrders.length > 0) {
          setOrders(remoteOrders);
          localStorage.setItem('magazzino_orders', JSON.stringify(remoteOrders));
        }
      });
      fetchLandingMovements().then(remoteMovs => {
        if (Array.isArray(remoteMovs) && remoteMovs.length > 0) {
          setMovements(remoteMovs);
          localStorage.setItem('magazzino_movements', JSON.stringify(remoteMovs));
        }
      });
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      unsubscribeRequests();
      unsubscribeOrders();
      unsubscribeItems();
      unsubscribeMovements();
      unsubscribeNotifs();
      unsubscribeUsers();
      unsubscribeSuppliers();
      unsubscribeBudget();
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  // Riconciliazione automatica degli ordini già consegnati/scaricati (es. ordini DDT già chiusi ma non ancora in Firestore inventario)
  useEffect(() => {
    if (!remoteSyncReady.items || !remoteSyncReady.orders || !remoteSyncReady.requests) return;

    const pendingOrdersToSync = orders.filter(
      o => o.status === 'consegnato_caricato' && !o.stockSyncedToInventory && !reconciledOrderIdsRef.current.has(o.id)
    );
    if (pendingOrdersToSync.length === 0) return;

    const itemsToCreate: InventoryItem[] = [];
    const movementsToCreate: StockMovement[] = [];
    const orderIdsToMarkSynced: string[] = [];
    const reqIdsToClose: string[] = [];

    pendingOrdersToSync.forEach(order => {
      reconciledOrderIdsRef.current.add(order.id);
      orderIdsToMarkSynced.push(order.id);

      const candidateReqIds = new Set<string>([
        ...(order.requestIds || []),
        ...(order.requestId ? [order.requestId] : []),
        ...order.items.map(it => it.requestId).filter((id): id is string => Boolean(id)),
        ...requests.filter(r => r.associatedOrderId === order.id).map(r => r.id)
      ]);
      candidateReqIds.forEach(reqId => {
        const reqObj = requests.find(r => r.id === reqId);
        if (reqObj && reqObj.status !== 'ricevuta_caricata') {
          reqIdsToClose.push(reqId);
        }
      });

      order.items.forEach((ordItem, idx) => {
        if (ordItem.checked === false) return;

        const linkedReq = requests.find(
          r =>
            (ordItem.requestId && r.id === ordItem.requestId) ||
            (ordItem.requestCode && r.requestCode === ordItem.requestCode) ||
            (order.requestId && r.id === order.requestId) ||
            (r.associatedOrderId === order.id && r.itemName.trim().toLowerCase() === ordItem.name.trim().toLowerCase()) ||
            ((order.requestIds || []).includes(r.id) && r.itemName.trim().toLowerCase() === ordItem.name.trim().toLowerCase())
        );

        const rawBuilding =
          ordItem.targetBuilding && ordItem.targetBuilding !== 'Sede Centrale Cittadella'
            ? ordItem.targetBuilding
            : linkedReq?.targetBuilding || ordItem.targetBuilding || 'Magazzino Cittadella';
        const resolvedBuilding = normalizeBuildingName(rawBuilding);
        const resolvedCategory = ordItem.category || linkedReq?.category || 'cancelleria';
        const resolvedWarehouse = classifyWarehouse(
          resolvedBuilding || ordItem.targetCabinet,
          ordItem.name,
          resolvedCategory,
          ordItem.warehouse || linkedReq?.warehouse
        );
        const deliveryDate = order.actualDeliveryDate || order.checkedDate || order.orderDate || new Date().toISOString().split('T')[0];

        const deterministicId = `item-ord-${order.id}-${idx}`;
        const existingItem = items.find(
          it =>
            it.id === deterministicId ||
            (it.orderId === order.id && it.name.trim().toLowerCase() === ordItem.name.trim().toLowerCase())
        );

        if (existingItem) {
          if (existingItem.warehouse === 'cittadella' && resolvedWarehouse !== 'cittadella') {
            itemsToCreate.push({
              ...existingItem,
              building: resolvedBuilding,
              warehouse: resolvedWarehouse,
              location: ordItem.targetCabinet || WAREHOUSES[resolvedWarehouse].name
            });
          }
          return;
        }

        const newItem: InventoryItem = {
          id: deterministicId,
          code: order.orderNumber,
          orderNumber: order.orderNumber,
          orderDate: order.orderDate || deliveryDate,
          orderId: order.id,
          cigCode: order.cigCode,
          name: ordItem.name,
          category: resolvedCategory,
          quantity: ordItem.receivedQty ?? ordItem.quantity,
          minThreshold: 0,
          unit: ordItem.unit || linkedReq?.unit || 'pz',
          unitCostEstimate: ordItem.unitPrice || linkedReq?.estimatedUnitCost || 0,
          location: ordItem.targetCabinet || WAREHOUSES[resolvedWarehouse].name,
          building: resolvedBuilding,
          warehouse: resolvedWarehouse,
          supplierSuggested: order.supplierName,
          lastRestockedDate: deliveryDate,
          notes: `Buono d'Ordine ${order.orderNumber} (CIG: ${order.cigCode}) • ${order.supplierName}${order.ddtNumber ? ` • DDT n. ${order.ddtNumber}` : ''}`
        };

        itemsToCreate.push(newItem);

        const movId = `mov-ord-${order.id}-${idx}`;
        if (!movements.some(m => m.id === movId)) {
          movementsToCreate.push({
            id: movId,
            itemId: deterministicId,
            itemCode: order.orderNumber,
            itemName: ordItem.name,
            type: 'carico',
            quantity: ordItem.receivedQty ?? ordItem.quantity,
            date: deliveryDate.includes(' ') ? deliveryDate : `${deliveryDate} 09:00`,
            operator: order.checkedBy || order.createdBy || 'Magazzino',
            recipient: `${resolvedBuilding} (${newItem.location})`,
            reason: `Riallineamento automatico carico DDT${order.ddtNumber ? ` n. ${order.ddtNumber}` : ''} - Ordine ${order.orderNumber} (CIG ${order.cigCode}) - Fornitore: ${order.supplierName}`,
            warehouse: resolvedWarehouse
          });
        }
      });
    });

    if (itemsToCreate.length > 0) {
      setItems(prev => {
        const upsertsById = new Map(itemsToCreate.map(i => [i.id, i]));
        const updatedPrev = prev.map(i => upsertsById.get(i.id) || i);
        const existingIds = new Set(updatedPrev.map(i => i.id));
        const fresh = itemsToCreate.filter(i => !existingIds.has(i.id));
        return [...updatedPrev, ...fresh];
      });
      saveBatchLandingItems(itemsToCreate).catch(() => {});
    }

    if (movementsToCreate.length > 0) {
      setMovements(prev => {
        const existingIds = new Set(prev.map(m => m.id));
        const fresh = movementsToCreate.filter(m => !existingIds.has(m.id));
        return fresh.length > 0 ? [...fresh, ...prev] : prev;
      });
      saveBatchLandingMovements(movementsToCreate).catch(() => {});
    }

    if (reqIdsToClose.length > 0) {
      setRequests(prev =>
        prev.map(r =>
          reqIdsToClose.includes(r.id) ? { ...r, status: 'ricevuta_caricata', workflowState: 'CHIUSA' } : r
        )
      );
      reqIdsToClose.forEach(reqId => {
        updateSharedRequest(reqId, { status: 'ricevuta_caricata', workflowState: 'CHIUSA' }).catch(() => {});
      });
    }

    if (orderIdsToMarkSynced.length > 0) {
      setOrders(prev =>
        prev.map(o => (orderIdsToMarkSynced.includes(o.id) ? { ...o, stockSyncedToInventory: true } : o))
      );
      orderIdsToMarkSynced.forEach(ordId => {
        updateLandingOrder(ordId, { stockSyncedToInventory: true }).catch(() => {});
      });
    }
  }, [remoteSyncReady, orders, requests, items, movements]);

  // Pulizia automatica richieste da REQ-10 a REQ-23 già valorizzate e ordinate (rimozione da schermata valorizzazione / da ordinare)
  useEffect(() => {
    if (!remoteSyncReady.requests || requests.length === 0) return;

    const toMarkOrdered: ReintegrationRequest[] = [];
    requests.forEach(req => {
      if (reconciledReq12To23IdsRef.current.has(req.id)) return;
      if (sessionCreatedReqIdsRef.current.has(req.id)) return;
      const parts = parseRequestCodeParts(req.requestCode);
      if (!parts || parts.year !== 26 || parts.seq < 10 || parts.seq > 23) return;

      const wf = resolveWorkflowState(req);
      const stillOpenInValorizzazione =
        ['in_attesa_amministrativo', 'in_attesa_dsga', 'approvata'].includes(req.status) ||
        ['INVIATA_DA_MAGAZZINO', 'VERIFICATA_ASS_AMM', 'APPROVATA_DSGA'].includes(wf);
      if (!stillOpenInValorizzazione) return;

      reconciledReq12To23IdsRef.current.add(req.id);
      const updatedReq: ReintegrationRequest = {
        ...req,
        status: 'ordinata',
        workflowState: 'IN_ORDINE',
        quoteRequested: false,
        adminNotes: req.adminNotes || 'Già valorizzata e ordinata'
      };
      delete updatedReq.quoteRequestedAt;
      delete updatedReq.quoteRequestedSupplier;
      delete updatedReq.quoteProtocolNumber;
      toMarkOrdered.push(updatedReq);
    });

    if (toMarkOrdered.length === 0) return;

    const updatedById = new Map(toMarkOrdered.map(r => [r.id, r]));
    setRequests(prev => {
      const next = prev.map(r => updatedById.get(r.id) || r);
      try {
        localStorage.setItem('magazzino_requests', JSON.stringify(next));
      } catch {}
      return next;
    });

    saveBatchLandingRequests(toMarkOrdered).catch(() => {});

    toMarkOrdered.forEach(r => {
      updateSharedRequest(r.id, {
        status: 'ordinata',
        workflowState: 'IN_ORDINE',
        quoteRequested: false,
        adminNotes: r.adminNotes
      }).catch(() => {});
    });
  }, [remoteSyncReady.requests, requests]);

  // Salva o aggiorna un fornitore in memoria persistente (localStorage + Firestore)
  const handleSaveSupplier = (supplierInput: Omit<Supplier, 'id'> & { id?: string }): Supplier => {
    const cleanName = supplierInput.name.trim();
    const existing = suppliers.find(
      s =>
        (supplierInput.id && s.id === supplierInput.id) ||
        s.name.trim().toLowerCase() === cleanName.toLowerCase()
    );

    const savedSupplier: Supplier = existing
      ? {
          ...existing,
          ...supplierInput,
          id: existing.id,
          name: cleanName,
          piva: supplierInput.piva?.trim() || existing.piva || '',
          email: supplierInput.email?.trim() || existing.email || '',
          address: supplierInput.address?.trim() || existing.address,
          phone: supplierInput.phone?.trim() || existing.phone,
          mepaCode: supplierInput.mepaCode?.trim() || existing.mepaCode,
          category: supplierInput.category?.trim() || existing.category || 'Fornitore MePA / Accreditato'
        }
      : {
          id: supplierInput.id || `sup-${Date.now()}`,
          name: cleanName,
          piva: supplierInput.piva?.trim() || '',
          email: supplierInput.email?.trim() || '',
          address: supplierInput.address?.trim() || '',
          phone: supplierInput.phone?.trim() || '',
          mepaCode: supplierInput.mepaCode?.trim() || '',
          category: supplierInput.category?.trim() || 'Fornitore MePA / Accreditato',
          notes: supplierInput.notes?.trim() || 'Inserito da Ufficio Acquisti',
          addedDate: new Date().toISOString().split('T')[0]
        };

    setSuppliers(prev => {
      const idx = prev.findIndex(
        s => s.id === savedSupplier.id || s.name.trim().toLowerCase() === savedSupplier.name.trim().toLowerCase()
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = savedSupplier;
        return next;
      }
      return [...prev, savedSupplier];
    });

    saveLandingSupplier(savedSupplier);
    return savedSupplier;
  };

  // Helper to generate automated email alert when item is under threshold
  const triggerAutomatedLowStockEmail = (item: InventoryItem, currentStock: number) => {
    const timestampStr = new Date().toLocaleString('it-IT');
    const newEmail: EmailLogEntry = {
      id: `email-${Date.now()}`,
      timestamp: timestampStr,
      from: 'sistema-magazzino@istitutoscolastico.edu.it',
      to: [
        'magazzino@istitutoscolastico.edu.it',
        'ufficio.acquisti@istitutoscolastico.edu.it',
        'dsga@istitutoscolastico.edu.it'
      ],
      subject: `⚠️ [ALLARME SOTTOSCORTA] ${item.name} sotto soglia minima (${item.code})`,
      previewText: `Giacenza scesa a ${currentStock} ${item.unit} (Soglia minima configurata: ${item.minThreshold} ${item.unit}). Notifica automatica inviata ai responsabili.`,
      itemCode: item.code,
      itemName: item.name,
      currentStock,
      minThreshold: item.minThreshold,
      unit: item.unit,
      building: item.building,
      htmlContent: `<div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
        <div style="background-color: #dc2626; color: white; padding: 16px 20px;">
          <h2 style="margin: 0; font-size: 18px;">⚠️ AVVISO AUTOMATICO SOTTOSCORTA - MAGAZZINO SCOLASTICO</h2>
          <p style="margin: 4px 0 0 0; font-size: 12px; opacity: 0.9;">I.S.I.S. "Leopoldo II di Lorena" • P.IVA: 00224160531 • Codice Univoco Ufficio: UFT7MY</p>
        </div>
        <div style="padding: 20px;">
          <p>Gentili Responsabili,</p>
          <p>si comunica che a seguito di una movimentazione di scarico, la giacenza dell'articolo sotto indicato è <strong>scesa sotto la soglia minima di sicurezza</strong>:</p>
          <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px;">
            <tr style="background-color: #f8fafc; border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 8px; font-weight: bold; width: 40%;">Codice Articolo:</td>
              <td style="padding: 8px; font-family: monospace; color: #dc2626; font-weight: bold;">${item.code}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 8px; font-weight: bold;">Descrizione Bene:</td>
              <td style="padding: 8px;">${item.name}</td>
            </tr>
            <tr style="background-color: #f8fafc; border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 8px; font-weight: bold;">Plesso / Ubicazione:</td>
              <td style="padding: 8px;">${item.building} (${item.location})</td>
            </tr>
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 8px; font-weight: bold;">Giacenza Attuale:</td>
              <td style="padding: 8px; color: #dc2626; font-size: 16px; font-weight: bold;">${currentStock} ${item.unit}</td>
            </tr>
            <tr style="background-color: #f8fafc; border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 8px; font-weight: bold;">Soglia Minima Stabilita:</td>
              <td style="padding: 8px; font-weight: bold;">${item.minThreshold} ${item.unit}</td>
            </tr>
          </table>
          <p style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 12px; font-size: 13px; color: #991b1b;">
            <strong>Azione richiesta:</strong> Il Referente di Magazzino è invitato a inserire la richiesta formale di reintegro nel portale gestionale per la conseguente autorizzazione del DSGA e l'ordine d'acquisto.
          </p>
        </div>
        <div style="background-color: #f1f5f9; padding: 12px 20px; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0;">
          I.S.I.S. "Leopoldo II di Lorena" — P.IVA: 00224160531 • Codice Univoco Ufficio: UFT7MY • PEO: gris00600c@istruzione.it • PEC: gris00600c@pec.istruzione.it
        </div>
      </div>`,
      read: false
    };

    setEmails(prev => [newEmail, ...prev]);

    // Also add system notification
    const newNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      title: `Allarme Sottoscorta: ${item.name}`,
      message: `Giacenza a ${currentStock} ${item.unit} (Soglia: ${item.minThreshold}). Email automatica recapitata a Referente, Acquisti e DSGA/DS.`,
      type: 'sottoscorta',
      timestamp: timestampStr.split(',')[0],
      isRead: false,
      targetRoles: ['referente', 'ufficio_acquisti', 'dsga', 'ds'],
      relatedItemId: item.id
    };

    setNotifications(prev => [newNotif, ...prev]);

    showToast(
      '⚠️ Allarme Sottoscorta Rilevato!',
      `Lo stock di "${item.name}" è sceso a ${currentStock} ${item.unit}. Inviata email automatica ai 3 responsabili (Referente, Acquisti, DSGA).`,
      'email'
    );
  };

  // Stock movement handler (Carico / Scarico)
  const handleConfirmMovement = (
    targetItem: InventoryItem,
    type: MovementType,
    quantity: number,
    recipient: string,
    reason: string,
    deliveryDate?: string,
    recipientName?: string
  ) => {
    const operator = authenticatedUser?.name || USER_PROFILES[currentRole].name;
    const newQuantity = type === 'scarico' 
      ? Math.max(0, targetItem.quantity - quantity)
      : targetItem.quantity + quantity;

    const updatedItem: InventoryItem = { ...targetItem, quantity: newQuantity };

    // Keep pending sync reference until Firestore confirms write
    pendingItemSavesRef.current.set(updatedItem.id, updatedItem);

    // Update item stock in state and Firestore (keeps item visible even at 0 qty)
    setItems(prevItems => 
      prevItems.map(item => 
        item.id === targetItem.id 
          ? updatedItem 
          : item
      )
    );
    saveLandingItem(updatedItem).then((ok) => {
      if (ok) pendingItemSavesRef.current.delete(updatedItem.id);
    }).catch(() => {});

    // Record movement with explicit deliveryDate and employee recipientName
    const nowTime = new Date().toISOString().substring(11, 16);
    const effectiveDeliveryDate = deliveryDate || new Date().toISOString().split('T')[0];
    const movementDateTime = `${effectiveDeliveryDate} ${nowTime}`;
    const movementWarehouse = targetItem.warehouse || classifyWarehouse(targetItem.building || targetItem.location || recipient, targetItem.name, targetItem.category);
    const newMovement: StockMovement = {
      id: `mov-${Date.now()}`,
      itemId: targetItem.id,
      itemCode: targetItem.code,
      itemName: targetItem.name,
      type,
      quantity,
      unit: targetItem.unit,
      date: movementDateTime,
      deliveryDate: effectiveDeliveryDate,
      operator,
      recipient,
      recipientName: recipientName || recipient,
      reason,
      warehouse: movementWarehouse
    };

    setMovements(prev => [newMovement, ...prev]);
    saveLandingMovement(newMovement).catch(() => {});

    // Check if under threshold triggered
    if (type === 'scarico' && newQuantity <= targetItem.minThreshold) {
      triggerAutomatedLowStockEmail(targetItem, newQuantity);
    } else {
      showToast(
        type === 'scarico' ? 'Scarico e Consegna Registrati' : 'Carico Registrato',
        type === 'scarico'
          ? `Scaricati ${quantity} ${targetItem.unit} di "${targetItem.name}" per ${recipientName || recipient} (Data: ${new Date(`${effectiveDeliveryDate}T00:00:00`).toLocaleDateString('it-IT')}). Nuova giacenza: ${newQuantity} ${targetItem.unit}.`
          : `Movimentati ${quantity} ${targetItem.unit} per "${targetItem.name}". Nuova giacenza: ${newQuantity} ${targetItem.unit}.`,
        'success'
      );
    }
  };

  // Add new item to inventory (Integra Magazzino - sempre permanente nelle scorte, mai cancellabile)
  const handleAddItem = (itemData: Omit<InventoryItem, 'id' | 'lastRestockedDate'>) => {
    const itemWarehouse = classifyWarehouse(itemData.building || itemData.location, itemData.name, itemData.category, itemData.warehouse);
    const operatorName = authenticatedUser?.name || USER_PROFILES[currentRole].name;
    const nowIso = new Date().toISOString();
    const newItem: InventoryItem = {
      ...itemData,
      id: `item-${Date.now()}`,
      lastRestockedDate: nowIso.split('T')[0],
      warehouse: itemWarehouse,
      isWarehouseIntegration: true,
      integratedBy: operatorName,
      integratedAt: nowIso
    };

    pendingItemSavesRef.current.set(newItem.id, newItem);
    setLastIntegratedItemId(newItem.id);

    setItems(prev => {
      const next = [newItem, ...prev];
      try {
        localStorage.setItem('magazzino_items', JSON.stringify(next));
      } catch {}
      return next;
    });

    try {
      const existingProtRaw = localStorage.getItem(PROTECTED_INTEGRATION_LOCAL_KEY);
      const existingProt: InventoryItem[] = existingProtRaw ? JSON.parse(existingProtRaw) : [];
      const nextProt = [newItem, ...(Array.isArray(existingProt) ? existingProt.filter(p => p.id !== newItem.id) : [])];
      localStorage.setItem(PROTECTED_INTEGRATION_LOCAL_KEY, JSON.stringify(nextProt));
    } catch {}

    saveLandingItem(newItem).then((ok) => {
      if (ok) {
        pendingItemSavesRef.current.delete(newItem.id);
      }
    }).catch(() => {});

    // Log initial stock creation movement if qty > 0
    if (newItem.quantity > 0) {
      const initMovement: StockMovement = {
        id: `mov-${Date.now()}`,
        itemId: newItem.id,
        itemCode: newItem.code,
        itemName: newItem.name,
        type: 'carico',
        quantity: newItem.quantity,
        unit: newItem.unit,
        date: nowIso.replace('T', ' ').substring(0, 16),
        operator: operatorName,
        recipient: newItem.building,
        reason: 'Integrazione magazzino: salvataggio permanente bene nelle scorte',
        warehouse: itemWarehouse
      };
      setMovements(prev => [initMovement, ...prev]);
      saveLandingMovement(initMovement).catch(() => {});
    }

    showToast(
      'Bene Salvato nelle Scorte di Magazzino',
      `"${newItem.name}" (${newItem.quantity} ${newItem.unit}) è ora visibile nelle scorte di ${newItem.building} ed è protetto da cancellazione.`,
      'success'
    );
  };

  // Create Reintegration Request ("Cose da Integrare" - Referente di magazzino)
  // Flusso 1: Magazziniere inserisce bene, categoria, quantità e u.m. (senza costi) -> Stato: in_attesa_amministrativo
  const handleCreateReintegration = (
    reqData: Omit<ReintegrationRequest, 'id' | 'requestCode' | 'requestedDate' | 'status'>
  ) => {
    const requestCode = getNextRequestCode(requests);
    const requestedDate = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const requester = authenticatedUser?.name || reqData.requestedBy || 'Operatore';
    const userEmail = authenticatedUser?.email || reqData.requestedByEmail || 'magazzino@isisleopoldo2dilorena.edu.it';
    const reqWarehouse = reqData.warehouse || classifyWarehouse(reqData.targetBuilding);

    const newReq: ReintegrationRequest = {
      ...reqData,
      id: `req-${Date.now()}`,
      requestCode,
      requestedDate,
      requestedBy: requester,
      requestedByEmail: userEmail,
      warehouse: reqWarehouse,
      status: 'in_attesa_amministrativo',
      workflowState: 'INVIATA_DA_MAGAZZINO'
    };

    sessionCreatedReqIdsRef.current.add(newReq.id);
    setRequests(prev => [newReq, ...prev]);
    // Salva immediatamente sul server condiviso accessibile da tutti i computer/profili
    postSharedRequest(newReq);

    // Notifica Ufficio Acquisti, DSGA e DS per quantificazione Costo + IVA
    const adminNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      title: `Nuova Richiesta da Magazzino: ${newReq.requestCode}`,
      message: `${newReq.requestedBy} ha inoltrato la richiesta per "${newReq.itemName}" (Q.tà: ${newReq.requestedQty} ${newReq.unit}). Compare in "Da Valorizzare" di Ufficio Acquisti per quantificazione Costo + IVA.`,
      type: 'approvazione',
      timestamp: 'Ora',
      isRead: false,
      targetRoles: ['ufficio_acquisti', 'dsga', 'ds'],
      relatedRequestId: newReq.id
    };

    // Notifica logistica pulita per il Magazziniere (senza riferimenti economici/IVA)
    const refNotif: AppNotification = {
      id: `notif-ref-${Date.now()}`,
      title: `Richiesta Inviata: ${newReq.requestCode}`,
      message: `${newReq.requestedBy} ha trasmesso la richiesta per "${newReq.itemName}" (${newReq.requestedQty} ${newReq.unit}) all'Ufficio Acquisti.`,
      type: 'approvazione',
      timestamp: 'Ora',
      isRead: false,
      targetRoles: ['referente'],
      relatedRequestId: newReq.id
    };

    setNotifications(prev => [adminNotif, refNotif, ...prev]);
    saveLandingNotification(adminNotif);
    saveLandingNotification(refNotif);

    showToast(
      'Richiesta Inviata a Ufficio Acquisti',
      currentRole === 'referente'
        ? `La richiesta per "${newReq.itemName}" (${newReq.requestedQty} ${newReq.unit}) è stata trasmessa all'Ufficio Acquisti.`
        : `La scheda per "${newReq.itemName}" (${newReq.requestedQty} ${newReq.unit}) è stata trasmessa da ${requester} a Ufficio Acquisti per la quantificazione con Costo + IVA.`,
      'success'
    );
  };

  // Create Batch Reintegration Requests (Scheda con più richieste + Importazione PDF cronologica)
  const handleBatchCreateRequests = async (batch: BulkSubmittedRequest[]) => {
    if (!batch || batch.length === 0) return;

    // Sincronizza eventuali richieste appena inserite manualmente su altri dispositivi prima di calcolare il progressivo
    let remoteReqs: ReintegrationRequest[] | null = null;
    try {
      remoteReqs = await Promise.race([
        fetchSharedRequests(),
        new Promise<null>(resolve => setTimeout(() => resolve(null), 1200))
      ]);
    } catch {
      remoteReqs = null;
    }

    const mergedExistingMap = new Map<string, ReintegrationRequest>();
    requests.forEach(r => mergedExistingMap.set(r.id, r));
    if (Array.isArray(remoteReqs)) {
      remoteReqs.forEach(r => mergedExistingMap.set(r.id, r));
    }

    const currentReqs = Array.from(mergedExistingMap.values());
    const highestBefore = getHighestRequestNumber(currentReqs);

    // Calcola il timestamp base strettamente successivo all'ultima richiesta esistente
    let maxExistingMs = Date.now();
    currentReqs.forEach(r => {
      if (!r.requestedDate) return;
      const isoLike = r.requestedDate.trim().replace(' ', 'T');
      const parsedMs = Date.parse(isoLike.endsWith('Z') ? isoLike : `${isoLike}Z`);
      if (!Number.isNaN(parsedMs) && parsedMs >= maxExistingMs) {
        maxExistingMs = parsedMs + 1000;
      }
    });

    const requester = authenticatedUser?.name || 'Operatore';
    const userEmail = authenticatedUser?.email || 'magazzino@isisleopoldo2dilorena.edu.it';

    const newRequests: ReintegrationRequest[] = batch.map((item, idx) => {
      const code = getNextRequestCode(currentReqs);
      const itemWh = item.warehouse || classifyWarehouse(item.targetBuilding);
      const sequentialDate = new Date(maxExistingMs + idx * 1000)
        .toISOString()
        .replace('T', ' ')
        .substring(0, 19);

      const newReq: ReintegrationRequest = {
        ...item,
        id: `req-${maxExistingMs}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
        requestCode: code,
        requestedDate: item.requestedDate || sequentialDate,
        requestedBy: item.requestedBy || requester,
        requestedByEmail: userEmail,
        warehouse: itemWh,
        status: 'in_attesa_amministrativo',
        workflowState: 'INVIATA_DA_MAGAZZINO'
      };
      currentReqs.push(newReq);
      sessionCreatedReqIdsRef.current.add(newReq.id);
      return newReq;
    });

    setRequests(prev => {
      const nextMap = new Map<string, ReintegrationRequest>();
      prev.forEach(r => nextMap.set(r.id, r));
      newRequests.forEach(r => nextMap.set(r.id, r));
      return Array.from(nextMap.values()).sort(compareRequestsChronologicalDesc);
    });
    // Salva immediatamente il batch sul server condiviso e Firestore
    postBatchSharedRequests(newRequests);

    const firstCode = newRequests[0]?.requestCode || '';
    const lastCode = newRequests[newRequests.length - 1]?.requestCode || '';
    const rangeLabel =
      newRequests.length === 1
        ? firstCode
        : `da ${firstCode} a ${lastCode}`;
    const prevLabel = highestBefore > 0 ? ` (in coda dopo ${formatRequestCode(highestBefore)})` : '';

    // Notifica Ufficio Acquisti, DSGA e DS per quantificazione Costo + IVA
    const adminNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      title: `Scheda Magazzino Inviata: ${rangeLabel}`,
      message: `${newRequests.length} richieste inoltrate (${rangeLabel})${prevLabel}. Pronte per la quantificazione con Costo + IVA.`,
      type: 'approvazione',
      timestamp: 'Ora',
      isRead: false,
      targetRoles: ['ufficio_acquisti', 'dsga', 'ds'],
      relatedRequestId: newRequests[0]?.id
    };
    const refNotif: AppNotification = {
      id: `notif-ref-${Date.now()}`,
      title: `Scheda Magazzino Inviata: ${rangeLabel}`,
      message: `Richieste di rifornimento (${rangeLabel})${prevLabel} inoltrate all'Ufficio Acquisti.`,
      type: 'approvazione',
      timestamp: 'Ora',
      isRead: false,
      targetRoles: ['referente'],
      relatedRequestId: newRequests[0]?.id
    };
    setNotifications(prev => [adminNotif, refNotif, ...prev]);
    saveLandingNotification(adminNotif);
    saveLandingNotification(refNotif);

    showToast(
      'Scheda Cumulativa Integrata e Inviata',
      `Generate ${newRequests.length} richieste (${rangeLabel})${prevLabel} per l'Ufficio Acquisti.`,
      'success'
    );
  };

  // Flusso 2: L'Amministrativo inserisce Quantità, Costo Unitario + IVA e manda al DSGA per approvazione
  const handlePriceRequest = (
    requestId: string,
    pricing: {
      quantity?: number;
      unitCost: number;
      ivaRate: number;
      supplierSuggested?: string;
      notes?: string;
    }
  ) => {
    const pricedDate = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const targetReq = requests.find(r => r.id === requestId);
    if (!targetReq) return;

    const finalQty = pricing.quantity && pricing.quantity > 0 ? pricing.quantity : targetReq.requestedQty;
    const subtotal = Number((pricing.unitCost * finalQty).toFixed(2));
    const ivaAmount = Number((subtotal * (pricing.ivaRate / 100)).toFixed(2));
    const total = Number((subtotal + ivaAmount).toFixed(2));

    setRequests(prev =>
      prev.map(r => {
        if (r.id !== requestId) return r;
        const cleaned = { ...r };
        delete cleaned.quoteRequestedAt;
        delete cleaned.quoteRequestedSupplier;
        delete cleaned.quoteProtocolNumber;
        return {
          ...cleaned,
          requestedQty: finalQty,
          status: 'in_attesa_dsga',
          workflowState: 'VERIFICATA_ASS_AMM',
          estimatedUnitCost: pricing.unitCost,
          ivaRate: pricing.ivaRate,
          ivaAmount,
          estimatedSubtotal: subtotal,
          estimatedTotal: total,
          adminSupplierSuggested: pricing.supplierSuggested,
          adminNotes: pricing.notes,
          adminPricedBy: authenticatedUser ? `${authenticatedUser.name} (${authenticatedUser.roleTitle || 'Ufficio Acquisti'})` : 'Assistente Amministrativo (Ufficio Acquisti)',
          adminPricedDate: pricedDate,
          quoteRequested: false
        };
      })
    );

    // Salva l'aggiornamento del prezzo e quantità sul server condiviso rimuovendo il flag preventivo
    updateSharedRequest(requestId, {
      requestedQty: finalQty,
      status: 'in_attesa_dsga',
      workflowState: 'VERIFICATA_ASS_AMM',
      estimatedUnitCost: pricing.unitCost,
      ivaRate: pricing.ivaRate,
      ivaAmount,
      estimatedSubtotal: subtotal,
      estimatedTotal: total,
      adminSupplierSuggested: pricing.supplierSuggested,
      adminNotes: pricing.notes,
      adminPricedBy: authenticatedUser ? `${authenticatedUser.name} (${authenticatedUser.roleTitle || 'Ufficio Acquisti'})` : 'Assistente Amministrativo (Ufficio Acquisti)',
      adminPricedDate: pricedDate,
      quoteRequested: false,
      quoteRequestedAt: undefined,
      quoteRequestedSupplier: undefined,
      quoteProtocolNumber: undefined
    });

    // Notifica visibile a Ufficio Acquisti, DSGA e DS (escluso Magazziniere)
    const notif: AppNotification = {
      id: `notif-${Date.now()}`,
      title: `Richiesta Valorizzata: ${targetReq.requestCode} (€ ${total.toFixed(2)})`,
      message: `Quantificata per "${targetReq.itemName}" (Q.tà: ${finalQty} ${targetReq.unit} × € ${pricing.unitCost.toFixed(2)} + IVA ${pricing.ivaRate}% = Totale € ${total.toFixed(2)}). Trasmessa al DSGA per visto e firma su capitolo di bilancio.`,
      type: 'approvazione',
      timestamp: 'Ora',
      isRead: false,
      targetRoles: ['ufficio_acquisti', 'dsga', 'ds'],
      relatedRequestId: requestId
    };

    setNotifications(prev => [notif, ...prev]);
    saveLandingNotification(notif);

    showToast(
      'Preventivo Inviato al DSGA',
      `Richiesta ${targetReq.requestCode} per "${targetReq.itemName}" (${finalQty} ${targetReq.unit}) quantificata a € ${total.toFixed(2)} (IVA compresa) e inoltrata alla firma del DSGA.`,
      'success'
    );
  };

  // Flusso 3 & 4: Il DSGA inserisce il capitolo e approva. Il budget viene scalato anche sul capitolo di spesa.
  // Approvato dal DSGA va all'amministrativo che fa ordine e spedisce.
  const handleApproveRequest = (
    requestId: string, 
    chapter: string, 
    notes: string = 'Autorizzato con visto di copertura finanziaria sul Programma Annuale'
  ) => {
    const decisionDate = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const targetReq = requests.find(r => r.id === requestId);
    if (!targetReq) return;

    const amountToScale = targetReq.estimatedTotal || 0;

    setRequests(prev => 
      prev.map(r => 
        r.id === requestId 
          ? { 
              ...r, 
              status: 'approvata', 
              workflowState: 'APPROVATA_DSGA',
              dsgaDecisionDate: decisionDate, 
              dsgaCapitoloSpesa: chapter, 
              dsgaNotes: notes,
              dsgaApprovedBy: authenticatedUser ? `${authenticatedUser.name} (${authenticatedUser.roleTitle || 'DSGA'})` : 'Francesco De Luca (DSGA)',
              preScaledBudgetAmount: amountToScale,
              preScaledBudgetChapter: chapter
            } 
          : r
      )
    );

    // Salva approvazione su server condiviso
    updateSharedRequest(requestId, {
      status: 'approvata', 
      workflowState: 'APPROVATA_DSGA',
      dsgaDecisionDate: decisionDate, 
      dsgaCapitoloSpesa: chapter, 
      dsgaNotes: notes,
      dsgaApprovedBy: authenticatedUser ? `${authenticatedUser.name} (${authenticatedUser.roleTitle || 'DSGA'})` : 'Francesco De Luca (DSGA)',
      preScaledBudgetAmount: amountToScale,
      preScaledBudgetChapter: chapter
    });

    // Scala il budget generale e la corrispondente voce del Programma Annuale (pre-impegno DSGA)
    if (amountToScale > 0) {
      updateAndPersistBudget(prevBudget => {
        const chIdx = findMatchingChapterIndex(prevBudget.chapters, chapter);
        const updatedChapters = prevBudget.chapters.map((ch, idx) =>
          idx === chIdx
            ? { ...ch, spent: Number((ch.spent + amountToScale).toFixed(2)) }
            : ch
        );
        const newTotalSpent = Number((prevBudget.totalSpent + amountToScale).toFixed(2));
        return {
          ...prevBudget,
          totalSpent: newTotalSpent,
          chapters: updatedChapters
        };
      });
    }

    // Notifica contabile per Ufficio Acquisti, DSGA e DS + notifica logistica pulita per Magazziniere
    const adminNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      title: `Richiesta Approvata dal DSGA (${targetReq.requestCode})`,
      message: `Il DSGA ha approvato la spesa di € ${amountToScale.toFixed(2)} per "${targetReq.itemName}" sul capitolo "${chapter}". Pronta per l'emissione dell'ordine CIG a Ufficio Acquisti.`,
      type: 'ordine',
      timestamp: 'Ora',
      isRead: false,
      targetRoles: ['ufficio_acquisti', 'dsga', 'ds'],
      relatedRequestId: requestId
    };
    const refNotif: AppNotification = {
      id: `notif-ref-${Date.now()}`,
      title: `Richiesta Approvata: ${targetReq.requestCode}`,
      message: `La richiesta per "${targetReq.itemName}" (${targetReq.requestedQty} ${targetReq.unit}) è stata approvata e presa in carico dall'Ufficio Acquisti.`,
      type: 'ordine',
      timestamp: 'Ora',
      isRead: false,
      targetRoles: ['referente'],
      relatedRequestId: requestId
    };

    setNotifications(prev => [adminNotif, refNotif, ...prev]);
    saveLandingNotification(adminNotif);
    saveLandingNotification(refNotif);

    showToast(
      'Spesa Approvata dal DSGA & Capitolo Scalato',
      `Richiesta ${targetReq.requestCode} approvata dal DSGA. Scalati € ${amountToScale.toFixed(2)} dal capitolo "${chapter}". Pronta per ordine CIG.`,
      'success'
    );
  };

  // DSGA Reject Handler
  const handleRejectRequest = (requestId: string, notes: string) => {
    const decisionDate = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const targetReq = requests.find(r => r.id === requestId);

    setRequests(prev => 
      prev.map(r => 
        r.id === requestId 
          ? { 
              ...r, 
              status: 'rifiutata', 
              workflowState: 'RESPINTA',
              dsgaDecisionDate: decisionDate, 
              dsgaNotes: notes,
              dsgaRejectedBy: authenticatedUser ? `${authenticatedUser.name} (${authenticatedUser.roleTitle || 'DSGA'})` : 'Francesco De Luca (DSGA)'
            } 
          : r
      )
    );

    updateSharedRequest(requestId, {
      status: 'rifiutata', 
      workflowState: 'RESPINTA',
      dsgaDecisionDate: decisionDate, 
      dsgaNotes: notes,
      dsgaRejectedBy: authenticatedUser ? `${authenticatedUser.name} (${authenticatedUser.roleTitle || 'DSGA'})` : 'Francesco De Luca (DSGA)'
    });

    const notif: AppNotification = {
      id: `notif-${Date.now()}`,
      title: `Richiesta Non Approvata: ${targetReq?.requestCode || ''}`,
      message: `La richiesta per "${targetReq?.itemName || ''}" è stata respinta dal DSGA. Motivazione: ${notes}.`,
      type: 'approvazione',
      timestamp: 'Ora',
      isRead: false,
      targetRoles: ['referente', 'ufficio_acquisti', 'dsga', 'ds'],
      relatedRequestId: requestId
    };
    setNotifications(prev => [notif, ...prev]);
    saveLandingNotification(notif);

    showToast(
      'Richiesta Respinta dal DSGA',
      `La proposta è stata rigettata. Note registrate negli atti di magazzino.`,
      'info'
    );
  };

  // Ufficio Acquisti: Contrassegna richieste come preventivo scaricato (non più flaggabili)
  const handleMarkQuotesDownloaded = (
    requestIds: string[], 
    quoteInfo: { date: string; supplier: string; protocol: string }
  ) => {
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    setRequests(prev =>
      prev.map(r => {
        if (!requestIds.includes(r.id)) return r;
        return {
          ...r,
          quoteRequested: true,
          quoteRequestedAt: now,
          quoteRequestedSupplier: quoteInfo.supplier,
          quoteProtocolNumber: quoteInfo.protocol
        };
      })
    );

    requestIds.forEach(id => {
      updateSharedRequest(id, {
        quoteRequested: true,
        quoteRequestedAt: now,
        quoteRequestedSupplier: quoteInfo.supplier,
        quoteProtocolNumber: quoteInfo.protocol
      });
    });

    showToast(
      'Preventivo Word Scaricato',
      `Richiesta di preventivo (${quoteInfo.protocol}) generata per ${requestIds.length} ${requestIds.length === 1 ? 'articolo' : 'articoli'}. Le righe sono state bloccate.`,
      'info'
    );
  };

  // Ufficio Acquisti / DSGA: Annulla richiesta preventivo (la richiesta torna selezionabile e flaggabile)
  const handleCancelQuoteRequest = (requestId: string) => {
    const target = requests.find(r => r.id === requestId);
    setRequests(prev =>
      prev.map(r => {
        if (r.id !== requestId) return r;
        const updated = { ...r };
        delete updated.quoteRequested;
        delete updated.quoteRequestedAt;
        delete updated.quoteRequestedSupplier;
        delete updated.quoteProtocolNumber;
        return {
          ...updated,
          quoteRequested: false
        };
      })
    );

    updateSharedRequest(requestId, {
      quoteRequested: false,
      quoteRequestedAt: undefined,
      quoteRequestedSupplier: undefined,
      quoteProtocolNumber: undefined
    });

    showToast(
      'Richiesta Preventivo Annullata',
      `La richiesta per "${target?.itemName || requestId}" è stata sbloccata ed è nuovamente flaggabile.`,
      'info'
    );
  };

  // Segna richiesta come già valorizzata e ordinata (la rimuove dalla schermata valorizzazione mantenendo la numerazione progressiva)
  const handleMarkRequestAsOrdered = (requestId: string) => {
    const target = requests.find(r => r.id === requestId);
    if (!target) return;

    setRequests(prev => {
      const next = prev.map(r => {
        if (r.id !== requestId) return r;
        const cleaned = { ...r };
        delete cleaned.quoteRequestedAt;
        delete cleaned.quoteRequestedSupplier;
        delete cleaned.quoteProtocolNumber;
        return {
          ...cleaned,
          status: 'ordinata' as const,
          workflowState: 'IN_ORDINE' as const,
          quoteRequested: false,
          adminNotes: r.adminNotes || 'Già valorizzata e ordinata'
        };
      });
      try {
        localStorage.setItem('magazzino_requests', JSON.stringify(next));
      } catch {}
      return next;
    });

    updateSharedRequest(requestId, {
      status: 'ordinata',
      workflowState: 'IN_ORDINE',
      quoteRequested: false,
      adminNotes: target.adminNotes || 'Già valorizzata e ordinata'
    });

    showToast(
      'Rimossa dalla Valorizzazione',
      `La richiesta ${target.requestCode} ("${target.itemName}") è stata archiviata come già valorizzata e ordinata.`,
      'success'
    );
  };

  // Elimina definitivamente una richiesta dalla schermata valorizzazione / archivio richieste
  const handleDeleteRequest = (requestId: string) => {
    const target = requests.find(r => r.id === requestId);
    setRequests(prev => {
      const next = prev.filter(r => r.id !== requestId);
      try {
        localStorage.setItem('magazzino_requests', JSON.stringify(next));
      } catch {}
      return next;
    });

    deleteSharedRequest(requestId);

    showToast(
      'Richiesta Cancellata',
      `La richiesta ${target?.requestCode || ''} ${target?.itemName ? `("${target.itemName}") ` : ''}è stata eliminata.`,
      'info'
    );
  };

  // Create Purchase Order (Ufficio Acquisti)
  const handleCreateOrder = (orderData: Omit<PurchaseOrder, 'id'>) => {
    const creator = authenticatedUser 
      ? `${authenticatedUser.name} (${authenticatedUser.roleTitle || 'Ufficio Acquisti'})` 
      : (orderData.createdBy || 'Assistente Amministrativo (Ufficio Acquisti)');

    const newOrder: PurchaseOrder = {
      ...orderData,
      createdBy: creator,
      id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    };

    setOrders(prev => [newOrder, ...prev]);
    saveLandingOrder(newOrder);

    // Mark all associated requests (single or collective) as 'ordinata' (IN_ORDINE) and remove any quote flag
    const linkedRequestIds = Array.from(
      new Set([
        ...(newOrder.requestIds || []),
        ...(newOrder.requestId ? [newOrder.requestId] : []),
        ...newOrder.items.map(it => it.requestId).filter((id): id is string => Boolean(id))
      ])
    );

    if (linkedRequestIds.length > 0) {
      setRequests(prev =>
        prev.map(r => {
          if (!linkedRequestIds.includes(r.id)) return r;
          const cleaned = { ...r };
          delete cleaned.quoteRequestedAt;
          delete cleaned.quoteRequestedSupplier;
          delete cleaned.quoteProtocolNumber;
          return {
            ...cleaned,
            status: 'ordinata',
            workflowState: 'IN_ORDINE',
            associatedOrderId: newOrder.id,
            quoteRequested: false
          };
        })
      );

      linkedRequestIds.forEach(reqId => {
        updateSharedRequest(reqId, {
          status: 'ordinata',
          workflowState: 'IN_ORDINE',
          associatedOrderId: newOrder.id,
          quoteRequested: false,
          quoteRequestedAt: null as any,
          quoteRequestedSupplier: null as any,
          quoteProtocolNumber: null as any
        });
      });
    }

    // Update school budget committed expenses
    updateAndPersistBudget(prev => ({
      ...prev,
      totalCommitted: Number(((prev.totalCommitted || 0) + newOrder.totalAmount).toFixed(2))
    }));

    // Notifica emissione ordine (economica/CIG per Ufficio Acquisti/DSGA/DS, logistica per Magazziniere)
    const adminNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      title: `Ordine Fornitore Emesso: ${newOrder.orderNumber}`,
      message: `Ordine emesso dall'Assistente Amministrativo per "${newOrder.supplierName}" (CIG: ${newOrder.cigCode}, Totale: € ${newOrder.totalAmount.toFixed(2)}). Merce in attesa di arrivo al magazzino.`,
      type: 'ordine',
      timestamp: 'Ora',
      isRead: false,
      targetRoles: ['ufficio_acquisti', 'dsga', 'ds'],
      relatedOrderId: newOrder.id
    };
    const refNotif: AppNotification = {
      id: `notif-ref-${Date.now()}`,
      title: `Nuova Consegna in Arrivo: ${newOrder.orderNumber}`,
      message: `Disposto rifornimento presso "${newOrder.supplierName}". Merce in attesa di arrivo al magazzino per controllo bolla DDT.`,
      type: 'ordine',
      timestamp: 'Ora',
      isRead: false,
      targetRoles: ['referente'],
      relatedOrderId: newOrder.id
    };
    setNotifications(prev => [adminNotif, refNotif, ...prev]);
    saveLandingNotification(adminNotif);
    saveLandingNotification(refNotif);

    showToast(
      'Ordine CIG Fornitore Emesso',
      `Ordine ${newOrder.orderNumber} con CIG ${newOrder.cigCode} trasmesso a "${newOrder.supplierName}".`,
      'success'
    );
  };

  // Modifica Ordine Esistente o Bozza Salvata (Ufficio Acquisti / DSGA / Editor)
  const handleUpdateOrder = (updatedOrder: PurchaseOrder) => {
    const prevOrder = orders.find(o => o.id === updatedOrder.id);
    if (!prevOrder) return;

    const isDraftSave =
      prevOrder.status === 'in_attesa_approvazione' &&
      updatedOrder.status === 'in_attesa_approvazione';
    const isPromotingDraftToSent =
      prevOrder.status === 'in_attesa_approvazione' &&
      updatedOrder.status === 'inviato_fornitore';

    const amountDelta = isDraftSave
      ? 0
      : isPromotingDraftToSent
      ? updatedOrder.totalAmount
      : Number((updatedOrder.totalAmount - prevOrder.totalAmount).toFixed(2));

    const newLinkedIdsForBudget = Array.from(
      new Set([
        ...(updatedOrder.requestIds || []),
        ...(updatedOrder.requestId ? [updatedOrder.requestId] : []),
        ...updatedOrder.items.map(it => it.requestId).filter((id): id is string => Boolean(id))
      ])
    );

    let finalUpdatedOrder: PurchaseOrder = updatedOrder;
    if (updatedOrder.status === 'consegnato_caricato') {
      const linkedReqs = requests.filter(r => newLinkedIdsForBudget.includes(r.id));
      const orderWithPrevBudgetMeta: PurchaseOrder = {
        ...updatedOrder,
        budgetDeducted: prevOrder.budgetDeducted,
        budgetDeductedAmount: prevOrder.budgetDeductedAmount,
        budgetDeductedChapter: prevOrder.budgetDeductedChapter
      };
      const dedResult = applyOrderCompletionToBudget({
        prevBudget: budgetRef.current,
        order: orderWithPrevBudgetMeta,
        linkedRequests: linkedReqs
      });
      if (dedResult.didDeduct) {
        updateAndPersistBudget(() => dedResult.nextBudget);
      }
      finalUpdatedOrder = {
        ...updatedOrder,
        budgetDeducted: true,
        budgetDeductedAmount: dedResult.deductedAmount,
        budgetDeductedChapter: dedResult.chapterLabel
      };
    } else if (prevOrder.status === 'consegnato_caricato' && prevOrder.budgetDeducted) {
      updateAndPersistBudget(prevB => revertOrderCompletionFromBudget(prevB, prevOrder));
      finalUpdatedOrder = {
        ...updatedOrder,
        budgetDeducted: false,
        budgetDeductedAmount: 0,
        budgetDeductedChapter: ''
      };
    }

    setOrders(prev => prev.map(o => (o.id === finalUpdatedOrder.id ? finalUpdatedOrder : o)));
    saveLandingOrder({
      ...finalUpdatedOrder,
      requestIds: finalUpdatedOrder.requestIds || [],
      requestId: finalUpdatedOrder.requestId || (null as any)
    });

    // Sincronizza eventuali richieste collegate (quantità/costi aggiornati o righe rimosse dall'ordine)
    const oldLinkedIds = Array.from(
      new Set([
        ...(prevOrder.requestIds || []),
        ...(prevOrder.requestId ? [prevOrder.requestId] : []),
        ...prevOrder.items.map(it => it.requestId).filter((id): id is string => Boolean(id))
      ])
    );
    const newLinkedIds = Array.from(
      new Set([
        ...(updatedOrder.requestIds || []),
        ...(updatedOrder.requestId ? [updatedOrder.requestId] : []),
        ...updatedOrder.items.map(it => it.requestId).filter((id): id is string => Boolean(id))
      ])
    );
    const removedLinkedIds = oldLinkedIds.filter(id => !newLinkedIds.includes(id));

    if (oldLinkedIds.length > 0 || newLinkedIds.length > 0) {
      setRequests(prev =>
        prev.map(r => {
          if (removedLinkedIds.includes(r.id)) {
            const restored = { ...r };
            delete restored.associatedOrderId;
            if (isDraftSave && r.status !== 'ordinata') {
              return restored;
            }
            return {
              ...restored,
              status: 'approvata',
              workflowState: 'APPROVATA_DSGA'
            };
          }
          if (newLinkedIds.includes(r.id)) {
            const matchedLine = updatedOrder.items.find(it => it.requestId === r.id);
            if (!matchedLine) return r;
            const sub = Number((matchedLine.quantity * matchedLine.unitPrice).toFixed(2));
            const iva = matchedLine.ivaRate ?? updatedOrder.ivaRate ?? 22;
            const tot = Number((sub * (1 + iva / 100)).toFixed(2));

            if (isDraftSave) {
              const cleaned = { ...r };
              delete cleaned.quoteRequestedAt;
              delete cleaned.quoteRequestedSupplier;
              delete cleaned.quoteProtocolNumber;
              return {
                ...cleaned,
                itemName: matchedLine.name,
                requestedQty: matchedLine.quantity,
                unit: matchedLine.unit,
                estimatedUnitCost: matchedLine.unitPrice,
                ivaRate: iva,
                estimatedSubtotal: sub,
                estimatedTotal: tot,
                adminSupplierSuggested:
                  updatedOrder.supplierName !== 'Fornitore da definire'
                    ? updatedOrder.supplierName
                    : r.adminSupplierSuggested,
                dsgaCapitoloSpesa: updatedOrder.financialChapter,
                status: 'ordinata',
                workflowState: 'IN_ORDINE',
                associatedOrderId: updatedOrder.id,
                quoteRequested: false
              };
            }

            if (isPromotingDraftToSent) {
              const cleaned = { ...r };
              delete cleaned.quoteRequestedAt;
              delete cleaned.quoteRequestedSupplier;
              delete cleaned.quoteProtocolNumber;
              return {
                ...cleaned,
                itemName: matchedLine.name,
                requestedQty: matchedLine.quantity,
                unit: matchedLine.unit,
                estimatedUnitCost: matchedLine.unitPrice,
                ivaRate: iva,
                estimatedSubtotal: sub,
                estimatedTotal: tot,
                adminSupplierSuggested: updatedOrder.supplierName,
                dsgaCapitoloSpesa: updatedOrder.financialChapter,
                status: 'ordinata',
                workflowState: 'IN_ORDINE',
                associatedOrderId: updatedOrder.id,
                quoteRequested: false
              };
            }

            return {
              ...r,
              itemName: matchedLine.name,
              requestedQty: matchedLine.quantity,
              unit: matchedLine.unit,
              estimatedUnitCost: matchedLine.unitPrice,
              ivaRate: iva,
              estimatedSubtotal: sub,
              estimatedTotal: tot,
              adminSupplierSuggested: updatedOrder.supplierName,
              dsgaCapitoloSpesa: updatedOrder.financialChapter,
              status: 'ordinata',
              workflowState: 'IN_ORDINE',
              associatedOrderId: updatedOrder.id
            };
          }
          return r;
        })
      );

      removedLinkedIds.forEach(reqId => {
        updateSharedRequest(reqId, {
          status: 'approvata',
          workflowState: 'APPROVATA_DSGA',
          associatedOrderId: null as any
        });
      });

      newLinkedIds.forEach(reqId => {
        const matchedLine = updatedOrder.items.find(it => it.requestId === reqId);
        if (!matchedLine) return;
        const sub = Number((matchedLine.quantity * matchedLine.unitPrice).toFixed(2));
        const iva = matchedLine.ivaRate ?? updatedOrder.ivaRate ?? 22;
        const tot = Number((sub * (1 + iva / 100)).toFixed(2));
        if (isDraftSave) {
          updateSharedRequest(reqId, {
            itemName: matchedLine.name,
            requestedQty: matchedLine.quantity,
            unit: matchedLine.unit,
            estimatedUnitCost: matchedLine.unitPrice,
            ivaRate: iva,
            estimatedSubtotal: sub,
            estimatedTotal: tot,
            ...(updatedOrder.supplierName !== 'Fornitore da definire'
              ? { adminSupplierSuggested: updatedOrder.supplierName }
              : {}),
            dsgaCapitoloSpesa: updatedOrder.financialChapter,
            status: 'ordinata',
            workflowState: 'IN_ORDINE',
            associatedOrderId: updatedOrder.id,
            quoteRequested: false,
            quoteRequestedAt: null as any,
            quoteRequestedSupplier: null as any,
            quoteProtocolNumber: null as any
          });
        } else if (isPromotingDraftToSent) {
          updateSharedRequest(reqId, {
            itemName: matchedLine.name,
            requestedQty: matchedLine.quantity,
            unit: matchedLine.unit,
            estimatedUnitCost: matchedLine.unitPrice,
            ivaRate: iva,
            estimatedSubtotal: sub,
            estimatedTotal: tot,
            adminSupplierSuggested: updatedOrder.supplierName,
            dsgaCapitoloSpesa: updatedOrder.financialChapter,
            status: 'ordinata',
            workflowState: 'IN_ORDINE',
            associatedOrderId: updatedOrder.id,
            quoteRequested: false,
            quoteRequestedAt: null as any,
            quoteRequestedSupplier: null as any,
            quoteProtocolNumber: null as any
          });
        } else {
          updateSharedRequest(reqId, {
            itemName: matchedLine.name,
            requestedQty: matchedLine.quantity,
            unit: matchedLine.unit,
            estimatedUnitCost: matchedLine.unitPrice,
            ivaRate: iva,
            estimatedSubtotal: sub,
            estimatedTotal: tot,
            adminSupplierSuggested: updatedOrder.supplierName,
            dsgaCapitoloSpesa: updatedOrder.financialChapter,
            status: 'ordinata',
            workflowState: 'IN_ORDINE',
            associatedOrderId: updatedOrder.id
          });
        }
      });
    }

    // Se l'ordine era già stato caricato in inventario, aggiorna i riferimenti ordine/CIG/fornitore senza duplicare scorte
    if (updatedOrder.status === 'consegnato_caricato') {
      const updatedItemsToSync: InventoryItem[] = [];
      setItems(prevItems =>
        prevItems.map(it => {
          if (it.orderId !== updatedOrder.id) return it;
          const nextItem: InventoryItem = {
            ...it,
            code: updatedOrder.orderNumber,
            orderNumber: updatedOrder.orderNumber,
            orderDate: updatedOrder.orderDate || it.orderDate,
            cigCode: updatedOrder.cigCode,
            supplierSuggested: updatedOrder.supplierName
          };
          updatedItemsToSync.push(nextItem);
          return nextItem;
        })
      );
      if (updatedItemsToSync.length > 0) {
        saveBatchLandingItems(updatedItemsToSync).catch(() => {});
      }
    }

    // Aggiorna budget impegnato in base alla variazione importo (solo per ordini non conclusi né bozze)
    if (
      amountDelta !== 0 &&
      updatedOrder.status !== 'consegnato_caricato' &&
      prevOrder.status !== 'consegnato_caricato'
    ) {
      updateAndPersistBudget(prev => ({
        ...prev,
        totalCommitted: Math.max(0, Number(((prev.totalCommitted || 0) + amountDelta).toFixed(2)))
      }));
    }

    if (isDraftSave) {
      showToast(
        'Modifica Salvata in Bozza',
        `Bozza ordine ${updatedOrder.orderNumber} aggiornata con successo. Completa e trasmetti quando pronta.`,
        'success'
      );
      return;
    }

    if (isPromotingDraftToSent) {
      const adminNotif: AppNotification = {
        id: `notif-${Date.now()}`,
        title: `Ordine Fornitore Emesso: ${updatedOrder.orderNumber}`,
        message: `Ordine emesso dall'Assistente Amministrativo per "${updatedOrder.supplierName}" (CIG: ${updatedOrder.cigCode}, Totale: € ${updatedOrder.totalAmount.toFixed(2)}). Merce in attesa di arrivo al magazzino.`,
        type: 'ordine',
        timestamp: 'Ora',
        isRead: false,
        targetRoles: ['ufficio_acquisti', 'dsga', 'ds'],
        relatedOrderId: updatedOrder.id
      };
      const refNotif: AppNotification = {
        id: `notif-ref-${Date.now()}`,
        title: `Nuova Consegna in Arrivo: ${updatedOrder.orderNumber}`,
        message: `Disposto rifornimento presso "${updatedOrder.supplierName}". Merce in attesa di arrivo al magazzino per controllo bolla DDT.`,
        type: 'ordine',
        timestamp: 'Ora',
        isRead: false,
        targetRoles: ['referente'],
        relatedOrderId: updatedOrder.id
      };
      setNotifications(prev => [adminNotif, refNotif, ...prev]);
      saveLandingNotification(adminNotif);
      saveLandingNotification(refNotif);

      showToast(
        'Ordine CIG Fornitore Emesso',
        `Ordine ${updatedOrder.orderNumber} con CIG ${updatedOrder.cigCode} trasmesso a "${updatedOrder.supplierName}".`,
        'success'
      );
      return;
    }

    const notif: AppNotification = {
      id: `notif-edit-ord-${Date.now()}`,
      title: `Ordine Modificato: ${updatedOrder.orderNumber}`,
      message: `L'ordine ${updatedOrder.orderNumber} (CIG: ${updatedOrder.cigCode}, Fornitore: ${updatedOrder.supplierName}) è stato aggiornato. Totale: € ${updatedOrder.totalAmount.toFixed(2)}.`,
      type: 'ordine',
      timestamp: 'Ora',
      isRead: false,
      targetRoles: ['ufficio_acquisti', 'dsga', 'ds'],
      relatedOrderId: updatedOrder.id
    };
    setNotifications(prev => [notif, ...prev]);
    saveLandingNotification(notif);

    showToast(
      'Ordine Modificato e Salvato',
      `Ordine ${updatedOrder.orderNumber} (CIG ${updatedOrder.cigCode}) aggiornato con successo.`,
      'success'
    );
  };

  // Salvataggio rapido "Salva Modifica" di una nuova Scheda Ordine come Bozza
  const handleSaveOrderDraft = (draftOrder: PurchaseOrder) => {
    const existing = orders.find(o => o.id === draftOrder.id);
    if (existing) {
      handleUpdateOrder(draftOrder);
      return;
    }

    const normalizedDraft: PurchaseOrder = {
      ...draftOrder,
      status: 'in_attesa_approvazione'
    };

    setOrders(prev => [normalizedDraft, ...prev]);
    saveLandingOrder({
      ...normalizedDraft,
      requestIds: normalizedDraft.requestIds || [],
      requestId: normalizedDraft.requestId || (null as any)
    });

    const linkedRequestIds = Array.from(
      new Set([
        ...(normalizedDraft.requestIds || []),
        ...(normalizedDraft.requestId ? [normalizedDraft.requestId] : []),
        ...normalizedDraft.items.map(it => it.requestId).filter((id): id is string => Boolean(id))
      ])
    );

    if (linkedRequestIds.length > 0) {
      setRequests(prev =>
        prev.map(r => {
          if (!linkedRequestIds.includes(r.id)) return r;
          const matchedLine = normalizedDraft.items.find(it => it.requestId === r.id);
          if (!matchedLine) return r;
          const sub = Number((matchedLine.quantity * matchedLine.unitPrice).toFixed(2));
          const iva = matchedLine.ivaRate ?? normalizedDraft.ivaRate ?? 22;
          const tot = Number((sub * (1 + iva / 100)).toFixed(2));
          const cleaned = { ...r };
          delete cleaned.quoteRequestedAt;
          delete cleaned.quoteRequestedSupplier;
          delete cleaned.quoteProtocolNumber;
          return {
            ...cleaned,
            itemName: matchedLine.name,
            requestedQty: matchedLine.quantity,
            unit: matchedLine.unit,
            estimatedUnitCost: matchedLine.unitPrice,
            ivaRate: iva,
            estimatedSubtotal: sub,
            estimatedTotal: tot,
            adminSupplierSuggested:
              normalizedDraft.supplierName !== 'Fornitore da definire'
                ? normalizedDraft.supplierName
                : r.adminSupplierSuggested,
            dsgaCapitoloSpesa: normalizedDraft.financialChapter,
            status: 'ordinata',
            workflowState: 'IN_ORDINE',
            associatedOrderId: normalizedDraft.id,
            quoteRequested: false
          };
        })
      );

      linkedRequestIds.forEach(reqId => {
        const matchedLine = normalizedDraft.items.find(it => it.requestId === reqId);
        if (!matchedLine) return;
        const sub = Number((matchedLine.quantity * matchedLine.unitPrice).toFixed(2));
        const iva = matchedLine.ivaRate ?? normalizedDraft.ivaRate ?? 22;
        const tot = Number((sub * (1 + iva / 100)).toFixed(2));
        updateSharedRequest(reqId, {
          itemName: matchedLine.name,
          requestedQty: matchedLine.quantity,
          unit: matchedLine.unit,
          estimatedUnitCost: matchedLine.unitPrice,
          ivaRate: iva,
          estimatedSubtotal: sub,
          estimatedTotal: tot,
          ...(normalizedDraft.supplierName !== 'Fornitore da definire'
            ? { adminSupplierSuggested: normalizedDraft.supplierName }
            : {}),
          dsgaCapitoloSpesa: normalizedDraft.financialChapter,
          status: 'ordinata',
          workflowState: 'IN_ORDINE',
          associatedOrderId: normalizedDraft.id,
          quoteRequested: false,
          quoteRequestedAt: null as any,
          quoteRequestedSupplier: null as any,
          quoteProtocolNumber: null as any
        });
      });
    }

    showToast(
      'Modifica Salvata in Bozza Ordine',
      `La scheda ordine ${normalizedDraft.orderNumber} è stata salvata in bozza senza trasmettere ancora al fornitore.`,
      'success'
    );
  };

  // Annulla Ordine e riporta le richieste singole collegate tra gli ordini da emettere (schede verdi)
  const handleCancelOrder = (orderId: string) => {
    const targetOrder = orders.find(o => o.id === orderId);
    if (!targetOrder) return;

    if (targetOrder.status === 'consegnato_caricato') {
      showToast(
        'Operazione Non Consentita',
        `L'ordine ${targetOrder.orderNumber} risulta già consegnato e caricato in giacenza e non può essere annullato.`,
        'alert'
      );
      return;
    }

    const orderItemCodes = new Set(
      targetOrder.items
        .flatMap(it => [it.requestCode, it.itemCode])
        .filter((c): c is string => Boolean(c && c.trim()))
    );

    const linkedRequestIds = Array.from(
      new Set([
        ...(targetOrder.requestIds || []),
        ...(targetOrder.requestId ? [targetOrder.requestId] : []),
        ...targetOrder.items.map(it => it.requestId).filter((id): id is string => Boolean(id)),
        ...requests.filter(r => r.associatedOrderId === orderId).map(r => r.id),
        ...requests
          .filter(r => r.status === 'ordinata' && r.requestCode && orderItemCodes.has(r.requestCode))
          .map(r => r.id)
      ])
    );

    // 1. Rimuovi ordine da stato locale e Firestore
    setOrders(prev => prev.filter(o => o.id !== orderId));
    deleteLandingOrder(orderId);

    // 2. Riporta le richieste singole collegate tra gli ordini da emettere (scheda verde: Approvata DSGA o Valorizzata)
    if (linkedRequestIds.length > 0) {
      const targetReqsMap = new Map<string, { status: 'approvata' | 'in_attesa_dsga'; workflowState: 'APPROVATA_DSGA' | 'VERIFICATA_ASS_AMM' }>();
      requests.forEach(r => {
        if (!linkedRequestIds.includes(r.id)) return;
        const wasDsgaApproved = Boolean(r.dsgaApprovedBy || r.dsgaDecisionDate);
        targetReqsMap.set(r.id, {
          status: wasDsgaApproved ? 'approvata' : 'in_attesa_dsga',
          workflowState: wasDsgaApproved ? 'APPROVATA_DSGA' : 'VERIFICATA_ASS_AMM'
        });
      });

      setRequests(prev =>
        prev.map(r => {
          if (!linkedRequestIds.includes(r.id)) return r;
          const nextState = targetReqsMap.get(r.id) || {
            status: 'in_attesa_dsga' as const,
            workflowState: 'VERIFICATA_ASS_AMM' as const
          };
          const reverted = { ...r };
          delete reverted.associatedOrderId;
          delete reverted.quoteRequestedAt;
          delete reverted.quoteRequestedSupplier;
          delete reverted.quoteProtocolNumber;
          return {
            ...reverted,
            status: nextState.status,
            workflowState: nextState.workflowState,
            quoteRequested: false
          };
        })
      );

      linkedRequestIds.forEach(reqId => {
        const nextState = targetReqsMap.get(reqId) || {
          status: 'in_attesa_dsga' as const,
          workflowState: 'VERIFICATA_ASS_AMM' as const
        };
        updateSharedRequest(reqId, {
          status: nextState.status,
          workflowState: nextState.workflowState,
          associatedOrderId: null as any,
          quoteRequested: false,
          quoteRequestedAt: null as any,
          quoteRequestedSupplier: null as any,
          quoteProtocolNumber: null as any
        });
      });

      if (preselectedRequestForOrder && linkedRequestIds.includes(preselectedRequestForOrder.id)) {
        setPreselectedRequestForOrder(null);
      }
    }

    // 3. Storna eventuale importo impegnato dall'ordine (senza azzerare il pre-impegno se già vistato dal DSGA)
    if (targetOrder.status !== 'in_attesa_approvazione' && (targetOrder.totalAmount || 0) > 0) {
      updateAndPersistBudget(prev => ({
        ...prev,
        totalCommitted: Math.max(0, Number(((prev.totalCommitted || 0) - targetOrder.totalAmount).toFixed(2)))
      }));
    }

    // 4. Notifica di sistema (riservata a Ufficio Acquisti, DSGA e DS)
    const notif: AppNotification = {
      id: `notif-${Date.now()}`,
      title: `Ordine Annullato: ${targetOrder.orderNumber}`,
      message:
        linkedRequestIds.length > 0
          ? `L'ordine ${targetOrder.orderNumber} (CIG: ${targetOrder.cigCode}) è stato annullato. ${linkedRequestIds.length} ${linkedRequestIds.length === 1 ? 'richiesta singola è tornata' : 'richieste singole sono tornate'} tra gli ordini da emettere (schede verdi).`
          : `L'ordine manuale ${targetOrder.orderNumber} (CIG: ${targetOrder.cigCode}) è stato annullato dal registro.`,
      type: 'info',
      timestamp: 'Ora',
      isRead: false,
      targetRoles: ['ufficio_acquisti', 'dsga', 'ds']
    };
    setNotifications(prev => [notif, ...prev]);
    saveLandingNotification(notif);

    showToast(
      'Ordine Annullato • Schede Ripristinate',
      linkedRequestIds.length > 0
        ? `Ordine ${targetOrder.orderNumber} annullato. ${linkedRequestIds.length} ${linkedRequestIds.length === 1 ? 'richiesta è tornata' : 'richieste sono tornate'} tra gli ordini da emettere (scheda verde).`
        : `Ordine ${targetOrder.orderNumber} annullato dal registro ordini.`,
      'info'
    );
  };

  // Archivia / Ripristina ordine inviato (DS, DSGA, Ufficio Acquisti)
  const handleToggleArchiveOrder = (orderId: string, archive: boolean) => {
    const targetOrder = orders.find(o => o.id === orderId);
    if (!targetOrder) return;

    const nowDate = new Date().toISOString().split('T')[0];
    const operatorLabel = authenticatedUser
      ? `${authenticatedUser.name} (${authenticatedUser.roleTitle || USER_PROFILES[currentRole].roleTitle})`
      : USER_PROFILES[currentRole].roleTitle;

    setOrders(prev =>
      prev.map(o =>
        o.id === orderId
          ? {
              ...o,
              archived: archive,
              archivedAt: archive ? nowDate : undefined,
              archivedBy: archive ? operatorLabel : undefined
            }
          : o
      )
    );

    updateLandingOrder(orderId, {
      archived: archive,
      archivedAt: archive ? nowDate : (null as any),
      archivedBy: archive ? operatorLabel : (null as any)
    });

    showToast(
      archive ? 'Ordine Archiviato nel Fascicolo' : 'Ordine Ripristinato dagli Archivi',
      archive
        ? `L'ordine ${targetOrder.orderNumber} è stato archiviato nello spazio "Archivio Ordini Inviati".`
        : `L'ordine ${targetOrder.orderNumber} è stato ripristinato nell'elenco ordini attivi.`,
      'info'
    );
  };

  // Direct Discharge handler for StockDischargeModal
  const handleConfirmDischarge = (
    item: InventoryItem,
    quantity: number,
    recipient: string,
    reason: string,
    deliveryDate?: string,
    recipientName?: string
  ) => {
    handleConfirmMovement(item, 'scarico', quantity, recipient, reason, deliveryDate, recipientName);
  };

  // Direct Approve Order handler for AuthorizeOrderModal
  const handleApproveOrderDirect = (orderId: string, notes: string, updatedCig?: string) => {
    const targetOrder = orders.find(o => o.id === orderId);
    const cleanCig = (updatedCig || targetOrder?.cigCode || '').trim().toUpperCase();
    const nextNotes = targetOrder?.notes ? `${targetOrder.notes} | Visto DSGA: ${notes}` : `Visto DSGA: ${notes}`;

    setOrders(prev => 
      prev.map(o => 
        o.id === orderId 
          ? { 
              ...o, 
              status: 'approvato',
              cigCode: cleanCig || o.cigCode,
              notes: nextNotes
            } 
          : o
      )
    );
    updateLandingOrder(orderId, {
      status: 'approvato',
      ...(cleanCig ? { cigCode: cleanCig } : {}),
      notes: nextNotes
    }).catch(() => {});
    showToast(
      'Ordine Autorizzato dal DSGA',
      `Visto di regolarità contabile registrato${cleanCig ? ` (CIG: ${cleanCig})` : ''} e copertura finanziaria attestata.`,
      'success'
    );
  };

  // Open Delivery Check Modal (Compito del Magazziniere / Ufficio Acquisti)
  const handleOpenDeliveryCheck = (order: PurchaseOrder) => {
    const enrichedItems = order.items.map(ordItem => {
      const linkedReq = requests.find(
        r =>
          (ordItem.requestId && r.id === ordItem.requestId) ||
          (ordItem.requestCode && r.requestCode === ordItem.requestCode) ||
          (order.requestId && r.id === order.requestId) ||
          (r.associatedOrderId === order.id && r.itemName.trim().toLowerCase() === ordItem.name.trim().toLowerCase()) ||
          ((order.requestIds || []).includes(r.id) && r.itemName.trim().toLowerCase() === ordItem.name.trim().toLowerCase())
      );
      const rawBuilding =
        ordItem.targetBuilding && ordItem.targetBuilding !== 'Sede Centrale Cittadella'
          ? ordItem.targetBuilding
          : linkedReq?.targetBuilding || ordItem.targetBuilding;
      const resolvedBuilding = rawBuilding ? normalizeBuildingName(rawBuilding) : undefined;
      return {
        ...ordItem,
        targetBuilding: resolvedBuilding || ordItem.targetBuilding,
        warehouse:
          ordItem.warehouse ||
          linkedReq?.warehouse ||
          classifyWarehouse(resolvedBuilding || ordItem.targetCabinet, ordItem.name, ordItem.category || linkedReq?.category),
        category: ordItem.category || linkedReq?.category,
        requestId: ordItem.requestId || linkedReq?.id,
        requestCode: ordItem.requestCode || linkedReq?.requestCode
      };
    });
    setSelectedOrderForDeliveryCheck({ ...order, items: enrichedItems });
    setDeliveryCheckModalOpen(true);
  };

  // Open Quick Integrate Modal (Digita il Prodotto)
  const handleOpenQuickIntegrate = (initialQuery?: string) => {
    setQuickIntegrateQuery(initialQuery || '');
    setQuickIntegrateModalOpen(true);
  };

  // Confirm Delivery Check with DDT, Ordine vs DDT vs Beni Arrivati correspondence and RUP Regular Execution Certificate PDF
  const handleConfirmDeliveryCheck = (orderId: string, result: DeliveryCheckResult) => {
    const targetOrder = orders.find(o => o.id === orderId);
    if (!targetOrder) return;

    const checkedItems = result.itemsChecked.filter(i => i.checked);
    if (checkedItems.length === 0) {
      showToast('Nessun Articolo Spuntato', 'Devi spuntare almeno un articolo conforme per confermare il carico.', 'alert');
      return;
    }

    const effectiveCig = (result.cigCode || targetOrder.cigCode || '').trim().toUpperCase();
    if (!effectiveCig || effectiveCig.includes('DA-DEFINIR') || effectiveCig.includes('DA DEFINIR')) {
      showToast('Codice CIG Obbligatorio', 'Inserisci il Codice CIG dell\'ordine prima di completare la verifica DDT e generare il certificato RUP.', 'alert');
      return;
    }

    const deliveryDate = result.ddtDate || new Date().toISOString().split('T')[0];
    const operatorName = authenticatedUser?.name || USER_PROFILES[currentRole].name;
    const operatorRoleTitle = authenticatedUser?.roleTitle || USER_PROFILES[currentRole].roleTitle;
    const verifierLabel = `${operatorName} (${operatorRoleTitle})`;

    const updatedOrderItems = targetOrder.items.map(origItem => {
      const verified = result.itemsChecked.find(
        c => (origItem.itemId && c.itemId === origItem.itemId) || (origItem.requestId && c.requestId === origItem.requestId) || c.itemCode === origItem.itemCode || c.name === origItem.name
      );
      if (!verified) return origItem;
      const resolvedWh = classifyWarehouse(
        verified.targetBuilding || verified.targetCabinet,
        verified.name,
        verified.category || origItem.category,
        verified.warehouse || origItem.warehouse
      );
      return {
        ...origItem,
        orderedQuantity: origItem.orderedQuantity ?? origItem.quantity,
        checked: verified.checked,
        receivedQty: verified.quantity,
        targetBuilding: verified.targetBuilding || origItem.targetBuilding,
        targetCabinet: verified.targetCabinet || origItem.targetCabinet,
        warehouse: resolvedWh
      };
    });

    // 2. Mark ALL linked requests (single or collective) as received & stocked (stato CHIUSA)
    const linkedRequestIds = Array.from(
      new Set([
        ...(targetOrder.requestIds || []),
        ...(targetOrder.requestId ? [targetOrder.requestId] : []),
        ...targetOrder.items.map(it => it.requestId).filter((id): id is string => Boolean(id)),
        ...checkedItems.map(it => it.requestId).filter((id): id is string => Boolean(id)),
        ...requests.filter(r => r.associatedOrderId === orderId).map(r => r.id)
      ])
    );

    const linkedReqsForBudget = requests.filter(r => linkedRequestIds.includes(r.id));
    const budgetCompletion = applyOrderCompletionToBudget({
      prevBudget: budgetRef.current,
      order: { ...targetOrder, cigCode: effectiveCig, items: updatedOrderItems },
      linkedRequests: linkedReqsForBudget
    });

    const certifiedOrder: PurchaseOrder = {
      ...targetOrder,
      cigCode: effectiveCig,
      status: 'consegnato_caricato',
      actualDeliveryDate: deliveryDate,
      ddtNumber: result.ddtNumber,
      ddtDate: result.ddtDate,
      carrier: result.carrier,
      packagesCount: result.packagesCount,
      packagingCondition: result.packagingCondition,
      checkedBy: verifierLabel,
      checkedDate: deliveryDate,
      checkedNotes: result.checkedNotes,
      stockSyncedToInventory: true,
      budgetDeducted: true,
      budgetDeductedAmount: budgetCompletion.deductedAmount,
      budgetDeductedChapter: budgetCompletion.chapterLabel,
      regularExecutionCertified: true,
      regularExecutionCertDate: deliveryDate,
      regularExecutionCertBy: 'Prof. Claudio Simoni (RUP)',
      items: updatedOrderItems
    };

    // 1. Mark order delivered and attach delivery note verification + RUP certificate metadata
    setOrders(prev => prev.map(o => (o.id === orderId ? certifiedOrder : o)));

    if (linkedRequestIds.length > 0) {
      setRequests(prev => 
        prev.map(r => 
          linkedRequestIds.includes(r.id)
            ? { ...r, status: 'ricevuta_caricata', workflowState: 'CHIUSA' } 
            : r
        )
      );
      linkedRequestIds.forEach(reqId => {
        updateSharedRequest(reqId, {
          status: 'ricevuta_caricata',
          workflowState: 'CHIUSA'
        }).catch(() => {});
      });
    }

    // 3. Create distinct inventory items with full building & warehouse preserved and persist to Firestore
    const newItemsToAdd: InventoryItem[] = [];
    const newMovementsToAdd: StockMovement[] = [];

    result.itemsChecked.forEach((checkedItem, idx) => {
      if (!checkedItem.checked) return;

      const linkedReq = requests.find(
        r =>
          (checkedItem.requestId && r.id === checkedItem.requestId) ||
          (checkedItem.requestCode && r.requestCode === checkedItem.requestCode) ||
          (targetOrder.requestId && r.id === targetOrder.requestId) ||
          (r.associatedOrderId === targetOrder.id && r.itemName.trim().toLowerCase() === checkedItem.name.trim().toLowerCase()) ||
          ((targetOrder.requestIds || []).includes(r.id) && r.itemName.trim().toLowerCase() === checkedItem.name.trim().toLowerCase())
      );

      const orderNumCode = targetOrder.orderNumber;
      const uniqueItemId = `item-ord-${targetOrder.id}-${idx}`;
      const rawBuilding =
        checkedItem.targetBuilding && checkedItem.targetBuilding !== 'Sede Centrale Cittadella'
          ? checkedItem.targetBuilding
          : linkedReq?.targetBuilding || checkedItem.targetBuilding || 'Magazzino Cittadella';
      const itemBuilding = normalizeBuildingName(rawBuilding);
      const itemCategory = checkedItem.category || linkedReq?.category || 'cancelleria';
      const itemWarehouse = classifyWarehouse(
        itemBuilding || checkedItem.targetCabinet,
        checkedItem.name,
        itemCategory,
        checkedItem.warehouse || linkedReq?.warehouse
      );
      const cleanCabinet =
        checkedItem.targetCabinet && checkedItem.targetCabinet.trim() && checkedItem.targetCabinet.trim() !== 'Scaffale / Reparto'
          ? checkedItem.targetCabinet.trim()
          : WAREHOUSES[itemWarehouse].name;

      const newItem: InventoryItem = {
        id: uniqueItemId,
        code: orderNumCode,
        orderNumber: targetOrder.orderNumber,
        orderDate: targetOrder.orderDate || deliveryDate,
        orderId: targetOrder.id,
        cigCode: effectiveCig,
        name: checkedItem.name,
        category: itemCategory,
        quantity: checkedItem.quantity,
        minThreshold: 0,
        unit: checkedItem.unit || linkedReq?.unit || 'pz',
        unitCostEstimate: checkedItem.unitPrice || linkedReq?.estimatedUnitCost || 0,
        location: cleanCabinet,
        building: itemBuilding,
        warehouse: itemWarehouse,
        supplierSuggested: targetOrder.supplierName,
        lastRestockedDate: deliveryDate,
        notes: `Buono d'Ordine ${targetOrder.orderNumber} (CIG: ${effectiveCig}) • ${targetOrder.supplierName} • DDT n. ${result.ddtNumber}`
      };

      newItemsToAdd.push(newItem);

      const caricoMovement: StockMovement = {
        id: `mov-ord-${targetOrder.id}-${idx}`,
        itemId: uniqueItemId,
        itemCode: orderNumCode,
        itemName: checkedItem.name,
        type: 'carico',
        quantity: checkedItem.quantity,
        date: new Date().toISOString().replace('T', ' ').substring(0, 16),
        operator: operatorName,
        recipient: `${itemBuilding} (${newItem.location})`,
        reason: `Controllo Bolla (DDT) Conforme n. ${result.ddtNumber} - Ordine ${targetOrder.orderNumber} (CIG ${effectiveCig}) - Fornitore: ${targetOrder.supplierName}`,
        warehouse: itemWarehouse
      };

      newMovementsToAdd.push(caricoMovement);
    });

    setItems(prevItems => {
      const incomingIds = new Set(newItemsToAdd.map(i => i.id));
      const filteredPrev = prevItems.filter(i => !incomingIds.has(i.id));
      return [...filteredPrev, ...newItemsToAdd];
    });

    setMovements(prev => {
      const incomingIds = new Set(newMovementsToAdd.map(m => m.id));
      const filteredPrev = prev.filter(m => !incomingIds.has(m.id));
      return [...newMovementsToAdd, ...filteredPrev];
    });

    // Salva prima gli articoli in Firestore inventario, poi conferma stockSyncedToInventory + Certificato RUP sull'ordine
    const persistStockAndOrder = async () => {
      let savedItems = await saveBatchLandingItems(newItemsToAdd);
      if (!savedItems) {
        await new Promise(res => setTimeout(res, 1500));
        savedItems = await saveBatchLandingItems(newItemsToAdd);
      }
      await saveBatchLandingMovements(newMovementsToAdd).catch(() => false);
      await updateLandingOrder(targetOrder.id, {
        cigCode: effectiveCig,
        status: 'consegnato_caricato',
        actualDeliveryDate: deliveryDate,
        ddtNumber: result.ddtNumber,
        ddtDate: result.ddtDate,
        carrier: result.carrier,
        packagesCount: result.packagesCount,
        packagingCondition: result.packagingCondition,
        checkedBy: verifierLabel,
        checkedDate: deliveryDate,
        checkedNotes: result.checkedNotes,
        stockSyncedToInventory: savedItems,
        budgetDeducted: true,
        budgetDeductedAmount: budgetCompletion.deductedAmount,
        budgetDeductedChapter: budgetCompletion.chapterLabel,
        regularExecutionCertified: true,
        regularExecutionCertDate: deliveryDate,
        regularExecutionCertBy: 'Prof. Claudio Simoni (RUP)',
        items: updatedOrderItems
      }).catch(() => false);
    };
    persistStockAndOrder();

    // 4. Scarica il budget generale e la singola voce del Programma Annuale corrispondente
    if (budgetCompletion.didDeduct) {
      updateAndPersistBudget(() => budgetCompletion.nextBudget);
    }

    // 5. Genera e scarica subito il Certificato di Regolare Esecuzione PDF con firma in calce RUP se richiesto
    let generatedCertFileName: string | null = null;
    if (result.generateCertificatePdf !== false) {
      try {
        const res = generateRegularExecutionCertificatePdf({
          order: certifiedOrder,
          letterheadConfig,
          schoolYear,
          verifierName: verifierLabel
        });
        generatedCertFileName = res.fileName;
      } catch (err) {
        console.error('Errore generazione Certificato di Regolare Esecuzione PDF:', err);
      }
    }

    // 6. Add System Notification for all roles
    const notif: AppNotification = {
      id: `notif-${Date.now()}`,
      title: `Bolla DDT Verificata & Regolare Esecuzione: ${targetOrder.orderNumber}`,
      message: `Bolla n. ${result.ddtNumber} (CIG: ${effectiveCig}) verificata da ${operatorName} (${operatorRoleTitle}). Corrispondenza Ordine/DDT/Beni accertata per ${checkedItems.length} referenze con Certificato di Regolare Esecuzione RUP.`,
      type: 'consegna',
      timestamp: 'Ora',
      isRead: false,
      targetRoles: ['referente', 'ufficio_acquisti', 'dsga', 'ds'],
      relatedOrderId: targetOrder.id
    };

    setNotifications(prev => [notif, ...prev]);
    saveLandingNotification(notif);

    showToast(
      generatedCertFileName ? 'Certificato RUP Generato & Giacenza Caricata' : 'Bolla DDT Controllata & Giacenza Aggiornata!',
      generatedCertFileName
        ? `DDT n. ${result.ddtNumber} (CIG ${effectiveCig}): ${checkedItems.length} articoli caricati e PDF ${generatedCertFileName} scaricato.`
        : `DDT n. ${result.ddtNumber}: ${checkedItems.length} articoli spuntati e caricati nei rispettivi magazzini.`,
      'success'
    );
  };

  // Quick fallback receive and stock order (direct)
  const handleReceiveAndStockOrder = (order: PurchaseOrder) => {
    handleOpenDeliveryCheck(order);
  };

  // Notifica arrivo merce al magazzino (Assistente Amministrativo -> Magazziniere)
  const handleNotifyOrderArrival = (orderId: string) => {
    const targetOrder = orders.find(o => o.id === orderId);
    if (!targetOrder) return;

    setOrders(prev => 
      prev.map(o => o.id === orderId ? { ...o, status: 'in_spedizione' } : o)
    );
    updateLandingOrder(orderId, { status: 'in_spedizione' });

    const linkedRequestIds = Array.from(
      new Set([
        ...(targetOrder.requestIds || []),
        ...(targetOrder.requestId ? [targetOrder.requestId] : []),
        ...targetOrder.items.map(it => it.requestId).filter((id): id is string => Boolean(id)),
        ...requests.filter(r => r.associatedOrderId === orderId).map(r => r.id)
      ])
    );

    if (linkedRequestIds.length > 0) {
      setRequests(prev => 
        prev.map(r => 
          linkedRequestIds.includes(r.id)
            ? { ...r, status: 'consegnata_in_magazzino', workflowState: 'CONSEGNATA_IN_MAGAZZINO' } 
            : r
        )
      );
      linkedRequestIds.forEach(reqId => {
        updateSharedRequest(reqId, {
          status: 'consegnata_in_magazzino',
          workflowState: 'CONSEGNATA_IN_MAGAZZINO'
        }).catch(() => {});
      });
    }

    const adminNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      title: `Merce Consegnata in Magazzino: ${targetOrder.orderNumber}`,
      message: `La fornitura per "${targetOrder.supplierName}" (CIG: ${targetOrder.cigCode}) è arrivata in magazzino. Il magazziniere deve verificare la bolla DDT e caricare la giacenza.`,
      type: 'consegna',
      timestamp: 'Ora',
      isRead: false,
      targetRoles: ['ufficio_acquisti', 'dsga', 'ds'],
      relatedOrderId: targetOrder.id,
      relatedRequestId: targetOrder.requestId
    };
    const refNotif: AppNotification = {
      id: `notif-ref-${Date.now()}`,
      title: `Merce Consegnata in Magazzino: ${targetOrder.orderNumber}`,
      message: `La fornitura da "${targetOrder.supplierName}" è arrivata in magazzino. Verifica la bolla DDT e carica la giacenza.`,
      type: 'consegna',
      timestamp: 'Ora',
      isRead: false,
      targetRoles: ['referente'],
      relatedOrderId: targetOrder.id,
      relatedRequestId: targetOrder.requestId
    };
    setNotifications(prev => [adminNotif, refNotif, ...prev]);
    saveLandingNotification(adminNotif);
    saveLandingNotification(refNotif);

    showToast(
      'Merce in Magazzino - Notifica Inviata',
      `Inviato avviso al Magazziniere per il controllo bolla DDT e inserimento a magazzino dell'ordine ${targetOrder.orderNumber}.`,
      'success'
    );
  };

  const handleUpdateOrderStatus = (orderId: string, newStatus: OrderStatus) => {
    const targetOrder = orders.find(o => o.id === orderId);

    // Se l'ordine è collegato a una o più richieste, aggiorna coerentemente lo stato
    const linkedRequestIds = targetOrder
      ? Array.from(
          new Set([
            ...(targetOrder.requestIds || []),
            ...(targetOrder.requestId ? [targetOrder.requestId] : []),
            ...targetOrder.items.map(it => it.requestId).filter((id): id is string => Boolean(id)),
            ...requests.filter(r => r.associatedOrderId === orderId).map(r => r.id)
          ])
        )
      : [];

    let budgetUpdatesForOrder: Partial<PurchaseOrder> = {};
    if (targetOrder && newStatus === 'consegnato_caricato') {
      const linkedReqsForBudget = requests.filter(r => linkedRequestIds.includes(r.id));
      const budgetCompletion = applyOrderCompletionToBudget({
        prevBudget: budgetRef.current,
        order: targetOrder,
        linkedRequests: linkedReqsForBudget
      });
      if (budgetCompletion.didDeduct) {
        updateAndPersistBudget(() => budgetCompletion.nextBudget);
      }
      budgetUpdatesForOrder = {
        stockSyncedToInventory: true,
        budgetDeducted: true,
        budgetDeductedAmount: budgetCompletion.deductedAmount,
        budgetDeductedChapter: budgetCompletion.chapterLabel
      };
    } else if (targetOrder && targetOrder.status === 'consegnato_caricato' && newStatus !== 'consegnato_caricato' && targetOrder.budgetDeducted) {
      updateAndPersistBudget(prevB => revertOrderCompletionFromBudget(prevB, targetOrder));
      budgetUpdatesForOrder = {
        budgetDeducted: false,
        budgetDeductedAmount: 0,
        budgetDeductedChapter: ''
      };
    }

    setOrders(prev => 
      prev.map(o =>
        o.id === orderId
          ? {
              ...o,
              status: newStatus,
              ...budgetUpdatesForOrder
            }
          : o
      )
    );
    updateLandingOrder(orderId, {
      status: newStatus,
      ...budgetUpdatesForOrder
    });

    if (linkedRequestIds.length > 0) {
      if (targetOrder?.status === 'in_attesa_approvazione' && newStatus === 'inviato_fornitore') {
        setRequests(prev =>
          prev.map(r => {
            if (!linkedRequestIds.includes(r.id)) return r;
            const cleaned = { ...r };
            delete cleaned.quoteRequestedAt;
            delete cleaned.quoteRequestedSupplier;
            delete cleaned.quoteProtocolNumber;
            return {
              ...cleaned,
              status: 'ordinata',
              workflowState: 'IN_ORDINE',
              associatedOrderId: orderId,
              quoteRequested: false
            };
          })
        );
        linkedRequestIds.forEach(reqId => {
          updateSharedRequest(reqId, {
            status: 'ordinata',
            workflowState: 'IN_ORDINE',
            associatedOrderId: orderId,
            quoteRequested: false,
            quoteRequestedAt: undefined,
            quoteRequestedSupplier: undefined,
            quoteProtocolNumber: undefined
          }).catch(() => {});
        });
      } else if (targetOrder && targetOrder.status !== 'in_attesa_approvazione' && newStatus === 'in_attesa_approvazione') {
        setRequests(prev =>
          prev.map(r => {
            if (!linkedRequestIds.includes(r.id)) return r;
            const restored = { ...r };
            delete restored.associatedOrderId;
            return {
              ...restored,
              status: 'approvata',
              workflowState: 'APPROVATA_DSGA'
            };
          })
        );
        linkedRequestIds.forEach(reqId => {
          updateSharedRequest(reqId, {
            status: 'approvata',
            workflowState: 'APPROVATA_DSGA',
            associatedOrderId: null as any
          }).catch(() => {});
        });
      } else if (newStatus === 'in_spedizione') {
        setRequests(prev =>
          prev.map(r =>
            linkedRequestIds.includes(r.id)
              ? { ...r, status: 'consegnata_in_magazzino', workflowState: 'CONSEGNATA_IN_MAGAZZINO' }
              : r
          )
        );
        linkedRequestIds.forEach(reqId => {
          updateSharedRequest(reqId, {
            status: 'consegnata_in_magazzino',
            workflowState: 'CONSEGNATA_IN_MAGAZZINO'
          }).catch(() => {});
        });
      } else if (newStatus === 'consegnato_caricato') {
        setRequests(prev =>
          prev.map(r =>
            linkedRequestIds.includes(r.id)
              ? { ...r, status: 'ricevuta_caricata', workflowState: 'CHIUSA' }
              : r
          )
        );
        linkedRequestIds.forEach(reqId => {
          updateSharedRequest(reqId, {
            status: 'ricevuta_caricata',
            workflowState: 'CHIUSA'
          }).catch(() => {});
        });
      }
    }

    if (targetOrder?.status === 'in_attesa_approvazione' && newStatus === 'inviato_fornitore') {
      updateAndPersistBudget(prev => ({
        ...prev,
        totalCommitted: Number(((prev.totalCommitted || 0) + targetOrder.totalAmount).toFixed(2))
      }));
      const adminNotif: AppNotification = {
        id: `notif-${Date.now()}`,
        title: `Ordine Fornitore Emesso: ${targetOrder.orderNumber}`,
        message: `Ordine emesso dall'Assistente Amministrativo per "${targetOrder.supplierName}" (CIG: ${targetOrder.cigCode}, Totale: € ${targetOrder.totalAmount.toFixed(2)}). Merce in attesa di arrivo al magazzino.`,
        type: 'ordine',
        timestamp: 'Ora',
        isRead: false,
        targetRoles: ['ufficio_acquisti', 'dsga', 'ds'],
        relatedOrderId: targetOrder.id
      };
      const refNotif: AppNotification = {
        id: `notif-ref-${Date.now()}`,
        title: `Nuova Consegna in Arrivo: ${targetOrder.orderNumber}`,
        message: `Disposto rifornimento presso "${targetOrder.supplierName}". Merce in attesa di arrivo al magazzino per controllo bolla DDT.`,
        type: 'ordine',
        timestamp: 'Ora',
        isRead: false,
        targetRoles: ['referente'],
        relatedOrderId: targetOrder.id
      };
      setNotifications(prev => [adminNotif, refNotif, ...prev]);
      saveLandingNotification(adminNotif);
      saveLandingNotification(refNotif);
    } else if (targetOrder && targetOrder.status !== 'in_attesa_approvazione' && newStatus === 'in_attesa_approvazione') {
      updateAndPersistBudget(prev => ({
        ...prev,
        totalCommitted: Math.max(0, Number(((prev.totalCommitted || 0) - targetOrder.totalAmount).toFixed(2)))
      }));
    }

    // If status is changed to consegnato_caricato, ensure each item is stocked and persisted to Firestore
    if (newStatus === 'consegnato_caricato' && targetOrder) {
      const todayDate = new Date().toISOString().split('T')[0];
      const operatorName = authenticatedUser?.name || USER_PROFILES[currentRole].name;

      const itemsToAdd: InventoryItem[] = [];
      const movsToAdd: StockMovement[] = [];

      targetOrder.items.forEach((ordItem, idx) => {
        const deterministicId = `item-ord-${targetOrder.id}-${idx}`;
        const alreadyExists = items.some(
          i =>
            i.id === deterministicId ||
            (i.orderId === targetOrder.id && i.name.trim().toLowerCase() === ordItem.name.trim().toLowerCase())
        );
        if (alreadyExists) return;

        const linkedReq = requests.find(
          r =>
            (ordItem.requestId && r.id === ordItem.requestId) ||
            (ordItem.requestCode && r.requestCode === ordItem.requestCode) ||
            (targetOrder.requestId && r.id === targetOrder.requestId) ||
            (r.associatedOrderId === targetOrder.id && r.itemName.trim().toLowerCase() === ordItem.name.trim().toLowerCase())
        );

        const rawBuilding =
          ordItem.targetBuilding && ordItem.targetBuilding !== 'Sede Centrale Cittadella'
            ? ordItem.targetBuilding
            : linkedReq?.targetBuilding || ordItem.targetBuilding || 'Magazzino Cittadella';
        const itemBuilding = normalizeBuildingName(rawBuilding);
        const itemCategory = ordItem.category || linkedReq?.category || 'cancelleria';
        const itemWh = classifyWarehouse(
          itemBuilding || ordItem.targetCabinet,
          ordItem.name,
          itemCategory,
          ordItem.warehouse || linkedReq?.warehouse
        );

        itemsToAdd.push({
          id: deterministicId,
          code: targetOrder.orderNumber,
          orderNumber: targetOrder.orderNumber,
          orderDate: targetOrder.orderDate || todayDate,
          orderId: targetOrder.id,
          cigCode: targetOrder.cigCode,
          name: ordItem.name,
          category: itemCategory,
          quantity: ordItem.receivedQty ?? ordItem.quantity,
          minThreshold: 0,
          unit: ordItem.unit || linkedReq?.unit || 'pz',
          unitCostEstimate: ordItem.unitPrice || linkedReq?.estimatedUnitCost || 0,
          location: ordItem.targetCabinet || WAREHOUSES[itemWh].name,
          building: itemBuilding,
          warehouse: itemWh,
          supplierSuggested: targetOrder.supplierName,
          lastRestockedDate: todayDate,
          notes: `Buono d'Ordine ${targetOrder.orderNumber} (CIG: ${targetOrder.cigCode}) • ${targetOrder.supplierName}`
        });

        movsToAdd.push({
          id: `mov-ord-${targetOrder.id}-${idx}`,
          itemId: deterministicId,
          itemCode: targetOrder.orderNumber,
          itemName: ordItem.name,
          type: 'carico',
          quantity: ordItem.receivedQty ?? ordItem.quantity,
          date: new Date().toISOString().replace('T', ' ').substring(0, 16),
          operator: operatorName,
          recipient: `${itemBuilding}`,
          reason: `Carico da Ordine ${targetOrder.orderNumber} (CIG ${targetOrder.cigCode}) - Fornitore: ${targetOrder.supplierName}`,
          warehouse: itemWh
        });
      });

      if (itemsToAdd.length > 0) {
        setItems(prevItems => [...prevItems, ...itemsToAdd]);
        saveBatchLandingItems(itemsToAdd).catch(() => {});
      }
      if (movsToAdd.length > 0) {
        setMovements(prev => [...movsToAdd, ...prev]);
        saveBatchLandingMovements(movsToAdd).catch(() => {});
      }
    }

    showToast('Stato Ordine Aggiornato', `Stato modificato in: ${newStatus}`, 'info');
  };

  const handleSendManualAlertEmail = (item: InventoryItem) => {
    triggerAutomatedLowStockEmail(item, item.quantity);
  };

  const handleLoginSuccess = (user: AuthenticatedUser) => {
    const emailLower = (user.email || '').trim().toLowerCase();
    if (!emailLower || BLOCKED_FAKE_EMAILS.has(emailLower)) {
      showToast(
        'Account Non Esistente / Bloccato',
        'L\'indirizzo inserito non esiste tra gli account Google Workspace autorizzati dell\'Istituto.',
        'alert'
      );
      setAuthenticatedUser(null);
      localStorage.removeItem('magazzino_auth_user');
      return;
    }

    const activeSnapshot = userProfiles.filter((p) => !isBlockedProfile(p));
    const matchedProfile =
      matchSchoolUserProfile(activeSnapshot, user.email, user.name) ||
      matchSchoolUserProfile(INITIAL_USER_PROFILES.filter((p) => !isBlockedProfile(p)), user.email, user.name);

    if (!matchedProfile) {
      showToast(
        'Accesso Riservato ai Profili Autorizzati',
        'Accedono solo i profili autorizzati con credenziali Google Workspace nome.cognome@isisleopoldo2dilorena.edu.it registrati in anagrafica.',
        'alert'
      );
      setAuthenticatedUser(null);
      localStorage.removeItem('magazzino_auth_user');
      return;
    }

    const userWithProfile: AuthenticatedUser = {
      ...user,
      email: matchedProfile.email,
      role: matchedProfile.role,
      name: matchedProfile.name,
      roleTitle: matchedProfile.roleTitle,
      isEditor: matchedProfile.isEditor,
      hasFullControl: matchedProfile.hasFullControl,
      avatarBg: matchedProfile.avatarBg,
      building: matchedProfile.building,
      isSchoolDomain: true
    };

    setAuthenticatedUser(userWithProfile);
    setCurrentRole(userWithProfile.role);
    localStorage.setItem('magazzino_auth_user', JSON.stringify(userWithProfile));
    localStorage.setItem('magazzino_current_role', userWithProfile.role);

    // Salva o resetta lo stato di autorizzazione dirigenza per abilitazione switch
    if (userWithProfile.role === 'ds' || userWithProfile.role === 'dsga') {
      localStorage.setItem('magazzino_dirigenza_session', userWithProfile.role);
      localStorage.setItem('magazzino_dirigenza_email', userWithProfile.email);
      localStorage.setItem('magazzino_dirigenza_name', userWithProfile.name);
    } else {
      localStorage.removeItem('magazzino_dirigenza_session');
      localStorage.removeItem('magazzino_dirigenza_email');
      localStorage.removeItem('magazzino_dirigenza_name');
    }

    // Se accede un operatore, ricarica subito richieste, inventario, ordini e movimenti dal database cloud in tempo reale
    const refreshAllRemoteOnLogin = () => {
      fetchSharedRequests().then(sharedReqs => {
        if (sharedReqs && Array.isArray(sharedReqs)) {
          setRequests(sharedReqs);
        }
      });
      fetchLandingItems().then(remoteItems => {
        if (Array.isArray(remoteItems) && (remoteItems.length > 0 || pendingItemSavesRef.current.size > 0)) {
          setItems(prevLocal => {
            const remoteIds = new Set(remoteItems.map(it => it.id));
            const mergedMap = new Map<string, InventoryItem>();
            remoteItems.forEach(it => {
              const b = normalizeBuildingName(it.building);
              mergedMap.set(it.id, {
                ...it,
                building: b,
                warehouse: it.warehouse || classifyWarehouse(b || it.location, it.name, it.category)
              });
            });
            pendingItemSavesRef.current.forEach((pending, id) => mergedMap.set(id, pending));
            prevLocal.forEach(it => {
              if (isProtectedWarehouseIntegration(it) && !mergedMap.has(it.id)) {
                const kept = { ...it, isWarehouseIntegration: true };
                mergedMap.set(it.id, kept);
                if (!remoteIds.has(it.id)) saveLandingItem(kept).catch(() => {});
              }
            });
            return Array.from(mergedMap.values());
          });
        }
      });
      fetchLandingOrders().then(remoteOrders => {
        if (Array.isArray(remoteOrders) && remoteOrders.length > 0) {
          setOrders(remoteOrders);
        }
      });
    };

    if (userWithProfile.role === 'ufficio_acquisti') {
      setActiveTab('reintegri');
      localStorage.setItem('magazzino_active_tab', 'reintegri');
      refreshAllRemoteOnLogin();
    } else if (userWithProfile.role === 'referente') {
      setActiveTab('inventario');
      localStorage.setItem('magazzino_active_tab', 'inventario');
      refreshAllRemoteOnLogin();
    } else if (userWithProfile.role === 'dsga' || userWithProfile.role === 'ds') {
      setActiveTab('approvazioni');
      localStorage.setItem('magazzino_active_tab', 'approvazioni');
      refreshAllRemoteOnLogin();
    }

    // Check if user has temporary password that requires change
    if (matchedProfile?.isTemporaryPassword) {
      setIsForcedTemporaryPassword(true);
      setChangePasswordModalOpen(true);
      showToast(
        'Password Temporanea Rilevata',
        'Hai effettuato l\'accesso con una password temporanea provvisoria. Imposta la tua password personale per continuare.',
        'alert'
      );
    } else {
      showToast(
        'Accesso Istituzionale Effettuato',
        `Benvenuto/a ${user.name} (${user.email}). Sessione collegata al dominio scolastico.`,
        'success'
      );
    }
  };

  const handleSaveNewPassword = (newPassword: string) => {
    if (!authenticatedUser) return;
    const userEmail = authenticatedUser.email.toLowerCase();

    setUserProfiles(prev => prev.map(p => {
      if (p.email.toLowerCase() === userEmail) {
        const updated = {
          ...p,
          password: newPassword,
          isTemporaryPassword: false
        };
        saveLandingUser(updated).catch(() => {});
        return updated;
      }
      return p;
    }));

    setIsForcedTemporaryPassword(false);
    setChangePasswordModalOpen(false);
    showToast(
      'Password Personale Salvata',
      'La tua nuova password personale è stata registrata con successo per i tuoi futuri accessi.',
      'success'
    );
  };

  const handleAdminUpdatePassword = (profileId: string, newPassword: string) => {
    setUserProfiles(prev => prev.map(p => {
      if (p.id === profileId) {
        const updated = {
          ...p,
          password: newPassword,
          isTemporaryPassword: false
        };
        saveLandingUser(updated).catch(() => {});
        return updated;
      }
      return p;
    }));

    showToast('Password Aggiornata', 'La password del profilo è stata aggiornata.', 'success');
  };

  const handleLogout = () => {
    setAuthenticatedUser(null);
    localStorage.removeItem('magazzino_auth_user');
    localStorage.removeItem('magazzino_dirigenza_session');
    localStorage.removeItem('magazzino_dirigenza_email');
    localStorage.removeItem('magazzino_dirigenza_name');
    showToast('Disconnessione Completata', 'Sei uscito dal tuo account Google della scuola.', 'info');
  };

  // Stock Reset and Inventory Management handlers
  const handleZeroAllStock = () => {
    const zeroed = items.map(item => ({ ...item, quantity: 0 }));
    setItems(zeroed);
    saveBatchLandingItems(zeroed).catch(() => {});
    showToast(
      'Giacenze Azzerate a 0',
      'Tutte le quantità in magazzino sono state impostate a 0. Il catalogo e le ubicazioni sono pronti per il conteggio reale.',
      'info'
    );
  };

  const handleClearAllItems = () => {
    const preservedIntegrations = items
      .filter(isProtectedWarehouseIntegration)
      .map(it => ({ ...it, isWarehouseIntegration: true }));
    setItems(preservedIntegrations);
    clearNonIntegratedLandingItems().catch(() => {});
    if (preservedIntegrations.length > 0) {
      saveBatchLandingItems(preservedIntegrations).catch(() => {});
    }
    showToast(
      'Catalogo Non Protetto Svuotato',
      preservedIntegrations.length > 0
        ? `Rimossi gli articoli non protetti. Le ${preservedIntegrations.length} integrazioni di magazzino restano sempre visibili nelle scorte.`
        : 'Tutti gli articoli non protetti sono stati rimossi.',
      'alert'
    );
  };

  const handleWipeAllData = () => {
    const preservedIntegrations = items
      .filter(isProtectedWarehouseIntegration)
      .map(it => ({ ...it, isWarehouseIntegration: true }));
    setItems(preservedIntegrations);
    setMovements([]);
    setRequests([]);
    setOrders([]);
    setNotifications([]);
    // Il budget e gli scarichi sui capitoli del Programma Annuale NON vengono mai azzerati automaticamente:
    // restano sempre memorizzati fino a nuova integrazione/modifica esplicita del DSGA.
    clearNonIntegratedLandingItems().catch(() => {});
    if (preservedIntegrations.length > 0) {
      saveBatchLandingItems(preservedIntegrations).catch(() => {});
    }
    clearLandingMovements().catch(() => {});
    clearSharedRequests().catch(() => {});
    showToast(
      'Azzeramento Dati Eseguito (Budget Preservato)',
      preservedIntegrations.length > 0
        ? `Ordini, richieste e movimenti azzerati. Le ${preservedIntegrations.length} integrazioni di magazzino e gli importi di budget P.A. restano preservati fino a nuova integrazione DSGA.`
        : 'Movimenti, richieste, notifiche e ordini azzerati. Gli importi del budget P.A. restano memorizzati fino a nuova integrazione del DSGA.',
      'alert'
    );
  };

  const handleSaveBudget = (updatedBudget: SchoolBudget) => {
    const saved = updateAndPersistBudget(() => updatedBudget);
    showToast(
      'Budget Aggiornato & Salvato',
      `Il Programma Annuale per l'A.S. ${saved.schoolYear} è stato salvato (€ ${saved.totalAllocated.toLocaleString('it-IT')} stanziati).`,
      'success'
    );
  };

  const handleResetOrdersAndRequests = () => {
    setOrders([]);
    setRequests([]);
    setMovements([]);
    setNotifications([]);
    localStorage.removeItem('magazzino_orders');
    localStorage.removeItem('magazzino_requests');
    localStorage.removeItem('magazzino_movements');
    localStorage.removeItem('magazzino_notifications');
    localStorage.removeItem('magazzino_emails');
    clearLandingMovements().catch(() => {});
    clearSharedRequests().catch(() => {});
    showToast(
      'Richieste, Ordini e Notifiche Azzerati',
      'Tutti i dati demo sono stati cancellati. Pronto per ricevere sole richieste reali.',
      'success'
    );
  };

  const handleZeroSingleItem = (itemId: string) => {
    const target = items.find(i => i.id === itemId);
    setItems(prev => prev.map(item => item.id === itemId ? { ...item, quantity: 0 } : item));
    if (target) {
      const updated = { ...target, quantity: 0 };
      pendingItemSavesRef.current.set(updated.id, updated);
      saveLandingItem(updated).then(ok => { if (ok) pendingItemSavesRef.current.delete(updated.id); }).catch(() => {});
    }
    showToast(
      'Giacenza Azzerata',
      `La quantità di "${target?.name || 'articolo'}" è stata azzerata a 0 unità.`,
      'info'
    );
  };

  const handleDeleteItem = (itemId: string) => {
    const target = items.find(i => i.id === itemId);
    if (target && isProtectedWarehouseIntegration(target)) {
      showToast(
        'Integrazione Magazzino Protetta',
        `Il bene "${target.name}" è stato salvato tramite Integra Magazzino e non può mai essere cancellato dalle scorte.`,
        'alert'
      );
      return;
    }
    setItems(prev => prev.filter(item => item.id !== itemId));
    deleteLandingItem(itemId).catch(() => {});
    showToast(
      'Articolo Rimosso',
      `"${target?.name || 'Articolo'}" è stato eliminato dall'inventario.`,
      'alert'
    );
  };

  const handleSaveEditedItem = (updatedItem: InventoryItem) => {
    const normalizedBuilding = normalizeBuildingName(updatedItem.building);
    const existingItem = items.find(i => i.id === updatedItem.id);
    const itemWithWarehouse: InventoryItem = {
      ...updatedItem,
      building: normalizedBuilding,
      warehouse: classifyWarehouse(normalizedBuilding || updatedItem.location, updatedItem.name, updatedItem.category),
      ...(existingItem && isProtectedWarehouseIntegration(existingItem)
        ? {
            isWarehouseIntegration: true,
            integratedBy: existingItem.integratedBy,
            integratedAt: existingItem.integratedAt
          }
        : {})
    };
    pendingItemSavesRef.current.set(itemWithWarehouse.id, itemWithWarehouse);
    setItems(prev => prev.map(i => i.id === itemWithWarehouse.id ? itemWithWarehouse : i));
    saveLandingItem(itemWithWarehouse).then(ok => {
      if (ok) pendingItemSavesRef.current.delete(itemWithWarehouse.id);
    }).catch(() => {});
    showToast(
      'Articolo Aggiornato con Successo',
      `Modifiche salvate per "${itemWithWarehouse.name}" (${itemWithWarehouse.code}) da ${authenticatedUser?.name || USER_PROFILES[currentRole].name}.`,
      'success'
    );
  };

  const handleImportBackup = (backupData: any) => {
    if (!backupData || typeof backupData !== 'object') {
      showToast('Errore Ripristino', 'Formato del file di backup non valido.', 'alert');
      return;
    }
    if (Array.isArray(backupData.items)) {
      setItems(backupData.items);
      saveBatchLandingItems(backupData.items).catch(() => {});
    }
    if (backupData.budget && typeof backupData.budget === 'object') {
      updateAndPersistBudget(() => backupData.budget);
    }
    if (Array.isArray(backupData.orders)) setOrders(backupData.orders);
    if (Array.isArray(backupData.requests)) setRequests(backupData.requests);
    if (Array.isArray(backupData.movements)) {
      setMovements(backupData.movements);
      saveBatchLandingMovements(backupData.movements).catch(() => {});
    }
    if (Array.isArray(backupData.userProfiles)) setUserProfiles(backupData.userProfiles);
    if (backupData.schoolYear && typeof backupData.schoolYear === 'string') setSchoolYear(backupData.schoolYear);

    showToast(
      'Ripristino Dati Completato',
      'Tutti i dati dell\'applicazione sono stati ripristinati e sincronizzati con successo.',
      'success'
    );
  };

  // User Profiling handlers
  const handleAddProfile = (newProfileData: Omit<UserProfile, 'id' | 'createdAt'>) => {
    const newProfile: UserProfile = {
      ...newProfileData,
      id: `user_${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setUserProfiles(prev => [newProfile, ...prev]);
    saveLandingUser(newProfile).catch(() => {});
    showToast(
      'Nuovo Operatore Profilato',
      `${newProfile.name} (${newProfile.email}) è stato abilitato con ruolo: ${newProfile.roleTitle}.`,
      'success'
    );
  };

  const handleUpdateProfileRole = (profileId: string, newRole: UserRole) => {
    const roleTitles: Record<UserRole, string> = {
      referente: 'Referente di Magazzino',
      ufficio_acquisti: 'Assistente Ufficio Acquisti',
      dsga: 'DSGA (Direttore Servizi Gen. e Amm.)',
      ds: 'Dirigente Scolastico (DS)',
      editor: 'Editor & Amministratore Globale'
    };
    const roleBadges: Record<UserRole, string> = {
      referente: 'Magazzino & Logistica',
      ufficio_acquisti: 'Ufficio Acquisti & MePA',
      dsga: 'Direzione & Approvazione Spese',
      ds: 'Dirigenza Scolastica • Legale Rappresentante',
      editor: 'Editor • Controllo Completo'
    };

    setUserProfiles(prev => prev.map(p => {
      if (p.id === profileId) {
        const updated = {
          ...p,
          role: newRole,
          roleTitle: roleTitles[newRole],
          roleBadge: roleBadges[newRole]
        };
        saveLandingUser(updated).catch(() => {});
        return updated;
      }
      return p;
    }));

    // If current user is this profile, update session role too
    const updated = userProfiles.find(p => p.id === profileId);
    if (updated && authenticatedUser && authenticatedUser.email.toLowerCase() === updated.email.toLowerCase()) {
      setCurrentRole(newRole);
      setAuthenticatedUser(prev => prev ? { ...prev, role: newRole } : null);
    }

    showToast('Ruolo Aggiornato', `Il profilo è stato aggiornato al ruolo: ${roleTitles[newRole]}.`, 'success');
  };

  const handleUpdateProfile = (updatedProfile: UserProfile) => {
    const previous = userProfiles.find(p => p.id === updatedProfile.id);
    const stampedProfile: UserProfile = {
      ...updatedProfile,
      _editedAt: updatedProfile._editedAt || new Date().toISOString()
    };

    setUserProfiles(prev => prev.map(p => (p.id === stampedProfile.id ? stampedProfile : p)));
    saveLandingUser(stampedProfile).catch(() => {});

    if (
      authenticatedUser &&
      (authenticatedUser.email.toLowerCase() === previous?.email.toLowerCase() ||
        authenticatedUser.email.toLowerCase() === stampedProfile.email.toLowerCase())
    ) {
      const nextAuth: AuthenticatedUser = {
        ...authenticatedUser,
        name: stampedProfile.name,
        email: stampedProfile.email,
        building: stampedProfile.building,
        role: stampedProfile.role,
        roleTitle: stampedProfile.roleTitle,
        isEditor: stampedProfile.isEditor,
        hasFullControl: stampedProfile.hasFullControl
      };
      setAuthenticatedUser(nextAuth);
      setCurrentRole(stampedProfile.role);
      localStorage.setItem('magazzino_auth_user', JSON.stringify(nextAuth));
      localStorage.setItem('magazzino_current_role', stampedProfile.role);
    }

    showToast(
      'Anagrafica Operatore Aggiornata',
      `Dati salvati per ${stampedProfile.name} (${stampedProfile.email}).`,
      'success'
    );
  };

  const handleDeleteProfile = (profileId: string) => {
    const target = userProfiles.find(p => p.id === profileId);
    setUserProfiles(prev => prev.filter(p => p.id !== profileId));
    showToast('Profilo Rimosso', `Il profilo di ${target?.name || 'operatore'} è stato rimosso dalla scuola.`, 'info');
  };

  // Verifica se l'utente attuale è il Dirigente Scolastico (DS) o il DSGA (o proviene da una loro sessione)
  const isDirigenzaUser = Boolean(
    authenticatedUser?.role === 'ds' ||
    authenticatedUser?.role === 'dsga' ||
    authenticatedUser?.switchedByDirigenza === 'ds' ||
    authenticatedUser?.switchedByDirigenza === 'dsga' ||
    (typeof window !== 'undefined' && (
      localStorage.getItem('magazzino_dirigenza_session') === 'ds' ||
      localStorage.getItem('magazzino_dirigenza_session') === 'dsga'
    ))
  );

  const handleRestoreDirigenzaProfile = () => {
    const savedRole = (localStorage.getItem('magazzino_dirigenza_session') as UserRole) || 'dsga';
    const savedEmail = localStorage.getItem('magazzino_dirigenza_email');
    const match = (savedEmail && userProfiles.find(p => p.email.toLowerCase() === savedEmail.toLowerCase())) ||
      userProfiles.find(p => p.role === savedRole) ||
      INITIAL_USER_PROFILES.find(p => p.role === savedRole);
    if (match) {
      const authUser: AuthenticatedUser = {
        email: match.email,
        name: match.name,
        role: match.role,
        roleTitle: match.roleTitle,
        avatarBg: match.avatarBg,
        isEditor: match.isEditor,
        hasFullControl: match.hasFullControl,
        building: match.building,
        domain: match.email.split('@')[1] || 'isisleopoldo2dilorena.edu.it',
        isSchoolDomain: match.email.endsWith('@isisleopoldo2dilorena.edu.it'),
        loginTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setAuthenticatedUser(authUser);
      setCurrentRole(match.role);
      localStorage.setItem('magazzino_auth_user', JSON.stringify(authUser));
      localStorage.setItem('magazzino_current_role', match.role);
      showToast(
        'Profilo Dirigenza Ripristinato',
        `Sei tornato al tuo profilo istituzionale di ${match.name} (${match.roleTitle}).`,
        'success'
      );
    }
  };

  const handleSelectUserForSession = (profile: UserProfile) => {
    // Permetti solo al DS e al DSGA di fare lo switch tra profili
    if (authenticatedUser && authenticatedUser.email.toLowerCase() !== profile.email.toLowerCase() && !isDirigenzaUser) {
      showToast(
        'Switch Profilo Non Consentito',
        `Stai operando come ${authenticatedUser.name}. Solo il Dirigente Scolastico (DS) e il DSGA possono effettuare lo switch tra profili. Per accedere con l'account di ${profile.name} occorre effettuare il Log Out.`,
        'alert'
      );
      return;
    }

    const dirigenzaRole = authenticatedUser?.role === 'ds' || authenticatedUser?.role === 'dsga'
      ? authenticatedUser.role
      : (authenticatedUser?.switchedByDirigenza || (localStorage.getItem('magazzino_dirigenza_session') as 'ds' | 'dsga') || 'dsga');
    const dirigenzaEmail = localStorage.getItem('magazzino_dirigenza_email') || authenticatedUser?.email;
    const dirigenzaName = localStorage.getItem('magazzino_dirigenza_name') || authenticatedUser?.name;

    const authUser: AuthenticatedUser = {
      email: profile.email,
      name: profile.name,
      role: profile.role,
      roleTitle: profile.roleTitle,
      avatarBg: profile.avatarBg,
      isEditor: profile.isEditor,
      hasFullControl: profile.hasFullControl,
      building: profile.building,
      domain: profile.email.split('@')[1] || 'isisleopoldo2dilorena.edu.it',
      isSchoolDomain: profile.email.endsWith('@isisleopoldo2dilorena.edu.it'),
      loginTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      switchedByDirigenza: isDirigenzaUser ? dirigenzaRole : undefined,
      originalDirigenzaEmail: isDirigenzaUser ? dirigenzaEmail : undefined,
      originalDirigenzaName: isDirigenzaUser ? dirigenzaName : undefined
    };

    setAuthenticatedUser(authUser);
    setCurrentRole(profile.role);
    localStorage.setItem('magazzino_auth_user', JSON.stringify(authUser));
    localStorage.setItem('magazzino_current_role', profile.role);
    if (profile.role === 'referente' && (activeTab === 'approvazioni' || activeTab === 'report')) {
      setActiveTab('inventario');
      localStorage.setItem('magazzino_active_tab', 'inventario');
    } else if (profile.role === 'ufficio_acquisti') {
      setActiveTab('reintegri');
      localStorage.setItem('magazzino_active_tab', 'reintegri');
    } else if (profile.role === 'dsga' || profile.role === 'ds') {
      setActiveTab('approvazioni');
      localStorage.setItem('magazzino_active_tab', 'approvazioni');
    }

    showToast(
      'Profilo Operativo Attivo',
      isDirigenzaUser
        ? `Supervisione Dirigenza (DS/DSGA): ora stai operando come ${profile.name} (${profile.roleTitle}).`
        : `Sessione attiva per ${profile.name} (${profile.roleTitle}).`,
      'success'
    );
  };

  const handleRoleChange = (newRole: UserRole) => {
    if (authenticatedUser && authenticatedUser.role !== newRole && !isDirigenzaUser) {
      showToast(
        'Cambio Ruolo Non Consentito',
        `Sei autenticato come ${authenticatedUser.name} (${authenticatedUser.roleTitle || authenticatedUser.role}). Solo il Dirigente Scolastico (DS) e il DSGA possono effettuare lo switch di ruolo.`,
        'alert'
      );
      return;
    }
    setCurrentRole(newRole);
    localStorage.setItem('magazzino_current_role', newRole);
    if (newRole === 'referente' && (activeTab === 'approvazioni' || activeTab === 'report')) {
      setActiveTab('inventario');
      localStorage.setItem('magazzino_active_tab', 'inventario');
    } else if (newRole === 'ufficio_acquisti') {
      setActiveTab('reintegri');
      localStorage.setItem('magazzino_active_tab', 'reintegri');
    } else if (newRole === 'dsga' || newRole === 'ds') {
      setActiveTab('approvazioni');
      localStorage.setItem('magazzino_active_tab', 'approvazioni');
    }
    if (isDirigenzaUser && (!authenticatedUser || authenticatedUser.role !== newRole)) {
      const match = userProfiles.find(p => p.role === newRole) || INITIAL_USER_PROFILES.find(p => p.role === newRole);
      if (match) {
        handleSelectUserForSession(match);
      }
    }
  };

  const activeOrdersReqIdSet = new Set<string>();
  const cancelledOrderIdSet = new Set<string>();
  orders.forEach(o => {
    if (o.status === 'annullato') {
      cancelledOrderIdSet.add(o.id);
      return;
    }
    if (o.requestId) activeOrdersReqIdSet.add(o.requestId);
    if (Array.isArray(o.requestIds)) o.requestIds.forEach(id => id && activeOrdersReqIdSet.add(id));
    if (Array.isArray(o.items)) o.items.forEach(it => it.requestId && activeOrdersReqIdSet.add(it.requestId));
  });
  const isHistoricalWarehouseReq = (r: ReintegrationRequest): boolean => {
    const wf = resolveWorkflowState(r);
    if (['IN_ORDINE', 'CONSEGNATA_IN_MAGAZZINO', 'CHIUSA', 'RESPINTA'].includes(wf)) return true;
    if (['ordinata', 'consegnata_in_magazzino', 'ricevuta_caricata', 'rifiutata'].includes(r.status)) return true;
    if (activeOrdersReqIdSet.has(r.id)) return true;
    if (r.associatedOrderId && !cancelledOrderIdSet.has(r.associatedOrderId)) return true;
    return false;
  };
  const criticalItemsCount = items.filter(i => i.quantity <= i.minThreshold).length;
  const pendingDSGAApprovalsCount = requests.filter(r => !isHistoricalWarehouseReq(r) && r.status === 'in_attesa_dsga').length;
  const approvedRequestsCount = requests.filter(
    r => !isHistoricalWarehouseReq(r) && (r.status === 'approvata' || resolveWorkflowState(r) === 'APPROVATA_DSGA')
  ).length;
  const pendingUnpricedRequestsCount = requests.filter(r => !isHistoricalWarehouseReq(r) && r.status === 'in_attesa_amministrativo').length;
  const pendingWarehouseRequestsCount = requests.filter(r => !isHistoricalWarehouseReq(r)).length;
  const historicalRequestsCount = requests.filter(r => isHistoricalWarehouseReq(r)).length;
  const pendingAcquistiCount = getAcquistiPendingRequests(requests).all.length;
  const incomingDeliveriesCount = orders.filter(
    o => o.status === 'in_spedizione' || o.status === 'inviato_fornitore'
  ).length;
  const sentOrdersCount = orders.filter(
    o => o.status === 'inviato_fornitore' || o.status === 'in_spedizione' || o.status === 'consegnato_caricato' || o.archived
  ).length;
  const hasEditorAccess = Boolean(
    authenticatedUser?.isEditor ||
    authenticatedUser?.hasFullControl ||
    currentRole === 'editor'
  );
  const notifReaderKey = (authenticatedUser?.email || currentRole).toLowerCase();
  const readNotifIdSet = new Set(readNotificationIds);
  const clearedNotifIdSet = new Set(clearedNotificationIds);

  const isNotificationReadForUser = (n: AppNotification): boolean => {
    if (n.isRead || readNotifIdSet.has(n.id)) return true;
    if (Array.isArray(n.readBy) && (n.readBy.includes(notifReaderKey) || n.readBy.includes(currentRole))) {
      return true;
    }
    return false;
  };

  const isNotificationRelevantForCurrentRole = (n: AppNotification): boolean => {
    if (clearedNotifIdSet.has(n.id)) return false;
    if (!n.targetRoles.includes(currentRole)) return false;
    if (currentRole === 'referente') {
      return !/€|CIG:|capitolo|Valorizzata|Quantificata|Imponibile/i.test(`${n.title} ${n.message}`);
    }
    return true;
  };

  const unreadNotificationsList = notifications.filter(
    n => isNotificationRelevantForCurrentRole(n) && !isNotificationReadForUser(n)
  );
  const unreadNotificationsCount = unreadNotificationsList.length;

  const markNotificationsAsRead = (targetIds: string[]) => {
    if (!targetIds || targetIds.length === 0) return;
    const targetSet = new Set(targetIds);

    setReadNotificationIds(prev => {
      const merged = Array.from(new Set([...prev, ...targetIds]));
      try {
        localStorage.setItem('magazzino_read_notif_ids', JSON.stringify(merged));
      } catch {}
      return merged;
    });

    const updatedForFirestore: AppNotification[] = [];
    setNotifications(prev =>
      prev.map(n => {
        if (!targetSet.has(n.id)) return n;
        const nextReadBy = Array.from(new Set([...(n.readBy || []), notifReaderKey, currentRole]));
        const nextNotif: AppNotification = { ...n, isRead: true, readBy: nextReadBy };
        updatedForFirestore.push(nextNotif);
        return nextNotif;
      })
    );

    updatedForFirestore.forEach(notif => {
      saveLandingNotification(notif).catch(() => {});
    });
  };

  const markAllVisibleNotificationsRead = () => {
    const visibleIds = notifications
      .filter(isNotificationRelevantForCurrentRole)
      .map(n => n.id);
    markNotificationsAsRead(visibleIds);
  };

  const handleOpenNotifications = () => {
    const currentlyUnreadIds = unreadNotificationsList.map(n => n.id);
    setSessionUnreadNotifIds(currentlyUnreadIds);
    setNotificationsModalOpen(true);
    if (currentlyUnreadIds.length > 0) {
      markNotificationsAsRead(currentlyUnreadIds);
    }
  };
  const recentDischargeEmployees = Array.from(
    new Set(
      movements
        .filter(m => m.type === 'scarico')
        .map(m => (m.recipientName || m.recipient || '').replace(/\s*\([^)]*\)$/, '').trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b));

  // If user is not authenticated, show institutional login screen
  if (!authenticatedUser) {
    return (
      <>
        <SchoolAuthGate
          onLoginSuccess={handleLoginSuccess}
          onOpenDeployGuide={() => setDeployGuideOpen(true)}
          onOpenShareBalboLinkModal={() => setShareBalboLinkModalOpen(true)}
          registeredProfiles={userProfiles}
          targetRole={currentRole}
        />
        <DeploymentGuideModal
          isOpen={deployGuideOpen}
          onClose={() => setDeployGuideOpen(false)}
        />
        <ShareBalboLinkModal
          isOpen={shareBalboLinkModalOpen}
          onClose={() => setShareBalboLinkModalOpen(false)}
          onShowToast={(msg) => showToast('Link Diretto', msg, 'success')}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* Navigation & Header */}
      <Navbar
        currentRole={currentRole}
        onRoleChange={handleRoleChange}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        unreadNotificationsCount={unreadNotificationsCount}
        criticalItemsCount={criticalItemsCount}
        pendingDSGAApprovalsCount={pendingDSGAApprovalsCount}
        approvedRequestsCount={approvedRequestsCount}
        pendingWarehouseRequestsCount={pendingWarehouseRequestsCount}
        historicalRequestsCount={historicalRequestsCount}
        pendingUnpricedRequestsCount={pendingUnpricedRequestsCount}
        onOpenNotifications={handleOpenNotifications}
        onOpenEmails={() => setEmailCenterOpen(true)}
        currentUser={authenticatedUser}
        onLogout={handleLogout}
        onOpenDeployGuide={() => setDeployGuideOpen(true)}
        onOpenProfilingModal={() => setProfilingModalOpen(true)}
        onOpenStockResetModal={() => setStockResetModalOpen(true)}
        onOpenBudgetModal={() => setBudgetConfigModalOpen(true)}
        schoolYear={schoolYear}
        onOpenSchoolYearModal={() => setSchoolYearModalOpen(true)}
        onOpenDriveLetterhead={() => setDriveLetterheadModalOpen(true)}
        hasDriveLetterhead={!!letterheadConfig?.imageUrl}
        onOpenChangePassword={() => {
          setIsForcedTemporaryPassword(false);
          setChangePasswordModalOpen(true);
        }}
        onOpenSecurityModal={() => setWorkflowSecurityModalOpen(true)}
        onOpenEditorControl={() => setEditorControlModalOpen(true)}
        onOpenShareBalboLinkModal={() => setShareBalboLinkModalOpen(true)}
        userProfiles={userProfiles}
        onSelectUser={handleSelectUserForSession}
        canSwitchProfiles={isDirigenzaUser}
        onRestoreDirigenzaProfile={handleRestoreDirigenzaProfile}
        pendingAcquistiCount={pendingAcquistiCount}
        incomingDeliveriesCount={incomingDeliveriesCount}
        sentOrdersCount={sentOrdersCount}
        onOpenSendAcquistiGmail={() => setSendAcquistiGmailModalOpen(true)}
        onNavigateSection={handleNavigateSection}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 uppercase">
        {activeTab === 'inventario' && (
          <InventoryTracker
            items={items}
            movements={movements}
            currentRole={currentRole}
            orders={orders}
            requests={requests}
            onOpenMovementModal={(item) => setMovementModalItem(item)}
            onOpenNewItemModal={() => setNewItemModalOpen(true)}
            onOpenDischargeModal={() => setDischargeModalOpen(true)}
            onOpenHistoryModal={() => setHistoryModalOpen(true)}
            onRequestReintegrationForItem={(item) => {
              setPreselectedItemForReintegration(item);
              setActiveTab('reintegri');
            }}
            onOpenStockResetModal={currentRole !== 'referente' ? () => setStockResetModalOpen(true) : undefined}
            onDeleteItem={(currentRole !== 'referente' || hasEditorAccess) ? handleDeleteItem : undefined}
            onEditItem={(item) => {
              setEditingItem(item);
              setEditItemModalOpen(true);
            }}
            onZeroSingleItem={handleZeroSingleItem}
            onOpenQuickIntegrate={handleOpenQuickIntegrate}
            onOpenBulkRequests={() => {
              setBulkReintegrationPdfMode(false);
              setBulkReintegrationModalOpen(true);
            }}
            onOpenBulkPdfRequests={() => {
              setBulkReintegrationPdfMode(true);
              setBulkReintegrationModalOpen(true);
            }}
            canImportPdf={canImportOrderPdf}
            onOpenDeliveryCheck={handleOpenDeliveryCheck}
            onOpenCheckRequests={() => setCheckRequestsModalOpen(true)}
            onOpenPrintOrder={() => setPrintOrderModalOpen(true)}
            onOpenPrintInventory={() => setPrintInventoryModalOpen(true)}
            onOpenAuthorizeOrder={() => setAuthorizeOrderModalOpen(true)}
            onOpenDetermina={() => setDeterminaModalOpen(true)}
            letterheadConfig={letterheadConfig}
            schoolYear={schoolYear}
            onOpenLetterheadModal={currentRole !== 'referente' ? () => setDriveLetterheadModalOpen(true) : undefined}
            lastIntegratedItemId={lastIntegratedItemId}
            navigationFocus={dashboardNavTarget}
          />
        )}

        {activeTab === 'reintegri' && (
          <ReintegrationManager
            requests={requests}
            items={items}
            currentRole={currentRole}
            userEmail={authenticatedUser?.email || USER_PROFILES[currentRole].email}
            onOpenSecurityModal={() => setWorkflowSecurityModalOpen(true)}
            preselectedItem={preselectedItemForReintegration}
            onClearPreselectedItem={() => setPreselectedItemForReintegration(null)}
            onCreateRequest={handleCreateReintegration}
            onBatchCreateRequests={handleBatchCreateRequests}
            schoolYear={schoolYear}
            budget={budget}
            suppliers={suppliers}
            onSaveSupplier={handleSaveSupplier}
            onPriceRequest={handlePriceRequest}
            onApproveRequest={handleApproveRequest}
            onRejectRequest={handleRejectRequest}
            onMarkQuotesDownloaded={handleMarkQuotesDownloaded}
            onCancelQuoteRequest={handleCancelQuoteRequest}
            requesterName={authenticatedUser?.name || undefined}
            onForwardToOrder={(req) => {
              setPreselectedRequestForOrder(req);
              setActiveTab('ordini');
            }}
            onOpenQuickIntegrate={() => handleOpenQuickIntegrate('')}
            onOpenSendAcquistiGmail={() => setSendAcquistiGmailModalOpen(true)}
            canImportPdf={canImportOrderPdf}
            orders={orders}
            navigationFocus={dashboardNavTarget}
            onConsumeNavigationFocus={() => setDashboardNavTarget(null)}
          />
        )}

        {activeTab === 'approvazioni' && currentRole !== 'referente' && (
          <DSGAApprovalCenter
            requests={requests}
            budget={budget}
            currentRole={currentRole}
            onApproveRequest={handleApproveRequest}
            onRejectRequest={handleRejectRequest}
            onNavigateToReports={() => setActiveTab('report')}
            onOpenBudgetModal={() => setBudgetConfigModalOpen(true)}
            onPriceRequest={handlePriceRequest}
            onMarkRequestAsOrdered={handleMarkRequestAsOrdered}
            onDeleteRequest={handleDeleteRequest}
            suppliers={suppliers}
            navigationFocus={dashboardNavTarget}
          />
        )}

        {activeTab === 'ordini' && (() => {
          const activeOrderReqIds = new Set<string>();
          const cancelledOrderIds = new Set(orders.filter(o => o.status === 'annullato').map(o => o.id));
          orders.forEach(o => {
            if (o.status === 'annullato') return;
            if (o.requestId) activeOrderReqIds.add(o.requestId);
            if (Array.isArray(o.requestIds)) o.requestIds.forEach(id => id && activeOrderReqIds.add(id));
            if (Array.isArray(o.items)) o.items.forEach(it => it.requestId && activeOrderReqIds.add(it.requestId));
          });
          const isReqOpenForOrder = (r: ReintegrationRequest) => {
            if (activeOrderReqIds.has(r.id)) return false;
            if (r.associatedOrderId && !cancelledOrderIds.has(r.associatedOrderId)) return false;
            if (['ordinata', 'consegnata_in_magazzino', 'ricevuta_caricata', 'rifiutata'].includes(r.status)) return false;
            const wf = resolveWorkflowState(r);
            if (['IN_ORDINE', 'CONSEGNATA_IN_MAGAZZINO', 'CHIUSA', 'RESPINTA'].includes(wf)) return false;
            return true;
          };
          return (
            <OrderManager
              orders={orders}
              approvedRequests={requests.filter(r => isReqOpenForOrder(r) && (r.status === 'approvata' || resolveWorkflowState(r) === 'APPROVATA_DSGA'))}
              valuedRequests={requests.filter(r => isReqOpenForOrder(r) && (r.status === 'in_attesa_dsga' || resolveWorkflowState(r) === 'VERIFICATA_ASS_AMM'))}
              pendingAdminRequests={requests.filter(r => isReqOpenForOrder(r) && (r.status === 'in_attesa_amministrativo' || resolveWorkflowState(r) === 'INVIATA_DA_MAGAZZINO'))}
              items={items}
              suppliers={suppliers}
              onSaveSupplier={handleSaveSupplier}
              onOpenAddSupplier={() => {
                setEditingSupplierForModal(null);
                setAddSupplierModalOpen(true);
              }}
              onOpenEditSupplier={(sup) => {
                setEditingSupplierForModal(sup);
                setAddSupplierModalOpen(true);
              }}
              budget={budget}
              currentRole={currentRole}
              preselectedRequestForOrder={preselectedRequestForOrder}
              onClearPreselectedRequest={() => setPreselectedRequestForOrder(null)}
              onCreateOrder={handleCreateOrder}
              onUpdateOrder={handleUpdateOrder}
              onSaveOrderDraft={handleSaveOrderDraft}
              onCancelOrder={handleCancelOrder}
              onToggleArchiveOrder={currentRole !== 'referente' ? handleToggleArchiveOrder : undefined}
              onReceiveAndStockOrder={handleReceiveAndStockOrder}
              onUpdateOrderStatus={handleUpdateOrderStatus}
              onNotifyArrival={handleNotifyOrderArrival}
              onOpenDeliveryCheck={handleOpenDeliveryCheck}
              onOpenPrintModal={(orderId) => {
                setPreselectedPrintOrderId(orderId);
                setPrintOrderModalOpen(true);
              }}
              onNavigateToAllOrders={currentRole !== 'referente' ? () => setActiveTab('archivio_ordini') : undefined}
              onPriceRequest={handlePriceRequest}
              onMarkRequestAsOrdered={handleMarkRequestAsOrdered}
              onDeleteRequest={handleDeleteRequest}
              letterheadConfig={letterheadConfig}
              schoolYear={schoolYear}
              currentUser={authenticatedUser}
              canImportPdf={canImportOrderPdf}
              onOpenBulkPdfRequests={() => {
                setBulkReintegrationPdfMode(true);
                setBulkReintegrationModalOpen(true);
              }}
              navigationFocus={dashboardNavTarget}
            />
          );
        })()}

        {activeTab === 'archivio_ordini' && currentRole !== 'referente' && (
          <SentOrdersArchive
            orders={orders}
            schoolYear={schoolYear}
            currentRole={currentRole}
            letterheadConfig={letterheadConfig}
            onOpenPrintModal={(orderId) => {
              setPreselectedPrintOrderId(orderId);
              setPrintOrderModalOpen(true);
            }}
            onToggleArchiveOrder={handleToggleArchiveOrder}
            onBackToOrders={() => setActiveTab('ordini')}
          />
        )}

        {activeTab === 'report' && currentRole !== 'referente' && (
          <ExpenseReporting
            orders={orders}
            budget={budget}
            items={items}
            movements={movements}
            onOpenBudgetModal={() => setBudgetConfigModalOpen(true)}
            onResetExpenses={handleResetOrdersAndRequests}
            onNavigateToInventory={() => setActiveTab('inventario')}
            onNavigateToOrders={() => setActiveTab('ordini')}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 px-4 sm:px-6 lg:px-8 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            MagazzinoScuola • Istituto Statale d'Istruzione Superiore "Leopoldo II di Lorena"
          </span>
          <div className="flex items-center flex-wrap justify-center gap-2 text-[11px]">
            <span>Magazzino Lorena</span>
            <span>•</span>
            <span>developed by <strong className="text-slate-800 font-bold">Francesco De Luca</strong></span>
            <span>•</span>
            <span className="font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
              Licenza MIT © 2026 Francesco De Luca
            </span>
            <span>•</span>
            <button 
              onClick={() => setEmailCenterOpen(true)}
              className="text-indigo-600 hover:underline font-semibold"
            >
              Allarmi Sottoscorta Email ({emails.length})
            </button>
          </div>
        </div>
      </footer>

      {/* Interactive Modals */}
      <StockMovementModal
        isOpen={!!movementModalItem}
        onClose={() => setMovementModalItem(null)}
        item={movementModalItem}
        currentRole={currentRole}
        operatorName={authenticatedUser?.name}
        operatorRoleTitle={authenticatedUser?.roleTitle}
        recentEmployees={recentDischargeEmployees}
        onConfirmMovement={handleConfirmMovement}
      />

      <NewItemModal
        isOpen={newItemModalOpen}
        onClose={() => {
          setNewItemModalOpen(false);
          setNewItemInitialName('');
        }}
        onAddItem={handleAddItem}
        currentRole={currentRole}
        initialName={newItemInitialName}
      />

      <MovementHistoryModal
        isOpen={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        movements={movements}
      />

      <EmailNotificationsCenter
        isOpen={emailCenterOpen}
        onClose={() => setEmailCenterOpen(false)}
        emails={emails}
        items={items}
        onSendManualAlertEmail={handleSendManualAlertEmail}
        onMarkEmailAsRead={(id) => {
          setEmails(prev => prev.map(e => e.id === id ? { ...e, read: true } : e));
        }}
        onClearAllEmails={() => {
          setEmails([]);
          localStorage.setItem('magazzino_emails', JSON.stringify([]));
          showToast('Registro Email Azzerato', 'Tutte le email del registro automatico sono state azzerate.', 'info');
        }}
        pendingAcquistiCount={pendingAcquistiCount}
        onOpenSendAcquistiGmail={currentRole !== 'referente' ? () => setSendAcquistiGmailModalOpen(true) : undefined}
      />

      <SendAcquistiGmailModal
        isOpen={sendAcquistiGmailModalOpen}
        onClose={() => setSendAcquistiGmailModalOpen(false)}
        requests={requests}
        userProfiles={userProfiles}
        currentUser={authenticatedUser}
        onEmailSentSuccess={(info) => {
          const timestampStr = new Date().toLocaleString('it-IT');
          const logEntry: EmailLogEntry = {
            id: `gmail-${Date.now()}`,
            timestamp: timestampStr,
            from: info.senderEmail,
            to: info.recipients,
            subject: info.subject,
            previewText: info.previewText,
            itemCode: `GMAIL-${info.toValueCount + info.toOrderCount}REQ`,
            itemName: 'Riepilogo Richieste Ufficio Acquisti',
            currentStock: info.toValueCount,
            minThreshold: info.toOrderCount,
            unit: 'richieste',
            building: 'Ufficio Acquisti',
            htmlContent: info.htmlBody,
            read: true
          };
          setEmails(prev => [logEntry, ...prev]);

          const notif: AppNotification = {
            id: `notif-gmail-${Date.now()}`,
            title: `Email Gmail inviata a Ufficio Acquisti`,
            message: `Inviato riepilogo con ${info.toValueCount} richieste da valorizzare e ${info.toOrderCount} da ordinare a: ${info.recipients.join(', ')}.`,
            type: 'info',
            timestamp: timestampStr,
            isRead: false,
            targetRoles: ['ufficio_acquisti', 'dsga', 'ds']
          };
          setNotifications(prev => [notif, ...prev]);
          saveLandingNotification(notif);

          showToast(
            'Email Gmail Inviata a Ufficio Acquisti',
            `Notifica spedita realmente a ${info.recipients.length} ${info.recipients.length === 1 ? 'destinatario' : 'destinatari'}.`,
            'success'
          );
        }}
      />

      <NotificationsModal
        isOpen={notificationsModalOpen}
        onClose={() => setNotificationsModalOpen(false)}
        notifications={notifications}
        currentRole={currentRole}
        highlightedUnreadIds={sessionUnreadNotifIds}
        onMarkOneAsRead={(id) => markNotificationsAsRead([id])}
        onMarkAllAsRead={markAllVisibleNotificationsRead}
        onClearNotifications={() => {
          const allIds = notifications.map(n => n.id);
          setClearedNotificationIds(prev => {
            const merged = Array.from(new Set([...prev, ...allIds]));
            try {
              localStorage.setItem('magazzino_cleared_notif_ids', JSON.stringify(merged));
            } catch {}
            return merged;
          });
          allIds.forEach(id => {
            deleteLandingNotification(id).catch(() => {});
          });
          setNotifications([]);
          localStorage.setItem('magazzino_notifications', JSON.stringify([]));
          showToast('Notifiche Azzerate', 'Tutte le notifiche del sistema sono state azzerate.', 'info');
        }}
        onNavigateToRequest={() => {
          setNotificationsModalOpen(false);
          if (currentRole === 'referente') {
            setActiveTab('reintegri');
          } else if (currentRole === 'dsga' || currentRole === 'ds') {
            setActiveTab('approvazioni');
          } else {
            setActiveTab('ordini');
          }
        }}
      />

      <DeploymentGuideModal
        isOpen={deployGuideOpen}
        onClose={() => setDeployGuideOpen(false)}
      />

      <StockResetModal
        isOpen={stockResetModalOpen}
        onClose={() => setStockResetModalOpen(false)}
        itemsCount={items.length}
        onZeroAllStock={handleZeroAllStock}
        onClearAllItems={handleClearAllItems}
        onWipeAllData={handleWipeAllData}
        onResetOrdersAndRequests={handleResetOrdersAndRequests}
        onOpenBudgetConfig={() => setBudgetConfigModalOpen(true)}
      />

      <EditorControlModal
        isOpen={editorControlModalOpen}
        onClose={() => setEditorControlModalOpen(false)}
        currentUser={authenticatedUser}
        currentRole={currentRole}
        onRoleChange={handleRoleChange}
        userProfiles={userProfiles}
        onSelectUser={handleSelectUserForSession}
        items={items}
        budget={budget}
        orders={orders}
        requests={requests}
        movements={movements}
        schoolYear={schoolYear}
        onOpenBudgetModal={() => setBudgetConfigModalOpen(true)}
        onOpenProfilingModal={() => setProfilingModalOpen(true)}
        onOpenStockResetModal={() => setStockResetModalOpen(true)}
        onOpenSecurityModal={() => setWorkflowSecurityModalOpen(true)}
        onOpenSchoolYearModal={() => setSchoolYearModalOpen(true)}
        onOpenNewItemModal={() => setNewItemModalOpen(true)}
        onEditItem={(item) => {
          setEditingItem(item);
          setEditItemModalOpen(true);
        }}
        onDeleteItem={handleDeleteItem}
        onImportBackup={handleImportBackup}
        onOpenShareBalboLinkModal={() => setShareBalboLinkModalOpen(true)}
        canSwitchProfiles={isDirigenzaUser}
      />

      <ShareBalboLinkModal
        isOpen={shareBalboLinkModalOpen}
        onClose={() => setShareBalboLinkModalOpen(false)}
        onShowToast={(msg) => showToast('Link Diretto', msg, 'success')}
      />

      <EditItemModal
        isOpen={editItemModalOpen}
        onClose={() => {
          setEditItemModalOpen(false);
          setEditingItem(null);
        }}
        item={editingItem}
        currentRole={currentRole}
        onSaveItem={handleSaveEditedItem}
        onDeleteItem={handleDeleteItem}
      />

      <BudgetConfigModal
        isOpen={budgetConfigModalOpen}
        onClose={() => setBudgetConfigModalOpen(false)}
        budget={budget}
        onSaveBudget={handleSaveBudget}
      />

      <UserProfilingModal
        isOpen={profilingModalOpen}
        onClose={() => setProfilingModalOpen(false)}
        profiles={userProfiles}
        onAddProfile={handleAddProfile}
        onUpdateRole={handleUpdateProfileRole}
        onUpdateProfile={handleUpdateProfile}
        onDeleteProfile={handleDeleteProfile}
        onSelectUserForSession={handleSelectUserForSession}
        onUpdatePassword={handleAdminUpdatePassword}
        currentUserEmail={authenticatedUser?.email}
        canSwitchProfiles={isDirigenzaUser}
      />

      {/* MODAL CAMBIO PASSWORD PERSONALE / TEMPORANEA */}
      <ChangePasswordModal
        isOpen={changePasswordModalOpen}
        onClose={() => setChangePasswordModalOpen(false)}
        userEmail={authenticatedUser?.email || ''}
        userName={authenticatedUser?.name || 'Utente Scuola'}
        isForcedTemporary={isForcedTemporaryPassword}
        onSavePassword={handleSaveNewPassword}
      />

      {/* Controllo Bolla DDT con Spunta, Corrispondenza Ordine/DDT e Certificato RUP */}
      <DeliveryCheckModal
        isOpen={deliveryCheckModalOpen}
        onClose={() => {
          setDeliveryCheckModalOpen(false);
          setSelectedOrderForDeliveryCheck(null);
        }}
        order={selectedOrderForDeliveryCheck}
        inventoryItems={items}
        currentRole={currentRole}
        letterheadConfig={letterheadConfig}
        schoolYear={schoolYear}
        onConfirmDeliveryCheck={handleConfirmDeliveryCheck}
        operatorName={authenticatedUser?.name || USER_PROFILES[currentRole].name}
      />

      {/* Integrazione Rapida Magazzino (Digita il Prodotto) */}
      <QuickIntegrateModal
        isOpen={quickIntegrateModalOpen}
        onClose={() => setQuickIntegrateModalOpen(false)}
        items={items}
        currentRole={currentRole}
        initialQuery={quickIntegrateQuery}
        requesterName={authenticatedUser?.name ? `${authenticatedUser.name} (${authenticatedUser.roleTitle || 'Magazziniere'})` : undefined}
        onSubmitIntegrationRequest={(reqData) => {
          handleCreateReintegration(reqData);
          showToast(
            'Richiesta di Integrazione Inviata al DSGA',
            `Il prodotto "${reqData.itemName}" è stato inserito e attende l'approvazione formale per essere ordinato e caricato a magazzino.`,
            'success'
          );
        }}
        onOpenDirectStockSave={(productName) => {
          setNewItemInitialName(productName);
          setNewItemModalOpen(true);
        }}
      />

      {/* ========================================================================= */}
      {/* 3 PROFILI: MODAL OPERATIVI RICHIESTI DALL'UTENTE                          */}
      {/* ========================================================================= */}

      {/* 1. MAGAZZINIERE & UFFICIO ACQUISTI: SCARICA PRODOTTI */}
      <StockDischargeModal
        isOpen={dischargeModalOpen}
        onClose={() => setDischargeModalOpen(false)}
        items={items}
        currentRole={currentRole}
        recentEmployees={recentDischargeEmployees}
        onConfirmDischarge={handleConfirmDischarge}
        operatorName={authenticatedUser?.name || USER_PROFILES[currentRole].name}
      />

      {/* 2. ASSISTENTE AMMINISTRATIVO: CONTROLLA RICHIESTE */}
      <CheckRequestsModal
        isOpen={checkRequestsModalOpen}
        onClose={() => setCheckRequestsModalOpen(false)}
        requests={requests}
        budget={budget}
        suppliers={suppliers}
        onPriceRequest={handlePriceRequest}
        onMarkRequestAsOrdered={handleMarkRequestAsOrdered}
        onDeleteRequest={handleDeleteRequest}
        onApprove={(reqId, chapter) => handleApproveRequest(reqId, chapter)}
        onReject={(reqId, reason) => handleRejectRequest(reqId, reason)}
        onForwardToOrder={(req) => {
          setPreselectedRequestForOrder(req);
          setActiveTab('ordini');
        }}
        onOpenDetermina={() => setDeterminaModalOpen(true)}
      />

      {/* 3. ASSISTENTE AMMINISTRATIVO: STAMPA ORDINE */}
      <PrintOrderModal
        isOpen={printOrderModalOpen}
        onClose={() => {
          setPrintOrderModalOpen(false);
          setPreselectedPrintOrderId(undefined);
        }}
        orders={orders}
        preselectedOrderId={preselectedPrintOrderId}
        budget={budget}
        letterheadConfig={letterheadConfig}
        onOpenLetterheadModal={() => setDriveLetterheadModalOpen(true)}
      />

      {/* 4. ASSISTENTE AMMINISTRATIVO: STAMPA MAGAZZINO (TRIMESTRALE E ANNUALE) */}
      <WarehousePrintModal
        isOpen={warehousePrintModalOpen}
        onClose={() => setWarehousePrintModalOpen(false)}
        initialMode={warehousePrintInitialMode}
        items={items}
        movements={movements}
        letterheadConfig={letterheadConfig}
        schoolYear={schoolYear}
        onPdfSuccess={(fileName) => {
          showToast(
            'PDF GIACENZA GENERATO',
            `FILE SCARICATO: ${fileName}`,
            'success'
          );
        }}
      />

      <PrintInventoryModal
        isOpen={printInventoryModalOpen}
        onClose={() => setPrintInventoryModalOpen(false)}
        items={items}
        movements={movements}
        letterheadConfig={letterheadConfig}
        onOpenLetterheadModal={() => setDriveLetterheadModalOpen(true)}
      />

      {/* 5. DSGA & ASSISTENTE AMM: AUTORIZZA ORDINE */}
      <AuthorizeOrderModal
        isOpen={authorizeOrderModalOpen}
        onClose={() => setAuthorizeOrderModalOpen(false)}
        orders={orders}
        requests={requests}
        budget={budget}
        onApproveOrder={handleApproveOrderDirect}
        onApproveRequest={(reqId, chapter, notes) => handleApproveRequest(reqId, chapter)}
        onOpenDetermina={() => setDeterminaModalOpen(true)}
      />

      {/* 6. DSGA & ASSISTENTE AMM: CREA DETERMINA A CONTRARRE */}
      <DeterminaModal
        isOpen={determinaModalOpen}
        onClose={() => setDeterminaModalOpen(false)}
        orders={orders}
        requests={requests}
        budget={budget}
        letterheadConfig={letterheadConfig}
        onOpenLetterheadModal={() => setDriveLetterheadModalOpen(true)}
      />

      {/* GESTIONE CARTA INTESTATA DELLA SCUOLA DA GOOGLE DRIVE */}
      <GoogleDriveLetterheadModal
        isOpen={driveLetterheadModalOpen}
        onClose={() => setDriveLetterheadModalOpen(false)}
        currentLetterhead={letterheadConfig}
        onSaveLetterhead={handleSaveLetterhead}
      />

      {/* GESTIONE ANNO SCOLASTICO (2026/27) */}
      <SchoolYearModal
        isOpen={schoolYearModalOpen}
        onClose={() => setSchoolYearModalOpen(false)}
        currentSchoolYear={schoolYear}
        onSaveSchoolYear={handleSaveSchoolYear}
      />

      {/* SCHEDA CON PIÙ RICHIESTE (CON IMPORTAZIONE PDF ABILITATA PER TUTTI) */}
      <BulkReintegrationModal
        isOpen={bulkReintegrationModalOpen}
        onClose={() => {
          setBulkReintegrationModalOpen(false);
          setBulkReintegrationPdfMode(false);
        }}
        items={items}
        existingRequests={requests}
        currentRole={currentRole}
        currentSchoolYear={schoolYear}
        requesterName={authenticatedUser?.name ? `${authenticatedUser.name} (Magazzino)` : undefined}
        canImportPdf={canImportOrderPdf}
        initialOpenPdfPanel={bulkReintegrationPdfMode}
        onNotify={showToast}
        onSubmitBatchRequests={handleBatchCreateRequests}
      />

      {/* ANAGRAFICA FORNITORI PERSISTENTE */}
      <AddSupplierModal
        isOpen={addSupplierModalOpen}
        onClose={() => {
          setAddSupplierModalOpen(false);
          setEditingSupplierForModal(null);
        }}
        suppliers={suppliers}
        initialEditingSupplier={editingSupplierForModal}
        onSave={(sup) => {
          handleSaveSupplier(sup);
          showToast(
            'Anagrafica Fornitore Salvata',
            `"${sup.name}"${sup.piva ? ` (P.IVA ${sup.piva})` : ''} è stato salvato nell'anagrafica persistente per ordini e preventivi.`,
            'success'
          );
        }}
      />


      {/* Floating Action Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md w-full animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className={`p-4 rounded-xl shadow-lg border flex items-start space-x-3 text-xs ${
            toast.type === 'email' 
              ? 'bg-rose-50 text-rose-950 border-rose-200' 
              : toast.type === 'alert'
              ? 'bg-amber-50 text-amber-950 border-amber-200'
              : toast.type === 'info'
              ? 'bg-blue-50 text-blue-950 border-blue-200'
              : 'bg-emerald-50 text-emerald-950 border-emerald-200'
          }`}>
            <div className="shrink-0 mt-0.5">
              {toast.type === 'email' && <Mail className="w-5 h-5 text-rose-600 animate-bounce" />}
              {toast.type === 'alert' && <AlertTriangle className="w-5 h-5 text-amber-600" />}
              {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
              {toast.type === 'info' && <FileText className="w-5 h-5 text-blue-600" />}
            </div>
            <div className="flex-1 min-w-0">
              <h5 className="font-bold text-sm leading-snug">{toast.title}</h5>
              <p className="mt-0.5 opacity-90 leading-relaxed text-[11px]">{toast.message}</p>
              {toast.type === 'email' && (
                <button
                  onClick={() => setEmailCenterOpen(true)}
                  className="mt-2 text-[11px] underline font-bold text-rose-700 hover:text-rose-900 flex items-center space-x-1"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Visualizza email nel registro dispatcher</span>
                </button>
              )}
            </div>
            <button
              onClick={() => setToast(null)}
              className="shrink-0 p-1 opacity-70 hover:opacity-100 transition-opacity"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
