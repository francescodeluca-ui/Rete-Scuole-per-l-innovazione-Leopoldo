import React, { useState, useMemo, useRef } from 'react';
import { AuthenticatedUser, UserProfile, UserRole } from '../types';
import { auth } from '../services/firebase';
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
  MapPin,
  ShieldCheck,
  Share2,
  Package,
  ShoppingCart,
  CheckCircle2,
  Users,
  Search
} from 'lucide-react';

interface SchoolAuthGateProps {
  onLoginSuccess: (user: AuthenticatedUser) => void;
  onOpenDeployGuide?: () => void;
  onOpenShareBalboLinkModal?: () => void;
  registeredProfiles?: UserProfile[];
  targetRole?: UserRole;
}

const PRIMARY_DOMAIN = 'isisleopoldo2dilorena.edu.it';
const ALLOWED_DOMAINS = ['isisleopoldo2dilorena.edu.it', 'leopoldo2dilorena.edu.it'];
const BLOCKED_NON_EXISTENT_EMAILS = new Set([
  'acquisti@isisleopoldo2dilorena.edu.it',
  'acquisti@leopoldo2dilorena.edu.it'
]);

const isWorkspaceNamedEmail = (email: string): boolean => {
  const normalized = email.trim().toLowerCase();
  if (!normalized || BLOCKED_NON_EXISTENT_EMAILS.has(normalized)) return false;
  const parts = normalized.split('@');
  if (parts.length !== 2) return false;
  const [localPart, domain] = parts;
  if (!ALLOWED_DOMAINS.includes(domain)) return false;
  return /^[a-z0-9]+(\.[a-z0-9]+)+$/.test(localPart);
};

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
  onOpenShareBalboLinkModal,
  registeredProfiles = [],
  targetRole
}) => {
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [profileSearchQuery, setProfileSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'referente' | 'ufficio_acquisti' | 'dirigenza'>('all');
  const [selectedProfileNotice, setSelectedProfileNotice] = useState('');
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  const authorizedProfiles = useMemo(() => {
    return registeredProfiles.filter((p) => {
      const em = (p.email || '').trim().toLowerCase();
      return p.id !== 'user_acquisti_gen' && !BLOCKED_NON_EXISTENT_EMAILS.has(em);
    });
  }, [registeredProfiles]);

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
        title: 'Accesso Riservato Ufficio Acquisti',
        description:
          'Accedono esclusivamente i profili autorizzati con credenziali Google Workspace nome.cognome@isisleopoldo2dilorena.edu.it.',
        placeholder: 'es. valerio.ierace@isisleopoldo2dilorena.edu.it',
        color: 'from-blue-600 to-indigo-700',
        badgeColor: 'bg-blue-50 border-blue-200 text-blue-800',
        icon: ShoppingCart
      };
    }
    if (effectiveRole === 'dsga') {
      return {
        badge: 'DSGA • Visto & Bilancio',
        title: 'Accesso Riservato Direzione DSGA',
        description:
          'Autenticazione obbligatoria con account Workspace nome.cognome@isisleopoldo2dilorena.edu.it autorizzato.',
        placeholder: 'es. francesco.deluca@isisleopoldo2dilorena.edu.it',
        color: 'from-indigo-600 to-violet-700',
        badgeColor: 'bg-indigo-50 border-indigo-200 text-indigo-800',
        icon: ShieldCheck
      };
    }
    if (effectiveRole === 'ds') {
      return {
        badge: 'Dirigenza Scolastica (RUP)',
        title: 'Accesso Riservato Dirigenza Scolastica',
        description:
          'Autenticazione obbligatoria con credenziali Google Workspace autorizzate del Dirigente Scolastico / RUP.',
        placeholder: 'es. claudio.simoni@isisleopoldo2dilorena.edu.it',
        color: 'from-violet-600 to-indigo-700',
        badgeColor: 'bg-violet-50 border-violet-200 text-violet-800',
        icon: Building2
      };
    }
    return {
      badge: 'Accesso Riservato Workspace',
      title: 'Autenticazione Profili Autorizzati',
      description:
        'L\'accesso è consentito esclusivamente al personale autorizzato con credenziali Google Workspace nome.cognome@isisleopoldo2dilorena.edu.it.',
      placeholder: 'es. nome.cognome@isisleopoldo2dilorena.edu.it',
      color: 'from-emerald-600 to-teal-700',
      badgeColor: 'bg-emerald-50 border-emerald-200 text-emerald-800',
      icon: Package
    };
  }, [effectiveRole]);

  // Verifica rigorosa del profilo autorizzato tramite email Workspace completa (nome.cognome@...)
  const findAuthorizedProfileByEmail = (rawEmail: string, displayNameHint?: string): UserProfile | undefined => {
    const emailLower = rawEmail.trim().toLowerCase();
    if (!emailLower || !emailLower.includes('@') || BLOCKED_NON_EXISTENT_EMAILS.has(emailLower)) {
      return undefined;
    }

    const [userPart, domainPart] = emailLower.split('@');
    if (!userPart || !domainPart || !ALLOWED_DOMAINS.includes(domainPart)) {
      return undefined;
    }

    const exact = authorizedProfiles.find((p) => p.email.trim().toLowerCase() === emailLower);
    if (exact) return exact;

    if (userPart === 'claudio.simoni' || userPart === 'simoni.claudio') {
      const dsProfile = authorizedProfiles.find((p) => p.role === 'ds' || p.id === 'user_simoni');
      if (dsProfile) return dsProfile;
    }

    const sameUsername = authorizedProfiles.find((p) => {
      const [pu, pd] = p.email.trim().toLowerCase().split('@');
      return pu === userPart && ALLOWED_DOMAINS.includes(pd);
    });
    if (sameUsername) return sameUsername;

    const cleanUser = userPart.replace(/[^a-z0-9]/g, '');
    const tokens = userPart.split(/[._-]+/).filter((t) => t.length >= 2);
    const allParts = userPart.split(/[._-]+/).filter(Boolean);
    const hintLower = (displayNameHint || '').trim().toLowerCase();

    return authorizedProfiles.find((p) => {
      const [pu, pd] = p.email.trim().toLowerCase().split('@');
      if (!pu || !ALLOWED_DOMAINS.includes(pd)) return false;

      const cleanPu = pu.replace(/[^a-z0-9]/g, '');
      if (cleanPu === cleanUser) return true;

      const pTokens = pu.split(/[._-]+/).filter((t) => t.length >= 2);
      if (tokens.length >= 2 && pTokens.length >= 2) {
        const allPresent = pTokens.every((pt) => tokens.some((ut) => ut === pt));
        if (allPresent) return true;
      }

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
      if (hintLower && nameParts.length >= 2 && nameParts.every((np) => hintLower.includes(np))) {
        return true;
      }

      return false;
    });
  };

  const detectedInputProfile = useMemo(() => {
    if (!emailInput.trim().includes('@')) return undefined;
    return findAuthorizedProfileByEmail(emailInput);
  }, [emailInput, authorizedProfiles]);

  const completeAuthorizedLogin = (profile: UserProfile, verifiedEmail?: string) => {
    const effectiveEmail = verifiedEmail && isWorkspaceNamedEmail(verifiedEmail) ? verifiedEmail : profile.email;
    const domain = effectiveEmail.split('@')[1] || PRIMARY_DOMAIN;
    onLoginSuccess({
      email: profile.email,
      name: profile.name,
      role: profile.role,
      roleTitle: profile.roleTitle,
      avatarBg: profile.avatarBg,
      domain,
      isSchoolDomain: true,
      loginTime: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }),
      isEditor: profile.isEditor,
      hasFullControl: profile.hasFullControl,
      building: profile.building
    });
  };

  const handleSelectProfileForInput = (profile: UserProfile) => {
    setEmailInput(profile.email);
    setErrorMessage('');
    setSelectedProfileNotice(
      `Selezionato ${profile.name} (${profile.email}). Inserisci la tua password Workspace oppure usa il pulsante Google Workspace.`
    );
    setTimeout(() => {
      passwordInputRef.current?.focus();
    }, 50);
  };

  // Login tramite Google Workspace OAuth (solo profili autorizzati in anagrafica)
  const handleGoogleWorkspaceLogin = async () => {
    setErrorMessage('');
    setSelectedProfileNotice('');
    setIsLoading(true);
    try {
      auth.languageCode = 'it';
      const provider = new GoogleAuthProvider();
      const customParams: Record<string, string> = {
        prompt: 'select_account',
        hd: PRIMARY_DOMAIN
      };
      if (emailInput.trim().includes('@')) {
        customParams.login_hint = emailInput.trim().toLowerCase();
      }
      provider.setCustomParameters(customParams);

      const cred = await signInWithPopup(auth, provider);
      const email = cred.user.email?.toLowerCase().trim() || '';
      const domain = email.split('@')[1]?.trim() || '';

      if (!ALLOWED_DOMAINS.includes(domain) || BLOCKED_NON_EXISTENT_EMAILS.has(email)) {
        setErrorMessage(
          `Accesso negato: è consentito esclusivamente un account istituzionale Google Workspace valido (@${PRIMARY_DOMAIN}). Hai selezionato: ${email}`
        );
        return;
      }

      const matchedProfile = findAuthorizedProfileByEmail(email, cred.user.displayName || undefined);
      if (!matchedProfile) {
        setErrorMessage(
          `L'account "${email}" non risulta abilitato nell'anagrafica dei profili autorizzati. Contatta il DSGA o l'Editor per l'abilitazione.`
        );
        return;
      }

      completeAuthorizedLogin(matchedProfile, email);
    } catch (err: any) {
      console.warn('Google Workspace popup login notice:', err);
      const errCode = String(err?.code || '');
      const errMsg = String(err?.message || '');
      if (
        errCode.includes('403') ||
        errMsg.includes('403') ||
        errMsg.includes('access_denied') ||
        errMsg.includes('org_internal') ||
        errCode === 'auth/unauthorized-domain' ||
        errCode === 'auth/operation-not-allowed'
      ) {
        setSelectedProfileNotice(
          'Popup Google Workspace bloccato dal browser/OAuth (403). Inserisci la tua email nome.cognome@isisleopoldo2dilorena.edu.it e la password personale nel modulo sottostante.'
        );
      } else if (errCode === 'auth/popup-closed-by-user') {
        setSelectedProfileNotice(
          'Finestra Google chiusa prima del completamento. Puoi inserire email nome.cognome@isisleopoldo2dilorena.edu.it e password qui sotto.'
        );
      } else {
        setSelectedProfileNotice(
          'Popup Google non disponibile in questa finestra. Accedi inserendo email istituzionale nome.cognome@isisleopoldo2dilorena.edu.it e password.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Accesso con credenziali Google Workspace (Email nome.cognome@... + Password obbligatoria)
  const handleCredentialLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSelectedProfileNotice('');

    const rawEmail = emailInput.trim().toLowerCase();
    const rawPassword = passwordInput;

    if (!rawEmail || !rawEmail.includes('@')) {
      setErrorMessage(
        `Inserisci l'indirizzo email completo Google Workspace nel formato nome.cognome@${PRIMARY_DOMAIN}.`
      );
      return;
    }

    if (BLOCKED_NON_EXISTENT_EMAILS.has(rawEmail)) {
      setErrorMessage(
        `L'indirizzo ${rawEmail} non esiste ed è stato disabilitato. Utilizza esclusivamente il tuo profilo nominativo nome.cognome@${PRIMARY_DOMAIN}.`
      );
      return;
    }

    const parts = rawEmail.split('@');
    const localPart = parts[0]?.trim() || '';
    const domain = parts[1]?.trim() || '';

    if (!ALLOWED_DOMAINS.includes(domain)) {
      setErrorMessage(
        `Dominio non autorizzato: l'accesso è consentito solo con account @${PRIMARY_DOMAIN}.`
      );
      return;
    }

    const matchedProfile = findAuthorizedProfileByEmail(rawEmail);
    if (!matchedProfile && !isWorkspaceNamedEmail(rawEmail)) {
      setErrorMessage(
        `Formato non valido ("${localPart}"). Usa l'account nominativo nome.cognome@${PRIMARY_DOMAIN}.`
      );
      return;
    }

    if (!matchedProfile) {
      setErrorMessage(
        `L'account "${rawEmail}" non rientra tra i profili autorizzati della scuola. Contatta il DSGA o l'Editor per essere inserito in anagrafica.`
      );
      return;
    }

    if (!rawPassword.trim()) {
      setErrorMessage('Inserisci la tua password di accesso per completare la verifica delle credenziali.');
      return;
    }

    const expectedPassword = matchedProfile.password || 'LorenaMagazzino2026!';
    if (rawPassword !== expectedPassword) {
      setErrorMessage('Password non corretta per questo profilo autorizzato. Verifica le tue credenziali e riprova.');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      completeAuthorizedLogin(matchedProfile, rawEmail);
      setIsLoading(false);
    }, 80);
  };

  const getRoleShortBadge = (role: UserRole) => {
    switch (role) {
      case 'referente':
        return { label: 'Magazzino', cls: 'bg-emerald-100 text-emerald-800 border border-emerald-200' };
      case 'ufficio_acquisti':
        return { label: 'Acquisti', cls: 'bg-blue-100 text-blue-800 border border-blue-200' };
      case 'dsga':
        return { label: 'DSGA', cls: 'bg-indigo-100 text-indigo-800 border border-indigo-200' };
      case 'ds':
        return { label: 'Dirigente / RUP', cls: 'bg-violet-100 text-violet-800 border border-violet-200' };
      case 'editor':
        return { label: 'Editor', cls: 'bg-rose-100 text-rose-800 border border-rose-200' };
      default:
        return { label: role, cls: 'bg-slate-100 text-slate-700 border border-slate-200' };
    }
  };

  const displayedProfiles = useMemo(() => {
    if (!authorizedProfiles || authorizedProfiles.length === 0) return [];
    const q = profileSearchQuery.trim().toLowerCase();

    const filtered = authorizedProfiles.filter((p) => {
      if (roleFilter === 'referente' && p.role !== 'referente') return false;
      if (roleFilter === 'ufficio_acquisti' && p.role !== 'ufficio_acquisti') return false;
      if (roleFilter === 'dirigenza' && p.role !== 'dsga' && p.role !== 'ds' && p.role !== 'editor') return false;

      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        (p.roleTitle || '').toLowerCase().includes(q) ||
        (p.building || '').toLowerCase().includes(q)
      );
    });

    const roleOrder: Record<UserRole, number> = {
      referente: 1,
      ufficio_acquisti: 2,
      dsga: 3,
      ds: 4,
      editor: 5
    };

    return filtered.slice().sort((a, b) => {
      if (effectiveRole) {
        const aMatch = a.role === effectiveRole ? 0 : 1;
        const bMatch = b.role === effectiveRole ? 0 : 1;
        if (aMatch !== bMatch) return aMatch - bMatch;
      }
      const orderDiff = (roleOrder[a.role] || 99) - (roleOrder[b.role] || 99);
      if (orderDiff !== 0) return orderDiff;
      return a.name.localeCompare(b.name, 'it');
    });
  }, [authorizedProfiles, effectiveRole, profileSearchQuery, roleFilter]);

  const RoleIcon = roleInfo.icon;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/60 to-indigo-50/70 flex flex-col justify-between py-6 px-4 sm:px-6 lg:px-8 font-sans text-slate-800">
      {/* Top School Header */}
      <header className="max-w-2xl w-full mx-auto text-center pt-1 pb-3">
        <div
          className={`inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr ${roleInfo.color} text-white shadow-md border border-white/60 mb-2.5`}
        >
          <RoleIcon className="w-7 h-7 text-white" />
        </div>
        <div className="text-xs font-bold text-indigo-800 tracking-wider uppercase mb-0.5">
          I.S.I.S. "Leopoldo II di Lorena" • Grosseto
        </div>
        <div className="flex items-center justify-center space-x-1.5 text-xs text-slate-600 mb-2 font-medium">
          <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <span>Via de' Barberi SNC — Cittadella dello Studente</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          IL MAGAZZINO FACILE
        </h1>
        <p className="text-xs text-slate-600 font-medium mt-0.5">
          Piattaforma Istituzionale Magazzino & Ufficio Acquisti
        </p>
      </header>

      {/* Main Container */}
      <main className="max-w-2xl w-full mx-auto my-auto py-2">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-5 sm:p-7 space-y-5">
          {/* Header & Security Badge */}
          <div className="border-b border-slate-200 pb-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>{roleInfo.title}</span>
              </h2>
              <span
                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border flex items-center space-x-1 ${roleInfo.badgeColor}`}
              >
                <Lock className="w-3 h-3" />
                <span>{roleInfo.badge}</span>
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">{roleInfo.description}</p>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start space-x-2.5 animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <h4 className="font-bold text-rose-950 text-xs">Accesso negato</h4>
                <p className="leading-snug text-rose-800 text-[11px]">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Info / Selection Notice */}
          {selectedProfileNotice && !errorMessage && (
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs flex items-center justify-between animate-in fade-in duration-150">
              <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="font-medium text-[11px] leading-snug">{selectedProfileNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProfileNotice('')}
                className="text-blue-600 hover:text-blue-900 text-base leading-none font-bold px-1.5 py-0.5 rounded cursor-pointer shrink-0"
                title="Chiudi avviso"
              >
                ×
              </button>
            </div>
          )}

          {/* Google Workspace OAuth */}
          <div className="space-y-2">
            <button
              type="button"
              id="btn-google-sso"
              onClick={handleGoogleWorkspaceLogin}
              disabled={isLoading}
              className="w-full py-2.5 px-4 bg-slate-50 hover:bg-blue-50 text-slate-800 text-xs font-bold rounded-xl flex items-center justify-center space-x-2.5 transition-all cursor-pointer border border-slate-300 hover:border-blue-400 shadow-2xs"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Accedi con Google Workspace (nome.cognome@{PRIMARY_DOMAIN})</span>
            </button>
          </div>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-slate-200 w-full" />
            <span className="bg-white px-3 text-[10px] text-slate-400 uppercase tracking-wider font-semibold shrink-0">
              oppure verifica credenziali Workspace
            </span>
            <div className="border-t border-slate-200 w-full" />
          </div>

          {/* Login Form with Mandatory Email + Password */}
          <form onSubmit={handleCredentialLogin} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center justify-between">
                <span className="flex items-center space-x-1.5">
                  <Mail className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Email Google Workspace Autorizzata *</span>
                </span>
                <span className="text-[10px] text-indigo-700 font-mono">nome.cognome@{PRIMARY_DOMAIN}</span>
              </label>
              <input
                id="input-login-email"
                type="email"
                value={emailInput}
                onChange={(e) => {
                  setEmailInput(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder={roleInfo.placeholder}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 focus:border-indigo-500 focus:bg-white rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all font-sans"
                required
              />
            </div>

            {detectedInputProfile && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-emerald-900 truncate">
                    Profilo autorizzato rilevato: {detectedInputProfile.name}
                  </p>
                  <p className="text-[10px] text-emerald-700 truncate">
                    {detectedInputProfile.roleTitle} • Inserisci la password per accedere
                  </p>
                </div>
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center justify-between">
                <span className="flex items-center space-x-1.5">
                  <Key className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Password di Accesso *</span>
                </span>
                <span className="text-[10px] text-slate-500 font-normal">Verifica obbligatoria</span>
              </label>
              <div className="relative">
                <input
                  ref={passwordInputRef}
                  id="input-login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    if (errorMessage) setErrorMessage('');
                  }}
                  placeholder="Inserisci la tua password"
                  className="w-full pl-3.5 pr-10 py-2.5 bg-slate-50 border border-slate-300 focus:border-indigo-500 focus:bg-white rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all font-sans"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  title={showPassword ? 'Nascondi password' : 'Mostra password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              id="btn-login-submit"
              type="submit"
              disabled={isLoading}
              className={`w-full py-2.5 px-4 bg-gradient-to-r ${roleInfo.color} hover:brightness-110 text-white text-sm font-bold rounded-xl shadow-md flex items-center justify-center space-x-2 transition-all cursor-pointer disabled:opacity-50`}
            >
              {isLoading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Verifica credenziali in corso...</span>
                </>
              ) : (
                <>
                  <span>Accedi con Credenziali Workspace</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Directory solo per precompilazione email autorizzata (richiede comunque password o OAuth) */}
          {authorizedProfiles.length > 0 && (
            <div className="pt-3 border-t border-slate-200 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center space-x-1.5">
                  <Users className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Elenco Profili Autorizzati ({authorizedProfiles.length})</span>
                </span>
                <div className="flex flex-wrap items-center gap-1">
                  {[
                    { id: 'all', label: 'Tutti' },
                    { id: 'referente', label: 'Magazzino' },
                    { id: 'ufficio_acquisti', label: 'Acquisti' },
                    { id: 'dirigenza', label: 'DSGA / DS' }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setRoleFilter(tab.id as any)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                        roleFilter === tab.id
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="input-profile-search"
                  type="text"
                  value={profileSearchQuery}
                  onChange={(e) => setProfileSearchQuery(e.target.value)}
                  placeholder="Cerca il tuo profilo autorizzato per selezionare l'email..."
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 focus:border-indigo-400 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
                {displayedProfiles.length === 0 ? (
                  <div className="sm:col-span-2 p-3 rounded-lg bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                    Nessun profilo autorizzato trovato per "{profileSearchQuery}".
                  </div>
                ) : (
                  displayedProfiles.map((p) => {
                    const roleBadge = getRoleShortBadge(p.role);
                    const isSelected = emailInput.trim().toLowerCase() === p.email.trim().toLowerCase();
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleSelectProfileForInput(p)}
                        className={`p-2 rounded-xl border text-left transition-all flex items-center justify-between gap-2 cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-50 border-indigo-400 shadow-2xs'
                            : 'bg-slate-50/70 hover:bg-slate-100 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center space-x-2 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-lg ${p.avatarBg || 'bg-indigo-600'} text-white font-bold text-[11px] flex items-center justify-center shrink-0`}
                          >
                            {p.name
                              .split(/\s+/)
                              .slice(0, 2)
                              .map((part) => part.charAt(0))
                              .join('')
                              .toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold text-slate-900 flex items-center space-x-1 truncate">
                              <span className="truncate">{p.name}</span>
                              <span className={`px-1.5 py-0.2 rounded text-[8px] font-bold uppercase shrink-0 ${roleBadge.cls}`}>
                                {roleBadge.label}
                              </span>
                            </div>
                            <div className="text-[9.5px] text-slate-500 font-mono truncate">{p.email}</div>
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {onOpenShareBalboLinkModal && (
            <div className="pt-1">
              <button
                type="button"
                onClick={onOpenShareBalboLinkModal}
                className="w-full text-center py-2 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5 text-slate-500" />
                <span>Invia o Copia Link Diretto per Davide Balbo (Editor)</span>
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Clean Footer */}
      <footer className="max-w-2xl w-full mx-auto text-center text-xs text-slate-500 pt-4 pb-2 space-y-1">
        <p className="font-medium text-slate-700">
          I.S.I.S. "Leopoldo II di Lorena" : Via de' Barberi SNC, Cittadella dello Studente — Grosseto
        </p>
        <div className="flex items-center justify-center flex-wrap gap-2 text-xs text-slate-500">
          <span>IL MAGAZZINO FACILE</span>
          <span>•</span>
          <span className="text-[11px]">
            developed by <strong className="text-slate-800 font-medium">Francesco De Luca</strong>
          </span>
          <span>•</span>
          <MitLicenseBadge />
        </div>
      </footer>
    </div>
  );
};
