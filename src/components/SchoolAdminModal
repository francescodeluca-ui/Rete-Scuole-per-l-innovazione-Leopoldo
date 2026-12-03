import React, { useState } from 'react';
import {
  X,
  Building2,
  Users,
  UserPlus,
  Trash2,
  CheckCircle2,
  Shield,
  Save,
  Copy,
  Check
} from 'lucide-react';
import { UserProfile, UserRole } from '../types';
import { saveLandingUser, deleteLandingUser } from '../services/firebase';
import {
  SchoolInstitutionConfig,
  SCHOOL_CONFIG_STORAGE_KEY,
  SCHOOL_OPERATORS_STORAGE_KEY
} from './SchoolAuthGate';

interface SchoolAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingOperators?: UserProfile[];
  onConfigUpdated?: (config: SchoolInstitutionConfig, operators: UserProfile[]) => void;
}

const ROLE_OPTIONS: { value: UserRole; label: string; defaultTitle: string; badgeColor: string }[] = [
  {
    value: 'referente',
    label: 'Magazziniere / Referente Plesso',
    defaultTitle: 'Magazziniere & Gestione Giacenze',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200'
  },
  {
    value: 'ufficio_acquisti',
    label: 'Ufficio Acquisti (Assistente Amm.vo)',
    defaultTitle: 'Assistente Amministrativo - Ufficio Acquisti',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-200'
  },
  {
    value: 'dsga',
    label: 'DSGA (Direttore Servizi Gen. Amm.)',
    defaultTitle: 'Direttore SGA - Visto & Bilancio',
    badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200'
  },
  {
    value: 'ds',
    label: 'Dirigente Scolastico (RUP)',
    defaultTitle: 'Dirigente Scolastico / R.U.P.',
    badgeColor: 'bg-violet-100 text-violet-800 border-violet-200'
  },
  {
    value: 'editor',
    label: 'Co-Amministratore Sistema',
    defaultTitle: 'Amministratore Sistema & Accessi',
    badgeColor: 'bg-rose-100 text-rose-800 border-rose-200'
  }
];

export const SchoolAdminModal: React.FC<SchoolAdminModalProps> = ({
  isOpen,
  onClose,
  existingOperators,
  onConfigUpdated
}) => {
  if (!isOpen) return null;

  const [activeTab, setActiveTab] = useState<'operators' | 'school'>('operators');
  const [notice, setNotice] = useState('');
  const [copiedRoleLink, setCopiedRoleLink] = useState<string | null>(null);

  const [config, setConfig] = useState<SchoolInstitutionConfig>(() => {
    try {
      const raw = localStorage.getItem(SCHOOL_CONFIG_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return {
      schoolName: '',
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

  const [operators, setOperators] = useState<UserProfile[]>(() => {
    if (existingOperators && existingOperators.length > 0) return existingOperators;
    try {
      const raw = localStorage.getItem(SCHOOL_OPERATORS_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });

  // Campi nuovo operatore
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('referente');
  const [newBuilding, setNewBuilding] = useState('Sede Centrale');

  const persistAll = (nextConfig: SchoolInstitutionConfig, nextOperators: UserProfile[], msg: string) => {
    localStorage.setItem(SCHOOL_CONFIG_STORAGE_KEY, JSON.stringify(nextConfig));
    localStorage.setItem(SCHOOL_OPERATORS_STORAGE_KEY, JSON.stringify(nextOperators));
    setConfig(nextConfig);
    setOperators(nextOperators);
    setNotice(msg);
    if (onConfigUpdated) {
      onConfigUpdated(nextConfig, nextOperators);
    }
    setTimeout(() => setNotice(''), 3500);
  };

  const handleAddOperator = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = newEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !newName.trim() || !newPassword.trim()) return;

    if (operators.some((op) => op.email.trim().toLowerCase() === cleanEmail)) {
      setNotice('Esiste già un operatore registrato con questa email.');
      return;
    }

    const roleMeta = ROLE_OPTIONS.find((r) => r.value === newRole) || ROLE_OPTIONS[0];
    const created: UserProfile = {
      id: `op_${Date.now()}`,
      name: newName.trim(),
      email: cleanEmail,
      password: newPassword.trim(),
      role: newRole,
      roleTitle: roleMeta.defaultTitle,
      avatarBg:
        newRole === 'referente'
          ? 'bg-emerald-600'
          : newRole === 'ufficio_acquisti'
          ? 'bg-blue-600'
          : newRole === 'dsga'
          ? 'bg-indigo-600'
          : 'bg-violet-700',
      isEditor: newRole === 'editor',
      hasFullControl: newRole === 'dsga' || newRole === 'ds' || newRole === 'editor',
      building: newBuilding.trim() || 'Sede Centrale',
      _editedAt: Date.now()
    };

    // Sincronizzazione immediata su Firestore per tutti i PC della scuola
    saveLandingUser(created).catch((err) => console.error('Errore sync Firestore operatore:', err));

    const nextOperators = [...operators, created];
    persistAll(
      config,
      nextOperators,
      `Operatore "${created.name}" (${roleMeta.label}) abilitato e sincronizzato in cloud.`
    );

    setNewName('');
    setNewEmail('');
    setNewPassword('');
  };

  const handleRemoveOperator = (operator: UserProfile) => {
    // Rimozione immediata anche da Firestore
    deleteLandingUser(operator.email).catch((err) => console.error('Errore rimozione Firestore operatore:', err));

    const nextOperators = operators.filter((op) => op.id !== operator.id && op.email !== operator.email);
    persistAll(config, nextOperators, `Accesso revocato per "${operator.name}" su tutti i dispositivi.`);
  };

  const handleSaveSchoolData = (e: React.FormEvent) => {
    e.preventDefault();
    persistAll(config, operators, 'Dati anagrafici e fiscali dell’Istituto salvati.');
  };

  const handleCopyAccessLink = (role: UserRole) => {
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const link = `${baseUrl}/?role=${role}`;
    navigator.clipboard.writeText(link);
    setCopiedRoleLink(role);
    setTimeout(() => setCopiedRoleLink(null), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/40 border border-indigo-400/30 flex items-center justify-center">
              <Shield className="w-5 h-5 text-indigo-200" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold">
                Amministrazione Istituto &amp; Gestione Diritti Accesso
              </h3>
              <p className="text-xs text-indigo-200/80">
                Configura i dati della scuola e abilita Magazziniere, Ufficio Acquisti, DSGA e Dirigente (sync cloud attivo)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 pt-3 bg-slate-50 border-b border-slate-200 flex items-center space-x-2">
          <button
            type="button"
            onClick={() => setActiveTab('operators')}
            className={`px-4 py-2 text-xs font-bold rounded-t-xl border-t border-x flex items-center space-x-1.5 cursor-pointer ${
              activeTab === 'operators'
                ? 'bg-white text-indigo-700 border-slate-200 -mb-px'
                : 'bg-slate-100 text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Operatori &amp; Permessi ({operators.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('school')}
            className={`px-4 py-2 text-xs font-bold rounded-t-xl border-t border-x flex items-center space-x-1.5 cursor-pointer ${
              activeTab === 'school'
                ? 'bg-white text-indigo-700 border-slate-200 -mb-px'
                : 'bg-slate-100 text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Dati Istituzione Scolastica</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-700 flex-1">
          {notice && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center space-x-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {activeTab === 'operators' ? (
            <>
              <form
                onSubmit={handleAddOperator}
                className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
              >
                <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                  <UserPlus className="w-4 h-4 text-indigo-600" />
                  <span>Abilita Nuovo Operatore Scolastico</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Nome e Cognome *</label>
                    <input
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="es. Mario Rossi"
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Email Istituzionale *</label>
                    <input
                      type="email"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="mario.rossi@scuola.edu.it"
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white font-mono"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Password Assegnata *</label>
                    <input
                      type="text"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="es. Scuola2026!"
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white font-mono"
                      required
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Ruolo &amp; Diritti *</label>
                    <select
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value as UserRole)}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white font-semibold"
                    >
                      {ROLE_OPTIONS.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Plesso / Sede</label>
                    <input
                      type="text"
                      value={newBuilding}
                      onChange={(e) => setNewBuilding(e.target.value)}
                      placeholder="es. Sede Centrale"
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl flex items-center space-x-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Assegna Ruolo e Sincronizza Accesso</span>
                  </button>
                </div>
              </form>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Operatore</th>
                      <th className="py-2.5 px-3">Email Accesso</th>
                      <th className="py-2.5 px-3">Ruolo / Permessi</th>
                      <th className="py-2.5 px-3">Link Diretto</th>
                      <th className="py-2.5 px-3 text-center">Revoca</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {operators.map((op) => {
                      const meta = ROLE_OPTIONS.find((r) => r.value === op.role);
                      return (
                        <tr key={op.id || op.email} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-bold text-slate-900">
                            {op.name}
                            {op.building && (
                              <span className="block text-[10px] font-normal text-slate-500">{op.building}</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px]">{op.email}</td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                meta?.badgeColor || 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              {meta?.label || op.role}
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <button
                              type="button"
                              onClick={() => handleCopyAccessLink(op.role)}
                              className="px-2 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-semibold inline-flex items-center space-x-1 cursor-pointer"
                            >
                              {copiedRoleLink === op.role ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span>Copiato</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3 text-slate-500" />
                                  <span>Copia Link</span>
                                </>
                              )}
                            </button>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveOperator(op)}
                              className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                              title="Revoca accesso"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <form onSubmit={handleSaveSchoolData} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Denominazione Istituzione Scolastica *
                  </label>
                  <input
                    type="text"
                    value={config.schoolName}
                    onChange={(e) => setConfig({ ...config, schoolName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-bold"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Codice Meccanografico</label>
                  <input
                    type="text"
                    value={config.mechanographicCode}
                    onChange={(e) => setConfig({ ...config, mechanographicCode: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono uppercase"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Codice Fiscale / P.IVA</label>
                  <input
                    type="text"
                    value={config.fiscalCode}
                    onChange={(e) => setConfig({ ...config, fiscalCode: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Codice Univoco Ufficio (IPA)
                  </label>
                  <input
                    type="text"
                    value={config.ipaCode}
                    onChange={(e) => setConfig({ ...config, ipaCode: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono uppercase"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Indirizzo Sede</label>
                  <input
                    type="text"
                    value={config.address}
                    onChange={(e) => setConfig({ ...config, address: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Email PEO</label>
                  <input
                    type="email"
                    value={config.peo}
                    onChange={(e) => setConfig({ ...config, peo: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Email PEC</label>
                  <input
                    type="email"
                    value={config.pec}
                    onChange={(e) => setConfig({ ...config, pec: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Dirigente Scolastico / R.U.P. (per firme documenti)
                  </label>
                  <input
                    type="text"
                    value={config.dsName}
                    onChange={(e) => setConfig({ ...config, dsName: e.target.value })}
                    placeholder="Prof.ssa / Prof. Nome Cognome"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Direttore SGA (per visti contabili)
                  </label>
                  <input
                    type="text"
                    value={config.dsgaName}
                    onChange={(e) => setConfig({ ...config, dsgaName: e.target.value })}
                    placeholder="Dott.ssa / Dott. Nome Cognome"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl flex items-center space-x-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Salva Dati Scuola</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
