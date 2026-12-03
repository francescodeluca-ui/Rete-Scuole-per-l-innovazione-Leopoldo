import React, { useState } from 'react';
import { 
  UserProfile, 
  UserRole, 
  InventoryItem, 
  SchoolBudget, 
  PurchaseOrder, 
  ReintegrationRequest, 
  StockMovement,
  AuthenticatedUser
} from '../types';
import { 
  ShieldAlert, 
  Sparkles, 
  X, 
  Users, 
  Building, 
  Coins, 
  FileSpreadsheet, 
  RotateCcw, 
  Download, 
  Upload, 
  Check, 
  Sliders, 
  Key, 
  Lock, 
  UserCheck, 
  Wrench,
  Boxes,
  ClipboardList,
  AlertTriangle,
  FolderLock,
  Edit3,
  Trash2,
  Share2,
  Link as LinkIcon
} from 'lucide-react';

interface EditorControlModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: AuthenticatedUser | null;
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  userProfiles: UserProfile[];
  onSelectUser: (profile: UserProfile) => void;
  items: InventoryItem[];
  budget: SchoolBudget;
  orders: PurchaseOrder[];
  requests: ReintegrationRequest[];
  movements: StockMovement[];
  schoolYear: string;
  onOpenBudgetModal?: () => void;
  onOpenProfilingModal?: () => void;
  onOpenStockResetModal?: () => void;
  onOpenSecurityModal?: () => void;
  onOpenSchoolYearModal?: () => void;
  onOpenNewItemModal?: () => void;
  onEditItem?: (item: InventoryItem) => void;
  onDeleteItem?: (itemId: string) => void;
  onImportBackup?: (backupData: any) => void;
  onOpenShareBalboLinkModal?: () => void;
  canSwitchProfiles?: boolean;
}

export const EditorControlModal: React.FC<EditorControlModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  currentRole,
  onRoleChange,
  userProfiles,
  onSelectUser,
  items,
  budget,
  orders,
  requests,
  movements,
  schoolYear,
  onOpenBudgetModal,
  onOpenProfilingModal,
  onOpenStockResetModal,
  onOpenSecurityModal,
  onOpenSchoolYearModal,
  onOpenNewItemModal,
  onEditItem,
  onDeleteItem,
  onImportBackup,
  onOpenShareBalboLinkModal,
  canSwitchProfiles = false
}) => {
  if (!isOpen) return null;

  const [activeTab, setActiveTab] = useState<'panoramica' | 'ruoli' | 'dati' | 'backup'>('panoramica');
  const [copySuccess, setCopySuccess] = useState(false);

  // Backup data export as JSON
  const handleExportFullBackup = () => {
    const fullBackup = {
      exportedAt: new Date().toISOString(),
      exportedBy: currentUser?.name || 'Davide Balbo (Editor)',
      schoolYear,
      items,
      budget,
      orders,
      requests,
      movements,
      userProfiles
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(fullBackup, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `magazzino_scuola_backup_${schoolYear.replace('/', '-')}_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-rose-300 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-rose-700 via-rose-800 to-indigo-900 text-white flex items-center justify-between border-b border-rose-800">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/20 shadow-xs">
              <Wrench className="w-5 h-5 text-rose-200" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm sm:text-base font-extrabold tracking-tight">
                  Pannello Editor & Controllo Completo
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-rose-500/40 border border-rose-400 text-rose-100 text-[10px] font-black uppercase tracking-wider">
                  👑 Davide Balbo
                </span>
              </div>
              <p className="text-xs text-rose-100/80 font-medium">
                Privilegi di amministrazione, modifica parametri dell'applicazione e controllo flussi
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-rose-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 pt-3 flex space-x-2 border-b border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={() => setActiveTab('panoramica')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 flex items-center space-x-1.5 transition-colors cursor-pointer ${
              activeTab === 'panoramica'
                ? 'border-rose-600 text-rose-700 bg-white rounded-t-lg'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Panoramica Globale</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ruoli')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 flex items-center space-x-1.5 transition-colors cursor-pointer ${
              activeTab === 'ruoli'
                ? 'border-rose-600 text-rose-700 bg-white rounded-t-lg'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Profili Istituzionali ({userProfiles.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('dati')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 flex items-center space-x-1.5 transition-colors cursor-pointer ${
              activeTab === 'dati'
                ? 'border-rose-600 text-rose-700 bg-white rounded-t-lg'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Boxes className="w-4 h-4" />
            <span>Gestione Dati & Catalogo</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('backup')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 flex items-center space-x-1.5 transition-colors cursor-pointer ${
              activeTab === 'backup'
                ? 'border-rose-600 text-rose-700 bg-white rounded-t-lg'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>Backup & Esportazione</span>
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 text-xs text-slate-700">
          
          {/* TAB 1: PANORAMICA GLOBALE */}
          {activeTab === 'panoramica' && (
            <div className="space-y-5">
              {/* Balbo Super-Admin Status Banner */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-rose-50 to-indigo-50 border border-rose-200 flex items-start space-x-3.5">
                <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 font-black shadow-xs">
                  👑
                </div>
                <div className="space-y-1">
                  <h4 className="font-extrabold text-sm text-slate-900 flex items-center space-x-2">
                    <span>Davide Balbo — Editor con Controllo Completo</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold">
                      Autorizzazioni Totali Attive
                    </span>
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Sei configurato come <strong>Editor Super-Admin</strong>. Puoi visualizzare, modificare, creare e autorizzare qualsiasi elemento all'interno di tutti i plessi dell'I.S.I.S. Leopoldo II di Lorena:
                  </p>
                  <ul className="text-[11px] text-slate-600 list-disc list-inside space-y-0.5 pt-1">
                    <li>Modifica libera del catalogo articoli, giacenze, ubicazioni e soglie minime</li>
                    <li>Creazione richieste, valorizzazione costi/IVA, emissione buoni d'ordine CIG e scarico bolle DDT</li>
                    <li>Apposizione diretta del visto contabile e autorizzazione su capitoli di bilancio</li>
                    <li>Configurazione del Programma Annuale, stanziamenti e gestione utenti</li>
                  </ul>
                </div>
              </div>

              {/* Direct Access Link Box for Balbo */}
              <div className="p-4 rounded-xl bg-slate-900 text-slate-100 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <LinkIcon className="w-4 h-4 text-rose-400" />
                    <span className="font-bold text-xs text-white">Link Diretto per Davide Balbo (Controllo Completo)</span>
                  </div>
                  <span className="text-[10px] bg-rose-950 text-rose-300 border border-rose-800 px-2 py-0.5 rounded-full font-bold">
                    👑 Accesso Automatico
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  Invia questo link a Davide Balbo: aprendolo, entrerà direttamente con il suo profilo istituzionale, ruolo Editor e controllo completo abilitato:
                </p>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    readOnly
                    value={typeof window !== 'undefined' ? `${window.location.origin.replace('ais-dev-', 'ais-pre-')}${window.location.pathname}?auth=balbo` : ''}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-rose-200 font-mono select-all focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window !== 'undefined') {
                        navigator.clipboard.writeText(`${window.location.origin.replace('ais-dev-', 'ais-pre-')}${window.location.pathname}?auth=balbo`);
                        setCopySuccess(true);
                        setTimeout(() => setCopySuccess(false), 2000);
                      }
                    }}
                    className="px-3 py-1.5 bg-rose-700 hover:bg-rose-800 text-white rounded-lg text-xs font-bold flex items-center space-x-1 shrink-0 transition-colors cursor-pointer"
                  >
                    {copySuccess ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <LinkIcon className="w-3.5 h-3.5" />}
                    <span>{copySuccess ? 'Copiato!' : 'Copia Link'}</span>
                  </button>
                  {onOpenShareBalboLinkModal && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenShareBalboLinkModal();
                      }}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center space-x-1 shrink-0 transition-colors cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Invia / Opzioni</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Quick Actions Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {onOpenShareBalboLinkModal && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenShareBalboLinkModal();
                    }}
                    className="p-3.5 rounded-xl border border-rose-300 hover:border-rose-500 bg-rose-50/80 hover:bg-rose-100 text-left transition-all group shadow-2xs cursor-pointer ring-1 ring-rose-400/40"
                  >
                    <div className="flex items-center space-x-2 text-rose-800 font-bold mb-1">
                      <Share2 className="w-4 h-4 text-rose-600" />
                      <span>🔗 Invia Link a Davide Balbo</span>
                    </div>
                    <p className="text-[11px] text-rose-700/90">
                      Copia il link diretto di accesso o invia email precompilata con credenziali e istruzioni.
                    </p>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onOpenNewItemModal) onOpenNewItemModal();
                  }}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-indigo-400 bg-white hover:bg-indigo-50/50 text-left transition-all group shadow-2xs"
                >
                  <div className="flex items-center space-x-2 text-indigo-700 font-bold mb-1">
                    <Boxes className="w-4 h-4" />
                    <span>+ Nuovo Articolo Catalogo</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Aggiungi beni inventariali, prodotti di consumo didattico o presidi sanitari.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onOpenBudgetModal) onOpenBudgetModal();
                  }}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-emerald-400 bg-white hover:bg-emerald-50/50 text-left transition-all group shadow-2xs"
                >
                  <div className="flex items-center space-x-2 text-emerald-700 font-bold mb-1">
                    <Coins className="w-4 h-4" />
                    <span>Configura Bilancio & Capitoli</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Modifica lo stanziamento di bilancio (€ {budget.totalAllocated.toLocaleString('it-IT')}) e i capitoli P.A.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onOpenProfilingModal) onOpenProfilingModal();
                  }}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-blue-400 bg-white hover:bg-blue-50/50 text-left transition-all group shadow-2xs"
                >
                  <div className="flex items-center space-x-2 text-blue-700 font-bold mb-1">
                    <Users className="w-4 h-4" />
                    <span>Gestione Utenti & Password</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Profila nuovi colleghi, assegna ruoli istituzionali o resetta password.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onOpenSchoolYearModal) onOpenSchoolYearModal();
                  }}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-purple-400 bg-white hover:bg-purple-50/50 text-left transition-all group shadow-2xs"
                >
                  <div className="flex items-center space-x-2 text-purple-700 font-bold mb-1">
                    <Building className="w-4 h-4" />
                    <span>Anno Scolastico ({schoolYear})</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Passa ad un nuovo anno scolastico per archiviare o riavviare la gestione.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onOpenSecurityModal) onOpenSecurityModal();
                  }}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-slate-400 bg-white hover:bg-slate-50 text-left transition-all group shadow-2xs"
                >
                  <div className="flex items-center space-x-2 text-slate-800 font-bold mb-1">
                    <FolderLock className="w-4 h-4" />
                    <span>Sicurezza & Regole AppSheet</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Visualizza il codice delle regole Row-Level e filtri di sicurezza istituzionali.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onOpenStockResetModal) onOpenStockResetModal();
                  }}
                  className="p-3.5 rounded-xl border border-rose-200 hover:border-rose-400 bg-rose-50/30 hover:bg-rose-50 text-left transition-all group shadow-2xs"
                >
                  <div className="flex items-center space-x-2 text-rose-700 font-bold mb-1">
                    <RotateCcw className="w-4 h-4" />
                    <span>Azzeramento & Manutenzione</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Azzera giacenze, riavvia ordini e richieste o pulisci il database locale.
                  </p>
                </button>
              </div>

              {/* Status summary */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <h5 className="font-bold text-xs text-slate-800 uppercase tracking-wider mb-2">
                  Stato Risorse Sistema
                </h5>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Articoli Catalogo</span>
                    <span className="text-lg font-black text-slate-900">{items.length}</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Richieste Attive</span>
                    <span className="text-lg font-black text-blue-700">{requests.length}</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Ordini Fornitore</span>
                    <span className="text-lg font-black text-indigo-700">{orders.length}</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Movimenti Registrati</span>
                    <span className="text-lg font-black text-emerald-700">{movements.length}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PROFILI ISTITUZIONALI */}
          {activeTab === 'ruoli' && (
            <div className="space-y-4">
              <div className="p-3 bg-slate-100 border border-slate-200 rounded-xl text-slate-800">
                <div className="flex items-center space-x-2 font-bold text-xs text-slate-900 mb-1">
                  <Lock className="w-4 h-4 text-indigo-600" />
                  <span>Profili Istituzionali Workspace & Tracciabilità Atti</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Ogni profilo deve entrare con le proprie credenziali Workspace e opera esclusivamente con il proprio nome e ruolo assegnato. Lo switch diretto è disabilitato per garantire la veridicità degli atti: per operare con un account diverso occorre effettuare il <strong>Log Out</strong>.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {userProfiles.map(p => {
                  const isCurrent = currentUser?.email.toLowerCase() === p.email.toLowerCase();
                  return (
                    <div
                      key={p.id}
                      className={`p-3 rounded-xl border flex items-center justify-between transition-all ${
                        isCurrent
                          ? 'bg-rose-50/70 border-rose-300 ring-1 ring-rose-400'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <div className={`w-8 h-8 rounded-lg ${p.avatarBg} text-white font-bold flex items-center justify-center shrink-0`}>
                          {p.role === 'editor' ? '👑' : p.name.charAt(0)}
                        </div>
                        <div className="truncate">
                          <div className="font-bold text-slate-900 truncate flex items-center space-x-1.5">
                            <span>{p.name}</span>
                            {isCurrent && (
                              <span className="px-1.5 py-0.2 bg-rose-600 text-white rounded text-[9px] font-bold">
                                Attivo
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate">
                            {p.roleTitle}
                          </div>
                          <div className="text-[9px] text-slate-400 truncate font-mono">
                            {p.email}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 ml-2">
                        {isCurrent ? (
                          <span className="px-2 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-bold border border-emerald-300">
                            In Sessione
                          </span>
                        ) : canSwitchProfiles ? (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectUser(p);
                              onClose();
                            }}
                            className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold border border-indigo-200 transition-colors cursor-pointer"
                            title="Passa a questo profilo (abilitato per DS e DSGA)"
                          >
                            Passa a Profilo
                          </button>
                        ) : (
                          <span
                            className="px-2 py-1 bg-slate-100 text-slate-500 rounded-lg text-[11px] font-medium border border-slate-200 flex items-center space-x-1"
                            title="Solo il Dirigente Scolastico (DS) e il DSGA possono effettuare lo switch tra profili. Per accedere con questo account occorre effettuare il Log Out."
                          >
                            <Lock className="w-3 h-3 text-slate-400" />
                            <span>Richiede Log Out</span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: GESTIONE DATI & CATALOGO */}
          {activeTab === 'dati' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-sm text-slate-900">Catalogo Beni & Giacenze ({items.length} articoli)</h4>
                  <p className="text-[11px] text-slate-500">Gestione diretta degli articoli presenti a magazzino</p>
                </div>
                {onOpenNewItemModal && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenNewItemModal();
                    }}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold text-xs flex items-center space-x-1 shadow-2xs"
                  >
                    <span>+ Aggiungi Articolo</span>
                  </button>
                )}
              </div>

              {items.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-300 rounded-xl">
                  <p className="text-slate-500 text-xs font-medium">Nessun articolo a catalogo. Il magazzino è attualmente azzerato.</p>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden max-h-72 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 border-b border-slate-200 text-slate-600 font-bold sticky top-0">
                      <tr>
                        <th className="p-2.5">Codice</th>
                        <th className="p-2.5">Descrizione</th>
                        <th className="p-2.5 text-center">Giacenza</th>
                        <th className="p-2.5 text-center">Soglia Min.</th>
                        <th className="p-2.5 text-right">Costo Stimato</th>
                        <th className="p-2.5">Plesso</th>
                        <th className="p-2.5 text-right">Azioni Editor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {items.map(it => (
                        <tr key={it.id} className="hover:bg-slate-50">
                          <td className="p-2.5 font-mono font-bold text-slate-800">{it.code}</td>
                          <td className="p-2.5 font-medium text-slate-900">{it.name}</td>
                          <td className="p-2.5 text-center font-bold">
                            <span className={it.quantity <= it.minThreshold ? 'text-rose-600' : 'text-slate-800'}>
                              {it.quantity} {it.unit}
                            </span>
                          </td>
                          <td className="p-2.5 text-center text-slate-500">{it.minThreshold} {it.unit}</td>
                          <td className="p-2.5 text-right font-mono text-slate-700">€ {it.unitCostEstimate.toFixed(2)}</td>
                          <td className="p-2.5 text-slate-600 text-[11px]">{it.building}</td>
                          <td className="p-2.5 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end space-x-1.5">
                              {onEditItem && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onEditItem(it);
                                  }}
                                  className="px-2 py-0.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded text-[11px] font-bold flex items-center space-x-1 cursor-pointer transition-colors"
                                  title="Modifica questo articolo"
                                >
                                  <Edit3 className="w-3 h-3" />
                                  <span>Modifica</span>
                                </button>
                              )}
                              {onDeleteItem && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (confirm(`Eliminare l'articolo "${it.name}"?`)) {
                                      onDeleteItem(it.id);
                                    }
                                  }}
                                  className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer transition-colors"
                                  title="Elimina articolo"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: BACKUP & ESPORTAZIONE */}
          {activeTab === 'backup' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <h4 className="font-bold text-xs text-slate-900 flex items-center space-x-1.5">
                  <Download className="w-4 h-4 text-rose-600" />
                  <span>Backup Completo Dati Magazzino (Formato JSON)</span>
                </h4>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Scarica una copia integrale e conforme di tutti i dati attuali: inventario, richieste, ordini d'acquisto, movimentazioni di scarico/carico, budget del Programma Annuale e profili autorizzati.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleExportFullBackup}
                    className="px-4 py-2 bg-gradient-to-r from-rose-600 to-indigo-700 hover:from-rose-500 hover:to-indigo-600 text-white rounded-xl font-bold text-xs flex items-center space-x-2 shadow-xs transition-all cursor-pointer"
                  >
                    {copySuccess ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                    <span>{copySuccess ? 'Backup Scaricato con Successo!' : 'Scarica Backup JSON Completo'}</span>
                  </button>

                  {onImportBackup && (
                    <label className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl font-bold text-xs flex items-center space-x-2 shadow-2xs transition-all cursor-pointer">
                      <Upload className="w-4 h-4 text-slate-600" />
                      <span>Ripristina da File JSON</span>
                      <input
                        type="file"
                        accept=".json"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (event) => {
                              try {
                                const parsed = JSON.parse(event.target?.result as string);
                                onImportBackup(parsed);
                              } catch (err) {
                                alert('Errore nella lettura del file JSON di backup.');
                              }
                            };
                            reader.readAsText(file);
                          }
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
          <div className="flex items-center space-x-2 text-slate-500">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            <span>Modalità Editor Attiva • Privilegi Super-Admin</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold transition-colors cursor-pointer"
          >
            Chiudi Pannello
          </button>
        </div>

      </div>
    </div>
  );
};
