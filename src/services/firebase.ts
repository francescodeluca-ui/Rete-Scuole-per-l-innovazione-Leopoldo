import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getFirestore, 
  doc, 
  getDocFromServer, 
  getDocs,
  collection, 
  onSnapshot, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  Unsubscribe,
  writeBatch
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  ReintegrationRequest,
  PurchaseOrder,
  AppNotification,
  UserProfile,
  Supplier,
  InventoryItem,
  StockMovement,
  SchoolBudget
} from '../types';
import { compareRequestsChronologicalDesc } from '../utils/codeGenerators';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const currentUser = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo: currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.warn('Firestore Operation Notice: ', JSON.stringify(errInfo));
  return errInfo;
}

// Inizializzazione sicura App Firebase
export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Inizializzazione Firestore con databaseId dedicato
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Informazioni di atterraggio
export const LANDING_DB_INFO = {
  projectId: firebaseConfig.projectId,
  databaseId: firebaseConfig.firestoreDatabaseId,
  collectionName: 'richieste',
  ordersCollectionName: 'ordini',
  notificationsCollectionName: 'notifiche',
  usersCollectionName: 'utenti',
  suppliersCollectionName: 'fornitori',
  inventoryCollectionName: 'inventario',
  movementsCollectionName: 'movimenti',
  budgetCollectionName: 'bilancio'
};

// Test iniziale di connessione al database di atterraggio
export async function testLandingConnection(): Promise<{ connected: boolean; message: string }> {
  try {
    await getDocFromServer(doc(db, 'richieste', '_test_landing_conn'));
    return { connected: true, message: 'Connesso al database Firestore di atterraggio' };
  } catch (error: any) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Database Firestore in attesa di connessione');
      return { connected: false, message: 'Client offline o connessione in corso' };
    }
    return { connected: true, message: 'Connessione verificata con successo' };
  }
}

// ==========================================
// 1. RICHIESTE DI REINTEGRO (RICHIESTE)
// ==========================================

export async function fetchLandingRequests(): Promise<ReintegrationRequest[]> {
  try {
    const snap = await getDocs(collection(db, 'richieste'));
    const results: ReintegrationRequest[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data && data.requestCode) {
        results.push({ ...data, id: docSnap.id } as ReintegrationRequest);
      }
    });
    results.sort(compareRequestsChronologicalDesc);
    return results;
  } catch (err) {
    console.warn('Errore fetchLandingRequests da Firestore:', err);
    return [];
  }
}

export function subscribeToLandingRequests(
  onData: (requests: ReintegrationRequest[]) => void,
  onError?: (errInfo: FirestoreErrorInfo) => void
): Unsubscribe {
  const collectionPath = 'richieste';
  try {
    const q = query(collection(db, collectionPath));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const results: ReintegrationRequest[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (data && data.requestCode) {
            results.push({
              ...data,
              id: docSnap.id
            } as ReintegrationRequest);
          }
        });

        results.sort(compareRequestsChronologicalDesc);
        onData(results);
      },
      (error) => {
        const errInfo = handleFirestoreError(error, OperationType.LIST, collectionPath);
        if (onError) onError(errInfo);
      }
    );
    return unsubscribe;
  } catch (error) {
    const errInfo = handleFirestoreError(error, OperationType.LIST, collectionPath);
    if (onError) onError(errInfo);
    return () => {};
  }
}

/**
 * Sanitizza un oggetto per Firestore rimuovendo tutti i valori undefined
 * per prevenire l'errore "Function setDoc() called with invalid data. Unsupported field value: undefined"
 */
export function cleanForFirestore<T>(data: T): any {
  if (data === null || data === undefined) return null;
  if (Array.isArray(data)) {
    return data.map(item => cleanForFirestore(item));
  }
  if (typeof data === 'object' && !(data instanceof Date)) {
    const cleaned: Record<string, any> = {};
    for (const [key, val] of Object.entries(data as Record<string, any>)) {
      if (val !== undefined) {
        cleaned[key] = cleanForFirestore(val);
      }
    }
    return cleaned;
  }
  return data;
}

export async function saveLandingRequest(request: ReintegrationRequest): Promise<boolean> {
  const docPath = `richieste/${request.id}`;
  try {
    const docRef = doc(db, 'richieste', request.id);
    const cleaned = cleanForFirestore({
      ...request,
      _updatedAt: new Date().toISOString()
    });
    await setDoc(docRef, cleaned, { merge: true });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
    return false;
  }
}

export async function saveBatchLandingRequests(requests: ReintegrationRequest[]): Promise<boolean> {
  try {
    const batch = writeBatch(db);
    for (const req of requests) {
      const docRef = doc(db, 'richieste', req.id);
      const cleaned = cleanForFirestore({
        ...req,
        _updatedAt: new Date().toISOString()
      });
      batch.set(docRef, cleaned, { merge: true });
    }
    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'richieste/batch');
    return false;
  }
}

export async function updateLandingRequest(
  id: string, 
  updates: Partial<ReintegrationRequest>
): Promise<boolean> {
  const docPath = `richieste/${id}`;
  try {
    const docRef = doc(db, 'richieste', id);
    const cleaned = cleanForFirestore({
      ...updates,
      _updatedAt: new Date().toISOString()
    });
    await setDoc(docRef, cleaned, { merge: true });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
    return false;
  }
}

export async function deleteLandingRequest(id: string): Promise<boolean> {
  const docPath = `richieste/${id}`;
  try {
    await deleteDoc(doc(db, 'richieste', id));
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
    return false;
  }
}

// ==========================================
// 2. BUONI D'ORDINE CIG (ORDINI)
// ==========================================

export async function fetchLandingOrders(): Promise<PurchaseOrder[]> {
  try {
    const snap = await getDocs(collection(db, 'ordini'));
    const results: PurchaseOrder[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data && data.orderNumber) {
        results.push({ ...data, id: docSnap.id } as PurchaseOrder);
      }
    });
    results.sort((a, b) => (b.orderDate || '').localeCompare(a.orderDate || ''));
    return results;
  } catch (err) {
    console.warn('Errore fetchLandingOrders da Firestore:', err);
    return [];
  }
}

export function subscribeToLandingOrders(
  onData: (orders: PurchaseOrder[]) => void,
  onError?: (errInfo: FirestoreErrorInfo) => void
): Unsubscribe {
  const collectionPath = 'ordini';
  try {
    const q = query(collection(db, collectionPath));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const results: PurchaseOrder[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (data && data.orderNumber) {
            results.push({
              ...data,
              id: docSnap.id
            } as PurchaseOrder);
          }
        });
        results.sort((a, b) => (b.orderDate || '').localeCompare(a.orderDate || ''));
        onData(results);
      },
      (error) => {
        const errInfo = handleFirestoreError(error, OperationType.LIST, collectionPath);
        if (onError) onError(errInfo);
      }
    );
    return unsubscribe;
  } catch (error) {
    const errInfo = handleFirestoreError(error, OperationType.LIST, collectionPath);
    if (onError) onError(errInfo);
    return () => {};
  }
}

export async function saveLandingOrder(order: PurchaseOrder): Promise<boolean> {
  const docPath = `ordini/${order.id}`;
  try {
    const docRef = doc(db, 'ordini', order.id);
    const cleaned = cleanForFirestore({
      ...order,
      _updatedAt: new Date().toISOString()
    });
    await setDoc(docRef, cleaned, { merge: true });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
    return false;
  }
}

export async function updateLandingOrder(
  id: string, 
  updates: Partial<PurchaseOrder>
): Promise<boolean> {
  const docPath = `ordini/${id}`;
  try {
    const docRef = doc(db, 'ordini', id);
    const cleaned = cleanForFirestore({
      ...updates,
      _updatedAt: new Date().toISOString()
    });
    await setDoc(docRef, cleaned, { merge: true });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
    return false;
  }
}

export async function deleteLandingOrder(id: string): Promise<boolean> {
  const docPath = `ordini/${id}`;
  try {
    await deleteDoc(doc(db, 'ordini', id));
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
    return false;
  }
}

// ==========================================
// 3. NOTIFICHE CONDIVISE TRA I RUOLI (NOTIFICHE)
// ==========================================

export async function fetchLandingNotifications(): Promise<AppNotification[]> {
  try {
    const snap = await getDocs(collection(db, 'notifiche'));
    const results: AppNotification[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data && data.title) {
        results.push({ ...data, id: docSnap.id } as AppNotification);
      }
    });
    return results;
  } catch (err) {
    return [];
  }
}

export function subscribeToLandingNotifications(
  onData: (notifications: AppNotification[]) => void,
  onError?: (errInfo: FirestoreErrorInfo) => void
): Unsubscribe {
  const collectionPath = 'notifiche';
  try {
    const unsubscribe = onSnapshot(
      collection(db, collectionPath),
      (snapshot) => {
        const results: AppNotification[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (data && data.title) {
            results.push({
              ...data,
              id: docSnap.id
            } as AppNotification);
          }
        });
        onData(results);
      },
      (error) => {
        const errInfo = handleFirestoreError(error, OperationType.LIST, collectionPath);
        if (onError) onError(errInfo);
      }
    );
    return unsubscribe;
  } catch (error) {
    const errInfo = handleFirestoreError(error, OperationType.LIST, collectionPath);
    if (onError) onError(errInfo);
    return () => {};
  }
}

export async function saveLandingNotification(notif: AppNotification): Promise<boolean> {
  const docPath = `notifiche/${notif.id}`;
  try {
    const docRef = doc(db, 'notifiche', notif.id);
    const cleaned = cleanForFirestore({
      ...notif,
      _updatedAt: new Date().toISOString()
    });
    await setDoc(docRef, cleaned, { merge: true });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
    return false;
  }
}

export async function deleteLandingNotification(id: string): Promise<boolean> {
  const docPath = `notifiche/${id}`;
  try {
    await deleteDoc(doc(db, 'notifiche', id));
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
    return false;
  }
}

// ==========================================
// 4. UTENTI E TERZI PROFILATI (UTENTI)
// ==========================================

export function subscribeToLandingUsers(
  onData: (users: UserProfile[]) => void,
  onError?: (errInfo: FirestoreErrorInfo) => void
): Unsubscribe {
  const collectionPath = 'utenti';
  try {
    const unsubscribe = onSnapshot(
      collection(db, collectionPath),
      (snapshot) => {
        const results: UserProfile[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as UserProfile;
          if (data && data.email) {
            results.push(data);
          }
        });
        onData(results);
      },
      (error) => {
        const errInfo = handleFirestoreError(error, OperationType.LIST, collectionPath);
        if (onError) onError(errInfo);
      }
    );
    return unsubscribe;
  } catch (error) {
    const errInfo = handleFirestoreError(error, OperationType.LIST, collectionPath);
    if (onError) onError(errInfo);
    return () => {};
  }
}

export async function saveLandingUser(profile: UserProfile): Promise<boolean> {
  const docPath = `utenti/${profile.email}`;
  try {
    const docRef = doc(db, 'utenti', profile.email.toLowerCase().trim());
    const cleaned = cleanForFirestore({
      ...profile,
      _updatedAt: new Date().toISOString()
    });
    await setDoc(docRef, cleaned, { merge: true });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
    return false;
  }
}

export async function deleteLandingUser(email: string): Promise<boolean> {
  const cleanEmail = email.toLowerCase().trim();
  const docPath = `utenti/${cleanEmail}`;
  try {
    await deleteDoc(doc(db, 'utenti', cleanEmail));
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
    return false;
  }
}

// ==========================================
// 5. ANAGRAFICA FORNITORI PERSISTENTE (FORNITORI)
// ==========================================

export function subscribeToLandingSuppliers(
  onData: (suppliers: Supplier[]) => void,
  onError?: (errInfo: FirestoreErrorInfo) => void
): Unsubscribe {
  const collectionPath = 'fornitori';
  try {
    const unsubscribe = onSnapshot(
      collection(db, collectionPath),
      (snapshot) => {
        const results: Supplier[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as Supplier;
          if (data && data.name) {
            results.push({ ...data, id: docSnap.id });
          }
        });
        onData(results);
      },
      (error) => {
        const errInfo = handleFirestoreError(error, OperationType.LIST, collectionPath);
        if (onError) onError(errInfo);
      }
    );
    return unsubscribe;
  } catch (error) {
    const errInfo = handleFirestoreError(error, OperationType.LIST, collectionPath);
    if (onError) onError(errInfo);
    return () => {};
  }
}

export async function saveLandingSupplier(supplier: Supplier): Promise<boolean> {
  const docPath = `fornitori/${supplier.id}`;
  try {
    const docRef = doc(db, 'fornitori', supplier.id);
    const cleaned = cleanForFirestore({
      ...supplier,
      _updatedAt: new Date().toISOString()
    });
    await setDoc(docRef, cleaned, { merge: true });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
    return false;
  }
}

// ==========================================
// 6. INVENTARIO DI MAGAZZINO CONDIVISO (INVENTARIO)
// ==========================================

export async function fetchLandingItems(): Promise<InventoryItem[]> {
  try {
    const snap = await getDocs(collection(db, 'inventario'));
    const results: InventoryItem[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data && data.name) {
        results.push({ ...data, id: docSnap.id } as InventoryItem);
      }
    });
    return results;
  } catch (err) {
    console.warn('Errore fetchLandingItems da Firestore:', err);
    return [];
  }
}

export function subscribeToLandingItems(
  onData: (items: InventoryItem[]) => void,
  onError?: (errInfo: FirestoreErrorInfo) => void
): Unsubscribe {
  const collectionPath = 'inventario';
  try {
    const unsubscribe = onSnapshot(
      collection(db, collectionPath),
      (snapshot) => {
        const results: InventoryItem[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (data && data.name) {
            results.push({
              ...data,
              id: docSnap.id
            } as InventoryItem);
          }
        });
        onData(results);
      },
      (error) => {
        const errInfo = handleFirestoreError(error, OperationType.LIST, collectionPath);
        if (onError) onError(errInfo);
      }
    );
    return unsubscribe;
  } catch (error) {
    const errInfo = handleFirestoreError(error, OperationType.LIST, collectionPath);
    if (onError) onError(errInfo);
    return () => {};
  }
}

export async function saveLandingItem(item: InventoryItem): Promise<boolean> {
  const docPath = `inventario/${item.id}`;
  try {
    const docRef = doc(db, 'inventario', item.id);
    const cleaned = cleanForFirestore({
      ...item,
      _updatedAt: new Date().toISOString()
    });
    await setDoc(docRef, cleaned, { merge: true });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
    return false;
  }
}

export async function saveBatchLandingItems(itemsList: InventoryItem[]): Promise<boolean> {
  if (!itemsList || itemsList.length === 0) return true;
  try {
    const chunkSize = 400;
    for (let i = 0; i < itemsList.length; i += chunkSize) {
      const chunk = itemsList.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const item of chunk) {
        const docRef = doc(db, 'inventario', item.id);
        const cleaned = cleanForFirestore({
          ...item,
          _updatedAt: new Date().toISOString()
        });
        batch.set(docRef, cleaned, { merge: true });
      }
      await batch.commit();
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'inventario/batch');
    return false;
  }
}

export async function deleteLandingItem(id: string): Promise<boolean> {
  const docPath = `inventario/${id}`;
  try {
    await deleteDoc(doc(db, 'inventario', id));
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
    return false;
  }
}

export async function clearLandingItems(): Promise<boolean> {
  try {
    const snap = await getDocs(collection(db, 'inventario'));
    const docs = snap.docs;
    const chunkSize = 400;
    for (let i = 0; i < docs.length; i += chunkSize) {
      const chunk = docs.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      chunk.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'inventario/clear');
    return false;
  }
}

export async function clearNonIntegratedLandingItems(): Promise<boolean> {
  try {
    const snap = await getDocs(collection(db, 'inventario'));
    const docsToDelete = snap.docs.filter((d) => {
      const data = d.data();
      const isProtected =
        data?.isWarehouseIntegration === true ||
        (!data?.orderId && d.id.startsWith('item-') && !/^item-(?:[1-9]|1[0-3])$/.test(d.id));
      return !isProtected;
    });
    const chunkSize = 400;
    for (let i = 0; i < docsToDelete.length; i += chunkSize) {
      const chunk = docsToDelete.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      chunk.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'inventario/clear_non_integrated');
    return false;
  }
}

// ==========================================
// 7. STORICO MOVIMENTI MAGAZZINO (MOVIMENTI)
// ==========================================

export async function fetchLandingMovements(): Promise<StockMovement[]> {
  try {
    const snap = await getDocs(collection(db, 'movimenti'));
    const results: StockMovement[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data && data.itemName) {
        results.push({ ...data, id: docSnap.id } as StockMovement);
      }
    });
    results.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    return results;
  } catch (err) {
    console.warn('Errore fetchLandingMovements da Firestore:', err);
    return [];
  }
}

export function subscribeToLandingMovements(
  onData: (movements: StockMovement[]) => void,
  onError?: (errInfo: FirestoreErrorInfo) => void
): Unsubscribe {
  const collectionPath = 'movimenti';
  try {
    const unsubscribe = onSnapshot(
      collection(db, collectionPath),
      (snapshot) => {
        const results: StockMovement[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (data && data.itemName) {
            results.push({
              ...data,
              id: docSnap.id
            } as StockMovement);
          }
        });
        results.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        onData(results);
      },
      (error) => {
        const errInfo = handleFirestoreError(error, OperationType.LIST, collectionPath);
        if (onError) onError(errInfo);
      }
    );
    return unsubscribe;
  } catch (error) {
    const errInfo = handleFirestoreError(error, OperationType.LIST, collectionPath);
    if (onError) onError(errInfo);
    return () => {};
  }
}

export async function saveLandingMovement(movement: StockMovement): Promise<boolean> {
  const docPath = `movimenti/${movement.id}`;
  try {
    const docRef = doc(db, 'movimenti', movement.id);
    const cleaned = cleanForFirestore({
      ...movement,
      _updatedAt: new Date().toISOString()
    });
    await setDoc(docRef, cleaned, { merge: true });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
    return false;
  }
}

export async function saveBatchLandingMovements(movementsList: StockMovement[]): Promise<boolean> {
  if (!movementsList || movementsList.length === 0) return true;
  try {
    const chunkSize = 400;
    for (let i = 0; i < movementsList.length; i += chunkSize) {
      const chunk = movementsList.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const mov of chunk) {
        const docRef = doc(db, 'movimenti', mov.id);
        const cleaned = cleanForFirestore({
          ...mov,
          _updatedAt: new Date().toISOString()
        });
        batch.set(docRef, cleaned, { merge: true });
      }
      await batch.commit();
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'movimenti/batch');
    return false;
  }
}

export async function clearLandingMovements(): Promise<boolean> {
  try {
    const snap = await getDocs(collection(db, 'movimenti'));
    const docs = snap.docs;
    const chunkSize = 400;
    for (let i = 0; i < docs.length; i += chunkSize) {
      const chunk = docs.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      chunk.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'movimenti/clear');
    return false;
  }
}

// ==========================================
// 8. BILANCIO E PROGRAMMA ANNUALE (BILANCIO)
// ==========================================

export function subscribeToLandingBudget(
  onData: (budget: SchoolBudget | null) => void,
  onError?: (errInfo: FirestoreErrorInfo) => void
): Unsubscribe {
  const docPath = 'bilancio/corrente';
  try {
    const docRef = doc(db, 'bilancio', 'corrente');
    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data() as SchoolBudget;
          if (data && Array.isArray(data.chapters)) {
            onData(data);
          } else {
            onData(null);
          }
        } else {
          onData(null);
        }
      },
      (error) => {
        const errInfo = handleFirestoreError(error, OperationType.GET, docPath);
        if (onError) onError(errInfo);
      }
    );
    return unsubscribe;
  } catch (error) {
    const errInfo = handleFirestoreError(error, OperationType.GET, docPath);
    if (onError) onError(errInfo);
    return () => {};
  }
}

export async function saveLandingBudget(budget: SchoolBudget): Promise<boolean> {
  const docPath = 'bilancio/corrente';
  try {
    const docRef = doc(db, 'bilancio', 'corrente');
    const cleaned = cleanForFirestore({
      ...budget,
      _updatedAt: new Date().toISOString()
    });
    await setDoc(docRef, cleaned, { merge: true });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
    return false;
  }
}

