import React, { useState, useRef, useEffect } from 'react';
import { UserRole, AuthenticatedUser, UserProfile, DashboardSectionTarget } from '../types';
import { USER_PROFILES } from '../data/mockData';
import { 
  Building2, 
  Boxes, 
  FileText, 
  CheckCircle2, 
  ShoppingCart, 
  Bell, 
  Mail, 
  ChevronDown, 
  UserCheck, 
  AlertTriangle,
  Info,
  Globe,
  LogOut,
  ShieldCheck,
  Users,
  Coins,
  RotateCcw,
  Calendar,
  Cloud,
  Key,
  Workflow,
  Wrench,
  Database,
  Link as LinkIcon,
  FolderArchive,
  Calculator,
  Plus,
  History,
  Truck,
  PackageCheck,
  Printer,
  Layers,
  FileUp
} from 'lucide-react';

interface NavbarProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  activeTab: string;
  onTabChange: (tab: string) => void;
  unreadNotificationsCount: number;
  criticalItemsCount: number;
  pendingDSGAApprovalsCount: number;
  approvedRequestsCount: number;
  pendingWarehouseRequestsCount?: number;
  historicalRequestsCount?: number;
  pendingUnpricedRequestsCount?: number;
  onOpenNotifications: () => void;
  onOpenEmails: () => void;
  currentUser?: AuthenticatedUser | null;
  onLogout?: () => void;
  onOpenDeployGuide?: () => void;
  onOpenProfilingModal?: () => void;
  onOpenStockResetModal?: () => void;
  onOpenBudgetModal?: () => void;
  schoolYear?: string;
  onOpenSchoolYearModal?: () => void;
  onOpenDriveLetterhead?: () => void;
  hasDriveLetterhead?: boolean;
  onOpenChangePassword?: () => void;
  onOpenSecurityModal?: () => void;
  onOpenEditorControl?: () => void;
  onOpenShareBalboLinkModal?: () => void;
  onOpenLandingDb?: () => void;
  userProfiles?: UserProfile[];
  onSelectUser?: (profile: UserProfile) => void;
  canSwitchProfiles?: boolean;
  onRestoreDirigenzaProfile?: () => void;
  pendingAcquistiCount?: number;
  incomingDeliveriesCount?: number;
  sentOrdersCount?: number;
  onOpenSendAcquistiGmail?: () => void;
  onNavigateSection?: (target: DashboardSectionTarget) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRole,
  onRoleChange,
  activeTab,
  onTabChange,
  unreadNotificationsCount,
  criticalItemsCount,
  pendingDSGAApprovalsCount,
  approvedRequestsCount,
  pendingWarehouseRequestsCount = 0,
  historicalRequestsCount = 0,
  pendingUnpricedRequestsCount = 0,
  onOpenNotifications,
  onOpenEmails,
  currentUser,
  onLogout,
  onOpenDeployGuide,
  onOpenProfilingModal,
  onOpenStockResetModal,
  onOpenBudgetModal,
  schoolYear = '2026/27',
  onOpenSchoolYearModal,
  onOpenDriveLetterhead,
  hasDriveLetterhead = false,
  onOpenChangePassword,
  onOpenSecurityModal,
  onOpenEditorControl,
  onOpenShareBalboLinkModal,
  onOpenLandingDb,
  userProfiles = [],
  onSelectUser,
  canSwitchProfiles = false,
  onRestoreDirigenzaProfile,
  pendingAcquistiCount = 0,
  incomingDeliveriesCount = 0,
  sentOrdersCount = 0,
  onOpenSendAcquistiGmail,
  onNavigateSection
}) => {
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [openNavDropdown, setOpenNavDropdown] = useState<'inventario' | 'reintegri' | 'ordini' | null>(null);
  const [dropdownCoords, setDropdownCoords] = useState<{ top: number; left: number } | null>(null);
  const inventarioTabRef = useRef<HTMLButtonElement | null>(null);
  const reintegriTabRef = useRef<HTMLButtonElement | null>(null);
  const ordiniTabRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!openNavDropdown) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenNavDropdown(null);
    };
    const handleScrollOrResize = () => setOpenNavDropdown(null);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [openNavDropdown]);

  const toggleTabDropdown = (menu: 'inventario' | 'reintegri' | 'ordini', ref: React.RefObject<HTMLButtonElement | null>) => {
    if (openNavDropdown === menu) {
      setOpenNavDropdown(null);
      return;
    }
    const el = ref.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const maxLeft = Math.max(12, window.innerWidth - 310);
      setDropdownCoords({
        top: rect.bottom + 6,
        left: Math.min(rect.left, maxLeft)
      });
    }
    setOpenNavDropdown(menu);
  };

  const handleSelectDropdownSection = (target: DashboardSectionTarget) => {
    setOpenNavDropdown(null);
    if (onNavigateSection) {
      onNavigateSection(target);
    } else {
      onTabChange(
        target.startsWith('inventario_') || target.startsWith('stampe_')
          ? 'inventario'
          : target.startsWith('reintegri_')
          ? 'reintegri'
          : 'ordini'
      );
    }
  };

  const activeUser = USER_PROFILES[currentRole];
  const displayName = currentUser?.name || activeUser.name;
  const displayEmail = currentUser?.email || activeUser.email;

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs uppercase">
      {/* Top Banner with School Identity and Role Switcher */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & School Name */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <div className="flex items-center space-x-2.5">
                <span className="font-extrabold text-slate-900 text-lg tracking-tight">Magazzino Leopoldino</span>
                {onOpenSchoolYearModal ? (
                  <button
                    type="button"
                    id="btn-nav-school-year"
                    onClick={onOpenSchoolYearModal}
                    className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-blue-700 border border-slate-200 transition-colors flex items-center space-x-1 cursor-pointer"
                    title="Clicca per cambiare anno scolastico (es. 2026/27)"
                  >
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    <span>A.S. {schoolYear}</span>
                  </button>
                ) : (
                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-blue-700 border border-slate-200">
                    A.S. {schoolYear}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-[13px] text-slate-600 font-medium hidden sm:block">
                {currentRole === 'referente'
                  ? 'I.S.I.S. Leopoldo II di Lorena · Magazzino, Scorte & Controllo Bolle DDT'
                  : 'I.S.I.S. Leopoldo II di Lorena · Gestione Beni, Ordini & Approvazioni'}
              </p>
            </div>
          </div>

          {/* Badge Profilo / Modalità Switch DS e DSGA */}
          {currentUser?.switchedByDirigenza ? (
            <div className="hidden lg:flex items-center bg-white py-1.5 px-3.5 rounded-xl border border-rose-200 space-x-2 text-xs sm:text-sm">
              <span className="font-bold text-slate-900">{displayName}</span>
              <span className="text-slate-300">·</span>
              <span className="text-rose-700 font-bold">{activeUser.roleTitle}</span>
              <span className="text-xs bg-rose-50 text-rose-700 px-2 py-0.5 rounded font-bold font-mono">
                Supervisione {currentUser.switchedByDirigenza.toUpperCase()}
              </span>
              {onRestoreDirigenzaProfile && (
                <button
                  type="button"
                  onClick={onRestoreDirigenzaProfile}
                  className="ml-1 text-xs underline text-blue-700 hover:text-blue-900 font-bold cursor-pointer"
                  title="Torna al profilo Dirigenza di provenienza"
                >
                  Ripristina
                </button>
              )}
            </div>
          ) : canSwitchProfiles ? (
            <div className="hidden lg:flex items-center bg-white py-1.5 px-3.5 rounded-xl border border-slate-200 space-x-2 text-xs sm:text-sm">
              <span className="font-bold text-slate-900">{displayName}</span>
              <span className="text-slate-300">·</span>
              <span className="text-blue-700 font-bold">{activeUser.roleTitle}</span>
              <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-bold font-mono">
                Dirigenza
              </span>
            </div>
          ) : (
            <div className="hidden lg:flex items-center bg-white py-1.5 px-3.5 rounded-xl border border-slate-200 space-x-2 text-xs sm:text-sm">
              <span className="font-bold text-slate-900">{displayName}</span>
              <span className="text-slate-300">·</span>
              <span className={`font-bold ${currentRole === 'referente' ? 'text-emerald-700' : 'text-blue-700'}`}>
                {activeUser.roleTitle}
              </span>
            </div>
          )}

          {/* Right Header Actions: Notifiche, Profilo, Strumenti */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Editor Control Button */}
            {(currentUser?.isEditor || currentUser?.hasFullControl || currentRole === 'editor' || currentUser?.email.toLowerCase().includes('balbo')) && onOpenEditorControl && (
              <button
                id="btn-nav-editor-control"
                onClick={onOpenEditorControl}
                className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-600 via-rose-700 to-indigo-700 hover:from-rose-500 hover:to-indigo-600 text-white shadow-xs transition-all text-sm font-extrabold cursor-pointer ring-1 ring-rose-400/50"
                title="Pannello Editor e Controllo Completo dell'Applicazione"
              >
                <Wrench className="w-4 h-4 text-rose-200" />
                <span>Controllo Completo</span>
              </button>
            )}

            {/* Strumenti Amministrativi (discreto per Assistente e DSGA) */}
            {currentRole !== 'referente' && onOpenProfilingModal && (
              <button
                id="btn-nav-tools-profiling"
                onClick={onOpenProfilingModal}
                className="hidden lg:flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 transition-colors text-sm font-bold cursor-pointer"
                title="Gestione personale scolastico e ruoli"
              >
                <Users className="w-4 h-4 text-slate-700" />
                <span>Utenti</span>
              </button>
            )}

            {/* Critical Stock Alert */}
            {criticalItemsCount > 0 && (
              <button
                id="btn-nav-critical-alert"
                onClick={() => onTabChange('inventario')}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs sm:text-sm font-bold transition-colors cursor-pointer tabular-nums"
                title={`${criticalItemsCount} articoli sotto la soglia minima di scorta`}
              >
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>{criticalItemsCount} Sottoscorta</span>
              </button>
            )}

            {/* Notifications Dropdown Button */}
            <button
              id="btn-nav-notifications"
              onClick={onOpenNotifications}
              className="relative p-2.5 rounded-xl text-slate-700 hover:text-blue-700 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Notifiche di sistema"
              aria-label={unreadNotificationsCount > 0 ? `Notifiche (${unreadNotificationsCount} non lette)` : 'Notifiche'}
            >
              <Bell className="w-5 h-5" />
              {unreadNotificationsCount > 0 && (
                <span
                  data-testid="unread-notifications-badge"
                  className="absolute top-0.5 right-0.5 min-w-[20px] h-[20px] px-1 bg-rose-600 text-white text-xs font-extrabold rounded-full flex items-center justify-center tabular-nums"
                >
                  {unreadNotificationsCount}
                </span>
              )}
            </button>

            <div className="h-7 w-px bg-slate-200 mx-1" />

            {/* Profile / Role Selector Dropdown */}
            <div className="relative">
              <button
                id="btn-role-dropdown"
                onClick={() => setShowRoleMenu(!showRoleMenu)}
                className="flex items-center space-x-2.5 px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 transition-colors text-left text-sm cursor-pointer"
              >
                <div className={`w-8 h-8 rounded-lg ${activeUser.avatarBg} text-white flex items-center justify-center font-extrabold text-sm shadow-xs`}>
                  {displayName.charAt(0)}
                </div>
                <div className="hidden sm:block">
                  <div className="font-bold text-slate-900 leading-tight flex items-center space-x-1 text-sm">
                    <span>{displayName}</span>
                  </div>
                  <span className="text-xs text-slate-600 font-semibold">{activeUser.roleTitle}</span>
                </div>
                <ChevronDown className="w-4 h-4 text-slate-500 ml-1" />
              </button>

              {/* Role Dropdown Menu */}
              {showRoleMenu && (
                <>
                  <div 
                    className="fixed inset-0 z-30" 
                    onClick={() => setShowRoleMenu(false)} 
                  />
                  <div className="absolute right-0 mt-2 w-84 bg-white rounded-xl shadow-xl border border-slate-200 p-2 z-40 animate-in fade-in zoom-in-95 duration-100">
                    {/* User Profile Header */}
                    <div className="px-3 py-2.5 border-b border-slate-100 mb-1 bg-slate-50 rounded-lg">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" />
                          <span>Account Google Istituzionale</span>
                        </span>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                          Attivo
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-900 mt-1">
                        {displayName}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono truncate normal-case">
                        {displayEmail}
                      </p>
                    </div>

                    {/* Switch Profilo abilitato per DS e DSGA */}
                    {canSwitchProfiles ? (
                      <div className="px-3 py-2 bg-indigo-50/80 border border-indigo-200 rounded-lg text-xs space-y-2 mb-2">
                        <div className="flex items-center justify-between text-indigo-950 font-bold text-[11px]">
                          <span className="flex items-center space-x-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Switch Profilo (Abilitato DS / DSGA)</span>
                          </span>
                          <span className="text-[10px] bg-indigo-200 text-indigo-900 px-1.5 py-0.2 rounded font-bold">
                            Direzione
                          </span>
                        </div>
                        <p className="text-[10px] text-indigo-800 leading-snug">
                          Come Dirigente Scolastico o DSGA puoi passare direttamente a qualsiasi profilo operativo:
                        </p>

                        {currentUser?.switchedByDirigenza && onRestoreDirigenzaProfile && (
                          <button
                            type="button"
                            onClick={() => {
                              setShowRoleMenu(false);
                              onRestoreDirigenzaProfile();
                            }}
                            className="w-full text-left px-2.5 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
                          >
                            <span>↩ Torna a {currentUser.originalDirigenzaName || 'Profilo Dirigenza'}</span>
                            <span className="text-[10px] bg-amber-200 px-1 rounded font-mono font-bold uppercase">{currentUser.switchedByDirigenza}</span>
                          </button>
                        )}

                        <div className="max-h-48 overflow-y-auto space-y-1 pt-1">
                          {userProfiles && userProfiles.length > 0 ? (
                            userProfiles.map(p => {
                              const isCurrent = currentUser?.email.toLowerCase() === p.email.toLowerCase();
                              return (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => {
                                    setShowRoleMenu(false);
                                    if (onSelectUser) onSelectUser(p);
                                  }}
                                  className={`w-full text-left px-2 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors cursor-pointer ${
                                    isCurrent
                                      ? 'bg-indigo-600 text-white font-bold'
                                      : 'bg-white hover:bg-indigo-100 text-slate-800 border border-indigo-100'
                                  }`}
                                >
                                  <div className="flex items-center space-x-2 truncate">
                                    <div className={`w-5 h-5 rounded ${p.avatarBg} text-white text-[10px] font-bold flex items-center justify-center shrink-0`}>
                                      {p.role === 'editor' ? '👑' : p.name.charAt(0)}
                                    </div>
                                    <div className="truncate text-[11px]">
                                      <span className="font-semibold">{p.name}</span>
                                      <span className={`text-[10px] ml-1.5 ${isCurrent ? 'text-indigo-200' : 'text-slate-500'}`}>
                                        ({p.roleTitle})
                                      </span>
                                    </div>
                                  </div>
                                  {isCurrent && (
                                    <span className="text-[9px] font-bold bg-indigo-700 text-white px-1.5 py-0.2 rounded shrink-0">
                                      Attivo
                                    </span>
                                  )}
                                </button>
                              );
                            })
                          ) : (
                            ['referente', 'ufficio_acquisti', 'dsga', 'ds'].map(r => (
                              <button
                                key={r}
                                type="button"
                                onClick={() => {
                                  setShowRoleMenu(false);
                                  onRoleChange(r as UserRole);
                                }}
                                className={`w-full text-left px-2 py-1.5 rounded-lg text-xs flex items-center justify-between cursor-pointer ${
                                  currentRole === r ? 'bg-indigo-600 text-white font-bold' : 'bg-white hover:bg-indigo-50 text-slate-700'
                                }`}
                              >
                                <span>{USER_PROFILES[r as UserRole].name}</span>
                                {currentRole === r && <span className="text-[9px] font-bold text-white">Attivo</span>}
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="px-3 py-2 bg-slate-50 border border-slate-200/90 rounded-lg text-xs space-y-1 mb-1">
                        <div className="flex items-center justify-between text-slate-800 font-bold text-[11px]">
                          <span className="flex items-center space-x-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Profilo Istituzionale Esclusivo</span>
                          </span>
                          <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-semibold">
                            Attivo
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 leading-snug">
                          Stai operando come <strong>{displayName}</strong> ({activeUser.roleTitle}). Solo il <strong>Dirigente Scolastico (DS)</strong> e il <strong>DSGA</strong> possono effettuare lo switch tra profili. Per cambiare account effettua il <em>Log Out ("Esci")</em>.
                        </p>
                      </div>
                    )}

                    {/* Network, Profiling & Logout Actions */}
                    <div className="mt-2 pt-2 border-t border-slate-100 space-y-1">
                      {(currentUser?.isEditor || currentUser?.hasFullControl || currentRole === 'editor' || currentUser?.email.toLowerCase().includes('balbo')) && onOpenEditorControl && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowRoleMenu(false);
                            onOpenEditorControl();
                          }}
                          className="w-full text-left px-3 py-2 rounded-lg text-xs font-bold text-rose-800 bg-rose-50/90 hover:bg-rose-100 border border-rose-200 flex items-center space-x-2 transition-colors cursor-pointer"
                        >
                          <Wrench className="w-3.5 h-3.5 text-rose-600" />
                          <span>Pannello Editor • Controllo Completo</span>
                        </button>
                      )}

                      {currentRole !== 'referente' && onOpenProfilingModal && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowRoleMenu(false);
                            onOpenProfilingModal();
                          }}
                          className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium text-indigo-700 hover:bg-indigo-50 flex items-center space-x-2 transition-colors"
                        >
                          <Users className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Profilazione Personale Scuola</span>
                        </button>
                      )}

                      {onOpenBudgetModal && currentRole !== 'referente' && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowRoleMenu(false);
                            onOpenBudgetModal();
                          }}
                          className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium text-emerald-700 hover:bg-emerald-50 flex items-center space-x-2 transition-colors"
                        >
                          <Coins className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Configura Budget & Capitoli P.A.</span>
                        </button>
                      )}

                      {onOpenStockResetModal && (currentRole === 'dsga' || currentRole === 'ds') && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowRoleMenu(false);
                            onOpenStockResetModal();
                          }}
                          className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium text-amber-800 hover:bg-amber-50 flex items-center space-x-2 transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-amber-700" />
                          <span>Azzeramento Inventario & Dati</span>
                        </button>
                      )}

                      {currentRole !== 'referente' && onOpenDeployGuide && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowRoleMenu(false);
                            onOpenDeployGuide();
                          }}
                          className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium text-blue-700 hover:bg-blue-50 flex items-center space-x-2 transition-colors"
                        >
                          <Globe className="w-3.5 h-3.5 text-blue-600" />
                          <span>Guida Messa in Rete e Dominio</span>
                        </button>
                      )}

                      {onOpenChangePassword && (
                        <button
                          type="button"
                          id="btn-nav-change-password"
                          onClick={() => {
                            setShowRoleMenu(false);
                            onOpenChangePassword();
                          }}
                          className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium text-blue-700 hover:bg-blue-50 flex items-center space-x-2 transition-colors"
                        >
                          <Key className="w-3.5 h-3.5 text-blue-600" />
                          <span>Cambia Password Personale</span>
                        </button>
                      )}

                      {onLogout && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowRoleMenu(false);
                            onLogout();
                          }}
                          className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center space-x-2 transition-colors"
                        >
                          <LogOut className="w-3.5 h-3.5 text-rose-500" />
                          <span>Disconnetti Account Scuola</span>
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Pulsante Log Out Diretto e Visibile per Tutti i Ruoli */}
            {onLogout && (
              <button
                id="btn-nav-direct-logout"
                type="button"
                onClick={onLogout}
                className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white transition-colors text-sm font-bold cursor-pointer"
                title="Disconnetti account istituzionale e torna al login (Log Out)"
              >
                <LogOut className="w-4 h-4 text-white shrink-0" />
                <span>Esci</span>
              </button>
            )}
          </div>
        </div>

        {/* Tab Navigation Menu */}
        <nav className="flex items-center space-x-1.5 sm:space-x-2 border-t border-slate-200 overflow-x-auto py-2.5 scrollbar-none">
          <button
            ref={inventarioTabRef}
            id="tab-inventario"
            type="button"
            onClick={() => {
              onTabChange('inventario');
              toggleTabDropdown('inventario', inventarioTabRef);
            }}
            aria-expanded={openNavDropdown === 'inventario'}
            aria-haspopup="menu"
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-sm font-bold uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'inventario'
                ? 'bg-emerald-100/90 text-emerald-900 border border-emerald-300 shadow-2xs'
                : 'text-emerald-700 hover:bg-emerald-50 hover:text-emerald-900'
            }`}
          >
            <Boxes className="w-4 h-4 shrink-0" />
            <span>{currentRole === 'referente' ? 'CONTROLLO MAGAZZINO' : "CHE C'È IN MAGAZZINO?"}</span>
            {criticalItemsCount > 0 && (
              <span className="text-xs px-2 py-0.5 rounded-full font-extrabold tabular-nums bg-rose-100 text-rose-800 border border-rose-200">
                {criticalItemsCount}
              </span>
            )}
            <ChevronDown className={`w-4 h-4 shrink-0 transition-transform duration-150 ${openNavDropdown === 'inventario' ? 'rotate-180' : ''}`} />
          </button>

          {/* Fabbisogni & Richieste da Magazzino con Menu a Tendina */}
          <button
            ref={reintegriTabRef}
            id="tab-reintegri"
            type="button"
            onClick={() => {
              onTabChange('reintegri');
              toggleTabDropdown('reintegri', reintegriTabRef);
            }}
            aria-expanded={openNavDropdown === 'reintegri'}
            aria-haspopup="menu"
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-sm font-bold uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'reintegri'
                ? 'bg-blue-100/90 text-blue-900 border border-blue-300 shadow-2xs'
                : 'text-blue-700 hover:bg-blue-50 hover:text-blue-900'
            }`}
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>{currentRole === 'referente' ? 'FABBISOGNI & RICHIESTE' : 'RICHIESTE DA MAGAZZINO'}</span>
            {currentRole === 'ufficio_acquisti' && (pendingUnpricedRequestsCount || 0) > 0 && (
              <span className={`text-xs px-2 py-0.5 rounded-full font-extrabold tabular-nums ${
                activeTab === 'reintegri' ? 'bg-white text-blue-800 border border-blue-200' : 'bg-blue-100 text-blue-800'
              }`}>
                {pendingUnpricedRequestsCount} DA VALORIZZARE
              </span>
            )}
            {currentRole !== 'ufficio_acquisti' && pendingWarehouseRequestsCount > 0 && (
              <span className={`text-xs px-2 py-0.5 rounded-full font-extrabold tabular-nums ${
                activeTab === 'reintegri' ? 'bg-white text-blue-800 border border-blue-200' : 'bg-blue-100 text-blue-800'
              }`}>
                {pendingWarehouseRequestsCount} IN CORSO
              </span>
            )}
            <ChevronDown className={`w-4 h-4 shrink-0 transition-transform duration-150 ${openNavDropdown === 'reintegri' ? 'rotate-180' : ''}`} />
          </button>

          {/* Gestione Ordini CIG / Merci in arrivo con Menu a Tendina */}
          <button
            ref={ordiniTabRef}
            id="tab-ordini"
            type="button"
            onClick={() => {
              onTabChange('ordini');
              toggleTabDropdown('ordini', ordiniTabRef);
            }}
            aria-expanded={openNavDropdown === 'ordini'}
            aria-haspopup="menu"
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-sm font-bold uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'ordini' || activeTab === 'approvazioni' || activeTab === 'archivio_ordini'
                ? 'bg-slate-200/80 text-slate-900 border border-slate-300 shadow-2xs'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <ShoppingCart className="w-4 h-4 shrink-0" />
            <span>{currentRole === 'referente' ? 'ARRIVO MERCI & BOLLE DDT' : 'GESTIONE ORDINI CIG'}</span>
            {currentRole === 'referente' ? (
              incomingDeliveriesCount > 0 ? (
                <span className="text-xs px-2 py-0.5 rounded-full font-extrabold tabular-nums bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {incomingDeliveriesCount} IN ARRIVO
                </span>
              ) : null
            ) : approvedRequestsCount > 0 ? (
              <span className="text-xs px-2 py-0.5 rounded-full font-extrabold tabular-nums bg-emerald-100 text-emerald-800 border border-emerald-200">
                {approvedRequestsCount} DA ORDINARE
              </span>
            ) : pendingUnpricedRequestsCount > 0 ? (
              <span className="text-xs px-2 py-0.5 rounded-full font-extrabold tabular-nums bg-blue-100 text-blue-800 border border-blue-200">
                {pendingUnpricedRequestsCount} DA VALORIZZARE
              </span>
            ) : null}
            <ChevronDown className={`w-4 h-4 shrink-0 transition-transform duration-150 ${openNavDropdown === 'ordini' ? 'rotate-180' : ''}`} />
          </button>

          {/* Crea / Modifica Budget per DSGA */}
          {onOpenBudgetModal && (currentRole === 'dsga' || currentRole === 'ds' || currentRole === 'editor') && (
            <button
              type="button"
              id="tab-budget-dsga"
              onClick={onOpenBudgetModal}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-xl text-sm font-bold uppercase whitespace-nowrap shrink-0 transition-colors text-emerald-700 hover:bg-emerald-50 border border-emerald-200 cursor-pointer"
              title="CREA O MODIFICA BUDGET E CAPITOLI DI SPESA DEL PROGRAMMA ANNUALE"
            >
              <Coins className="w-4 h-4 text-emerald-700" />
              <span>CREA / MODIFICA BUDGET</span>
            </button>
          )}
        </nav>
      </div>

      {/* Fixed Dropdown Popover outside overflow-x-auto nav to prevent clipping */}
      {openNavDropdown && dropdownCoords && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpenNavDropdown(null)}
          />
          <div
            role="menu"
            style={{ top: `${dropdownCoords.top}px`, left: `${dropdownCoords.left}px` }}
            className="fixed z-50 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 space-y-1 uppercase animate-in fade-in zoom-in-95 duration-100"
          >
            {openNavDropdown === 'inventario' ? (
              <>
                <div className="px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                  VISTE MAGAZZINO &amp; SCORTE
                </div>
                <button
                  type="button"
                  role="menuitem"
                  id="nav-dropdown-tutti-magazzini"
                  onClick={() => handleSelectDropdownSection('inventario_tutti_magazzini')}
                  className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-emerald-50 text-slate-800 hover:text-emerald-900 text-sm font-bold uppercase flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="flex items-center space-x-2.5">
                    <Boxes className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>TUTTI I MAGAZZINI</span>
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  id="nav-dropdown-storico-scarichi"
                  onClick={() => handleSelectDropdownSection('inventario_storico_scarichi')}
                  className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-rose-50 text-slate-800 hover:text-rose-900 text-sm font-bold uppercase flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="flex items-center space-x-2.5">
                    <History className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>STORICO SCARICHI EFFETTUATI</span>
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  id="nav-dropdown-ordini-arrivo"
                  onClick={() => handleSelectDropdownSection('inventario_ordini_arrivo')}
                  className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-blue-50 text-slate-800 hover:text-blue-900 text-sm font-bold uppercase flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="flex items-center space-x-2.5">
                    <Truck className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>ORDINI IN ARRIVO DA CARICARE</span>
                  </span>
                  {incomingDeliveriesCount > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 font-extrabold tabular-nums">
                      {incomingDeliveriesCount}
                    </span>
                  )}
                </button>
                <div className="my-1 border-t border-slate-200" />
                <div className="px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 flex items-center space-x-1.5">
                  <Printer className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span>STAMPE MAGAZZINO</span>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  id="nav-dropdown-inv-stampe-tutti"
                  onClick={() => handleSelectDropdownSection('stampe_tutti_magazzini')}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-indigo-50 text-slate-800 hover:text-indigo-900 text-xs sm:text-sm font-bold uppercase flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="flex items-center space-x-2.5">
                    <Printer className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>TUTTI I MAGAZZINI (PDF)</span>
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  id="nav-dropdown-inv-stampe-singolo"
                  onClick={() => handleSelectDropdownSection('stampe_singolo_magazzino')}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-indigo-50 text-slate-800 hover:text-indigo-900 text-xs sm:text-sm font-bold uppercase flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="flex items-center space-x-2.5">
                    <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>SINGOLO MAGAZZINO (PDF)</span>
                  </span>
                </button>
              </>
            ) : openNavDropdown === 'reintegri' ? (
              <>
                <div className="px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-blue-700">
                  {currentRole === 'referente' ? 'FABBISOGNI & RICHIESTE LATO MAGAZZINIERE' : 'VISTE RICHIESTE DA MAGAZZINO'}
                </div>
                <button
                  type="button"
                  role="menuitem"
                  id="nav-dropdown-richieste-in-corso"
                  onClick={() => handleSelectDropdownSection('reintegri_in_corso')}
                  className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-blue-50 text-slate-800 hover:text-blue-900 text-sm font-bold uppercase flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="flex items-center space-x-2.5">
                    <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>RICHIESTE IN CORSO</span>
                  </span>
                  {pendingWarehouseRequestsCount > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200 font-extrabold tabular-nums">
                      {pendingWarehouseRequestsCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  id="nav-dropdown-storico-richieste"
                  onClick={() => handleSelectDropdownSection('reintegri_storico')}
                  className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-emerald-50 text-slate-800 hover:text-emerald-900 text-sm font-bold uppercase flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="flex items-center space-x-2.5">
                    <History className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>STORICO RICHIESTE</span>
                  </span>
                  {historicalRequestsCount > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 font-extrabold tabular-nums">
                      {historicalRequestsCount}
                    </span>
                  )}
                </button>
                <div className="my-1 border-t border-slate-200" />
                <div className="rounded-xl bg-slate-50/90 border border-slate-200/80 p-1.5 space-y-1">
                  <div className="px-2 py-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 flex items-center space-x-1.5">
                    <Plus className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>NUOVA RICHIESTA</span>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    id="nav-dropdown-nuova-richiesta-singola"
                    onClick={() => handleSelectDropdownSection('reintegri_nuova_singola')}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-white hover:shadow-2xs text-slate-800 hover:text-blue-900 text-xs sm:text-sm font-bold uppercase flex items-center space-x-2.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>RICHIESTA SINGOLA</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    id="nav-dropdown-nuova-scheda-piu-richieste"
                    onClick={() => handleSelectDropdownSection('reintegri_nuova_multipla')}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-white hover:shadow-2xs text-slate-800 hover:text-emerald-900 text-xs sm:text-sm font-bold uppercase flex items-center space-x-2.5 transition-colors cursor-pointer"
                  >
                    <Layers className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>SCHEDA PIÙ RICHIESTE</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    id="nav-dropdown-nuova-carica-pdf"
                    onClick={() => handleSelectDropdownSection('reintegri_nuova_pdf')}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-white hover:shadow-2xs text-slate-800 hover:text-indigo-900 text-xs sm:text-sm font-bold uppercase flex items-center space-x-2.5 transition-colors cursor-pointer"
                  >
                    <FileUp className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>CARICA PDF RICHIESTE</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-blue-700">
                  OPERAZIONI GESTIONE ORDINI
                </div>
                <button
                  type="button"
                  role="menuitem"
                  id="nav-dropdown-richieste-da-valorizzare"
                  onClick={() => handleSelectDropdownSection('ordini_da_valorizzare')}
                  className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-blue-50 text-slate-800 hover:text-blue-900 text-sm font-bold uppercase flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="flex items-center space-x-2.5">
                    <Calculator className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>RICHIESTE MAGAZZINIERE DA VALORIZZARE</span>
                  </span>
                  {pendingUnpricedRequestsCount > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200 font-extrabold tabular-nums">
                      {pendingUnpricedRequestsCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  id="nav-dropdown-in-approvazione-dsga"
                  onClick={() => handleSelectDropdownSection('ordini_in_approvazione_dsga')}
                  className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-rose-50 text-slate-800 hover:text-rose-900 text-sm font-bold uppercase flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="flex items-center space-x-2.5">
                    <ShieldCheck className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>IN APPROVAZIONE DS/DSGA</span>
                  </span>
                  {pendingDSGAApprovalsCount > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 font-extrabold tabular-nums">
                      {pendingDSGAApprovalsCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  id="nav-dropdown-crea-ordine"
                  onClick={() => handleSelectDropdownSection('ordini_crea_ordine')}
                  className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-emerald-50 text-slate-800 hover:text-emerald-900 text-sm font-bold uppercase flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="flex items-center space-x-2.5">
                    <Plus className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>CREA ORDINE</span>
                  </span>
                  {approvedRequestsCount > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 font-extrabold tabular-nums">
                      {approvedRequestsCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  id="nav-dropdown-storico-ordini"
                  onClick={() => handleSelectDropdownSection('ordini_storico')}
                  className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-slate-100 text-slate-800 hover:text-slate-950 text-sm font-bold uppercase flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="flex items-center space-x-2.5">
                    <PackageCheck className="w-4 h-4 text-slate-600 shrink-0" />
                    <span>STORICO ORDINI</span>
                  </span>
                  {sentOrdersCount > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-200 font-extrabold tabular-nums">
                      {sentOrdersCount}
                    </span>
                  )}
                </button>
              </>
            )}
          </div>
        </>
      )}

      {/* Role Context Helper Banner */}
      <div className="border-t border-slate-200 bg-slate-50 px-4 sm:px-6 lg:px-8 py-2.5 text-xs sm:text-sm flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {currentRole === 'editor' ? (
            <span className="text-base">👑</span>
          ) : (
            <Info className={`w-4 h-4 shrink-0 ${currentRole === 'referente' ? 'text-emerald-700' : 'text-blue-700'}`} />
          )}
          <span className="font-medium text-slate-700">
            Accesso attivo:{' '}
            <strong className={`font-extrabold ${
              currentRole === 'editor' ? 'text-rose-700' : currentRole === 'referente' ? 'text-emerald-700' : 'text-blue-700'
            }`}>
              {activeUser.roleTitle}
            </strong>{' '}
            <span className="text-slate-900 font-semibold">({displayName})</span>
          </span>
          <span className="hidden md:inline text-slate-300">·</span>
          <span className="hidden md:inline text-slate-600 font-medium">
            {activeUser.description}
          </span>
        </div>
        <div className="flex items-center space-x-3 text-[11px]">
          {currentRole === 'editor' && onOpenEditorControl && (
            <button
              onClick={onOpenEditorControl}
              className="px-2.5 py-1 bg-rose-700 hover:bg-rose-800 text-white rounded-lg font-bold flex items-center space-x-1 shadow-2xs transition-colors cursor-pointer"
            >
              <Wrench className="w-3 h-3 text-rose-200" />
              <span>Modifica App & Parametri</span>
            </button>
          )}
          {currentRole !== 'referente' && onOpenSendAcquistiGmail && pendingAcquistiCount > 0 && (
            <button
              type="button"
              id="btn-nav-email-acquisti"
              onClick={onOpenSendAcquistiGmail}
              className="px-2.5 py-1 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-bold flex items-center space-x-1.5 shadow-2xs transition-colors cursor-pointer"
              title="Invia email Gmail a Ufficio Acquisti con le richieste da lavorare"
            >
              <Mail className="w-3 h-3 text-blue-100" />
              <span>Invia Mail Acquisti ({pendingAcquistiCount})</span>
            </button>
          )}
          <button 
            onClick={onOpenEmails}
            className="hover:text-indigo-600 underline font-medium flex items-center space-x-1 text-slate-500 cursor-pointer"
          >
            <Mail className="w-3 h-3" />
            <span>Log Email</span>
          </button>
        </div>
      </div>
    </header>
  );
};
