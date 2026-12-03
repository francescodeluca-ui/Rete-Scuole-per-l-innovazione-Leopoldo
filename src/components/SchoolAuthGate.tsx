import React, { useState, useMemo, useRef } from 'react';
import { AuthenticatedUser, UserProfile, UserRole } from '../types';
import { auth } from '../services/firebase';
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
  CheckCircle2,
  Settings,
  UserPlus
} from 'lucide-react';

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

interface SchoolAuthGateProps {
  onLoginSuccess: (user: AuthenticatedUser) => void;
  registeredProfiles?: UserProfile[];
  targetRole?: UserRole;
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
  // Carica eventuale configurazione scuola già salvata dall'Amministratore
  const [schoolConfig, setSchoolConfig] = useState<SchoolInstitutionConfig | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const saved = localStorage.getItem(SCHOOL_CONFIG_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Carica eventuali operatori creati dall'Amministratore
  const [customOperators, setCustomOperators] = useState<UserProfile[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem(SCHOOL_OPERATORS_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Se non esiste ancora alcuna configurazione, attiva automaticamente la modalità Setup Amministratore
  const [isAdminSetupMode, setIsAdminSetupMode] = useState<boolean>(() => !schoolConfig);

  // Campi form Setup Amministratore
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [mechanographicCode, setMechanographicCode] = useState('');
  const [fiscalCode, setFiscalCode] = useState('');
  const [ipaCode, setIpaCode] = useState('');
  const [schoolAddress, setSchoolAddress] = useState('');
  const [schoolPeo, setSchoolPeo] = useState('');
  const [schoolPec, setSchoolPec] = useState('');

  // Campi form Login Operatore / Amministratore
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoNotice, setInfoNotice] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  // Unisce gli operatori creati dall'amministratore con eventuali profili di sistema non nominali
  const allAuthorizedOperators = useMemo(() => {
    if (customOperators.length > 0) return customOperators;
    return registeredProfiles;
  }, [customOperators, registeredProfiles]);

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
        badge: 'Ufficio Acquisti & MePA',
        title: 'Accesso Ufficio Acquisti',
        description: 'Accedi con le credenziali abilitate dall’Amministratore dell’Istituto.',
        color: 'from-blue-600 to-indigo-700',
        badgeColor: 'bg-blue-50 border-blue-200 text-blue-800',
        icon: ShoppingCart
      };
    }
    if (effectiveRole === 'dsga') {
      return {
        badge: 'DSGA • Visto & Bilancio',
        title: 'Accesso Direzione DSGA',
        description: 'Accedi con le credenziali DSGA abilitate dall’Amministratore dell’Istituto.',
        color: 'from-indigo-600 to-violet-700',
        badgeColor: 'bg-indigo-50 border-indigo-200 text-indigo-800',
        icon: ShieldCheck
      };
    }
    if (effectiveRole === 'ds') {
      return {
        badge: 'Dirigenza Scolastica (RUP)',
        title: 'Accesso Dirigenza Scolastica',
        description: 'Accedi con le credenziali del Dirigente Scolastico / RUP abilitate dall’Amministratore.',
        color: 'from-violet-600 to-indigo-700',
        badgeColor: 'bg-violet-50 border-violet-200 text-violet-800',
        icon: Building2
      };
    }
    return {
      badge: 'Accesso Operatori Abilitati',
      title: 'Autenticazione Personale Autorizzato',
      description: 'Inserisci l’email istituzionale e la password assegnate dall’Amministratore dell’Istituto.',
      color: 'from-emerald-600 to-teal-700',
      badgeColor: 'bg-emerald-50 border-emerald-200 text-emerald-800',
      icon: Package
    };
  }, [effectiveRole]);

  const completeLogin = (profile: UserProfile) => {
    const domain = profile.email.split('@')[1] || 'istitutoscolastico.edu.it';
    onLoginSuccess({
      email: profile.email,
      name: profile.name,
      role: profile.role,
      roleTitle: profile.roleTitle,
      avatarBg: profile.avatarBg || 'bg-indigo-600',
      domain,
      isSchoolDomain: true,
      loginTime: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }),
      isEditor: profile.isEditor,
      hasFullControl: profile.hasFullControl,
      building: profile.building
    });
  };

  // Salva configurazione iniziale scuola e crea il primo profilo Amministratore
  const handleAdminSetupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const cleanEmail = adminEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('Inserisci un indirizzo email valido per l’Amministratore.');
      return;
    }
    if (adminPassword.trim().length < 6) {
      setErrorMessage('Scegli una password amministratore di almeno 6 caratteri.');
      return;
    }
    if (!schoolName.trim()) {
      setErrorMessage('Inserisci la denominazione dell’Istituzione Scolastica.');
      return;
    }

    const newSchoolConfig: SchoolInstitutionConfig = {
      schoolName: schoolName.trim(),
      mechanographicCode: mechanographicCode.trim().toUpperCase(),
      fiscalCode: fiscalCode.trim(),
      ipaCode: ipaCode.trim().toUpperCase(),
      address: schoolAddress.trim(),
      peo: schoolPeo.trim().toLowerCase(),
      pec: schoolPec.trim().toLowerCase(),
      dsName: '',
      dsgaName: ''
    };

    const adminProfile: UserProfile = {
      id: `admin_${Date.now()}`,
      name: adminName.trim() || 'Amministratore Sistema',
      email: cleanEmail,
      password: adminPassword,
      role: 'editor',
      roleTitle: 'Amministratore Istituto & Gestione Accessi',
      avatarBg: 'bg-indigo-700',
      isEditor: true,
      hasFullControl: true,
      building: 'Sede Centrale'
    };

    const updatedOperators = [adminProfile];

    try {
      localStorage.setItem(SCHOOL_CONFIG_STORAGE_KEY, JSON.stringify(newSchoolConfig));
      localStorage.setItem(SCHOOL_OPERATORS_STORAGE_KEY, JSON.stringify(updatedOperators));
      saveLandingUser(adminProfile).catch((err) => console.error('Sync Firestore admin:', err));
    } catch (err) {
      console.error('Errore salvataggio configurazione scuola:', err);
    }

    setSchoolConfig(newSchoolConfig);
    setCustomOperators(updatedOperators);
    completeLogin(adminProfile);
  };

  // Login standard con verifica sugli operatori abilitati dall'Amministratore
  const handleOperatorLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoNotice('');

    const rawEmail = emailInput.trim().toLowerCase();
    const rawPassword = passwordInput;

    if (!rawEmail || !rawEmail.includes('@')) {
      setErrorMessage('Inserisci il tuo indirizzo email istituzionale.');
      return;
    }

    const matchedOperator = allAuthorizedOperators.find(
      (op) => op.email.trim().toLowerCase() === rawEmail
    );

    if (!matchedOperator) {
      setErrorMessage(
        `L'indirizzo "${rawEmail}" non risulta abilitato. Chiedi all'Amministratore dell'Istituto di creare il tuo profilo e assegnarti un ruolo.`
      );
      return;
    }

    if (matchedOperator.password && rawPassword !== matchedOperator.password) {
      setErrorMessage('Password non corretta. Verifica le credenziali assegnate dall’Amministratore.');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      completeLogin(matchedOperator);
      setIsLoading(false);
    }, 80);
  };

  // Login con Google Workspace (solo se l'email è stata abilitata dall'Amministratore)
  const handleGoogleWorkspaceLogin = async () => {
    setErrorMessage('');
    setInfoNotice('');
    setIsLoading(true);
    try {
      auth.languageCode = 'it';
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });

      const cred = await signInWithPopup(auth, provider);
      const email = cred.user.email?.toLowerCase().trim() || '';

      const matchedOperator = allAuthorizedOperators.find(
        (op) => op.email.trim().toLowerCase() === email
      );

      if (!matchedOperator) {
        setErrorMessage(
          `L'account Google "${email}" non è ancora stato abilitato dall'Amministratore dell'Istituto.`
        );
        return;
      }

      completeLogin(matchedOperator);
    } catch {
      setInfoNotice(
        'Accesso rapido Google non disponibile in questa finestra. Usa email e password assegnate dall’Amministratore.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const RoleIcon = roleInfo.icon;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/60 to-indigo-50/70 flex flex-col justify-between py-6 px-4 sm:px-6 lg:px-8 font-sans text-slate-800">
      {/* Header Dinamico (mostra il nome della scuola se già configurata dall'Amministratore) */}
      <header className="max-w-2xl w-full mx-auto text-center pt-1 pb-3">
        <div
          className={`inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr ${roleInfo.color} text-white shadow-md border border-white/60 mb-2.5`}
        >
          <RoleIcon className="w-7 h-7 text-white" />
        </div>
        <div className="text-xs font-bold text-indigo-800 tracking-wider uppercase mb-0.5">
          {schoolConfig?.schoolName || 'Rete Scuole per l’Innovazione • Configurazione Multi-Istituto'}
        </div>
        {schoolConfig?.mechanographicCode && (
          <div className="text-[11px] text-slate-500 font-mono">
            Cod. Mecc. {schoolConfig.mechanographicCode}
            {schoolConfig.ipaCode ? ` • Cod. Univoco ${schoolConfig.ipaCode}` : ''}
          </div>
        )}
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
          IL MAGAZZINO FACILE
        </h1>
        <p className="text-xs text-slate-600 font-medium mt-0.5">
          Gestione Digitale Magazzino, Preventivi &amp; Acquisti Scolastici
        </p>
      </header>

      {/* Main Card */}
      <main className="max-w-2xl w-full mx-auto my-auto py-2">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-5 sm:p-7 space-y-5">
          {/* Switch modalità: Login Operatori vs Configurazione Amministratore */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-4 flex-wrap">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center space-x-2">
                {isAdminSetupMode ? (
                  <>
                    <Settings className="w-4 h-4 text-indigo-600" />
                    <span>Configurazione Iniziale Istituzione Scolastica</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>{roleInfo.title}</span>
                  </>
                )}
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                {isAdminSetupMode
                  ? 'Inserisci i dati della scuola e crea il profilo Amministratore per gestire operatori e ruoli.'
                  : roleInfo.description}
              </p>
            </div>

            {schoolConfig && (
              <button
                type="button"
                onClick={() => {
                  setIsAdminSetupMode(!isAdminSetupMode);
                  setErrorMessage('');
                  setInfoNotice('');
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
              >
                {isAdminSetupMode ? 'Torna al Login' : 'Nuova Installazione / Setup Admin'}
              </button>
            )}
          </div>

          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start space-x-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <h4 className="font-bold text-rose-950 text-xs">Attenzione</h4>
                <p className="leading-snug text-rose-800 text-[11px]">{errorMessage}</p>
              </div>
            </div>
          )}

          {infoNotice && !errorMessage && (
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="font-medium text-[11px]">{infoNotice}</span>
            </div>
          )}

          {isAdminSetupMode ? (
            /* FORM PRIMA CONFIGURAZIONE AMMINISTRATORE */
            <form onSubmit={handleAdminSetupSubmit} className="space-y-4">
              <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-4 space-y-3">
                <div className="text-xs font-bold text-indigo-950 flex items-center space-x-1.5">
                  <Building2 className="w-4 h-4 text-indigo-600" />
                  <span>1. Dati Anagrafici &amp; Fiscali dell&apos;Istituto</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Denominazione Ufficiale Scuola *
                    </label>
                    <input
                      type="text"
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      placeholder="es. I.I.S. Statale Galileo Galilei"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Codice Meccanografico
                    </label>
                    <input
                      type="text"
                      value={mechanographicCode}
                      onChange={(e) => setMechanographicCode(e.target.value)}
                      placeholder="es. RMIS00000X"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white font-mono uppercase"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Codice Fiscale / P.IVA
                    </label>
                    <input
                      type="text"
                      value={fiscalCode}
                      onChange={(e) => setFiscalCode(e.target.value)}
                      placeholder="es. 80000000000"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Codice Univoco Ufficio (Fatturazione)
                    </label>
                    <input
                      type="text"
                      value={ipaCode}
                      onChange={(e) => setIpaCode(e.target.value)}
                      placeholder="es. UFXXXX"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white font-mono uppercase"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Indirizzo Sede Centrale
                    </label>
                    <input
                      type="text"
                      value={schoolAddress}
                      onChange={(e) => setSchoolAddress(e.target.value)}
                      placeholder="Via Roma 1, Città (PR)"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Email PEO Istituto</label>
                    <input
                      type="email"
                      value={schoolPeo}
                      onChange={(e) => setSchoolPeo(e.target.value)}
                      placeholder="codice@istruzione.it"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Email PEC Istituto</label>
                    <input
                      type="email"
                      value={schoolPec}
                      onChange={(e) => setSchoolPec(e.target.value)}
                      placeholder="codice@pec.istruzione.it"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="text-xs font-bold text-slate-900 flex items-center space-x-1.5">
                  <UserPlus className="w-4 h-4 text-emerald-600" />
                  <span>2. Credenziali Amministratore dell&apos;Istituto</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Una volta effettuato l&apos;accesso, potrai creare e abilitare gli account per Magazziniere, Ufficio
                  Acquisti, DSGA e Dirigente Scolastico.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Nome e Cognome *</label>
                    <input
                      type="text"
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      placeholder="es. Referente IT / DSGA"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Email Amministratore *</label>
                    <input
                      type="email"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="admin@scuola.edu.it"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white font-mono"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Password Admin *</label>
                    <input
                      type="password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Minimo 6 caratteri"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white"
                      required
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-gradient-to-r from-indigo-600 to-blue-700 hover:brightness-110 text-white text-sm font-bold rounded-xl shadow-md flex items-center justify-center space-x-2 cursor-pointer"
              >
                <span>Salva Configurazione Scuola ed Entra come Amministratore</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            /* FORM ACCESSO OPERATORI ABILITATI DALL'AMMINISTRATORE */
            <>
              <button
                type="button"
                onClick={handleGoogleWorkspaceLogin}
                disabled={isLoading}
                className="w-full py-2.5 px-4 bg-slate-50 hover:bg-blue-50 text-slate-800 text-xs font-bold rounded-xl flex items-center justify-center space-x-2.5 transition-all cursor-pointer border border-slate-300 hover:border-blue-400"
              >
                <Lock className="w-3.5 h-3.5 text-indigo-600" />
                <span>Accedi con Google Workspace (solo email abilitate dall&apos;Amministratore)</span>
              </button>

              <div className="relative flex items-center justify-center">
                <div className="border-t border-slate-200 w-full" />
                <span className="bg-white px-3 text-[10px] text-slate-400 uppercase tracking-wider font-semibold shrink-0">
                  oppure inserisci email e password assegnate
                </span>
                <div className="border-t border-slate-200 w-full" />
              </div>

              <form onSubmit={handleOperatorLogin} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center space-x-1.5">
                    <Mail className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Email Operatore Abilitato *</span>
                  </label>
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      if (errorMessage) setErrorMessage('');
                    }}
                    placeholder="nome.cognome@istituto.edu.it"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 focus:border-indigo-500 focus:bg-white rounded-xl text-sm text-slate-900 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center space-x-1.5">
                    <Key className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Password *</span>
                  </label>
                  <div className="relative">
                    <input
                      ref={passwordInputRef}
                      type={showPassword ? 'text' : 'password'}
                      value={passwordInput}
                      onChange={(e) => {
                        setPasswordInput(e.target.value);
                        if (errorMessage) setErrorMessage('');
                      }}
                      placeholder="Inserisci la password assegnata"
                      className="w-full pl-3.5 pr-10 py-2.5 bg-slate-50 border border-slate-300 focus:border-indigo-500 focus:bg-white rounded-xl text-sm text-slate-900 focus:outline-none"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className={`w-full py-2.5 px-4 bg-gradient-to-r ${roleInfo.color} hover:brightness-110 text-white text-sm font-bold rounded-xl shadow-md flex items-center justify-center space-x-2 transition-all cursor-pointer`}
                >
                  <span>Accedi al Sistema</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-2xl w-full mx-auto text-center pt-3 pb-1">
        <MitLicenseBadge />
      </footer>
    </div>
  );
};

export default SchoolAuthGate;
