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
  Crown,
  Users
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
// EMAIL RISERVATA AMMINISTRATORE UNICO
// ============================================================================
export const MASTER_ADMIN_EMAIL = 'francesco.deluca@isisleopoldo2dilorena.edu.it';
export const MASTER_ADMIN_NAME = 'Francesco De Luca (Amministratore)';

interface SchoolAuthGateProps {
  onLoginSuccess: (user: AuthenticatedUser) => void;
  registeredProfiles?: UserProfile[];
  targetRole?: UserRole;
  onOpenDeployGuide?: () => void;
  onOpenShareBalboLinkModal?: () => void;
}

export const MitLicenseBadge: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span
    className={`inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-300 text-slate-700 text-[11px] font-medium ${className}`}
    title="Licenza MIT - Anno 2026 Francesco De Luca"
  >
    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
    <span>Copyright MIT © 2026 Francesco De Luca</span>
  </span>
);

export const SchoolAuthGate: React.FC<SchoolAuthGateProps> = ({
  onLoginSuccess,
  registeredProfiles = [],
  targetRole
}) => {
  const [loginTab, setLoginTab] = useState<'admin' | 'operator'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('role') && params.get('role') !== 'editor') return 'operator';
    }
    return 'admin';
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

  // Stato form Admin
  const [adminEmailInput, setAdminEmailInput] = useState(MASTER_ADMIN_EMAIL);
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [showAdminPwd, setShowAdminPwd] = useState(false);

  // Stato form Operatori
  const [opEmailInput, setOpEmailInput] = useState('');
  const [opPasswordInput, setOpPasswordInput] = useState('');
  const [showOpPwd, setShowOpPwd] = useState(false);

  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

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
        title: 'Accesso Ufficio Acquisti',
        description: 'Inserisci le credenziali abilitate dall’Amministratore.',
        color: 'from-blue-600 to-indigo-700',
        icon: ShoppingCart
      };
    }
    if (effectiveRole === 'dsga') {
      return {
        title: 'Accesso Direzione DSGA',
        description: 'Inserisci le credenziali DSGA abilitate dall’Amministratore.',
        color: 'from-indigo-600 to-violet-700',
        icon: ShieldCheck
      };
    }
    if (effectiveRole === 'ds') {
      return {
        title: 'Accesso Dirigenza Scolastica (RUP)',
        description: 'Inserisci le credenziali del Dirigente Scolastico.',
        color: 'from-violet-600 to-indigo-700',
        icon: Building2
      };
    }
    return {
      title: 'Accesso Operatori Autorizzati',
      description: 'Inserisci email e password assegnate dall’Amministratore dell’Istituto.',
      color: 'from-emerald-600 to-teal-700',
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
      avatarBg: profile.avatarBg || 'bg-indigo-700',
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

  // ACCESSO AMMINISTRATORE: accetta qualsiasi password inserita per francesco.deluca@isisleopoldo2dilorena.edu.it
  const handleAdminSubmit = (e?: React.FormEvent | React.MouseEvent) => {
    if (e) e.preventDefault();
    setErrorMessage('');

    const cleanEmail = adminEmailInput.trim().toLowerCase();
    const chosenPassword = adminPasswordInput.trim() || 'Admin2026!';

    if (cleanEmail !== MASTER_ADMIN_EMAIL.trim().toLowerCase()) {
      setErrorMessage(
        `Accesso riservato esclusivamente a ${MASTER_ADMIN_EMAIL}.`
      );
      return;
    }

    const existingEditor = allAuthorizedOperators.find(
      (op) => op.email.trim().toLowerCase() === cleanEmail
    );

    const adminProfile: UserProfile = {
      ...(existingEditor || {}),
      id: existingEditor?.id || 'master_admin_owner',
      name: existingEditor?.name || MASTER_ADMIN_NAME,
      email: MASTER_ADMIN_EMAIL,
      password: chosenPassword,
      role: 'editor',
      roleTitle: 'Amministratore Unico • Gestione Diritti e Scuola',
      avatarBg: 'bg-rose-700',
      isEditor: true,
      hasFullControl: true,
      building: 'Sede Centrale'
    };

    const updatedList = [
      adminProfile,
      ...allAuthorizedOperators.filter(
        (op) => op.email.trim().toLowerCase() !== cleanEmail
      )
    ];

    try {
      localStorage.setItem(SCHOOL_OPERATORS_STORAGE_KEY, JSON.stringify(updatedList));
      setLocalOperators(updatedList);
      saveLandingUser(adminProfile).catch(() => {});
    } catch {}

    triggerDirectLogin(adminProfile);
  };

  // ACCESSO OPERATORI ABILITATI DALL'AMMINISTRATORE
  const handleOperatorSubmit = (e?: React.FormEvent | React.MouseEvent) => {
    if (e) e.preventDefault();
    setErrorMessage('');

    const cleanEmail = opEmailInput.trim().toLowerCase();
    const cleanPwd = opPasswordInput;

    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('Inserisci la tua email istituzionale.');
      return;
    }

    const matched = allAuthorizedOperators.find(
      (op) => op.email.trim().toLowerCase() === cleanEmail
    );

    if (!matched) {
      setErrorMessage(
        `L'indirizzo "${cleanEmail}" non è ancora stato abilitato dall'Amministratore. Accedi prima come Amministratore per assegnare i diritti.`
      );
      return;
    }

    if (matched.password && matched.password !== cleanPwd) {
      setErrorMessage('Password non corretta. Verifica la password assegnata dall’Amministratore.');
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

      if (email === MASTER_ADMIN_EMAIL.trim().toLowerCase()) {
        handleAdminSubmit();
        return;
      }

      const matched = allAuthorizedOperators.find(
        (op) => op.email.trim().toLowerCase() === email
      );

      if (!matched) {
        setErrorMessage(
          `L'account Google "${email}" non è abilitato. L'Amministratore deve prima crearne il profilo.`
        );
        return;
      }

      triggerDirectLogin(matched);
    } catch {
      setErrorMessage('Accesso Google annullato o non disponibile. Usa email e password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 flex flex-col justify-between py-6 px-4 sm:px-6 lg:px-8 font-sans text-slate-800">
      {/* Header */}
      <header className="max-w-lg w-full mx-auto text-center pt-2 pb-4 text-white">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-rose-600 to-indigo-600 text-white shadow-lg border border-white/20 mb-3">
          {loginTab === 'admin' ? (
            <Crown className="w-7 h-7 text-amber-200" />
          ) : (
            <Building2 className="w-7 h-7 text-white" />
          )}
        </div>
        <div className="text-xs font-bold text-indigo-300 tracking-wider uppercase">
          {schoolConfig?.schoolName || 'I.S.I.S. Leopoldo II di Lorena'}
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1">
          IL MAGAZZINO FACILE
        </h1>
        <p className="text-xs text-slate-300 mt-1">
          Controllo Centralizzato Accessi, Ruoli e Magazzini Scolastici
        </p>
      </header>

      {/* Card Centrale */}
      <main className="max-w-lg w-full mx-auto my-auto">
        <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
          <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-100">
            <button
              type="button"
              onClick={() => {
                setLoginTab('admin');
                setErrorMessage('');
              }}
              className={`py-3.5 px-4 text-xs font-extrabold flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                loginTab === 'admin'
                  ? 'bg-white text-rose-700 border-b-2 border-rose-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Crown className="w-4 h-4 text-rose-600" />
              <span>Accesso Amministratore</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLoginTab('operator');
                setErrorMessage('');
              }}
              className={`py-3.5 px-4 text-xs font-extrabold flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                loginTab === 'operator'
                  ? 'bg-white text-indigo-700 border-b-2 border-indigo-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-4 h-4 text-indigo-600" />
              <span>Accesso Personale Scuola</span>
            </button>
          </div>

          <div className="p-6
