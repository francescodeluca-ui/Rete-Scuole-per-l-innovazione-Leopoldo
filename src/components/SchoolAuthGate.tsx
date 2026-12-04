import React, { useState, useMemo } from 'react';
import { auth, saveLandingUser } from '../services/firebase';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import {
  Building2,
  ArrowRight,
  Lock,
  Key,
  Mail,
  AlertCircle,
  Eye,
  EyeOff,
  ShieldCheck,
  Package,
  ShoppingCart,
  ShieldAlert,
  Users,
  UserCheck
} from 'lucide-react';
import { AuthenticatedUser, UserProfile, UserRole } from '../types';

export interface SchoolInstitutionConfig {
  schoolName: string;
  mechanographicCode: string;
  fiscalCode: string;
  ipaCode: string;
  address: string;
  peo: string;
  pec: string;
  dsName: string;
  dsgaName: string;
}

export const SCHOOL_CONFIG_STORAGE_KEY = 'magazzino_facile_school_config_v1';
export const SCHOOL_OPERATORS_STORAGE_KEY = 'magazzino_facile_operators_v1';

// ============================================================================
// CREDENZIALI SUPERADMIN UNICO
// ============================================================================
export const SUPERADMIN_USERNAME = 'francesco.deluca';
export const SUPERADMIN_EMAIL = 'francesco.deluca@isisleopoldo2dilorena.edu.it';
export const SUPERADMIN_PASSWORD = 'Alessandra85!';
export const SUPERADMIN_NAME = 'Francesco De Luca (SuperAdmin)';

interface SchoolAuthGateProps {
  onLoginSuccess: (user: AuthenticatedUser) => void;
  registeredProfiles?: UserProfile[];
  targetRole?: UserRole;
  onOpenDeployGuide?: () => void;
  onOpenShareBalboLinkModal?: () => void;
}

export const MitLicenseBadge: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span
    className={`inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/80 border border-slate-200/90 text-slate-500 text-[11px] font-medium tracking-wide shadow-2xs ${className}`}
    title="Licenza MIT - Anno 2026 Francesco De Luca"
  >
    <span className="w-1.5 h-1.5 rounded-full bg-slate-800 shrink-0" />
    <span>Copyright MIT © 2026 Francesco De Luca</span>
  </span>
);

export const SchoolAuthGate: React.FC<SchoolAuthGateProps> = ({
  onLoginSuccess,
  registeredProfiles = [],
  targetRole
}) => {
  const [loginTab, setLoginTab] = useState<'operator' | 'superadmin'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('admin') === '1' || params.get('role') === 'editor') return 'superadmin';
    }
    return 'operator';
  });

  const [schoolConfig] = useState<SchoolInstitutionConfig | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const saved = localStorage.getItem(SCHOOL_CONFIG_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [localOperators, setLocalOperators] = useState<UserProfile[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem(SCHOOL_OPERATORS_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Stato form SuperAdmin
  const [adminUserInput, setAdminUserInput] = useState(SUPERADMIN_USERNAME);
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [showAdminPwd, setShowAdminPwd] = useState(false);

  // Stato form Personale Accreditato
  const [opEmailInput, setOpEmailInput] = useState('');
  const [opPasswordInput, setOpPasswordInput] = useState('');
  const [showOpPwd, setShowOpPwd] = useState(false);

  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Profili accreditati dall'Admin / SuperAdmin (deduplicati)
  const allAuthorizedOperators = useMemo(() => {
    const map = new Map<string, UserProfile>();
    [...localOperators, ...registeredProfiles].forEach((op) => {
      if (op && op.email) {
        map.set(op.email.trim().toLowerCase(), op);
      }
    });
    return Array.from(map.values());
  }, [localOperators, registeredProfiles]);

  const effectiveRole = useMemo<UserRole | undefined>(() => {
    if (typeof window !== 'undefined') {
      try {
        const params = new URLSearchParams(window.location.search);
        const r = params.get('role')?.toLowerCase();
        if (r && ['referente', 'ufficio_acquisti', 'dsga', 'ds', 'editor'].includes(r)) {
          return r as UserRole;
        }
      } catch {}
    }
    return targetRole;
  }, [targetRole]);

  const roleInfo = useMemo(() => {
    if (effectiveRole === 'ufficio_acquisti') {
      return {
        badge: 'Area Amministrativa • Acquisti',
        title: 'Accesso Ufficio Acquisti',
        description: 'Inserisci le credenziali ricevute via email dall’Amministratore.',
        icon: ShoppingCart
      };
    }
    if (effectiveRole === 'dsga') {
      return {
        badge: 'Direzione Servizi Generali e Amministrativi',
        title: 'Accesso Direzione DSGA',
        description: 'Inserisci le credenziali ricevute via email dall’Amministratore.',
        icon: ShieldCheck
      };
    }
    if (effectiveRole === 'ds') {
      return {
        badge: 'Dirigenza Scolastica • RUP',
        title: 'Accesso Dirigenza Scolastica',
        description: 'Inserisci le credenziali ricevute via email dall’Amministratore.',
        icon: Building2
      };
    }
    return {
      badge: 'Portale Istituzionale • Accesso Riservato',
      title: 'Accesso Personale Accreditato',
      description: 'Inserisci nome utente (email) e password ricevuti via posta elettronica.',
      icon: Package
    };
  }, [effectiveRole]);

  const triggerDirectLogin = (profile: UserProfile) => {
    const domain = profile.email.split('@')[1] || 'isisleopoldo2dilorena.edu.it';
    const authUser: AuthenticatedUser = {
      email: profile.email,
      name: profile.name,
      role: profile.role,
      roleTitle: profile.roleTitle,
      avatarBg: profile.avatarBg || 'bg-slate-900',
      domain,
      isSchoolDomain: true,
      loginTime: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }),
      isEditor: Boolean(profile.isEditor),
      hasFullControl: Boolean(profile.hasFullControl),
      building: profile.building || 'Sede Centrale'
    };

    try {
      localStorage.setItem('magazzino_auth_user', JSON.stringify(authUser));
      localStorage.setItem('magazzino_current_role', authUser.role);
    } catch {}

    onLoginSuccess(authUser);
  };

  // ACCESSO SUPERADMIN (francesco.deluca + Alessandra85!)
  const handleSuperAdminSubmit = (e?: React.FormEvent | React.MouseEvent) => {
    if (e) e.preventDefault();
    setErrorMessage('');

    const cleanIdentifier = adminUserInput.trim().toLowerCase();
    const cleanPwd = adminPasswordInput.trim();

    const isSuperAdminId =
      cleanIdentifier === SUPERADMIN_USERNAME.toLowerCase() ||
      cleanIdentifier === SUPERADMIN_EMAIL.toLowerCase();

    if (!isSuperAdminId || cleanPwd !== SUPERADMIN_PASSWORD) {
      setErrorMessage(
        'Credenziali SuperAdmin non riconosciute. Verifica nome utente e password.'
      );
      return;
    }

    const existingSuperAdmin = allAuthorizedOperators.find(
      (op) => op.email.trim().toLowerCase() === SUPERADMIN_EMAIL.toLowerCase()
    );

    const superAdminProfile: UserProfile = {
      ...(existingSuperAdmin || {}),
      id: existingSuperAdmin?.id || 'superadmin_master_01',
      name: SUPERADMIN_NAME,
      email: SUPERADMIN_EMAIL,
      password: SUPERADMIN_PASSWORD,
      role: 'editor',
      roleTitle: 'SuperAdmin • Governance Istituto, Admin & Diritti',
      avatarBg: 'bg-slate-900',
      isEditor: true,
      hasFullControl: true,
      building: 'Sede Centrale'
    };

    const updatedList = [
      superAdminProfile,
      ...allAuthorizedOperators.filter(
        (op) => op.email.trim().toLowerCase() !== SUPERADMIN_EMAIL.toLowerCase()
      )
    ];

    try {
      localStorage.setItem(SCHOOL_OPERATORS_STORAGE_KEY, JSON.stringify(updatedList));
      setLocalOperators(updatedList);
      saveLandingUser(superAdminProfile).catch(() => {});
    } catch {}

    triggerDirectLogin(superAdminProfile);
  };

  // ACCESSO PERSONALE ACCREDITATO DALL'ADMIN / SUPERADMIN
  const handleOperatorSubmit = (e?: React.FormEvent | React.MouseEvent) => {
    if (e) e.preventDefault();
    setErrorMessage('');

    const cleanIdentifier = opEmailInput.trim().toLowerCase();
    const cleanPwd = opPasswordInput;

    if (!cleanIdentifier) {
      setErrorMessage('Inserisci il tuo nome utente o indirizzo email istituzionale.');
      return;
    }

    // Permette il login sia con email completa sia con la parte prima della @
    const matched = allAuthorizedOperators.find((op) => {
      const opEmail = op.email.trim().toLowerCase();
      const opUser = opEmail.split('@')[0];
      return opEmail === cleanIdentifier || opUser === cleanIdentifier;
    });

    if (!matched) {
      setErrorMessage(
        `L'utenza "${cleanIdentifier}" non risulta accreditata. Solo l'Amministratore dell'Istituto può abilitare nuovi profili e inviare le credenziali via email.`
      );
      return;
    }

    if (matched.password && matched.password !== cleanPwd) {
      setErrorMessage(
        'Password non valida. Controlla le credenziali ricevute via email dall’Amministratore.'
      );
      return;
    }

    triggerDirectLogin(matched);
  };

  const handleGoogleOperatorLogin = async () => {
    setErrorMessage('');
    setIsLoading(true);
    try {
      auth.languageCode = 'it';
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      const email = cred.user.email?.toLowerCase().trim() || '';

      if (email === SUPERADMIN_EMAIL.toLowerCase()) {
        const superAdminProfile: UserProfile = {
          id: 'superadmin_master_01',
          name: SUPERADMIN_NAME,
          email: SUPERADMIN_EMAIL,
          password: SUPERADMIN_PASSWORD,
          role: 'editor',
          roleTitle: 'SuperAdmin • Governance Istituto, Admin & Diritti',
          avatarBg: 'bg-slate-900',
          isEditor: true,
          hasFullControl: true,
          building: 'Sede Centrale'
        };
        triggerDirectLogin(superAdminProfile);
        return;
      }

      const matched = allAuthorizedOperators.find(
        (op) => op.email.trim().toLowerCase() === email
      );

      if (!matched) {
        setErrorMessage(
          `L'account "${email}" non è stato accreditato dall'Amministratore dell'Istituto.`
        );
        return;
      }

      triggerDirectLogin(matched);
    } catch {
      setErrorMessage('Autenticazione Google non completata. Usa nome utente e password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f8fb] flex flex-col justify-between py-8 px-4 sm:px-6 lg:px-8 font-sans text-slate-900 antialiased selection:bg-slate-900 selection:text-white">
      {/* Intestazione Istituzionale Minimalista */}
      <header className="max-w-md w-full mx-auto text-center space-y-2.5">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-slate-900 text-white shadow-sm ring-1 ring-slate-900/10">
          {loginTab === 'superadmin' ? (
            <ShieldAlert className="w-5 h-5 text-amber-300" />
          ) : (
            <Building2 className="w-5 h-5 text-slate-100" />
          )}
        </div>

        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            {schoolConfig?.schoolName || 'I.S.I.S. Leopoldo II di Lorena'}
          </p>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900">
            Il Magazzino Facile
          </h1>
          <p className="text-xs text-slate-500 font-normal">
            Sistema Istituzionale di Gestione Magazzini, Richieste e Acquisti
          </p>
        </div>
      </header>

      {/* Card Centrale Minimalista */}
      <main className="max-w-md w-full mx-auto my-6">
        <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(15,23,42,0.06)] border border-slate-200/90 overflow-hidden">
          {/* Selettore Tab Pulito */}
          <div className="grid grid-cols-2 bg-slate-50/80 border-b border-slate-200/80 p-1.5 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setLoginTab('operator');
                setErrorMessage('');
              }}
              className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                loginTab === 'operator'
                  ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-slate-700" />
              <span>Personale Istituto</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLoginTab('superadmin');
                setErrorMessage('');
              }}
              className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                loginTab === 'superadmin'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              <span>SuperAdmin</span>
            </button>
          </div>

          <div className="p-6 sm:p-8 space-y-5">
            {errorMessage && (
              <div className="p-3.5 rounded-xl bg-rose-50/90 border border-rose-200 text-rose-900 text-xs flex items-start space-x-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="font-semibold text-rose-950">Verifica credenziali</div>
                  <p className="text-[11px] text-rose-800 leading-relaxed">{errorMessage}</p>
                </div>
              </div>
            )}

            {loginTab === 'superadmin' ? (
              /* PANNELLO ACCESSO SUPERADMIN */
              <form onSubmit={handleSuperAdminSubmit} noValidate className="space-y-4">
                <div className="space-y-1">
                  <span className="inline-flex items-center space-x-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    <span>Governance &amp; Controllo Accessi</span>
                  </span>
                  <h2 className="text-base font-bold text-slate-900">
                    Console SuperAdmin Istituto
                  </h2>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Accesso riservato alla gestione centrale: abilitazione Amministratori,
                    assegnazione profili operativi e invio credenziali via email.
                  </p>
                </div>

                <div className="space-y-3.5 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Nome Utente SuperAdmin
                    </label>
                    <div className="relative">
                      <UserCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={adminUserInput}
                        onChange={(e) => {
                          setAdminUserInput(e.target.value);
                          if (errorMessage) setErrorMessage('');
                        }}
                        placeholder="francesco.deluca"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50/70 border border-slate-300/90 focus:border-slate-900 focus:bg-white rounded-xl text-sm text-slate-900 font-medium tracking-tight transition-colors focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showAdminPwd ? 'text' : 'password'}
                        value={adminPasswordInput}
                        onChange={(e) => {
                          setAdminPasswordInput(e.target.value);
                          if (errorMessage) setErrorMessage('');
                        }}
                        placeholder="Inserisci password SuperAdmin"
                        className="w-full pl-10 pr-10 py-2.5 bg-slate-50/70 border border-slate-300/90 focus:border-slate-900 focus:bg-white rounded-xl text-sm text-slate-900 transition-colors focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminPwd(!showAdminPwd)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showAdminPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSuperAdminSubmit}
                  className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl shadow-sm flex items-center justify-center space-x-2 transition-all cursor-pointer mt-2"
                >
                  <span>Accedi come SuperAdmin</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              /* PANNELLO ACCESSO PERSONALE ACCREDITATO */
              <div className="space-y-4">
                <div className="space-y-1">
                  <span className="inline-flex items-center space-x-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                    <span>{roleInfo.badge}</span>
                  </span>
                  <h2 className="text-base font-bold text-slate-900">{roleInfo.title}</h2>
                  <p className="text-xs text-slate-500 leading-relaxed">{roleInfo.description}</p>
                </div>

                <form onSubmit={handleOperatorSubmit} noValidate className="space-y-3.5 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Nome Utente o Email Istituzionale
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={opEmailInput}
                        onChange={(e) => {
                          setOpEmailInput(e.target.value);
                          if (errorMessage) setErrorMessage('');
                        }}
                        placeholder="nome.cognome@isisleopoldo2dilorena.edu.it"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50/70 border border-slate-300/90 focus:border-slate-900 focus:bg-white rounded-xl text-sm text-slate-900 transition-colors focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showOpPwd ? 'text' : 'password'}
                        value={opPasswordInput}
                        onChange={(e) => {
                          setOpPasswordInput(e.target.value);
                          if (errorMessage) setErrorMessage('');
                        }}
                        placeholder="Password ricevuta via email"
                        className="w-full pl-10 pr-10 py-2.5 bg-slate-50/70 border border-slate-300/90 focus:border-slate-900 focus:bg-white rounded-xl text-sm text-slate-900 transition-colors focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowOpPwd(!showOpPwd)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showOpPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleOperatorSubmit}
                    className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl shadow-sm flex items-center justify-center space-x-2 transition-all cursor-pointer"
                  >
                    <span>Accedi al Portale</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                <div className="relative flex items-center justify-center py-0.5">
                  <div className="border-t border-slate-200/90 w-full" />
                  <span className="bg-white px-3 text-[10px] text-slate-400 uppercase tracking-widest font-medium shrink-0">
                    oppure
                  </span>
                  <div className="border-t border-slate-200/90 w-full" />
                </div>

                <button
                  type="button"
                  onClick={handleGoogleOperatorLogin}
                  disabled={isLoading}
                  className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl flex items-center justify-center space-x-2 border border-slate-300/90 transition-colors cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 text-slate-500" />
                  <span>Continua con Google Workspace</span>
                </button>

                <p className="text-[11px] text-slate-400 text-center leading-relaxed pt-1">
                  Accesso riservato agli utenti accreditati dall&apos;Amministratore. Le credenziali
                  vengono recapitate esclusivamente all&apos;indirizzo email istituzionale
                  registrato.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer Minimalista */}
      <footer className="max-w-md w-full mx-auto text-center space-y-1">
        <MitLicenseBadge />
      </footer>
    </div>
  );
};

export default SchoolAuthGate;
