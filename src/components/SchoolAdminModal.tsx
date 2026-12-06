import React, { useState, useEffect } from 'react';
import {
  X,
  Building2,
  UserPlus,
  Mail,
  Key,
  Trash2,
  Send,
  Copy,
  Check,
  RefreshCw,
  Crown,
  Users,
  Save,
  Settings,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { UserProfile, UserRole } from '../types';
import {
  SchoolInstitutionConfig,
  SCHOOL_CONFIG_STORAGE_KEY,
  SCHOOL_OPERATORS_STORAGE_KEY,
  SUPERADMIN_EMAIL
} from './SchoolAuthGate';
import { saveLandingUser, deleteLandingUser, subscribeToLandingUsers } from '../services/firebase';
import { collection, getDocs } from 'firebase/firestore';

export const EMAILJS_CONFIG_STORAGE_KEY = 'magazzino_facile_emailjs_config_v1';

interface EmailJsConfig {
  serviceId: string;
  templateId: string;
  publicKey: string;
}

interface SchoolAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserEmail: string;
  isSuperAdmin?: boolean;
  profiles: UserProfile[];
  onProfilesUpdated: (updated: UserProfile[]) => void;
  onShowToast?: (title: string, message: string, type?: 'success' | 'alert' | 'info') => void;
}

const ROLE_OPTIONS: {
  role: UserRole;
  label: string;
  roleTitle: string;
  isEditor: boolean;
  hasFullControl: boolean;
  avatarBg: string;
}[] = [
  {
    role: 'editor',
    label: 'Amministratore Istituto (Gestione Utenti & Sistema)',
    roleTitle: 'Amministratore Istituto & Gestione Accessi',
    isEditor: true,
    hasFullControl: true,
    avatarBg: 'bg-rose-700'
  },
  {
    role: 'referente',
    label: 'Magazziniere / Referente Plesso',
    roleTitle: 'Magazziniere • Carico, Scarico & Inventario',
    isEditor: false,
    hasFullControl: false,
    avatarBg: 'bg-emerald-600'
  },
  {
    role: 'ufficio_acquisti',
    label: 'Ufficio Acquisti & MePA',
    roleTitle: 'Ufficio Acquisti • Preventivi, Ordini & Fornitori',
    isEditor: false,
    hasFullControl: false,
    avatarBg: 'bg-blue-600'
  },
  {
    role: 'dsga',
    label: 'DSGA (Visto Contabile & Bilancio)',
    roleTitle: 'DSGA • Controllo Spesa & Autorizzazione',
    isEditor: false,
    hasFullControl: true,
    avatarBg: 'bg-indigo-600'
  },
  {
    role: 'ds',
    label: 'Dirigente Scolastico (RUP)',
    roleTitle: 'Dirigente Scolastico • RUP & Approvazione Finale',
    isEditor: false,
    hasFullControl: true,
    avatarBg: 'bg-violet-700'
  }
];

function generateSecurePassword(length = 10): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#';
  let pwd = '';
  for (let i = 0; i < length; i++) {
    pwd += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pwd;
}

export const SchoolAdminModal: React.FC<SchoolAdminModalProps> = ({
  isOpen,
  onClose,
  currentUserEmail,
  isSuperAdmin = false,
  profiles,
  onProfilesUpdated,
  onShowToast
}) => {
  const [activeTab, setActiveTab] = useState<'operators' | 'school' | 'email_settings'>('operators');

  // Stato locale sincronizzato con prop profiles e localStorage
  const [localProfiles, setLocalProfiles] = useState<UserProfile[]>(() => {
    if (Array.isArray(profiles) && profiles.length > 0) return profiles;
    try {
      const saved = localStorage.getItem(SCHOOL_OPERATORS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;

    const loadAllProfiles = async () => {
      // 1. Legge da props e localStorage
      let localList: UserProfile[] = [];
      if (Array.isArray(profiles) && profiles.length > 0) {
        localList = [...profiles];
      }
      try {
        const saved = localStorage.getItem(SCHOOL_OPERATORS_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            parsed.forEach((item: UserProfile) => {
              const mail = (item?.email || '').trim().toLowerCase();
              if (mail && !localList.some((x) => (x?.email || '').trim().toLowerCase() === mail)) {
                localList.push(item);
              }
            });
          }
        }
      } catch {}

      if (!cancelled && localList.length > 0) {
        setLocalProfiles(localList);
      }

      // 2. Recupera gli ultimi profili salvati su Firestore ('utenti') e li unisce
      try {
        const snap = await getDocs(collection(db, 'utenti'));
        const firestoreUsers = snap.docs.map((d) => d.data() as UserProfile);

        if (firestoreUsers.length > 0) {
          const mergedMap = new Map<string, UserProfile>();
          [...localList, ...firestoreUsers].forEach((u) => {
            const mail = (u?.email || '').trim().toLowerCase();
            if (mail) {
              mergedMap.set(mail, u);
            }
          });

          const mergedList = Array.from(mergedMap.values());
          if (!cancelled) {
            setLocalProfiles(mergedList);
            try {
              localStorage.setItem(SCHOOL_OPERATORS_STORAGE_KEY, JSON.stringify(mergedList));
            } catch {}
            if (typeof onProfilesUpdated === 'function') {
              onProfilesUpdated(mergedList);
            }
          }
        }
      } catch (err) {
        console.warn('Impossibile sincronizzare utenti da Firestore:', err);
      }
    };

    loadAllProfiles();

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  // Configurazione Istituto
  const [schoolConfig, setSchoolConfig] = useState<SchoolInstitutionConfig>(() => {
    try {
      const saved = localStorage.getItem(SCHOOL_CONFIG_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      schoolName: 'I.S.I.S. Leopoldo II di Lorena',
      mechanographicCode: '',
      fiscalCode: '',
      ipaCode: '',
      address: '',
      peo: '',
      pec: '',
      dsName: '',
      dsgaName: ''
    };
  });

  // Configurazione EmailJS per invio automatico in background
  const [emailJsConfig, setEmailJsConfig] = useState<EmailJsConfig>(() => {
    try {
      const saved = localStorage.getItem(EMAILJS_CONFIG_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      serviceId: '',
      templateId: '',
      publicKey: ''
    };
  });

  // Form nuovo operatore
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('referente');
  const [building, setBuilding] = useState('Sede Centrale');
  const [password, setPassword] = useState(() => generateSecurePassword());
  const [autoSendEmail, setAutoSendEmail] = useState(true);
  const [sendingEmailFor, setSendingEmailFor] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const canManageAdmins =
    isSuperAdmin ||
    (currentUserEmail || '').trim().toLowerCase() === SUPERADMIN_EMAIL.toLowerCase();

 const isEmailJsConfigured = Boolean(
  (emailJsConfig?.serviceId || '').trim() &&
    (emailJsConfig?.templateId || '').trim() &&
    (emailJsConfig?.publicKey || '').trim()
);

  useEffect(() => {
    if (isOpen && !password) {
      setPassword(generateSecurePassword());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const portalUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://ilmagazzinofacile.vercel.app';

  const buildCredentialsEmailContent = (op: UserProfile) => {
    const username = op.email.split('@')[0];
    const subject = `[${schoolConfig.schoolName || 'Istituto Scolastico'}] Credenziali di accesso – Il Magazzino Facile`;
    const body = [
      `Gentile ${op.name},`,
      ``,
      `il tuo profilo operativo sulla piattaforma "${schoolConfig.schoolName || 'Il Magazzino Facile'}" è stato accreditato dall'Amministratore dell'Istituto.`,
      ``,
      `RIEPILOGO CREDENZIALI DI ACCESSO:`,
      `• Indirizzo Portale: ${portalUrl}`,
      `• Scheda di Accesso: Personale Istituto`,
      `• Nome Utente: ${username} (oppure indirizzo completo: ${op.email})`,
      `• Password Personale: ${op.password || '(usa Accesso Google Workspace istituzionale)'}`,
      `• Profilo / Diritti assegnati: ${op.roleTitle}`,
      `• Sede / Plesso: ${op.building || 'Sede Centrale'}`,
      ``,
      `Ti invitiamo a conservare con cura queste credenziali e a non cederle a terzi.`,
      ``,
      `Cordiali saluti,`,
      `Amministrazione Sistema – ${schoolConfig.schoolName || 'I.S.I.S. Leopoldo II di Lorena'}`
    ].join('\n');

    return { subject, body, username };
  };

  // Invio automatico in background tramite API REST EmailJS (con fallback mailto:)
  const sendCredentialsByEmail = async (op: UserProfile) => {
    const { subject, body, username } = buildCredentialsEmailContent(op);

    if (isEmailJsConfigured) {
      setSendingEmailFor(op.email);
      try {
        const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            service_id: emailJsConfig.serviceId.trim(),
            template_id: emailJsConfig.templateId.trim(),
            user_id: emailJsConfig.publicKey.trim(),
            template_params: {
              to_email: op.email,
              to_name: op.name,
              subject,
              school_name: schoolConfig.schoolName || 'I.S.I.S. Leopoldo II di Lorena',
              portal_url: portalUrl,
              username,
              password: op.password || '',
              role_title: op.roleTitle,
              building: op.building || 'Sede Centrale',
              message: body
            }
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        if (onShowToast) {
          onShowToast(
            'Email Inviata Automaticamente',
            `Username e password inviati in background a ${op.email}.`,
            'success'
          );
        }
        return;
      } catch (err) {
        console.error('Errore invio EmailJS:', err);
        if (onShowToast) {
          onShowToast(
            'Fallback Client Email',
            'Invio automatico non riuscito, apertura client di posta predefinito.',
            'alert'
          );
        }
      } finally {
        setSendingEmailFor(null);
      }
    }

    // Fallback: apre il client di posta predefinito con campi precompilati
    const mailtoUrl = `mailto:${encodeURIComponent(op.email)}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
    window.open(mailtoUrl, '_blank');

    if (onShowToast && !isEmailJsConfigured) {
      onShowToast(
        'Email Credenziali Preparata',
        `Apertura client di posta per ${op.email} (configura EmailJS per l'invio silenzioso).`,
        'info'
      );
    }
  };

  const copyCredentialsToClipboard = async (op: UserProfile) => {
    const { subject, body } = buildCredentialsEmailContent(op);
    const fullText = `A: ${op.email}\nOggetto: ${subject}\n\n${body}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedId(op.id);
      setTimeout(() => setCopiedId(null), 2500);
      if (onShowToast) {
        onShowToast(
          'Credenziali Copiate',
          `Testo email con username e password per ${op.name} copiato negli appunti.`,
          'info'
        );
      }
    } catch {}
  };

  const handleCreateOrUpdateOperator = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPwd = password.trim() || generateSecurePassword();

    if (!cleanName || !cleanEmail || !cleanEmail.includes('@')) {
      if (onShowToast) {
        onShowToast(
          'Dati Incompleti',
          'Inserisci nome e cognome e un indirizzo email istituzionale valido.',
          'alert'
        );
      }
      return;
    }

    if (selectedRole === 'editor' && !canManageAdmins) {
      if (onShowToast) {
        onShowToast(
          'Permesso Negato',
          'Solo il SuperAdmin può assegnare diritti di Amministratore.',
          'alert'
        );
      }
      return;
    }

    const roleMeta = ROLE_OPTIONS.find((r) => r.role === selectedRole) || ROLE_OPTIONS[1];

    const existing = localProfiles.find((p) => (p?.email || '').trim().toLowerCase() === cleanEmail);
    const newOperator: UserProfile = {
      id: existing?.id || `op_${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      password: cleanPwd,
      role: roleMeta.role,
      roleTitle: roleMeta.roleTitle,
      avatarBg: roleMeta.avatarBg,
      isEditor: roleMeta.isEditor,
      hasFullControl: roleMeta.hasFullControl,
      building: building.trim() || 'Sede Centrale'
    };

    const updatedProfiles = [
      ...localProfiles.filter((p) => (p?.email || '').trim().toLowerCase() !== cleanEmail),
      newOperator
    ];

    try {
      localStorage.setItem(SCHOOL_OPERATORS_STORAGE_KEY, JSON.stringify(updatedProfiles));
      saveLandingUser(newOperator).catch((err) =>
        console.error('Errore salvataggio operatore Firestore:', err)
      );
    } catch {}

    setLocalProfiles(updatedProfiles);
    if (typeof onProfilesUpdated === 'function') {
      onProfilesUpdated(updatedProfiles);
    }

    if (onShowToast) {
      onShowToast(
        'Operatore Accreditato',
        `${newOperator.name} (${roleMeta.label}) abilitato con successo.`,
        'success'
      );
    }

    if (autoSendEmail) {
      await sendCredentialsByEmail(newOperator);
    }

    setFullName('');
    setEmail('');
    setPassword(generateSecurePassword());
  };

  const handleDeleteOperator = (op: UserProfile) => {
    const targetEmail = (op?.email || '').trim().toLowerCase();
    if (targetEmail === SUPERADMIN_EMAIL.toLowerCase()) {
      if (onShowToast) {
        onShowToast('Operazione non consentita', 'Il profilo SuperAdmin non può essere rimosso.', 'alert');
      }
      return;
    }

    if (op.isEditor && !canManageAdmins) {
      if (onShowToast) {
        onShowToast('Permesso Negato', 'Solo il SuperAdmin può revocare un Amministratore.', 'alert');
      }
      return;
    }

    const updated = localProfiles.filter(
      (p) => (p?.email || '').trim().toLowerCase() !== targetEmail
    );

    try {
      localStorage.setItem(SCHOOL_OPERATORS_STORAGE_KEY, JSON.stringify(updated));
      if (op.id) {
        deleteLandingUser(op.id).catch(() => {});
      }
    } catch {}

    setLocalProfiles(updated);
    if (typeof onProfilesUpdated === 'function') {
      onProfilesUpdated(updated);
    }

    if (onShowToast) {
      onShowToast('Accesso Revocato', `L'utenza ${op.email} è stata disabilitata.`, 'info');
    }
  };
  const handleSaveSchoolConfig = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem(SCHOOL_CONFIG_STORAGE_KEY, JSON.stringify(schoolConfig));
      if (onShowToast) {
        onShowToast('Dati Istituto Salvati', 'Intestazione e dati fiscali aggiornati.', 'success');
      }
    } catch {}
  };

  const handleSaveEmailJsConfig = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem(EMAILJS_CONFIG_STORAGE_KEY, JSON.stringify(emailJsConfig));
      if (onShowToast) {
        onShowToast(
          'Configurazione Email Salvata',
          isEmailJsConfigured
            ? 'Invio automatico in background attivo per tutti i nuovi utenti.'
            : 'Parametri EmailJS incompleti: verrà usato il client email predefinito.',
          isEmailJsConfigured ? 'success' : 'info'
        );
      }
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full overflow-hidden my-8">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center">
              <Crown className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                Console Governance &amp; Accreditamento Personale
              </h2>
              <p className="text-xs text-slate-300">
                Creazione profili, assegnazione diritti e recapito automatico credenziali via email
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 pt-2 gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('operators')}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl border-b-2 flex items-center space-x-2 cursor-pointer ${
              activeTab === 'operators'
                ? 'bg-white text-slate-900 border-slate-900'
                : 'text-slate-500 border-transparent hover:text-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Utenti &amp; Invio Credenziali ({(profiles || []).length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('email_settings')}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl border-b-2 flex items-center space-x-2 cursor-pointer ${
              activeTab === 'email_settings'
                ? 'bg-white text-slate-900 border-slate-900'
                : 'text-slate-500 border-transparent hover:text-slate-800'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Invio Automatico Email</span>
            {isEmailJsConfigured && (
              <span className="w-2 h-2 rounded-full bg-emerald-500" title="Invio automatico attivo" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('school')}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl border-b-2 flex items-center space-x-2 cursor-pointer ${
              activeTab === 'school'
                ? 'bg-white text-slate-900 border-slate-900'
                : 'text-slate-500 border-transparent hover:text-slate-800'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Dati Istituzione Scolastica</span>
          </button>
        </div>

        <div className="p-6 max-h-[75vh] overflow-y-auto space-y-6">
          {activeTab === 'operators' && (
            <>
              {/* FORM CREAZIONE NUOVO PROFILO */}
              <form
                onSubmit={handleCreateOrUpdateOperator}
                className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                    <UserPlus className="w-4 h-4 text-slate-800" />
                    <span>Accredita Nuovo Utente e Invia Credenziali</span>
                  </h3>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                        isEmailJsConfigured
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {isEmailJsConfigured
                        ? 'Invio Automatico Background Attivo'
                        : 'Modalità Client Email (Configura EmailJS per invio silenzioso)'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nome e Cognome *
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="es. Mario Rossi"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Istituzionale (Username) *
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="mario.rossi@isisleopoldo2dilorena.edu.it"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Ruolo &amp; Diritti *
                    </label>
                    <select
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value as UserRole)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium"
                    >
                      {ROLE_OPTIONS.filter((r) => r.role !== 'editor' || canManageAdmins).map(
                        (opt) => (
                          <option key={opt.role} value={opt.role}>
                            {opt.label}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Plesso / Sede Operativa
                    </label>
                    <input
                      type="text"
                      value={building}
                      onChange={(e) => setBuilding(e.target.value)}
                      placeholder="Sede Centrale / Succursale"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Password Assegnata *
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Key className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900"
                          required
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setPassword(generateSecurePassword())}
                        className="px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center space-x-1.5 cursor-pointer"
                        title="Genera nuova password casuale"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Genera</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200">
                  <label className="inline-flex items-center space-x-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoSendEmail}
                      onChange={(e) => setAutoSendEmail(e.target.checked)}
                      className="rounded border-slate-300 text-slate-900"
                    />
                    <span>
                      Invia automaticamente email con username e password all&apos;utente al salvataggio
                    </span>
                  </label>

                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-xs flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Salva Profilo &amp; Invia Credenziali</span>
                  </button>
                </div>
              </form>

              {/* ELENCO OPERATORI ACCREDITATI */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Utenti Accreditati nell&apos;Istituto ({(profiles || []).length})
                </h3>

                <div className="divide-y divide-slate-200 border border-slate-200 rounded-2xl overflow-hidden bg-white">
                 {(profiles || []).filter(Boolean).map((op) => {
                    const isMaster =
                      (op?.email || '').trim().toLowerCase() === SUPERADMIN_EMAIL.toLowerCase();
                    const isSending = sendingEmailFor === op?.email;
                    return (
                      <div
                        key={op.id || op.email}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2 flex-wrap">
                            <span className="text-sm font-bold text-slate-900">{op.name}</span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                isMaster
                                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                  : op.isEditor
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {isMaster ? 'SuperAdmin' : op.roleTitle}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 font-mono flex items-center space-x-3 flex-wrap">
                            <span>User: {op.email}</span>
                            {op.password && (
                              <span className="text-slate-500">• Pwd: {op.password}</span>
                            )}
                            {op.building && (
                              <span className="text-slate-400 font-sans">• {op.building}</span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center space-x-2 shrink-0">
                          <button
                            type="button"
                            disabled={isSending}
                            onClick={() => sendCredentialsByEmail(op)}
                            className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-semibold flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
                            title="Invia username e password via email"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>{isSending ? 'Invio...' : 'Invia Email'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => copyCredentialsToClipboard(op)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center space-x-1 cursor-pointer"
                            title="Copia testo mail per webmail"
                          >
                            {copiedId === op.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-700">Copiato</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copia</span>
                              </>
                            )}
                          </button>

                          {!isMaster && (
                            <button
                              type="button"
                              onClick={() => handleDeleteOperator(op)}
                              className="p-1.5 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Revoca accesso utente"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeTab === 'email_settings' && (
            /* TAB CONFIGURAZIONE EMAILJS */
            <form onSubmit={handleSaveEmailJsConfig} className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-900">
                  {isEmailJsConfigured ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                  )}
                  <span>Configurazione Servizio EmailJS (Invio Diretto Senza Client Esterno)</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Inserisci le tre chiavi del tuo account gratuito <strong>EmailJS</strong> per
                  spedire automaticamente le email di accreditamento direttamente dal browser. Se
                  lasciate vuote, verrà aperto automaticamente il client di posta predefinito.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Service ID
                  </label>
                  <input
                    type="text"
                    value={emailJsConfig.serviceId}
                    onChange={(e) =>
                      setEmailJsConfig({ ...emailJsConfig, serviceId: e.target.value })
                    }
                    placeholder="es. service_xxxxxxx"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Template ID
                  </label>
                  <input
                    type="text"
                    value={emailJsConfig.templateId}
                    onChange={(e) =>
                      setEmailJsConfig({ ...emailJsConfig, templateId: e.target.value })
                    }
                    placeholder="es. template_xxxxxxx"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Public Key
                  </label>
                  <input
                    type="text"
                    value={emailJsConfig.publicKey}
                    onChange={(e) =>
                      setEmailJsConfig({ ...emailJsConfig, publicKey: e.target.value })
                    }
                    placeholder="es. zhZ1lEvavYVpTjG4T"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 text-[11px] text-indigo-950 font-mono space-y-1">
                <div className="font-sans font-bold text-xs text-indigo-900">
                  Variabili disponibili nel Template EmailJS:
                </div>
                <div>
                  {`{{to_email}} • {{to_name}} • {{subject}} • {{school_name}} • {{portal_url}} • {{username}} • {{password}} • {{role_title}} • {{building}} • {{message}}`}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center space-x-2 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Salva Parametri EmailJS</span>
                </button>
              </div>
            </form>
          )}

          {activeTab === 'school' && (
            /* TAB DATI SCUOLA */
            <form onSubmit={handleSaveSchoolConfig} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Denominazione Istituzione Scolastica
                  </label>
                  <input
                    type="text"
                    value={schoolConfig.schoolName}
                    onChange={(e) =>
                      setSchoolConfig({ ...schoolConfig, schoolName: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Codice Meccanografico
                  </label>
                  <input
                    type="text"
                    value={schoolConfig.mechanographicCode}
                    onChange={(e) =>
                      setSchoolConfig({ ...schoolConfig, mechanographicCode: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Codice Univoco Fatturazione (IPA)
                  </label>
                  <input
                    type="text"
                    value={schoolConfig.ipaCode}
                    onChange={(e) =>
                      setSchoolConfig({ ...schoolConfig, ipaCode: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Dirigente Scolastico (RUP)
                  </label>
                  <input
                    type="text"
                    value={schoolConfig.dsName}
                    onChange={(e) =>
                      setSchoolConfig({ ...schoolConfig, dsName: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Direttore SGA
                  </label>
                  <input
                    type="text"
                    value={schoolConfig.dsgaName}
                    onChange={(e) =>
                      setSchoolConfig({ ...schoolConfig, dsgaName: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center space-x-2 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Salva Dati Istituto</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default SchoolAdminModal;

          
