export type UserRole = 'referente' | 'ufficio_acquisti' | 'dsga' | 'ds' | 'editor';

export interface UserProfile {
  id: string;
  name: string;
  role: UserRole;
  roleTitle: string;
  roleBadge: string;
  email: string;
  password?: string;
  isTemporaryPassword?: boolean;
  avatarBg: string;
  description: string;
  building?: string;
  createdAt?: string;
  isEditor?: boolean;
  hasFullControl?: boolean;
  _editedAt?: string;
}

export type ItemCategory = 
  | 'cancelleria'
  | 'igiene_sanificazione'
  | 'informatica_digitale'
  | 'laboratorio_scienze'
  | 'pronto_soccorso'
  | 'arredi_manutenzione';

export const SCHOOL_BUILDINGS = [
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
] as const;

export type SchoolBuilding = typeof SCHOOL_BUILDINGS[number];

export type WarehouseType = 
  | 'cittadella' 
  | 'chimica' 
  | 'estetiste' 
  | 'serra' 
  | 'informatica'
  | 'cantina'
  | 'azienda_agraria'
  | 'palestra_cittadella'
  | 'palestra_meda'
  | 'cucina_meda' 
  | 'detersivi_meda' 
  | 'meda';

export interface InventoryItem {
  id: string;
  code: string;
  name: string;
  category: ItemCategory;
  quantity: number;
  minThreshold: number;
  unit: string; // 'pz', 'risme', 'scatole', 'flaconi', 'kit', 'confezioni'
  unitCostEstimate: number; // in euro
  location: string; // e.g. "Magazzino Centrale - Scaffale A3"
  building: string; // e.g. "Sede Centrale Cittadella", "Sede Via Meda"
  supplierSuggested: string;
  lastRestockedDate: string;
  notes?: string;
  orderNumber?: string; // Numero ordine/anno (es. ORD-01/26)
  orderDate?: string;   // Data ordine approvato
  orderId?: string;     // Riferimento ordine acquisto
  cigCode?: string;     // Codice CIG tracciabilita
  warehouse?: WarehouseType;
  isWarehouseIntegration?: boolean; // Bene integrato dal magazziniere: sempre visibile nelle scorte e protetto da cancellazione
  integratedBy?: string;            // Operatore che ha eseguito l'integrazione
  integratedAt?: string;            // Timestamp ISO dell'integrazione
}

export type MovementType = 'carico' | 'scarico' | 'rettifica';

export interface StockMovement {
  id: string;
  itemId: string;
  itemCode: string;
  itemName: string;
  type: MovementType;
  quantity: number;
  unit?: string;
  date: string;
  deliveryDate?: string; // Data di consegna effettiva (YYYY-MM-DD)
  operator: string;
  recipient: string; // e.g., "Mario Rossi (Laboratorio Chimica)" o destinatario
  recipientName?: string; // Nome e cognome del dipendente che prende in consegna il bene
  reason: string;
  notes?: string;
  warehouse?: WarehouseType;
}

export type RequestPriority = 'normale' | 'urgente' | 'indifferibile';

// 8 Stati Canonici del Workflow Istituzionale Scolastico
export type WorkflowState = 
  | 'BOZZA'
  | 'INVIATA_DA_MAGAZZINO'
  | 'VERIFICATA_ASS_AMM'
  | 'APPROVATA_DSGA'
  | 'IN_ORDINE'
  | 'CONSEGNATA_IN_MAGAZZINO'
  | 'CHIUSA'
  | 'RESPINTA';

export type ReintegrationStatus = 
  | 'in_attesa_amministrativo' // Corrisponde a INVIATA_DA_MAGAZZINO
  | 'in_attesa_dsga'          // Corrisponde a VERIFICATA_ASS_AMM
  | 'approvata'               // Corrisponde a APPROVATA_DSGA
  | 'rifiutata'               // Corrisponde a RESPINTA
  | 'ordinata'                // Corrisponde a IN_ORDINE
  | 'consegnata_in_magazzino' // Corrisponde a CONSEGNATA_IN_MAGAZZINO
  | 'ricevuta_caricata';      // Corrisponde a CHIUSA

export interface ReintegrationRequest {
  id: string;
  requestCode: string; // e.g., "REQ-2026-018"
  itemId?: string;
  itemCode: string;
  itemName: string;
  category: ItemCategory;
  requestedQty: number;
  unit: string;
  // Dati economici inseriti dall'Assistente Amministrativo
  estimatedUnitCost?: number; // Prezzo unitario imponibile (€)
  ivaRate?: number;           // Aliquota IVA % (es. 22, 10, 5, 4, 0)
  ivaAmount?: number;         // Importo IVA (€)
  estimatedSubtotal?: number; // Imponibile totale (quantità * costo unitario)
  estimatedTotal?: number;    // Totale complessivo di spesa IVA inclusa
  adminSupplierSuggested?: string; // Fornitore preventivato (es. MePA o accordo quadro)
  supplierSuggested?: string;      // Fornitore suggerito dal magazziniere o preventivato
  adminNotes?: string;        // Note amministrative o estremi preventivo
  adminPricedBy?: string;     // Nome dell'Assistente Amministrativo
  adminPricedDate?: string;   // Data e ora di valorizzazione economica
  priority: RequestPriority;
  requestedBy: string;
  requestedByEmail?: string;  // Email Google Workspace del magazziniere richiedente (USEREMAIL())
  requestedDate: string;
  reason: string;
  targetBuilding: string;
  status: ReintegrationStatus;
  workflowState?: WorkflowState; // Stato del workflow conforme alla matrice di autorizzazione
  dsgaDecisionDate?: string;
  dsgaNotes?: string;
  dsgaCapitoloSpesa?: string; // Capitolo di bilancio es. "A01/01 - Funzionamento Didattico Generale & Cancelleria"
  dsgaApprovedBy?: string;    // Nome del DSGA profilato (es. Francesco De Luca)
  dsgaRejectedBy?: string;    // Nome del DSGA profilato in caso di rigetto
  associatedOrderId?: string;
  warehouse?: WarehouseType;
  quoteRequested?: boolean;        // true se la richiesta è già stata inclusa in un preventivo scaricato dall'ufficio acquisti
  quoteRequestedAt?: string;       // Data e ora in cui è stato scaricato il preventivo
  quoteRequestedSupplier?: string; // Nome fornitore preventivato
  quoteProtocolNumber?: string;    // Numero protocollo del preventivo generato
  preScaledBudgetAmount?: number;  // Importo già pre-impegnato/scalato in fase di visto DSGA
  preScaledBudgetChapter?: string; // Capitolo di bilancio su cui è avvenuto il pre-impegno DSGA
  pdfOrderDate?: string;           // Data originale letta nel PDF ordini (YYYY-MM-DD)
  pdfOrderRef?: string;            // Eventuale riferimento ordine/protocollo letto nel PDF
}

export type OrderStatus = 
  | 'in_attesa_approvazione'
  | 'approvato'
  | 'inviato_fornitore'
  | 'in_spedizione'
  | 'consegnato_caricato'
  | 'annullato';

export interface OrderItem {
  itemId?: string;
  itemCode: string;
  name: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  ivaRate?: number;
  ivaAmount?: number;
  total: number;
  category?: ItemCategory;
  targetBuilding?: string;
  targetCabinet?: string;
  warehouse?: WarehouseType;
  requestId?: string;
  requestCode?: string;
  checked?: boolean; // Spunta conforme del magazziniere
  receivedQty?: number; // Quantità effettivamente riscontrata
  orderedQuantity?: number; // Quantità ordinata di riferimento
}

export interface PurchaseOrder {
  id: string;
  orderNumber: string; // e.g. "ORD-2026/042"
  cigCode: string; // e.g. "ZB53D4C91A"
  supplierName: string;
  supplierEmail: string;
  supplierPiva?: string;
  supplierAddress?: string;
  supplierPhone?: string;
  supplierMepaCode?: string;
  orderDate: string;
  expectedDeliveryDate: string;
  actualDeliveryDate?: string;
  items: OrderItem[];
  subtotal: number;
  ivaRate: number; // e.g. 22
  totalAmount: number;
  status: OrderStatus;
  requestId?: string; // link to single ReintegrationRequest
  requestIds?: string[]; // links to multiple ReintegrationRequests (Ordine Collettivo)
  createdBy: string;
  financialChapter: string; // e.g. "A01/01 - Didattica e cancelleria"
  notes?: string;
  // Delivery note details (Controllo Bolla - Compito del Magazziniere)
  ddtNumber?: string;
  ddtDate?: string;
  carrier?: string;
  packagesCount?: number;
  packagingCondition?: 'integri' | 'con_riserva' | 'danneggiati';
  checkedBy?: string;
  checkedDate?: string;
  checkedNotes?: string;
  stockSyncedToInventory?: boolean;
  // Certificato di Regolare Esecuzione (Art. 116 D.Lgs. 36/2023) con firma in calce RUP
  regularExecutionCertified?: boolean;
  regularExecutionCertDate?: string;
  regularExecutionCertBy?: string;
  // Archiviazione fascicolo ordini inviati (DS, DSGA, Ufficio Acquisti)
  archived?: boolean;
  archivedAt?: string;
  archivedBy?: string;
  // Tracciamento scarico budget a buon fine ordine (generale + singola voce P.A.)
  budgetDeducted?: boolean;
  budgetDeductedAmount?: number;
  budgetDeductedChapter?: string;
}

export interface EmailLogEntry {
  id: string;
  timestamp: string;
  from: string;
  to: string[];
  subject: string;
  previewText: string;
  itemCode: string;
  itemName: string;
  currentStock: number;
  minThreshold: number;
  unit: string;
  building: string;
  htmlContent: string;
  read: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'sottoscorta' | 'approvazione' | 'ordine' | 'consegna' | 'info';
  timestamp: string;
  isRead: boolean;
  readBy?: string[];
  targetRoles: UserRole[];
  relatedItemId?: string;
  relatedRequestId?: string;
  relatedOrderId?: string;
}

export type DashboardSectionTarget =
  | 'inventario_tutti_magazzini'
  | 'inventario_storico_scarichi'
  | 'inventario_ordini_arrivo'
  | 'stampe_tutti_magazzini'
  | 'stampe_singolo_magazzino'
  | 'reintegri_in_corso'
  | 'reintegri_storico'
  | 'reintegri_nuova_singola'
  | 'reintegri_nuova_multipla'
  | 'reintegri_nuova_pdf'
  | 'ordini_da_valorizzare'
  | 'ordini_in_approvazione_dsga'
  | 'ordini_crea_ordine'
  | 'ordini_storico';

export interface MonthlyExpenseSummary {
  monthKey: string; // "2025-09", "2025-10", ..., "2026-06"
  monthLabel: string; // "Settembre 2025", "Ottobre 2025", ecc.
  totalAmount: number;
  ordersCount: number;
  byCategory: Record<ItemCategory, number>;
  committedBudget: number; // Impegnato
}

export interface SchoolBudget {
  schoolYear: string; // "2025/2026"
  totalAllocated: number; // es. € 45.000,00
  totalSpent: number;
  totalCommitted: number; // Ordini approvati o in corso
  availableBudget?: number;
  chapters: {
    code: string;
    name: string;
    allocated: number;
    spent: number;
  }[];
}

export interface AuthenticatedUser {
  email: string;
  name: string;
  role: UserRole;
  roleTitle?: string;
  avatarBg?: string;
  domain: string;
  isSchoolDomain: boolean;
  loginTime: string;
  isEditor?: boolean;
  hasFullControl?: boolean;
  building?: string;
  switchedByDirigenza?: 'ds' | 'dsga';
  originalDirigenzaEmail?: string;
  originalDirigenzaName?: string;
}

export interface Supplier {
  id: string;
  name: string;
  piva: string;
  email: string;
  phone?: string;
  address?: string;
  category: string;
  mepaCode?: string;
  notes?: string;
  addedDate?: string;
}

export interface SchoolLetterheadConfig {
  fileId?: string;
  fileName?: string;
  imageUrl?: string; // Data URL or Web link
  schoolName: string;
  schoolAddress: string;
  fiscalCode: string;
  mechanographicCode: string;
  uniqueOfficeCode: string;
  email: string;
  pec: string;
  phone?: string;
  headerSubtext?: string;
  logoPlacement?: 'left' | 'center' | 'top-banner';
  source?: 'google_drive' | 'custom_upload' | 'default_institutional';
  lastUpdated?: string;
}

export interface QuoteRequestItem {
  requestId: string;
  itemCode: string;
  itemName: string;
  category: ItemCategory;
  requestedQty: number;
  unit: string;
  targetBuilding: string;
  notes?: string;
  reason?: string;
}

export interface QuoteRequestData {
  protocolNumber: string;
  date: string;
  deadlineDate: string;
  subject: string;
  supplierName: string;
  supplierAddress?: string;
  supplierPiva?: string;
  supplierEmail?: string;
  items: QuoteRequestItem[];
  schoolNotes?: string;
  administrativeAssistantName: string;
  dsgaName?: string;
}

